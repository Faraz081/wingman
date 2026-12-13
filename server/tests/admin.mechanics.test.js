// Admin review of mechanics: list, detail, document decisions, approve / reject,
// audit log (migration 017) and live notifications to the mechanic.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import db from '../db.js'
import { isDocumentStorageConfigured } from '../storage.js'
import { startTestServer, listenAs, settle, withoutChat } from './helpers/server.js'
import {
  createCustomer, createMechanic, createAdmin, tokenFor, cleanupTestData,
} from './helpers/fixtures.js'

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

const PK = ['cnic_front', 'cnic_back', 'character_certificate']
const US = ['drivers_license_front', 'drivers_license_back', 'vehicle_registration']

// ── API helpers ──
const list = (token, query = '') => srv.api('GET', `/api/admin/mechanics${query}`, token)
const detail = (token, mechanicId) => srv.api('GET', `/api/admin/mechanics/${mechanicId}`, token)
const viewDocs = (token, mechanicId) => srv.api('GET', `/api/admin/mechanics/${mechanicId}/documents`, token)
const review = (token, documentId, body) => srv.api('PATCH', `/api/admin/documents/${documentId}`, token, body)
const approve = (token, mechanicId) => srv.api('POST', `/api/admin/mechanics/${mechanicId}/approve`, token)
const reject = (token, mechanicId, body) => srv.api('POST', `/api/admin/mechanics/${mechanicId}/reject`, token, body)

// ── DB helpers ──
let keyCounter = 0
// A document row without a real file (the admin endpoints never need the bytes)
async function addDoc(mechanic, docType, status = 'pending', rejectionReason = null) {
  const r = await db.query(
    `INSERT INTO mechanic_documents (mechanic_id, doc_type, object_key, content_type, size_bytes, status, rejection_reason)
     VALUES ($1, $2, $3, 'image/jpeg', 100, $4, $5)
     RETURNING id, uploaded_at`,
    [mechanic.mechanicId, docType, `documents/${mechanic.mechanicId}/itest-${docType}-${++keyCounter}.jpg`, status, rejectionReason]
  )
  return r.rows[0]
}
const addDocs = async (mechanic, types, status) => {
  const docs = {}
  for (const t of types) docs[t] = await addDoc(mechanic, t, status)
  return docs
}
const mechanicRow = async (mechanic) =>
  (await db.query(
    'SELECT verification_status, rejection_reason, verified_at, is_available FROM mechanics WHERE id = $1',
    [mechanic.mechanicId]
  )).rows[0]
const docRow = async (id) =>
  (await db.query(
    'SELECT status, rejection_reason, reviewed_by, reviewed_at, uploaded_at FROM mechanic_documents WHERE id = $1',
    [id]
  )).rows[0]
const auditRows = async (mechanic) =>
  (await db.query(
    `SELECT admin_user_id, action, mechanic_id, document_id, doc_type, document_uploaded_at, reason
     FROM admin_audit_log WHERE mechanic_id = $1 ORDER BY id`,
    [mechanic.mechanicId]
  )).rows
const setCreated = (mechanic, daysAgo) =>
  db.query(`UPDATE mechanics SET created_at = NOW() - make_interval(days => $1) WHERE id = $2`, [daysAgo, mechanic.mechanicId])

// All pages of the admin list (the test database may hold other mechanics too)
async function listAll(token, status) {
  const all = []
  for (let offset = 0; ; offset += 50) {
    const res = await list(token, `?status=${status}&limit=50&offset=${offset}`)
    assert.equal(res.status, 200)
    all.push(...res.body.mechanics)
    if (res.body.mechanics.length < 50 || all.length >= res.body.total) return { all, total: res.body.total }
  }
}

