// Dev tool: prints every real-time event one user receives.
// Usage (PowerShell, inside server/):
//   $env:WM_TOKEN = "<jwt>"
//   node scripts/listen-events.js
import { io } from 'socket.io-client'

const url = process.env.WM_URL || 'http://localhost:5000'
const token = process.env.WM_TOKEN
if (!token) {
  console.error('Set WM_TOKEN first')
  process.exit(1)
}

const socket = io(url, { auth: { token } })

socket.on('connect', () => console.log('Connected. Waiting for events... (Ctrl+C to stop)'))
socket.on('connect_error', (err) => {
  console.error('Connection refused:', err.message)
  process.exit(1)
})
socket.on('disconnect', (reason) => console.log('Disconnected:', reason))
socket.onAny((event, data) => {
  console.log(new Date().toLocaleTimeString(), event, JSON.stringify(data))
})