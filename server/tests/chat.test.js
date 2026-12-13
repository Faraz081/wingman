import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import db from '../db.js'
import { startTestServer, listenAs, settle } from './helpers/server.js'
import {
  createCustomer, createMechanic, createRequest, createOffer, cleanupTestData,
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

async function listen(user) {
  const l = await listenAs(srv.url, user)
  openSockets.push(l.socket)
  return l
}

// Emit an event and wait for the server's reply (callback)
function ask(socket, event, data, ms = 5000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`No reply to "${event}" within ${ms} ms`)), ms)
    socket.emit(event, data, (reply) => {
      clearTimeout(timer)
      resolve(reply)
    })
  })
}

const eventsNamed = (l, name) => l.events.filter((e) => e.event === name)

// A request accepted by a mechanic (so its chat is open)
async function acceptedJob() {
  const customer = await createCustomer()
  const mechanic = await createMechanic()
  const request = await createRequest(customer)
  const offer = await createOffer(request, mechanic)
  const res = await srv.api('POST', `/api/requests/${request.code}/offers/${offer.id}/accept`, customer.token)
  assert.equal(res.status, 200)
  return { customer, mechanic, request }
}

test('customer and mechanic can chat (jobId as RQ code or as number)', async () => {
  const { customer, mechanic, request } = await acceptedJob()
  const c = await listen(customer)
  const m = await listen(mechanic)

  const cJoin = await ask(c.socket, 'join_chat', { jobId: request.code })
  const mJoin = await ask(m.socket, 'join_chat', { jobId: String(request.id) })
  assert.equal(cJoin.status, 'open')
  assert.equal(mJoin.status, 'open')

  const ack = await ask(c.socket, 'send_message', { jobId: request.code, clientId: 'c1', text: '  Hello mechanic  ' })
  assert.equal(ack.success, true)
  await settle()

  const got = eventsNamed(m, 'new_message')
  assert.equal(got.length, 1)
  assert.equal(got[0].data.text, 'Hello mechanic')
  assert.equal(got[0].data.sender_role, 'customer')
})

test('a stranger cannot join, read, type or send, not even before the chat exists', async () => {
  const customer = await createCustomer()
  const mechanic = await createMechanic()
  const stranger = await createCustomer()
  const request = await createRequest(customer) // still pending: no chat yet
  const offer = await createOffer(request, mechanic)

  const s = await listen(stranger)
  const sJoin = await ask(s.socket, 'join_chat', { jobId: String(request.id) })
  assert.ok(sJoin.error, 'stranger must be refused')

  // The job gets accepted, the real participants chat
  const res = await srv.api('POST', `/api/requests/${request.code}/offers/${offer.id}/accept`, customer.token)
  assert.equal(res.status, 200)
  const c = await listen(customer)
  const m = await listen(mechanic)
  await ask(c.socket, 'join_chat', { jobId: request.code })
  await ask(m.socket, 'join_chat', { jobId: request.code })
  await ask(c.socket, 'send_message', { jobId: request.code, clientId: 'c2', text: 'my private address' })

  // The stranger tries the other actions
  const older = await ask(s.socket, 'load_older', { jobId: request.code, beforeId: 999999999 })
  assert.ok(older.error, 'load_older must be refused')
  const sent = await ask(s.socket, 'send_message', { jobId: request.code, clientId: 's1', text: 'hi' })
  assert.ok(sent.error, 'send must be refused')
  s.socket.emit('typing', { jobId: request.code, isTyping: true })
  s.socket.emit('mark_read', { jobId: request.code, messageId: 1 })
  await settle()

  assert.equal(eventsNamed(s, 'new_message').length, 0)
  assert.equal(eventsNamed(s, 'chat_opened').length, 0)
  assert.equal(eventsNamed(m, 'typing').length, 0)
  assert.equal(eventsNamed(c, 'messages_read').length, 0)
})

test('the customer can wait in a pending chat and is told when it opens', async () => {
  const customer = await createCustomer()
  const mechanic = await createMechanic()
  const request = await createRequest(customer)
  const offer = await createOffer(request, mechanic)

  const c = await listen(customer)
  const join = await ask(c.socket, 'join_chat', { jobId: request.code })
  assert.equal(join.status, 'unavailable')

  const res = await srv.api('POST', `/api/requests/${request.code}/offers/${offer.id}/accept`, customer.token)
  assert.equal(res.status, 200)
  await settle()
  assert.ok(eventsNamed(c, 'chat_opened').length >= 1)
})

test('messages are checked: type, length, and real voice notes only', async () => {
  const { customer, request } = await acceptedJob()
  const c = await listen(customer)
  await ask(c.socket, 'join_chat', { jobId: request.code })
  const send = (text, clientId) => ask(c.socket, 'send_message', { jobId: request.code, clientId, text })

  assert.ok((await send(123, 'a')).error, 'number must be refused')
  assert.ok((await send('x'.repeat(5001), 'b')).error, 'over 5000 characters must be refused')

  const fakeVoice = JSON.stringify({ type: 'voice', audioUrl: 'not-audio', pad: 'x'.repeat(6000) })
  assert.ok((await send(fakeVoice, 'c')).error, 'fake voice must not bypass the text limit')

  const realVoice = JSON.stringify({ type: 'voice', audioUrl: 'data:audio/webm;base64,AAAA', duration: 2 })
  assert.equal((await send(realVoice, 'd')).success, true)
})

test('more than 20 messages in 10 seconds are refused', async () => {
  const { customer, request } = await acceptedJob()
  const c = await listen(customer)
  await ask(c.socket, 'join_chat', { jobId: request.code })

  const replies = await Promise.all(
    Array.from({ length: 21 }, (_, i) =>
      ask(c.socket, 'send_message', { jobId: request.code, clientId: `r${i}`, text: `msg ${i}` }, 15000)
    )
  )
  assert.equal(replies.filter((r) => r.error).length, 1)
})

test("no messages in a cancelled job's chat", async () => {
  const { customer, request } = await acceptedJob()
  const cancel = await srv.api('POST', `/api/requests/${request.code}/cancel`, customer.token)
  assert.equal(cancel.status, 200)

  const c = await listen(customer)
  await ask(c.socket, 'join_chat', { jobId: request.code })
  const reply = await ask(c.socket, 'send_message', { jobId: request.code, clientId: 'x', text: 'hello?' })
  assert.ok(reply.error)
})