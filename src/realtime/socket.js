import { io } from 'socket.io-client'
import { API_URL } from '../config'
import { getToken } from '../hooks/useCurrentUser'

// One shared live connection per browser tab, created on first use.
let socket = null

// Current socket without creating one (safe to call during render)
export const peekSocket = () => socket

export function getSocket() {
  const token = getToken()
  if (!token) return null
  if (!socket) {
    const socketUrl = API_URL || (typeof window !== 'undefined' ? window.location.origin : '')
    socket = io(socketUrl, {
      auth: (cb) => cb({ token: getToken() }),
      transports: ['websocket', 'polling'],
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      maxHttpBufferSize: 1e7,
    })
  } else if (socket.disconnected) {
    socket.connect()
  }
  return socket
}

// Call on logout so the next user doesn't reuse this connection
export function disconnectSocket() {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}