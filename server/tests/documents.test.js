import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import db from '../db.js'
import { isDocumentStorageConfigured, documentsBucket, getSignedReadUrl } from '../storage.js'
import { MAX_UPLOAD_BYTES, UPLOADS_PER_MINUTE } from '../config/uploads.js'
import { startTestServer } from './helpers/server.js'
import {
  createCustomer, createMechanic, createAdmin, tokenFor, cleanupTestData,
} from './helpers/fixtures.js'

let srv
let files

before(async () => {
  assert.ok(isDocumentStorageConfigured(), 'server/.env.test needs STORAGE_DOCUMENTS_BUCKET (test storage)')
  await cleanupTestData()
  srv = await startTestServer()
  files = await makeFiles()
})

after(async () => {
  await cleanupTestData()
  await srv.stop()
  await db.pool.end()
})

// ── Test files, made in memory ──
const solid = (width, height, background) =>
  sharp({ create: { width, height, channels: 3, background } })

// A tiny but real PDF (header, catalog, one empty page, trailer)
const PDF = Buffer.from(
  '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n' +
  '2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n' +
  '3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\n' +
  'trailer<</Root 1 0 R>>\n%%EOF\n',
  'latin1'
)

async function makeFiles() {
  return {
    // Like a phone photo of a CNIC: wider than 2000 px, camera info in EXIF
    cnicJpeg: await solid(2600, 1300, '#0284C7')
      .jpeg()
      .withExif({ IFD0: { Make: 'ITestCam', Model: 'ITest Phone 9' } })
      .toBuffer(),
    smallPng: await solid(300, 200, '#38BDF8').png().toBuffer(),
    gif: await solid(50, 50, '#38BDF8').gif().toBuffer(),
    pdf: PDF,
  }
}

const file = (buffer, name, type) => ({ buffer, name, type, field: 'file' })
const png = () => file(files.smallPng, 'doc.png', 'image/png')

const put = (user, type, f) => srv.apiUpload('PUT', `/api/mechanics/me/documents/${type}`, user.token, [f])
const mine = (user) => srv.api('GET', '/api/mechanics/me/documents', user.token)
const adminList = (token, mechanicId) => srv.api('GET', `/api/admin/mechanics/${mechanicId}/documents`, token)

async function download(url) {
  const res = await fetch(url)
  return { status: res.status, buffer: Buffer.from(await res.arrayBuffer()) }
}

const docRow = async (mechanic, type) =>
  (await db.query(
    'SELECT object_key, content_type FROM mechanic_documents WHERE mechanic_id = $1 AND doc_type = $2',
    [mechanic.mechanicId, type]
  )).rows

