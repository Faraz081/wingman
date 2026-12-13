import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import jwt from 'jsonwebtoken'
import { io as connectClient } from 'socket.io-client'
import { initSocket, notifyUser, closeSocket } from '../socket.js'

// Fake secret for tests only (verifyToken reads it when called)
process.env.JWT_SECRET = 'test-secret-only-for-tests'

let url

const sign = (payload) =>
  jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' })

// Connects like a browser would. Resolves with the socket, or rejects with the server's error.
function connectAs(token) {
  return new Promise((resolve, reject) => {
    const socket = connectClient(url, {
      auth: token ? { token } : {},
      transports: ['websocket'],
      reconnection: false,
      forceNew: true,
    })
    socket.on('connect', () => resolve(socket))
    socket.on('connect_error', (err) => {
      socket.close()
      reject(err)
    })
  })
}

function nextEvent(socket, event, ms = 1000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`No "${event}" within ${ms} ms`)), ms)
    socket.once(event, (data) => {
      clearTimeout(timer)
      resolve(data)
    })
  })
}

function expectNoEvent(socket, event, ms = 300) {
  return new Promise((resolve, reject) => {
    const handler = () => reject(new Error(`Unexpected "${event}" received`))
    socket.once(event, handler)
    setTimeout(() => {
      socket.off(event, handler)
      resolve()
    }, ms)
  })
}

before(async () => {
  // Before setup, notifyUser must quietly do nothing (routes may call it in tests)
  assert.doesNotThrow(() => notifyUser(1, 'test:ping', {}))

  const server = http.createServer()
  initSocket(server, { origins: ['http://localhost:5173'] })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  url = `http://127.0.0.1:${server.address().port}`
})

after(() => closeSocket())

test('rejects a connection without a token', async () => {
  await assert.rejects(connectAs(null), /Not logged in/)
})

test('rejects a token signed with the wrong secret', async () => {
  const fake = jwt.sign({ id: 1, role: 'customer' }, 'wrong-secret')
  await assert.rejects(connectAs(fake), /Session expired/)
})

test('rejects an expired token', async () => {
  const expired = jwt.sign(
    { id: 1, role: 'customer', exp: Math.floor(Date.now() / 1000) - 60 },
    process.env.JWT_SECRET,
  )
  await assert.rejects(connectAs(expired), /Session expired/)
})

test('rejects a valid token that has no user id', async () => {
  await assert.rejects(connectAs(sign({ role: 'customer' })), /Invalid session/)
})

test('a logged-in user receives events sent to them', async () => {
  const socket = await connectAs(sign({ id: 7, email: 'a@test.com', role: 'customer' }))
  const received = nextEvent(socket, 'test:ping')
  notifyUser(7, 'test:ping', { code: 'RQ-1' })
  assert.deepEqual(await received, { code: 'RQ-1' })
  socket.close()
})

test('events never leak to another user', async () => {
  const userA = await connectAs(sign({ id: 10, role: 'customer' }))
  const userB = await connectAs(sign({ id: 11, role: 'mechanic' }))
  const aGets = nextEvent(userA, 'test:private')
  const bGetsNothing = expectNoEvent(userB, 'test:private')
  notifyUser(10, 'test:private', { code: 'RQ-2' })
  await aGets
  await bGetsNothing
  userA.close()
  userB.close()
})

test('the same user in two tabs receives the event in both', async () => {
  const token = sign({ id: 20, role: 'customer' })
  const tab1 = await connectAs(token)
  const tab2 = await connectAs(token)
  const both = Promise.all([nextEvent(tab1, 'test:tabs'), nextEvent(tab2, 'test:tabs')])
  notifyUser(20, 'test:tabs', {})
  await both
  tab1.close()
  tab2.close()
})