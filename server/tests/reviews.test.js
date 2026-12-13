import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import db from '../db.js'
import { startTestServer, listenAs, settle } from './helpers/server.js'
import {
  createCustomer, createMechanic, createRequest, createCompletedJob, cleanupTestData,
} from './helpers/fixtures.js'

let srv
const openSockets = []

before(async () => {
  await cleanupTestData()
  srv = await startTestServer()
})

after(async () => {
  openSockets.forEach((s) => s.close())
  await cleanupTestData()
  await srv.stop()
  await db.pool.end()
})

const rate = (customer, code, body) =>
  srv.api('POST', `/api/requests/${code}/review`, customer.token, body)

async function mechanicRating(mechanic) {
  const r = await db.query(
    'SELECT rating::float8 AS rating, rating_count FROM mechanics WHERE id = $1',
    [mechanic.mechanicId]
  )
  return { rating: r.rows[0].rating, count: r.rows[0].rating_count }
}

test('rating a completed job: saved, average updated, mechanic notified, visible to both', async () => {
  const customer = await createCustomer()
  const mechanic = await createMechanic()
  const job = await createCompletedJob(customer, mechanic)

  // Before rating: the customer is allowed to rate
  const before = await srv.api('GET', `/api/requests/${job.code}`, customer.token)
  assert.equal(before.body.request.can_review, true)
  assert.equal(before.body.request.review, null)

  const m = await listenAs(srv.url, mechanic)
  openSockets.push(m.socket)

  const res = await rate(customer, job.code, { rating: 5, comment: '  Fast and friendly  ' })
  assert.equal(res.status, 201)
  assert.equal(res.body.review.rating, 5)
  assert.equal(res.body.review.comment, 'Fast and friendly') // trimmed
  await settle()

  assert.deepEqual(m.events, [{ event: 'review:new', data: { code: job.code } }])
  assert.deepEqual(await mechanicRating(mechanic), { rating: 5, count: 1 })

  // Customer sees it on the request; can't rate again
  const after = await srv.api('GET', `/api/requests/${job.code}`, customer.token)
  assert.equal(after.body.request.review.rating, 5)
  assert.equal(after.body.request.can_review, false)

  // Mechanic sees it in their job history
  const history = await srv.api('GET', '/api/mechanics/jobs/history', mechanic.token)
  const item = history.body.jobs.find((j) => j.request_code === job.code)
  assert.equal(item.review.rating, 5)
})

test('the same job cannot be rated twice (409); the average stays the same', async () => {
  const customer = await createCustomer()
  const mechanic = await createMechanic()
  const job = await createCompletedJob(customer, mechanic)

  assert.equal((await rate(customer, job.code, { rating: 4 })).status, 201)
  assert.equal((await rate(customer, job.code, { rating: 1 })).status, 409)
  assert.deepEqual(await mechanicRating(mechanic), { rating: 4, count: 1 })
})

test('a job that is not completed cannot be rated (400)', async () => {
  const customer = await createCustomer()
  const pending = await createRequest(customer)
  assert.equal((await rate(customer, pending.code, { rating: 5 })).status, 400)
})

test("a customer cannot rate someone else's job (404)", async () => {
  const owner = await createCustomer()
  const stranger = await createCustomer()
  const mechanic = await createMechanic()
  const job = await createCompletedJob(owner, mechanic)
  assert.equal((await rate(stranger, job.code, { rating: 1 })).status, 404)
  assert.deepEqual(await mechanicRating(mechanic), { rating: (await mechanicRating(mechanic)).rating, count: 0 })
})

test('mechanics cannot use the customer review endpoint (403)', async () => {
  const customer = await createCustomer()
  const mechanic = await createMechanic()
  const job = await createCompletedJob(customer, mechanic)
  assert.equal((await rate(mechanic, job.code, { rating: 5 })).status, 403)
})

test('invalid ratings and comments are rejected (400)', async () => {
  const customer = await createCustomer()
  const mechanic = await createMechanic()
  const job = await createCompletedJob(customer, mechanic)

  for (const bad of [0, 6, 3.5, '5', null, undefined]) {
    const res = await rate(customer, job.code, { rating: bad })
    assert.equal(res.status, 400, `rating ${JSON.stringify(bad)} should be rejected`)
  }
  assert.equal((await rate(customer, job.code, { rating: 5, comment: 'x'.repeat(501) })).status, 400)
  assert.equal((await rate(customer, job.code, { rating: 5, comment: 123 })).status, 400)

  // Nothing was saved by the bad attempts
  assert.equal((await mechanicRating(mechanic)).count, 0)
})

test('a job completed more than 7 days ago cannot be rated (400)', async () => {
  const customer = await createCustomer()
  const mechanic = await createMechanic()
  const job = await createCompletedJob(customer, mechanic, { daysAgo: 8 })

  const got = await srv.api('GET', `/api/requests/${job.code}`, customer.token)
  assert.equal(got.body.request.can_review, false)
  assert.equal((await rate(customer, job.code, { rating: 5 })).status, 400)
})

test('two customers rating the same mechanic at the same moment: count and average are both correct', async () => {
  const mechanic = await createMechanic()
  const c1 = await createCustomer()
  const c2 = await createCustomer()
  const job1 = await createCompletedJob(c1, mechanic)
  const job2 = await createCompletedJob(c2, mechanic)

  // Sent together, not one after the other
  const [r1, r2] = await Promise.all([
    rate(c1, job1.code, { rating: 5 }),
    rate(c2, job2.code, { rating: 3 }),
  ])
  assert.equal(r1.status, 201)
  assert.equal(r2.status, 201)
  assert.deepEqual(await mechanicRating(mechanic), { rating: 4, count: 2 })
})