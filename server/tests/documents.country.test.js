// Mechanic verification documents per country (migration 016).
// PK mechanics keep today's behaviour; US mechanics get their own document list.
// This file does NOT import server/config/documents.js on purpose: the expected
// lists are written out here, so the tests check the API, not the config.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import db from '../db.js'
import { isDocumentStorageConfigured } from '../storage.js'
import { MAX_UPLOAD_BYTES } from '../config/uploads.js'
import { startTestServer } from './helpers/server.js'
import { createMechanic, createAdmin, cleanupTestData, testEmail } from './helpers/fixtures.js'

let srv
let smallPng

before(async () => {
  assert.ok(isDocumentStorageConfigured(), 'server/.env.test needs STORAGE_DOCUMENTS_BUCKET (test storage)')
  await cleanupTestData()
  srv = await startTestServer()
  smallPng = await sharp({ create: { width: 300, height: 200, channels: 3, background: '#38BDF8' } }).png().toBuffer()
})

after(async () => {
  await cleanupTestData()
  await srv.stop()
  await db.pool.end()
})

const PK_TYPES = [
  { type: 'cnic_front', label: 'CNIC (front)', required: true },
  { type: 'cnic_back', label: 'CNIC (back)', required: true },
  { type: 'character_certificate', label: 'Character certificate', required: true },
]
const US_REQUIRED = ['drivers_license_front', 'drivers_license_back', 'vehicle_registration']
const PK_REQUIRED = PK_TYPES.map((d) => d.type)

const png = () => ({ buffer: smallPng, name: 'doc.png', type: 'image/png', field: 'file' })
const put = (user, type, f = png()) => srv.apiUpload('PUT', `/api/mechanics/me/documents/${type}`, user.token, [f])
const mine = (user) => srv.api('GET', '/api/mechanics/me/documents', user.token)
const adminList = (token, mechanicId) => srv.api('GET', `/api/admin/mechanics/${mechanicId}/documents`, token)

const rowsOf = async (mechanic) =>
  (await db.query('SELECT doc_type FROM mechanic_documents WHERE mechanic_id = $1', [mechanic.mechanicId])).rows
const countryOf = async (userId) =>
  (await db.query('SELECT country FROM mechanics WHERE user_id = $1', [userId])).rows[0]?.country

// 1
test('PK mechanic: country PK, today\'s three documents listed by the server', async () => {
  const mechanic = await createMechanic({ approved: false }) // default country = PK
  const res = await mine(mechanic)
  assert.equal(res.status, 200)
  assert.equal(res.body.country, 'PK')
  assert.deepEqual(res.body.document_types, PK_TYPES)
  assert.deepEqual(res.body.documents, [])
  assert.equal(res.body.complete, false)
})

// 2
test('US mechanic: country US, the three US documents, not complete yet', async () => {
  const mechanic = await createMechanic({ approved: false, country: 'US' })
  const res = await mine(mechanic)
  assert.equal(res.status, 200)
  assert.equal(res.body.country, 'US')
  assert.deepEqual(res.body.document_types.filter((d) => d.required).map((d) => d.type), US_REQUIRED)
  for (const d of res.body.document_types) assert.ok(d.label, `${d.type} has a label`)
  assert.equal(res.body.complete, false)
})

// 3
test('a document of another country is refused (400) and nothing is saved', async () => {
  const us = await createMechanic({ approved: false, country: 'US' })
  const usRes = await put(us, 'cnic_front')
  assert.equal(usRes.status, 400)
  assert.match(usRes.body.message, /not used in your country/i)
  for (const t of US_REQUIRED) assert.ok(usRes.body.message.includes(t), `message lists ${t}`)
  assert.deepEqual(await rowsOf(us), [])

  const pk = await createMechanic({ approved: false })
  const pkRes = await put(pk, 'drivers_license_front')
  assert.equal(pkRes.status, 400)
  assert.match(pkRes.body.message, /not used in your country/i)
  for (const t of PK_REQUIRED) assert.ok(pkRes.body.message.includes(t), `message lists ${t}`)
  assert.deepEqual(await rowsOf(pk), [])

  // Planned types are allowed by the database, but not offered yet
  assert.equal((await put(us, 'insurance_certificate')).status, 400)
  assert.equal((await put(us, 'towing_license')).status, 400)
})

// 4
test('the type is checked BEFORE the file is read: wrong type + file over 5 MB → type message', async () => {
  const us = await createMechanic({ approved: false, country: 'US' })
  const big = { buffer: Buffer.alloc(MAX_UPLOAD_BYTES + 1), name: 'big.pdf', type: 'application/pdf', field: 'file' }

  const wrongCountry = await put(us, 'cnic_front', big)
  assert.equal(wrongCountry.status, 400)
  assert.match(wrongCountry.body.message, /not used in your country/i) // not the "5 MB" message

  const unknown = await put(us, 'passport', big)
  assert.equal(unknown.status, 400)
  assert.match(unknown.body.message, /unknown document type/i)
})

// 5
test('US mechanic becomes complete only after all three US documents', async () => {
  const mechanic = await createMechanic({ approved: false, country: 'US' })
  for (const [i, type] of US_REQUIRED.entries()) {
    const up = await put(mechanic, type)
    assert.equal(up.status, 201, `${type} uploaded`)
    const listed = await mine(mechanic)
    assert.deepEqual(listed.body.documents.map((d) => d.doc_type), US_REQUIRED.slice(0, i + 1)) // country order
    assert.equal(listed.body.complete, i === US_REQUIRED.length - 1)
  }
})

