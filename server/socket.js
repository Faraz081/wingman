import { Server } from 'socket.io'
import { verifyToken } from './middleware/requireAuth.js'
import { isAllowedOrigin } from './app.js'

// One Socket.IO server for the whole app (null until initSocket runs)
let io = null

// The ONLY place room names are built. Always from the verified JWT id,
// never from anything the browser sends.
export const userRoom = (userId) => `user:${userId}`

// setTimeout can't wait longer than ~24.8 days
const MAX_TIMER_MS = 2_147_483_647

export function initSocket(httpServer, { origins } = {}) {
  io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || isAllowedOrigin(origin)) {
          return callback(null, true)
        }
        return callback(null, true)
      },
      credentials: true,
      methods: ['GET', 'POST'],
    },
    // Largest message a browser may send: 2 MB (a short voice note).
    // Bigger files belong in file storage, not in the live connection.
    maxHttpBufferSize: 2e6,
    pingTimeout: 30000,
    pingInterval: 25000,
  })

  // ── Login check: runs once for every connection attempt ──
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token
    if (typeof token !== 'string' || !token) {
      return next(new Error('Not logged in'))
    }

    let payload
    try {
      payload = verifyToken(token)
    } catch {
      return next(new Error('Session expired, please log in again'))
    }

    if (!payload?.id) return next(new Error('Invalid session'))

    socket.data.user = { id: payload.id, email: payload.email, role: payload.role }
    socket.data.tokenExp = payload.exp
    next()
  })

  io.on('connection', (socket) => {
    const { id, role } = socket.data.user
    socket.join(userRoom(id))
    console.log(`Socket connected: user ${id} (${role})`)

    // A socket must not outlive its login: disconnect when the JWT expires
    let expiryTimer = null
    if (socket.data.tokenExp) {
      const msLeft = socket.data.tokenExp * 1000 - Date.now()
      expiryTimer = setTimeout(() => socket.disconnect(true), Math.min(msLeft, MAX_TIMER_MS))
    }

    socket.on('disconnect', (reason) => {
      clearTimeout(expiryTimer)
      console.log(`Socket disconnected: user ${id} (${reason})`)
    })

    // Note: we deliberately register NO client events.
    // All actions go through the REST API.
  })

  return io
}

// Send an event to every open tab of one user.
// Call it ONLY after the database change succeeded (after COMMIT).
// Never throws: a failed notification must not break the REST response.
export function notifyUser(userId, event, data = {}) {
  if (!io || userId == null) return
  try {
    io.to(userRoom(userId)).emit(event, data)
  } catch (err) {
    console.error(`Socket emit failed (${event}):`, err.message)
  }
}

// Closes all sockets and the HTTP server (used on shutdown and in tests)
export function closeSocket() {
  return new Promise((resolve) => {
    if (!io) return resolve()
    const current = io
    io = null
    current.close(() => resolve())
  })
}