// Mechanics never get links or storage keys — not anywhere in the reply
function assertNoLinks(body) {
  const text = JSON.stringify(body)
  assert.ok(!/https?:\/\//.test(text), 'reply must not contain a url')
  assert.ok(!text.includes('object_key') && !text.includes('documents/'), 'reply must not contain a storage key')
}

// 1
test('pending mechanic uploads cnic_front (JPEG with EXIF): listed without links; stored clean', async () => {
  assert.ok((await sharp(files.cnicJpeg).metadata()).exif, 'test image should carry EXIF')
  const mechanic = await createMechanic({ approved: false })
  const admin = await createAdmin()

  const res = await put(mechanic, 'cnic_front', file(files.cnicJpeg, 'cnic.jpg', 'image/jpeg'))
  assert.equal(res.status, 201)
  assert.equal(res.body.document.doc_type, 'cnic_front')
  assert.equal(res.body.document.status, 'pending')
  assertNoLinks(res.body)

  const listed = await mine(mechanic)
  assert.equal(listed.status, 200)
  assert.deepEqual(listed.body.documents.map((d) => [d.doc_type, d.status]), [['cnic_front', 'pending']])
  assertNoLinks(listed.body)

  const [row] = await docRow(mechanic, 'cnic_front')
  assert.match(row.object_key, new RegExp(`^documents/${mechanic.mechanicId}/[0-9a-f-]{36}\\.jpg$`))
  assert.equal(row.content_type, 'image/jpeg')

  const forAdmin = await adminList(admin.token, mechanic.mechanicId)
  assert.equal(forAdmin.status, 200)
  const stored = await download(forAdmin.body.documents[0].url)
  assert.equal(stored.status, 200)
  const meta = await sharp(stored.buffer).metadata()
  assert.equal(meta.format, 'jpeg')
  assert.equal(meta.width, 2000) // readable, but not huge
  assert.equal(meta.exif, undefined)
  assert.ok(!stored.buffer.includes('ITestCam'), 'camera info must be gone')
})

// 2
test('character_certificate as a real PDF: stored as-is (application/pdf)', async () => {
  const mechanic = await createMechanic({ approved: false })
  const admin = await createAdmin()

  const res = await put(mechanic, 'character_certificate', file(files.pdf, 'certificate.pdf', 'application/pdf'))
  assert.equal(res.status, 201)

  const [row] = await docRow(mechanic, 'character_certificate')
  assert.equal(row.content_type, 'application/pdf')
  assert.match(row.object_key, /\.pdf$/)

  const forAdmin = await adminList(admin.token, mechanic.mechanicId)
  assert.equal(forAdmin.status, 200)
  const stored = await download(forAdmin.body.documents[0].url)
  assert.equal(stored.status, 200)
  assert.equal(stored.buffer.subarray(0, 5).toString('latin1'), '%PDF-')
  assert.ok(stored.buffer.equals(files.pdf), 'PDF bytes are stored unchanged')
})

// 3
test('refused (400): unknown type, text as .jpg, text as .pdf, GIF, over 5 MB', async () => {
  const mechanic = await createMechanic({ approved: false })
  const text = Buffer.from('not really a document')

  const unknown = await put(mechanic, 'passport', png())
  assert.equal(unknown.status, 400)
  assert.match(unknown.body.message, /document type/i)

  const fakeJpg = await put(mechanic, 'cnic_front', file(text, 'cnic.jpg', 'image/jpeg'))
  assert.equal(fakeJpg.status, 400)
  assert.match(fakeJpg.body.message, /JPG, PNG, WEBP or PDF/)

  assert.equal((await put(mechanic, 'cnic_front', file(text, 'cnic.pdf', 'application/pdf'))).status, 400)
  assert.equal((await put(mechanic, 'cnic_front', file(files.gif, 'cnic.gif', 'image/gif'))).status, 400)

  const big = await put(mechanic, 'cnic_front', file(Buffer.alloc(MAX_UPLOAD_BYTES + 1), 'big.pdf', 'application/pdf'))
  assert.equal(big.status, 400)
  assert.match(big.body.message, /5 MB/)

  assert.deepEqual((await mine(mechanic)).body.documents, [])
})

// 4
test('uploading cnic_back again replaces it: one row, new key, old file deleted', async () => {
  const mechanic = await createMechanic({ approved: false })

  assert.equal((await put(mechanic, 'cnic_back', png())).status, 201)
  const [first] = await docRow(mechanic, 'cnic_back')

  assert.equal((await put(mechanic, 'cnic_back', file(files.pdf, 'back.pdf', 'application/pdf'))).status, 200)
  const rows = await docRow(mechanic, 'cnic_back')
  assert.equal(rows.length, 1)
  assert.notEqual(rows[0].object_key, first.object_key)
  assert.equal(rows[0].content_type, 'application/pdf')

  const oldFile = await download(await getSignedReadUrl(documentsBucket(), first.object_key, 60))
  assert.notEqual(oldFile.status, 200, 'old object must be deleted')
  const newFile = await download(await getSignedReadUrl(documentsBucket(), rows[0].object_key, 60))
  assert.equal(newFile.status, 200)
})

// 5
test('complete is false until all three types are uploaded', async () => {
  const mechanic = await createMechanic({ approved: false })
  assert.equal((await mine(mechanic)).body.complete, false)

  for (const [i, type] of ['cnic_front', 'cnic_back', 'character_certificate'].entries()) {
    assert.equal((await put(mechanic, type, png())).status, 201)
    const listed = await mine(mechanic)
    assert.equal(listed.body.documents.length, i + 1)
    assert.equal(listed.body.complete, i === 2)
  }
})

// 6
test('approved mechanics cannot upload or replace (409); rejected ones can re-upload', async () => {
  const approved = await createMechanic({ approved: true })
  const res = await put(approved, 'cnic_front', png())
  assert.equal(res.status, 409)
  assert.equal(res.body.message, 'Your documents are locked after approval. Please contact support.')

  // Uploaded while pending, then approved (manual SQL step today) → replacing is refused
  const later = await createMechanic({ approved: false })
  assert.equal((await put(later, 'cnic_front', png())).status, 201)
  const [before] = await docRow(later, 'cnic_front')
  await db.query(`UPDATE mechanics SET verification_status = 'approved', verified_at = NOW() WHERE id = $1`, [later.mechanicId])
  assert.equal((await put(later, 'cnic_front', file(files.pdf, 'new.pdf', 'application/pdf'))).status, 409)
  const [after] = await docRow(later, 'cnic_front')
  assert.equal(after.object_key, before.object_key, 'nothing changed')

  const rejected = await createMechanic({ approved: false })
  await db.query(`UPDATE mechanics SET verification_status = 'rejected' WHERE id = $1`, [rejected.mechanicId])
  assert.equal((await put(rejected, 'cnic_front', png())).status, 201)
})

// 7
test('access: own documents only for mechanics; full view only for real admins', async () => {
  const customer = await createCustomer()
  const a = await createMechanic({ approved: false })
  const b = await createMechanic({ approved: false })
  const admin = await createAdmin()

  // Customers can't use the mechanic endpoints
  assert.equal((await put(customer, 'cnic_front', png())).status, 403)
  assert.equal((await mine(customer)).status, 403)

  // Each mechanic sees only their own
  assert.equal((await put(a, 'cnic_front', png())).status, 201)
  assert.equal((await put(b, 'character_certificate', png())).status, 201)
  assert.deepEqual((await mine(a)).body.documents.map((d) => d.doc_type), ['cnic_front'])
  assert.deepEqual((await mine(b)).body.documents.map((d) => d.doc_type), ['character_certificate'])

  // Admin sees all three with working links
  assert.equal((await put(a, 'cnic_back', png())).status, 201)
  assert.equal((await put(a, 'character_certificate', file(files.pdf, 'c.pdf', 'application/pdf'))).status, 201)
  const full = await adminList(admin.token, a.mechanicId)
  assert.equal(full.status, 200)
  assert.deepEqual(full.body.documents.map((d) => d.doc_type).sort(), ['character_certificate', 'cnic_back', 'cnic_front'])
  for (const d of full.body.documents) {
    assert.equal((await download(d.url)).status, 200)
    assert.equal(d.object_key, undefined)
  }

  // Not admins → 403 (also a valid token that only CLAIMS admin)
  assert.equal((await adminList(customer.token, a.mechanicId)).status, 403)
  assert.equal((await adminList(a.token, a.mechanicId)).status, 403)
  const fakeAdmin = tokenFor({ ...customer, role: 'admin' }) // DB still says customer
  assert.equal((await adminList(fakeAdmin, a.mechanicId)).status, 403)

  // Unknown mechanic
  const unknown = await adminList(admin.token, 999999999)
  assert.equal(unknown.status, 404)
  assert.equal(unknown.body.message, 'Mechanic not found')
  assert.equal((await adminList(admin.token, 'abc')).status, 404)
})

// 8
test('documents bucket not configured → 503 on upload and admin view', async () => {
  const mechanic = await createMechanic({ approved: false })
  const admin = await createAdmin()
  const saved = process.env.STORAGE_DOCUMENTS_BUCKET
  delete process.env.STORAGE_DOCUMENTS_BUCKET
  try {
    const up = await put(mechanic, 'cnic_front', png())
    assert.equal(up.status, 503)
    assert.equal(up.body.message, 'File uploads are not available right now')
    assert.equal((await adminList(admin.token, mechanic.mechanicId)).status, 503)
    assert.equal((await mine(mechanic)).status, 200) // own list needs no storage
  } finally {
    process.env.STORAGE_DOCUMENTS_BUCKET = saved
  }
})

// 9
test(`document upload rate limit: upload number ${UPLOADS_PER_MINUTE + 1} within a minute → 429`, async () => {
  const mechanic = await createMechanic({ approved: false })
  for (let i = 0; i < UPLOADS_PER_MINUTE; i++) {
    assert.equal((await put(mechanic, 'passport', png())).status, 400) // cheap: refused before processing
  }
  assert.equal((await put(mechanic, 'passport', png())).status, 429)
})