// 1 (guard: the existing /api/admin router already protects the whole prefix)
test('not admins: no token → 401; customer, mechanic, fake admin → 403 everywhere; nothing logged', async () => {
  const customer = await createCustomer()
  const mechanic = await createMechanic({ approved: false })
  const doc = await addDoc(mechanic, 'cnic_front')
  const fakeAdmin = { token: tokenFor({ ...customer, role: 'admin' }) } // DB still says customer

  const calls = (token) => [
    list(token, '?status=pending'),
    detail(token, mechanic.mechanicId),
    viewDocs(token, mechanic.mechanicId),
    review(token, doc.id, { status: 'approved' }),
    approve(token, mechanic.mechanicId),
    reject(token, mechanic.mechanicId, { reason: 'ITest' }),
  ]
  for (const res of await Promise.all(calls(null))) assert.equal(res.status, 401)
  for (const user of [customer, mechanic, fakeAdmin]) {
    for (const res of await Promise.all(calls(user.token))) assert.equal(res.status, 403)
  }
  assert.equal((await docRow(doc.id)).status, 'pending')
  assert.equal((await mechanicRow(mechanic)).verification_status, 'pending')
  assert.deepEqual(await auditRows(mechanic), [])
})

// 2
test('list: pending only, oldest first, counts per country, total + paging, bad status → 400', async () => {
  const admin = await createAdmin()
  const pkReady = await createMechanic({ approved: false })
  await addDocs(pkReady, PK, 'approved')
  await setCreated(pkReady, 3)
  const us = await createMechanic({ approved: false, country: 'US' })
  await addDoc(us, 'drivers_license_front', 'pending')
  await addDoc(us, 'cnic_front', 'approved') // another country's document: does not count
  await setCreated(us, 2)
  const pkEmpty = await createMechanic({ approved: false })
  await setCreated(pkEmpty, 1)
  const approved = await createMechanic({ approved: true })

  const { all, total } = await listAll(admin.token, 'pending')
  assert.ok(total >= 3)
  const ids = all.map((m) => m.id)
  assert.ok(!ids.includes(approved.mechanicId), 'approved mechanics are not pending')
  const mine = all.filter((m) => [pkReady.mechanicId, us.mechanicId, pkEmpty.mechanicId].includes(m.id))
  assert.deepEqual(mine.map((m) => m.id), [pkReady.mechanicId, us.mechanicId, pkEmpty.mechanicId], 'oldest first')

  const [a, b, c] = mine
  assert.equal(a.country, 'PK')
  assert.equal(a.full_name, 'ITest Mechanic')
  assert.ok(a.email && a.created_at)
  assert.deepEqual(
    [a.documents_required, a.documents_uploaded, a.documents_approved, a.complete, a.ready],
    [3, 3, 3, true, true]
  )
  assert.equal(b.country, 'US')
  assert.deepEqual(
    [b.documents_required, b.documents_uploaded, b.documents_approved, b.complete, b.ready],
    [3, 1, 0, false, false]
  )
  assert.deepEqual([c.documents_uploaded, c.complete, c.ready], [0, false, false])

  const page = await list(admin.token, '?status=pending&limit=2&offset=0')
  assert.equal(page.status, 200)
  assert.ok(page.body.mechanics.length <= 2)
  assert.equal(page.body.total, total)

  const approvedList = await listAll(admin.token, 'approved')
  assert.ok(approvedList.all.some((m) => m.id === approved.mechanicId))

  assert.equal((await list(admin.token, '?status=everything')).status, 400)
})

