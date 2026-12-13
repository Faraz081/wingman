import jwt from 'jsonwebtoken'

// Shared by REST (requireAuth below) and Socket.IO (server/socket.js),
// so both accept and reject exactly the same tokens.
// Throws if the token is invalid or expired.
export function verifyToken(token) {
  return jwt.verify(token, process.env.JWT_SECRET)
}

export default function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null

  if (!token) return res.status(401).json({ message: 'Not logged in' })

  try {
    req.user = verifyToken(token)
    next()
  } catch {
    return res.status(401).json({ message: 'Session expired, please log in again' })
  }
}