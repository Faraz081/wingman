import { Router } from 'express'
import db from '../db.js'

const router = Router()

// GET /api/services → all active services (public, no login needed)
router.get('/', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, slug, name, short_description, icon, badge, is_featured,
              min_price, max_price, eta_min_minutes, eta_max_minutes
       FROM service_types
       WHERE is_active = TRUE
       ORDER BY sort_order ASC, id ASC`
    )

    // Services rarely change → browsers may cache this for 5 minutes
    res.set('Cache-Control', 'public, max-age=300')
    res.json({ services: result.rows })
  } catch (err) {
    console.error('List services error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router