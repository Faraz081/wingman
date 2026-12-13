import http from 'node:http'
import { io as connectClient } from 'socket.io-client'
import app from '../../app.js'
import { initSocket, closeSocket } from '../../socket.js'

import db from '../../db.js'
import { setupChat } from '../../chat/index.js'

// Real app + real Socket.IO on a random free port
export async function startTestServer() {
  const server = http.createServer(app)
  const io = initSocket(server, { origins: ['http://localhost:5173'] })
  setupChat({ io, query: db.query }) // same as index.js, so chat is tested too
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const url = `http://127.0.0.1:${server.address().port}`

  // Small fetch wrapper → { status, body }
  async function api(method, path, token, body) {
    const res = await fetch(url + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    return { status: res.status, body: await res.json().catch(() => null) }
  }

  // Multipart upload (like a browser <input type="file">) → { status, body }
  // files: [{ buffer, name, type, field? }]. No Content-Type header: fetch adds the boundary.
  async function apiUpload(method, path, token, files) {
    const form = new FormData()
    for (const f of files) {
      form.append(f.field || 'photos', new Blob([f.buffer], { type: f.type }), f.name)
    }
    const res = await fetch(url + path, {
      method,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    })
    return { status: res.status, body: await res.json().catch(() => null) }
  }

  return { url, api, apiUpload, stop: () => closeSocket() }
}

// Connects as a user and RECORDS every event they receive
export function listenAs(url, user) {
  return new Promise((resolve, reject) => {
    const socket = connectClient(url, {
      auth: { token: user.token },
      transports: ['websocket'],
      reconnection: false,
      forceNew: true,
    })
    const events = []
    socket.onAny((event, data) => events.push({ event, data }))
    socket.on('connect', () => resolve({ socket, events }))
    socket.on('connect_error', (err) => {
      socket.close()
      reject(err)
    })
  })
}

// Events are sent before the HTTP reply; give them a moment to arrive
export const settle = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms))


// Accepting a job also opens its chat (chat_opened, chat_status).
// Tests about offer/request events ignore those; chat has its own tests.
export const withoutChat = (events) => events.filter((e) => !e.event.startsWith('chat_'))