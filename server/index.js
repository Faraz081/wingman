import 'dotenv/config' // must stay the FIRST import: loads .env before app.js reads it
import http from 'http'
import app, { allowedOrigins } from './app.js'
import db from './db.js'
import { initSocket, closeSocket } from './socket.js'
import { setupChat } from './chat/index.js'

// ── Stop immediately if important settings are missing ──
const REQUIRED_ENV = ['DATABASE_URL', 'JWT_SECRET', 'EMAIL_USER', 'EMAIL_PASS', 'CLIENT_URL', 'GOOGLE_CLIENT_ID']
const missing = REQUIRED_ENV.filter((name) => !process.env[name])
if (missing.length) {
  console.error(`Missing environment variables: ${missing.join(', ')}`)
  process.exit(1)
}

process.on('unhandledRejection', (err) => {
  console.error('Unhandled promise rejection:', err)
})

// ── Start + clean shutdown ──
const PORT = process.env.PORT || 5000
const server = http.createServer(app)

// Real-time notifications share the same server and port as the REST API
const io = initSocket(server, { origins: allowedOrigins })

// Real-time chat (Socket.IO + Neon DB)
setupChat({ app, server, io, query: db.query, corsOrigins: allowedOrigins })

server.listen(PORT, () => console.log(`Server running on port ${PORT}`))

process.on('SIGTERM', async () => {
  console.log('Shutting down...')
  // Closes open sockets AND the HTTP server
  await closeSocket()
  await db.pool.end()
  process.exit(0)
})
