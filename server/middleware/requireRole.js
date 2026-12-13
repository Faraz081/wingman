// Usage: router.post('/jobs/:id/accept', requireAuth, requireRole('mechanic'), ...)
export default function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user?.role)) {
      return res.status(403).json({ message: 'You do not have access to this' })
    }
    next()
  }
}