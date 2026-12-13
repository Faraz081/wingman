import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import db from '../db.js'
import { startTestServer, listenAs, settle, withoutChat } from './helpers/server.js'
import {
  createCustomer, createMechanic, createRequest, createOffer,
  setLocation, giveActiveJob, cleanupTestData,
} from './helpers/fixtures.js'

// Test locations from the project notes
const GULBERG = { lat: 31.5104, lng: 74.3436 }
const KARACHI = { lat: 24.8607, lng: 67.0011 }

// Model Town, Lahore: about 3.4 km from Gulberg
const newRequestBody = (withGps = true) => ({
  serviceSlug: 'flat_tire',
  locationText: 'Model Town, Lahore',
  ...(withGps ? { latitude: 31.484, longitude: 74.326 } : {}),
  vehicle: { make: 'Honda', model: 'Civic' },
  urgency: 'normal',
})

let srv
const openSockets = []

async function listen(user) {
  const l = await listenAs(srv.url, user)
  openSockets.push(l.socket)
  return l
}

// Request codes in a mechanic's real job queue (GET /api/mechanics/jobs/open)
async function queueCodes(mechanic) {
  const res = await srv.api('GET', '/api/mechanics/jobs/open', mechanic.token)
  assert.equal(res.status, 200)
  return res.body.jobs.map((j) => j.request_code)
}

const newEvent = (code) => [{ event: 'request:new', data: { code } }]
const closedEvent = (code) => [{ event: 'request:closed', data: { code } }]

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

test('request:new reaches exactly the right mechanics, matching their job queue', async () => {
  const customer = await createCustomer()

  const near = await createMechanic({ services: ['flat_tire'] })
  await setLocation(near, GULBERG)
  const far = await createMechanic()
  await setLocation(far, KARACHI)
  const wrongService = await createMechanic({ services: ['towing'] })
  await setLocation(wrongService, GULBERG)
  const stale = await createMechanic() // location 30 min old → treated as "unknown" → sees all
  await setLocation(stale, KARACHI, 30)
  const offline = await createMechanic({ available: false })
  await setLocation(offline, GULBERG)
  const unapproved = await createMechanic({ approved: false })
  await setLocation(unapproved, GULBERG)
  const busy = await createMechanic()
  await setLocation(busy, GULBERG)
  await giveActiveJob(busy)

  const L = {}
  for (const [name, user] of Object.entries({ customer, near, far, wrongService, stale, offline, unapproved, busy })) {
    L[name] = await listen(user)
  }

  const res = await srv.api('POST', '/api/requests', customer.token, newRequestBody())
  assert.equal(res.status, 201)
  const code = res.body.request.request_code
  await settle()

  // Notified
  assert.deepEqual(L.near.events, newEvent(code))
  assert.deepEqual(L.stale.events, newEvent(code))
  // Not notified
  assert.deepEqual(L.far.events, [])
  assert.deepEqual(L.wrongService.events, [])
  assert.deepEqual(L.offline.events, [])
  assert.deepEqual(L.unapproved.events, [])
  assert.deepEqual(L.busy.events, [])
  assert.deepEqual(L.customer.events, [])

  // The key rule: notified ⇔ the job is in their queue
  assert.equal((await queueCodes(near)).includes(code), true)
  assert.equal((await queueCodes(stale)).includes(code), true)
  assert.equal((await queueCodes(far)).includes(code), false)
  assert.equal((await queueCodes(wrongService)).includes(code), false)
})

test('a request without GPS reaches mechanics everywhere (same as the queue)', async () => {
  const customer = await createCustomer()
  const far = await createMechanic()
  await setLocation(far, KARACHI)
  const f = await listen(far)

  const res = await srv.api('POST', '/api/requests', customer.token, newRequestBody(false))
  assert.equal(res.status, 201)
  const code = res.body.request.request_code
  await settle()

  assert.deepEqual(f.events, newEvent(code))
  assert.equal((await queueCodes(far)).includes(code), true)
})

test('accept: mechanics without an offer get request:closed; those with offers get only their own event', async () => {
  const customer = await createCustomer()
  const winner = await createMechanic()
  const loser = await createMechanic()
  const watcher = await createMechanic() // nearby, no offer
  const request = await createRequest(customer) // no GPS → matches every mechanic
  const offer = await createOffer(request, winner)
  await createOffer(request, loser)

  const w = await listen(winner)
  const l = await listen(loser)
  const v = await listen(watcher)

  const res = await srv.api('POST', `/api/requests/${request.code}/offers/${offer.id}/accept`, customer.token)
  assert.equal(res.status, 200)
  await settle()

  assert.deepEqual(withoutChat(w.events), [{ event: 'offer:accepted', data: { code: request.code } }])
  assert.deepEqual(withoutChat(l.events), [{ event: 'offer:rejected', data: { code: request.code } }])
  assert.deepEqual(withoutChat(v.events), closedEvent(request.code))
})

test('cancel (pending): watchers get request:closed; mechanics with offers get only request:cancelled', async () => {
  const customer = await createCustomer()
  const offered = await createMechanic()
  const watcher = await createMechanic()
  const request = await createRequest(customer)
  await createOffer(request, offered)

  const o = await listen(offered)
  const v = await listen(watcher)

  const res = await srv.api('POST', `/api/requests/${request.code}/cancel`, customer.token)
  assert.equal(res.status, 200)
  await settle()

  assert.deepEqual(o.events, [{ event: 'request:cancelled', data: { code: request.code } }])
  assert.deepEqual(v.events, closedEvent(request.code))
})

test('cancel (accepted): watchers get nothing, because it already closed at accept time', async () => {
  const customer = await createCustomer()
  const mechanic = await createMechanic()
  const request = await createRequest(customer)
  const offer = await createOffer(request, mechanic)
  const accepted = await srv.api('POST', `/api/requests/${request.code}/offers/${offer.id}/accept`, customer.token)
  assert.equal(accepted.status, 200)

  const watcher = await createMechanic()
  const v = await listen(watcher) // connects AFTER the accept

  const res = await srv.api('POST', `/api/requests/${request.code}/cancel`, customer.token)
  assert.equal(res.status, 200)
  await settle()

  assert.deepEqual(v.events, [])
})