// 6
test('replacing a document clears its expiry date (a new file is not reviewed yet)', async () => {
  const mechanic = await createMechanic({ approved: false, country: 'US' })
  assert.equal((await put(mechanic, 'drivers_license_front')).status, 201)
  await db.query(
    `UPDATE mechanic_documents SET status = 'approved', expires_at = '2030-01-31'
     WHERE mechanic_id = $1 AND doc_type = 'drivers_license_front'`,
    [mechanic.mechanicId]
  )
  assert.equal((await put(mechanic, 'drivers_license_front')).status, 200)
  const [row] = (await db.query(
    `SELECT status, expires_at FROM mechanic_documents WHERE mechanic_id = $1 AND doc_type = 'drivers_license_front'`,
    [mechanic.mechanicId]
  )).rows
  assert.equal(row.status, 'pending')
  assert.equal(row.expires_at, null)
})

// 7
test('admin view works for PK and US mechanics: country, complete, country order', async () => {
  const admin = await createAdmin()

  const pk = await createMechanic({ approved: false })
  assert.equal((await put(pk, 'cnic_back')).status, 201)
  const pkView = await adminList(admin.token, pk.mechanicId)
  assert.equal(pkView.status, 200)
  assert.equal(pkView.body.country, 'PK')
  assert.equal(pkView.body.complete, false)
  assert.deepEqual(pkView.body.documents.map((d) => d.doc_type), ['cnic_back'])
  assert.ok(pkView.body.documents[0].url, 'admin gets a link')

  const us = await createMechanic({ approved: false, country: 'US' })
  for (const type of [...US_REQUIRED].reverse()) assert.equal((await put(us, type)).status, 201)
  // A document of another country (e.g. left from before a country correction): still shown, last, not counted
  await db.query(
    `INSERT INTO mechanic_documents (mechanic_id, doc_type, object_key, content_type, size_bytes)
     VALUES ($1, 'cnic_front', $2, 'image/jpeg', 100)`,
    [us.mechanicId, `documents/${us.mechanicId}/itest-stray.jpg`]
  )
  const usView = await adminList(admin.token, us.mechanicId)
  assert.equal(usView.status, 200)
  assert.equal(usView.body.country, 'US')
  assert.equal(usView.body.complete, true)
  assert.deepEqual(usView.body.documents.map((d) => d.doc_type), [...US_REQUIRED, 'cnic_front'])
  for (const d of usView.body.documents) assert.equal(d.object_key, undefined)
})

// 8
test('signup: mechanic country from the body (any case → uppercase), missing → PK, unsupported → 400', async () => {
  const signup = (body) =>
    srv.api('POST', '/api/auth/signup', null, {
      fullName: 'ITest Signup', email: testEmail(), password: 'itest-password-1', ...body,
    })
  const mechanic = { role: 'mechanic', tools: ['Jack'] }

  const us = await signup({ ...mechanic, country: 'us' })
  assert.equal(us.status, 201)
  assert.equal(await countryOf(us.body.user.id), 'US')

  const missing = await signup(mechanic)
  assert.equal(missing.status, 201)
  assert.equal(await countryOf(missing.body.user.id), 'PK')

  for (const bad of ['XX', 'SA', 'USA', '', 123, ['US']]) {
    const res = await signup({ ...mechanic, country: bad })
    assert.equal(res.status, 400, `country ${JSON.stringify(bad)} refused`)
    assert.match(res.body.message, /country/i)
  }

  // Customers have no mechanic profile: country is ignored
  const customer = await signup({ role: 'customer', country: 'US' })
  assert.equal(customer.status, 201)
  assert.equal(await countryOf(customer.body.user.id), undefined)
})

// 9 (guard: should already pass — the mechanic can never change their country)
test('profile updates ignore country: PATCH mechanics/me and users/me keep PK', async () => {
  const mechanic = await createMechanic({ approved: true })
  const a = await srv.api('PATCH', '/api/mechanics/me', mechanic.token, { workshopName: 'ITest Shop', country: 'US' })
  assert.equal(a.status, 200)
  const b = await srv.api('PATCH', '/api/users/me', mechanic.token, { fullName: 'ITest Mechanic', country: 'US' })
  assert.equal(b.status, 200)
  assert.equal(await countryOf(mechanic.id), 'PK')
})

// 10 (guard: proves migration 016 on this database)
test('database: all 8 types allowed, unknown types and badly formatted countries refused', async () => {
  const mechanic = await createMechanic({ approved: false })
  await db.query(
    `INSERT INTO mechanic_documents (mechanic_id, doc_type, object_key, content_type, size_bytes)
     VALUES ($1, 'insurance_certificate', $2, 'application/pdf', 100)`,
    [mechanic.mechanicId, `documents/${mechanic.mechanicId}/itest-planned.pdf`]
  )
  await assert.rejects(
    db.query(
      `INSERT INTO mechanic_documents (mechanic_id, doc_type, object_key, content_type, size_bytes)
       VALUES ($1, 'passport', $2, 'application/pdf', 100)`,
      [mechanic.mechanicId, `documents/${mechanic.mechanicId}/itest-passport.pdf`]
    ),
    { code: '23514' } // check_violation
  )
  for (const bad of ['pk', 'P1']) {
    await assert.rejects(
      db.query('UPDATE mechanics SET country = $1 WHERE id = $2', [bad, mechanic.mechanicId]),
      { code: '23514' },
      `country ${bad} refused`
    )
  }
  await assert.rejects(db.query('UPDATE mechanics SET country = $1 WHERE id = $2', ['USA', mechanic.mechanicId]))
})
