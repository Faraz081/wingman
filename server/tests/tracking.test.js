import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import db from '../db.js'
import { startTestServer, listenAs, settle } from './helpers/server.js'
import {
  createCustomer, createMechanic, createRequest, createOffer, cleanupTestData,
} from './helpers/fixtures.js'
import { distanceKm, etaMinutes } from '../utils/geo.js'

const GULBERG = { lat: 31.5104, lng: 74.3436 }
const MODEL_TOWN = { lat: 31.484, lng: 74.326 }
const close = (a, b) => Math.abs(Number(a) - Number(b)) < 1e-6

// ── Unit tests: pure functions, no database ──

test('distanceKm: Gulberg to Model Town is about 3.4 km', () => {
  const d = distanceKm(GULBERG, MODEL_TOWN)
  assert.ok(d > 3.0 && d < 3.8, `got ${d}`)
})

test('distanceKm: missing points give null (not a fake distance)', () => {
  assert.equal(distanceKm(GULBERG, null), null)
  assert.equal(distanceKm(GULBERG, { lat: null, lng: 74 }), null)
})

test('etaMinutes: 5 km at 25 km/h is 12 min; never below 1; null without distance', () => {
  assert.equal(etaMinutes(5, 25), 12)
  assert.equal(etaMinutes(0.05, 25), 1)
  assert.equal(etaMinutes(null, 25), null)
})

// ── Integration tests: real server, sockets, test database ──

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

async function listen(user) {
  const l = await listenAs(srv.url, user)
  openSockets.push(l.socket)
  return l
}

const sendLocation = (mechanic, pos) =>
  srv.api('PATCH', '/api/mechanics/me/location', mechanic.token, {
    latitude: pos.lat,
    longitude: pos.lng,
    accuracy: 15,
  })

const locationEvents = (l) => l.events.filter((e) => e.event === 'mechanic:location')

async function accept(customer, request, offer) {
  const res = await srv.api('POST', `/api/requests/${request.code}/offers/${offer.id}/accept`, customer.token)
  assert.equal(res.status, 200)
}

test('the assigned customer receives the live position with distance and ETA', async () => {
  const customer = await createCustomer()
  const mechanic = await createMechanic()
  const request = await createRequest(customer, MODEL_TOWN)
  await accept(customer, request, await createOffer(request, mechanic))

  const c = await listen(customer)
  assert.equal((await sendLocation(mechanic, GULBERG)).status, 200)
  await settle()

  const got = locationEvents(c)
  assert.equal(got.length, 1)
  assert.equal(got[0].data.code, request.code)
  assert.ok(close(got[0].data.lat, GULBERG.lat))
  assert.ok(got[0].data.distanceKm > 3 && got[0].data.distanceKm < 6, `got ${got[0].data.distanceKm}`)
  assert.ok(Number.isInteger(got[0].data.etaMinutes))
})

test('private: nothing before the offer is accepted, and never to other customers', async () => {
  const customer = await createCustomer()
  const stranger = await createCustomer()
  const mechanic = await createMechanic()
  const request = await createRequest(customer, MODEL_TOWN)
  const offer = await createOffer(request, mechanic) // offered, NOT accepted yet

  const c = await listen(customer)
  const s = await listen(stranger)

  await sendLocation(mechanic, GULBERG)
  await settle()
  assert.equal(locationEvents(c).length, 0, 'no tracking before acceptance')

  await accept(customer, request, offer)
  await sendLocation(mechanic, GULBERG)
  await settle()
  assert.equal(locationEvents(c).length, 1)
  assert.equal(locationEvents(s).length, 0, 'strangers never receive it')
})

test('tracking stops once the mechanic has arrived', async () => {
  const customer = await createCustomer()
  const mechanic = await createMechanic()
  const request = await createRequest(customer, MODEL_TOWN)
  await accept(customer, request, await createOffer(request, mechanic))
  for (const status of ['en_route', 'arrived']) {
    const res = await srv.api('PATCH', `/api/mechanics/jobs/${request.code}/status`, mechanic.token, { status })
    assert.equal(res.status, 200)
  }

  const c = await listen(customer)
  await sendLocation(mechanic, GULBERG)
  await settle()
  assert.equal(locationEvents(c).length, 0)
})

test("GET /tracking: the customer gets the latest position; strangers get 404", async () => {
  const customer = await createCustomer()
  const stranger = await createCustomer()
  const mechanic = await createMechanic()
  const request = await createRequest(customer, MODEL_TOWN)
  await accept(customer, request, await createOffer(request, mechanic))
  const url = `/api/requests/${request.code}/tracking`

  const before = await srv.api('GET', url, customer.token)
  assert.equal(before.status, 200)
  assert.equal(before.body.tracking, null, 'mechanic has not shared a position yet')

  await sendLocation(mechanic, GULBERG)
  const now = await srv.api('GET', url, customer.token)
  assert.equal(now.status, 200)
  assert.ok(close(now.body.tracking.lat, GULBERG.lat))
  assert.ok(Number.isInteger(now.body.tracking.etaMinutes))

  assert.equal((await srv.api('GET', url, stranger.token)).status, 404)
})