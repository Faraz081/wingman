import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import db from '../db.js'
import { startTestServer, listenAs, settle,withoutChat  } from './helpers/server.js'
import {
  createCustomer, createMechanic, createRequest, createOffer, cleanupTestData,
} from './helpers/fixtures.js'

let srv
const openSockets = []

async function listen(user) {
  const l = await listenAs(srv.url, user)
  openSockets.push(l.socket)
  return l
}

const requestRow = async (id) =>
  (await db.query('SELECT status, mechanic_id, quoted_price FROM service_requests WHERE id = $1', [id])).rows[0]

const offerStatuses = async (requestId) =>
  (await db.query('SELECT status FROM request_offers WHERE request_id = $1 ORDER BY id', [requestId]))
    .rows.map((r) => r.status)

before(async () => {
  await cleanupTestData() // leftovers from a crashed earlier run
  srv = await startTestServer()
})

after(async () => {
  openSockets.forEach((s) => s.close())
  await cleanupTestData()
  await srv.stop()
  await db.pool.end()
})

test('accept: winner gets offer:accepted, loser offer:rejected, other customer offer:withdrawn', async () => {
  const customer = await createCustomer()
  const otherCustomer = await createCustomer()
  const winner = await createMechanic()
  const loser = await createMechanic()
  const request = await createRequest(customer)
  const otherRequest = await createRequest(otherCustomer)
  const winningOffer = await createOffer(request, winner, 2000)
  await createOffer(request, loser, 2500)
  await createOffer(otherRequest, winner, 1800) // must be auto-withdrawn

  const w = await listen(winner)
  const l = await listen(loser)
  const oc = await listen(otherCustomer)
  const c = await listen(customer)

  const res = await srv.api('POST', `/api/requests/${request.code}/offers/${winningOffer.id}/accept`, customer.token)
  assert.equal(res.status, 200)
  await settle()

    // Exactly these events: no missing, no extra, no duplicates (chat events checked in chat.test.js)
  assert.deepEqual(withoutChat(w.events), [{ event: 'offer:accepted', data: { code: request.code } }])
  assert.deepEqual(withoutChat(l.events), [{ event: 'offer:rejected', data: { code: request.code } }])
  assert.deepEqual(withoutChat(oc.events), [{ event: 'offer:withdrawn', data: { code: otherRequest.code } }])
    // The customer is told their own request changed (added for their screens to refresh)
  assert.deepEqual(withoutChat(c.events), [
    { event: 'request:updated', data: { code: request.code, status: 'accepted' } },
  ])
  const row = await requestRow(request.id)
  assert.equal(row.status, 'accepted')
  assert.equal(String(row.mechanic_id), String(winner.mechanicId))
  assert.equal(Number(row.quoted_price), 2000)
})

test("accept: another customer can't accept my offer (404, no events, nothing changed)", async () => {
  const owner = await createCustomer()
  const intruder = await createCustomer()
  const mechanic = await createMechanic()
  const request = await createRequest(owner)
  const offer = await createOffer(request, mechanic)
  const m = await listen(mechanic)

  const res = await srv.api('POST', `/api/requests/${request.code}/offers/${offer.id}/accept`, intruder.token)
  assert.equal(res.status, 404)
  await settle()

  assert.deepEqual(m.events, [])
  assert.equal((await requestRow(request.id)).status, 'pending')
})

test('cancel (pending): every mechanic with an offer gets request:cancelled; no offer stays pending', async () => {
  const customer = await createCustomer()
  const m1 = await createMechanic()
  const m2 = await createMechanic()
  const request = await createRequest(customer)
  await createOffer(request, m1)
  await createOffer(request, m2)
  const s1 = await listen(m1)
  const s2 = await listen(m2)

  const res = await srv.api('POST', `/api/requests/${request.code}/cancel`, customer.token, { reason: 'test' })
  assert.equal(res.status, 200)
  await settle()

  assert.deepEqual(s1.events, [{ event: 'request:cancelled', data: { code: request.code } }])
  assert.deepEqual(s2.events, [{ event: 'request:cancelled', data: { code: request.code } }])
  assert.equal((await requestRow(request.id)).status, 'cancelled')
  assert.deepEqual(await offerStatuses(request.id), ['rejected', 'rejected'])
})

test('cancel (accepted): the assigned mechanic gets request:cancelled', async () => {
  const customer = await createCustomer()
  const mechanic = await createMechanic()
  const request = await createRequest(customer)
  const offer = await createOffer(request, mechanic)
  const accepted = await srv.api('POST', `/api/requests/${request.code}/offers/${offer.id}/accept`, customer.token)
  assert.equal(accepted.status, 200)

  const m = await listen(mechanic) // connect AFTER accept → only the cancel event is recorded

  const res = await srv.api('POST', `/api/requests/${request.code}/cancel`, customer.token)
  assert.equal(res.status, 200)
  await settle()

  assert.deepEqual(m.events, [{ event: 'request:cancelled', data: { code: request.code } }])
})

test('cancel twice (duplicate request): second call is 400 and sends no second event', async () => {
  const customer = await createCustomer()
  const mechanic = await createMechanic()
  const request = await createRequest(customer)
  await createOffer(request, mechanic)
  const m = await listen(mechanic)

  const first = await srv.api('POST', `/api/requests/${request.code}/cancel`, customer.token)
  const second = await srv.api('POST', `/api/requests/${request.code}/cancel`, customer.token)
  assert.equal(first.status, 200)
  assert.equal(second.status, 400)
  await settle()

  assert.equal(m.events.length, 1)
})

test('reject: only that mechanic gets offer:rejected', async () => {
  const customer = await createCustomer()
  const rejected = await createMechanic()
  const bystander = await createMechanic()
  const request = await createRequest(customer)
  const offer = await createOffer(request, rejected)
  await createOffer(request, bystander)
  const r = await listen(rejected)
  const b = await listen(bystander)

  const res = await srv.api('POST', `/api/requests/${request.code}/offers/${offer.id}/reject`, customer.token)
  assert.equal(res.status, 200)
  await settle()

  assert.deepEqual(r.events, [{ event: 'offer:rejected', data: { code: request.code } }])
  assert.deepEqual(b.events, [])
})