// 3
test('detail: profile, required documents and statuses, no links, not logged', async () => {
  const admin = await createAdmin()
  const us = await createMechanic({ approved: false, country: 'US' })
  await addDoc(us, 'drivers_license_back', 'rejected', 'Blurry photo')

  const res = await detail(admin.token, us.mechanicId)
  assert.equal(res.status, 200)
  const m = res.body.mechanic
  assert.equal(m.id, us.mechanicId)
  assert.equal(m.country, 'US')
  assert.equal(m.verification_status, 'pending')
  assert.deepEqual(res.body.document_types.map((d) => d.type), US)
  assert.deepEqual(
    res.body.documents.map((d) => [d.doc_type, d.status, d.rejection_reason]),
    [['drivers_license_back', 'rejected', 'Blurry photo']]
  )
  assert.ok(!/https?:\/\//.test(JSON.stringify(res.body)), 'no links in the detail reply')
  assert.deepEqual(await auditRows(us), [], 'detail is not a document view')

  assert.equal((await detail(admin.token, 999999999)).status, 404)
  assert.equal((await detail(admin.token, 'abc')).status, 404)
})

// 4
test('document decision: approve / reject with reviewer; reason required; 400 / 404 / 409', async () => {
  const admin = await createAdmin()
  const mechanic = await createMechanic({ approved: false })
  const docs = await addDocs(mechanic, ['cnic_front', 'cnic_back'], 'pending')

  const ok = await review(admin.token, docs.cnic_front.id, { status: 'approved' })
  assert.equal(ok.status, 200)
  assert.equal(ok.body.document.status, 'approved')
  const approvedRow = await docRow(docs.cnic_front.id)
  assert.equal(approvedRow.status, 'approved')
  assert.equal(approvedRow.reviewed_by, admin.id) // users.id of the admin
  assert.ok(approvedRow.reviewed_at)
  assert.equal(approvedRow.rejection_reason, null)

  for (const body of [{ status: 'rejected' }, { status: 'rejected', rejectionReason: '   ' }]) {
    const res = await review(admin.token, docs.cnic_back.id, body)
    assert.equal(res.status, 400)
    assert.match(res.body.message, /reason/i)
  }
  assert.equal((await docRow(docs.cnic_back.id)).status, 'pending', 'nothing changed')

  const rejected = await review(admin.token, docs.cnic_back.id, { status: 'rejected', rejectionReason: 'Photo is blurry' })
  assert.equal(rejected.status, 200)
  const rejectedRow = await docRow(docs.cnic_back.id)
  assert.equal(rejectedRow.status, 'rejected')
  assert.equal(rejectedRow.rejection_reason, 'Photo is blurry')

  assert.equal((await review(admin.token, docs.cnic_back.id, { status: 'maybe' })).status, 400)
  assert.equal((await review(admin.token, 999999999, { status: 'approved' })).status, 404)
  assert.equal((await review(admin.token, 'abc', { status: 'approved' })).status, 404)

  // Documents of an approved mechanic are locked
  const done = await createMechanic({ approved: true })
  const lockedDoc = await addDoc(done, 'cnic_front', 'approved')
  assert.equal((await review(admin.token, lockedDoc.id, { status: 'rejected', rejectionReason: 'ITest' })).status, 409)
})

// 5
test('approve is refused (409) while a required document is missing, rejected or pending', async () => {
  const admin = await createAdmin()
  const mechanic = await createMechanic({ approved: false })
  await addDoc(mechanic, 'cnic_front', 'approved')

  const missing = await approve(admin.token, mechanic.mechanicId)
  assert.equal(missing.status, 409)
  assert.match(missing.body.message, /cnic_back/)
  assert.match(missing.body.message, /character_certificate/)

  const back = await addDoc(mechanic, 'cnic_back', 'rejected', 'Blurry')
  await addDoc(mechanic, 'character_certificate', 'approved')
  const rejectedDoc = await approve(admin.token, mechanic.mechanicId)
  assert.equal(rejectedDoc.status, 409)
  assert.match(rejectedDoc.body.message, /cnic_back/)

  await db.query(`UPDATE mechanic_documents SET status = 'pending', rejection_reason = NULL WHERE id = $1`, [back.id])
  const pendingDoc = await approve(admin.token, mechanic.mechanicId)
  assert.equal(pendingDoc.status, 409)
  assert.match(pendingDoc.body.message, /cnic_back/)

  const row = await mechanicRow(mechanic)
  assert.equal(row.verification_status, 'pending')
  assert.equal(row.verified_at, null)
})

// 6
test('approve with all documents approved: approved for real (jobs + On Duty); twice → 409', async () => {
  const admin = await createAdmin()
  const mechanic = await createMechanic({ approved: false, available: false })
  await addDocs(mechanic, PK, 'approved')
  assert.equal((await srv.api('GET', '/api/mechanics/jobs/open', mechanic.token)).status, 403)

  const res = await approve(admin.token, mechanic.mechanicId)
  assert.equal(res.status, 200)
  const row = await mechanicRow(mechanic)
  assert.equal(row.verification_status, 'approved')
  assert.ok(row.verified_at)
  assert.equal(row.rejection_reason, null)

  assert.equal((await srv.api('GET', '/api/mechanics/jobs/open', mechanic.token)).status, 200)
  const onDuty = await srv.api('PATCH', '/api/mechanics/me/availability', mechanic.token, { isAvailable: true })
  assert.equal(onDuty.status, 200)

  assert.equal((await approve(admin.token, mechanic.mechanicId)).status, 409)
  assert.equal((await approve(admin.token, 999999999)).status, 404)
})

// 7
test('US mechanic: approved PK documents do not count; the three US documents do', async () => {
  const admin = await createAdmin()
  const us = await createMechanic({ approved: false, country: 'US' })
  await addDocs(us, PK, 'approved')
  const refused = await approve(admin.token, us.mechanicId)
  assert.equal(refused.status, 409)
  for (const t of US) assert.match(refused.body.message, new RegExp(t))

  await addDocs(us, US, 'approved')
  assert.equal((await approve(admin.token, us.mechanicId)).status, 200)
  assert.equal((await mechanicRow(us)).verification_status, 'approved')
})

// 8
test('reject mechanic: reason required (max 200); rejected, off duty, no jobs; documents untouched', async () => {
  const admin = await createAdmin()
  const mechanic = await createMechanic({ approved: false, available: true })
  const doc = await addDoc(mechanic, 'cnic_front', 'pending')

  for (const body of [{}, { reason: '  ' }, { reason: 'x'.repeat(201) }, { reason: 42 }]) {
    const res = await reject(admin.token, mechanic.mechanicId, body)
    assert.equal(res.status, 400, `refused: ${JSON.stringify(body).slice(0, 40)}`)
  }
  assert.equal((await mechanicRow(mechanic)).verification_status, 'pending')

  const res = await reject(admin.token, mechanic.mechanicId, { reason: 'Documents do not match the name' })
  assert.equal(res.status, 200)
  const row = await mechanicRow(mechanic)
  assert.equal(row.verification_status, 'rejected')
  assert.equal(row.rejection_reason, 'Documents do not match the name')
  assert.equal(row.is_available, false)
  assert.equal((await srv.api('GET', '/api/mechanics/jobs/open', mechanic.token)).status, 403)
  assert.equal((await docRow(doc.id)).status, 'pending', 'rejecting the mechanic does not reject documents')

  assert.equal((await reject(admin.token, mechanic.mechanicId, { reason: 'Again' })).status, 409, 'only from pending')
  const approved = await createMechanic({ approved: true })
  assert.equal((await reject(admin.token, approved.mechanicId, { reason: 'ITest' })).status, 409, 'no revoking (out of scope)')
})

// 9
test('re-upload after rejection: document back to pending, mechanic back to pending', async () => {
  const admin = await createAdmin()
  const mechanic = await createMechanic({ approved: false })
  const upload = () =>
    srv.apiUpload('PUT', '/api/mechanics/me/documents/cnic_front', mechanic.token, [
      { buffer: smallPng, name: 'cnic.png', type: 'image/png', field: 'file' },
    ])
  assert.equal((await upload()).status, 201)
  const [{ id: docId }] = (await db.query(
    `SELECT id FROM mechanic_documents WHERE mechanic_id = $1 AND doc_type = 'cnic_front'`, [mechanic.mechanicId]
  )).rows

  assert.equal((await review(admin.token, docId, { status: 'rejected', rejectionReason: 'Cut off' })).status, 200)
  assert.equal((await reject(admin.token, mechanic.mechanicId, { reason: 'Please upload a clear CNIC' })).status, 200)

  assert.equal((await upload()).status, 200) // replaced
  const doc = await docRow(docId)
  assert.deepEqual([doc.status, doc.rejection_reason, doc.reviewed_by, doc.reviewed_at], ['pending', null, null, null])
  const row = await mechanicRow(mechanic)
  assert.equal(row.verification_status, 'pending')
  assert.equal(row.rejection_reason, null)
})

// 10
test('audit log: document views and every decision; nothing for refused attempts', async () => {
  const admin = await createAdmin()
  const mechanic = await createMechanic({ approved: false })
  const docs = await addDocs(mechanic, PK, 'pending')

  assert.equal((await approve(admin.token, mechanic.mechanicId)).status, 409) // refused → no row
  assert.equal((await review(admin.token, docs.cnic_back.id, { status: 'rejected' })).status, 400) // refused → no row
  assert.deepEqual(await auditRows(mechanic), [])

  assert.equal((await viewDocs(admin.token, mechanic.mechanicId)).status, 200)
  assert.equal((await review(admin.token, docs.cnic_front.id, { status: 'approved' })).status, 200)
  assert.equal((await review(admin.token, docs.cnic_back.id, { status: 'rejected', rejectionReason: 'Blurry' })).status, 200)
  await review(admin.token, docs.cnic_back.id, { status: 'approved' })
  await review(admin.token, docs.character_certificate.id, { status: 'approved' })
  assert.equal((await approve(admin.token, mechanic.mechanicId)).status, 200)

  const rows = await auditRows(mechanic)
  assert.deepEqual(rows.map((r) => r.action), [
    'documents_viewed', 'document_approved', 'document_rejected', 'document_approved', 'document_approved', 'mechanic_approved',
  ])
  for (const r of rows) {
    assert.equal(r.admin_user_id, admin.id)
    assert.equal(r.mechanic_id, mechanic.mechanicId)
  }
  const [view, front, back] = rows
  assert.equal(view.document_id, null)
  assert.equal(front.document_id, docs.cnic_front.id)
  assert.equal(front.doc_type, 'cnic_front')
  assert.equal(front.document_uploaded_at.toISOString(), docs.cnic_front.uploaded_at.toISOString(), 'which file version')
  assert.equal(front.reason, null)
  assert.equal(back.reason, 'Blurry')
  assert.equal(rows.at(-1).document_id, null)

  const other = await createMechanic({ approved: false })
  assert.equal((await reject(admin.token, other.mechanicId, { reason: 'Wrong person' })).status, 200)
  assert.deepEqual(
    (await auditRows(other)).map((r) => [r.action, r.reason, r.admin_user_id]),
    [['mechanic_rejected', 'Wrong person', admin.id]]
  )
})

// 11
test('live: the mechanic hears document:reviewed and mechanic:verification; nobody else; nothing on refusals', async () => {
  const admin = await createAdmin()
  const mechanic = await createMechanic({ approved: false })
  const bystander = await createCustomer()
  const docs = await addDocs(mechanic, PK, 'pending')

  const m = await listenAs(srv.url, mechanic)
  const b = await listenAs(srv.url, bystander)
  try {
    assert.equal((await approve(admin.token, mechanic.mechanicId)).status, 409)
    await settle()
    assert.deepEqual(withoutChat(m.events), [], 'nothing on a refused approve')

    assert.equal((await review(admin.token, docs.cnic_front.id, { status: 'approved' })).status, 200)
    await settle()
    assert.deepEqual(withoutChat(m.events), [{ event: 'document:reviewed', data: { type: 'cnic_front', status: 'approved' } }])

    for (const t of ['cnic_back', 'character_certificate']) await review(admin.token, docs[t].id, { status: 'approved' })
    m.events.length = 0
    assert.equal((await approve(admin.token, mechanic.mechanicId)).status, 200)
    await settle()
    assert.deepEqual(withoutChat(m.events), [{ event: 'mechanic:verification', data: { status: 'approved' } }])

    assert.deepEqual(withoutChat(b.events), [], 'other users hear nothing')
  } finally {
    m.socket.close()
    b.socket.close()
  }
})

// 12
test('a decision on a replaced file is refused (409): the admin must look at the new version', async () => {
  const admin = await createAdmin()
  const mechanic = await createMechanic({ approved: false })
  const doc = await addDoc(mechanic, 'cnic_front', 'pending')
  const seen = (await detail(admin.token, mechanic.mechanicId)).body.documents[0].uploaded_at

  // The mechanic replaces the file while the admin is looking at the old one
  await db.query(`UPDATE mechanic_documents SET uploaded_at = NOW() + INTERVAL '1 second' WHERE id = $1`, [doc.id])

  const stale = await review(admin.token, doc.id, { status: 'approved', uploadedAt: seen })
  assert.equal(stale.status, 409)
  assert.match(stale.body.message, /replaced/i)
  assert.equal((await docRow(doc.id)).status, 'pending')
  assert.deepEqual(await auditRows(mechanic), [])

  const current = (await detail(admin.token, mechanic.mechanicId)).body.documents[0].uploaded_at
  assert.equal((await review(admin.token, doc.id, { status: 'approved', uploadedAt: current })).status, 200)
  assert.equal((await review(admin.token, doc.id, { status: 'approved', uploadedAt: 'yesterday' })).status, 400)
})
