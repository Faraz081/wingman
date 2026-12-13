import { Router } from 'express'
import pool from '../db.js'
import requireAuth from '../middleware/requireAuth.js'
import requireRole from '../middleware/requireRole.js'

const router = Router()

// Every route in this file requires a logged-in user
router.use(requireAuth)

// What we send back about a user (never the password hash)
const PROFILE_COLUMNS = `
  id, full_name, email, avatar_url, role,
  phone, city, ice_contact_name, ice_contact_phone,
  created_at, updated_at,
  (password_hash IS NOT NULL) AS has_password,
  (google_id IS NOT NULL)     AS google_linked
`

// Phone: optional +, then 7–20 digits/spaces/dashes (works for PK & KSA numbers)
const PHONE_REGEX = /^\+?[0-9\s-]{7,20}$/

// Fields the user is ALLOWED to change (email/password are NOT here on purpose)
const EDITABLE_FIELDS = {
  fullName:        { column: 'full_name',         max: 100, required: true, label: 'Full name' },
  phone:           { column: 'phone',             max: 20,  isPhone: true,  label: 'Phone number' },
  city:            { column: 'city',              max: 100,                 label: 'City' },
  iceContactName:  { column: 'ice_contact_name',  max: 100,                 label: 'Emergency contact name' },
  iceContactPhone: { column: 'ice_contact_phone', max: 20,  isPhone: true,  label: 'Emergency contact phone' },
}

// GET /api/users/me → full profile of the logged-in user
router.get('/me', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${PROFILE_COLUMNS} FROM users WHERE id = $1`,
      [req.user.id]
    )
    if (!result.rows[0]) return res.status(404).json({ message: 'User not found' })
    res.json({ user: result.rows[0] })
  } catch (err) {
    console.error('Get profile error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// PATCH /api/users/me → update only the fields that were sent
router.patch('/me', async (req, res) => {
  try {
    const setParts = []
    const values = []

    for (const [key, rule] of Object.entries(EDITABLE_FIELDS)) {
      if (!(key in req.body)) continue // field not sent → leave it unchanged

      let value = req.body[key]
      if (value === null || value === undefined) value = ''
      if (typeof value !== 'string') {
        return res.status(400).json({ message: `${rule.label} must be text` })
      }

      value = value.trim()

      if (rule.required && !value) {
        return res.status(400).json({ message: `${rule.label} cannot be empty` })
      }
      if (value.length > rule.max) {
        return res.status(400).json({ message: `${rule.label} is too long (max ${rule.max} characters)` })
      }
      if (rule.isPhone && value && !PHONE_REGEX.test(value)) {
        return res.status(400).json({ message: `${rule.label} is not a valid phone number` })
      }

      values.push(value || null) // empty optional field → stored as NULL
      setParts.push(`${rule.column} = $${values.length}`)
    }

    if (setParts.length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' })
    }

    values.push(req.user.id)
    const result = await pool.query(
      `UPDATE users
       SET ${setParts.join(', ')}, updated_at = NOW()
       WHERE id = $${values.length}
       RETURNING ${PROFILE_COLUMNS}`,
      values
    )

    if (!result.rows[0]) return res.status(404).json({ message: 'User not found' })
    res.json({ message: 'Profile updated', user: result.rows[0] })
  } catch (err) {
    console.error('Update profile error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// GET /api/users/me/stats → numbers for the dashboard cards
router.get('/me/stats', requireRole('customer'), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         COUNT(*)::int                                          AS total_requests,
         COUNT(*) FILTER (WHERE status = 'completed')::int     AS completed_requests,
         COUNT(*) FILTER (WHERE status = 'cancelled')::int     AS cancelled_requests,
         ROUND(
           (AVG(EXTRACT(EPOCH FROM (arrived_at - created_at)) / 60)
              FILTER (WHERE status = 'completed' AND arrived_at IS NOT NULL))::numeric,
           1
         )::float8                                              AS avg_response_minutes,
         COALESCE(SUM(final_price) FILTER (WHERE status = 'completed'), 0)::int AS total_spent,
         (SELECT COUNT(*)::int FROM vehicles v WHERE v.user_id = $1) AS saved_vehicles
       FROM service_requests
       WHERE user_id = $1`,
      [req.user.id]
    )
    res.json({ stats: result.rows[0] })
  } catch (err) {
    console.error('User stats error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router