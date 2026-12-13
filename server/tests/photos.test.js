import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import db from '../db.js'
import { isStorageConfigured } from '../storage.js'
import { MAX_UPLOAD_BYTES, UPLOADS_PER_MINUTE } from '../config/uploads.js'
import { startTestServer } from './helpers/server.js'
import {
  createCustomer, createMechanic, createRequest, createCompletedJob, cleanupTestData,
} from './helpers/fixtures.js'

let srv
let images

before(async () => {
  assert.ok(isStorageConfigured(), 'server/.env.test needs the STORAGE_* variables (test storage)')
  await cleanupTestData()
  srv = await startTestServer()
  images = await makeImages()
})

after(async () => {
  await cleanupTestData()
  await srv.stop()
  await db.pool.end()
})

// ── Test images, made in memory ──
const solid = (width, height, background) =>
  sharp({ create: { width, height, channels: 3, background } })

async function makeImages() {
  return {
    widePng: await solid(2400, 1200, '#0284C7').png().toBuffer(), // must shrink to 1600 wide
    // Like a phone photo: camera info in EXIF + "rotate 90°" orientation flag
    phoneJpeg: await solid(800, 400, '#38BDF8')
      .jpeg()
      .withMetadata({ orientation: 6 })
      .withExif({ IFD0: { Make: 'ITestCam', Model: 'ITest Phone 9' } })
      .toBuffer(),
    smallWebp: await solid(300, 200, '#0284C7').webp().toBuffer(),
    gif: await solid(50, 50, '#38BDF8').gif().toBuffer(), // a real image, but not allowed
  }
}

const file = (buffer, name = 'photo.jpg', type = 'image/jpeg') => ({ buffer, name, type })
const webps = (n) => Array.from({ length: n }, (_, i) => file(images.smallWebp, `p${i}.webp`, 'image/webp'))

const upload = (user, code, files) => srv.apiUpload('POST', `/api/requests/${code}/photos`, user.token, files)
const list = (user, code) => srv.api('GET', `/api/requests/${code}/photos`, user.token)
const remove = (user, code, id) => srv.api('DELETE', `/api/requests/${code}/photos/${id}`, user.token)
const mechanicList = (mechanic, code) => srv.api('GET', `/api/mechanics/jobs/${code}/photos`, mechanic.token)

async function download(url) {
  const res = await fetch(url)
  return { status: res.status, buffer: Buffer.from(await res.arrayBuffer()) }
}

// Puts a mechanic on the request, as if the customer accepted their offer
async function assign(request, mechanic, status = 'accepted') {
  await db.query(
    `UPDATE service_requests
     SET status = $1, mechanic_id = $2, quoted_price = 1500, accepted_at = NOW(),
         en_route_at = CASE WHEN $3 THEN NOW() END
     WHERE id = $4`,
    [status, mechanic.mechanicId, status === 'en_route', request.id]
  )
}

