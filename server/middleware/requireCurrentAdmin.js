import db from '../db.js'

// The JWT says "admin", but a token stays valid after a role change →
// also check the database: the user must still exist and still be an admin.
export default async function requireCurrentAdmin(req, res, next) {
  try {
    const result = await db.query('SELECT role FROM users WHERE id = $1', [req.user.id])
    if (result.rows[0]?.role !== 'admin') {
      return res.status(403).json({ message: 'You do not have access to this' })
    }
    next()
  } catch (err) {
    next(err)
  }
}