// 1
test('customer uploads 2 photos: clean JPEGs (resized, rotated, no EXIF), listed with urls', async () => {
  // The phone image really carries EXIF + orientation, otherwise this test proves nothing
  const input = await sharp(images.phoneJpeg).metadata()
  assert.ok(input.exif, 'test image should carry EXIF')
  assert.equal(input.orientation, 6)
  assert.ok(images.phoneJpeg.includes('ITestCam'))

  const customer = await createCustomer()
  const request = await createRequest(customer)

  const res = await upload(customer, request.code, [
    file(images.widePng, 'wide.png', 'image/png'),
    file(images.phoneJpeg, 'phone.jpg'),
  ])
  assert.equal(res.status, 201)
  assert.equal(res.body.photos.length, 2)
  for (const p of res.body.photos) {
    assert.ok(Number.isInteger(p.id))
    assert.match(p.url, /^https?:\/\//)
    assert.equal(p.object_key, undefined) // storage keys stay private
  }

  const listed = await list(customer, request.code)
  assert.equal(listed.status, 200)
  assert.equal(listed.body.photos.length, 2)
  const [wide, phone] = listed.body.photos // oldest first = upload order

  const wideFile = await download(wide.url)
  assert.equal(wideFile.status, 200)
  const wideMeta = await sharp(wideFile.buffer).metadata()
  assert.equal(wideMeta.format, 'jpeg')
  assert.equal(wideMeta.width, 1600)
  assert.equal(wideMeta.height, 800)

  const phoneFile = await download(phone.url)
  assert.equal(phoneFile.status, 200)
  const phoneMeta = await sharp(phoneFile.buffer).metadata()
  assert.equal(phoneMeta.format, 'jpeg')
  assert.equal(phoneMeta.width, 400) // turned upright (orientation applied)
  assert.equal(phoneMeta.height, 800)
  assert.equal(phoneMeta.exif, undefined) // no EXIF block at all
  assert.equal(phoneMeta.orientation, undefined)
  assert.ok(!phoneFile.buffer.includes('ITestCam'), 'camera info must be gone')

  // Keys are random, never from the file name
  const rows = await db.query('SELECT object_key, content_type FROM request_photos WHERE request_id = $1', [request.id])
  assert.equal(rows.rows.length, 2)
  for (const row of rows.rows) {
    assert.match(row.object_key, new RegExp(`^requests/${request.id}/[0-9a-f-]{36}\\.jpg$`))
    assert.equal(row.content_type, 'image/jpeg')
  }
})

// 2
test('max 3 photos per request: "3 then 1", "2 then 2" and "4 at once" are refused (400)', async () => {
  const c1 = await createCustomer()
  const r1 = await createRequest(c1)
  assert.equal((await upload(c1, r1.code, webps(3))).status, 201)
  assert.equal((await upload(c1, r1.code, webps(1))).status, 400)
  assert.equal((await list(c1, r1.code)).body.photos.length, 3)

  const c2 = await createCustomer()
  const r2 = await createRequest(c2)
  assert.equal((await upload(c2, r2.code, webps(2))).status, 201)
  assert.equal((await upload(c2, r2.code, webps(2))).status, 400)
  assert.equal((await list(c2, r2.code)).body.photos.length, 2)

  const c3 = await createCustomer()
  const r3 = await createRequest(c3)
  assert.equal((await upload(c3, r3.code, webps(4))).status, 400)
  assert.equal((await list(c3, r3.code)).body.photos.length, 0) // nothing half-saved
})

// 3
test('fake or wrong files are refused (400): text renamed .jpg, GIF, over 5 MB', async () => {
  const customer = await createCustomer()
  const request = await createRequest(customer)

  const text = await upload(customer, request.code, [file(Buffer.from('not really a photo'), 'car.jpg')])
  assert.equal(text.status, 400)
  assert.match(text.body.message, /JPG, PNG or WEBP/)

  const gif = await upload(customer, request.code, [file(images.gif, 'car.gif', 'image/gif')])
  assert.equal(gif.status, 400)

  const big = await upload(customer, request.code, [file(Buffer.alloc(MAX_UPLOAD_BYTES + 1), 'big.jpg')])
  assert.equal(big.status, 400)
  assert.match(big.body.message, /5 MB/)

  assert.equal((await list(customer, request.code)).body.photos.length, 0)
})

// 4
test("another customer can't upload to or list someone else's request (404)", async () => {
  const owner = await createCustomer()
  const stranger = await createCustomer()
  const request = await createRequest(owner)

  const up = await upload(stranger, request.code, webps(1))
  assert.equal(up.status, 404)
  assert.equal(up.body.message, 'Request not found')

  const got = await list(stranger, request.code)
  assert.equal(got.status, 404)
  assert.equal(got.body.message, 'Request not found')
})

// 5
test('mechanics: any approved one while pending, then only the assigned one', async () => {
  const customer = await createCustomer()
  const request = await createRequest(customer)
  assert.equal((await upload(customer, request.code, webps(1))).status, 201)

  const approved = await createMechanic()
  const unapproved = await createMechanic({ approved: false })
  const assigned = await createMechanic()

  const pendingView = await mechanicList(approved, request.code)
  assert.equal(pendingView.status, 200)
  assert.equal(pendingView.body.photos.length, 1)
  assert.match(pendingView.body.photos[0].url, /^https?:\/\//)

  assert.equal((await mechanicList(unapproved, request.code)).status, 403)

  await assign(request, assigned) // customer accepted `assigned`

  const other = await mechanicList(approved, request.code)
  assert.equal(other.status, 404)
  assert.equal(other.body.message, 'Job not found')

  const mine = await mechanicList(assigned, request.code)
  assert.equal(mine.status, 200)
  assert.equal(mine.body.photos.length, 1)
})

// 6
test('customer deletes a photo: gone from the list, old url stops working', async () => {
  const customer = await createCustomer()
  const stranger = await createCustomer()
  const request = await createRequest(customer)
  const res = await upload(customer, request.code, webps(2))
  assert.equal(res.status, 201)
  const [first, second] = res.body.photos
  assert.equal((await download(first.url)).status, 200)

  assert.equal((await remove(stranger, request.code, first.id)).status, 404)

  assert.equal((await remove(customer, request.code, first.id)).status, 200)
  const listed = await list(customer, request.code)
  assert.deepEqual(listed.body.photos.map((p) => p.id), [second.id])

  assert.notEqual((await download(first.url)).status, 200) // the file itself is deleted
  assert.equal((await remove(customer, request.code, first.id)).status, 404) // already gone
  assert.equal((await remove(customer, request.code, 'abc')).status, 404)
})

// 7
test('no uploads to completed or cancelled requests; no deletes once the mechanic is on the way (400)', async () => {
  const customer = await createCustomer()
  const mechanic = await createMechanic()
  const done = await createCompletedJob(customer, mechanic)
  assert.equal((await upload(customer, done.code, webps(1))).status, 400)

  const cancelled = await createRequest(customer)
  assert.equal((await srv.api('POST', `/api/requests/${cancelled.code}/cancel`, customer.token, {})).status, 200)
  assert.equal((await upload(customer, cancelled.code, webps(1))).status, 400)

  const c2 = await createCustomer()
  const m2 = await createMechanic()
  const onTheWay = await createRequest(c2)
  const up = await upload(c2, onTheWay.code, webps(1))
  assert.equal(up.status, 201)
  await assign(onTheWay, m2, 'en_route')
  assert.equal((await remove(c2, onTheWay.code, up.body.photos[0].id)).status, 400)
})

// 8
test('storage not configured → 503 on all photo endpoints', async () => {
  const customer = await createCustomer()
  const mechanic = await createMechanic()
  const request = await createRequest(customer)
  const saved = process.env.STORAGE_PHOTOS_BUCKET
  delete process.env.STORAGE_PHOTOS_BUCKET
  try {
    const up = await upload(customer, request.code, webps(1))
    assert.equal(up.status, 503)
    assert.equal(up.body.message, 'File uploads are not available right now')
    assert.equal((await list(customer, request.code)).status, 503)
    assert.equal((await mechanicList(mechanic, request.code)).status, 503)
  } finally {
    process.env.STORAGE_PHOTOS_BUCKET = saved
  }
})

// 9
test(`upload rate limit: upload number ${UPLOADS_PER_MINUTE + 1} within a minute → 429`, async () => {
  const customer = await createCustomer()
  const request = await createRequest(customer)
  await srv.api('POST', `/api/requests/${request.code}/cancel`, customer.token, {}) // cheap: refused before processing
  for (let i = 0; i < UPLOADS_PER_MINUTE; i++) {
    assert.equal((await upload(customer, request.code, webps(1))).status, 400)
  }
  assert.equal((await upload(customer, request.code, webps(1))).status, 429)
})
