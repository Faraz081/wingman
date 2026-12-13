import { Router } from 'express'
import db from '../db.js'
import requireAuth from '../middleware/requireAuth.js'
import requireRole from '../middleware/requireRole.js'

const router = Router()

let tableReady = false
async function ensureCoverageTable() {
  if (tableReady) return
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS coverage_requests (
        id SERIAL PRIMARY KEY,
        city VARCHAR(255) NOT NULL,
        email VARCHAR(255),
        phone VARCHAR(50),
        role VARCHAR(50) DEFAULT 'driver',
        region VARCHAR(10) DEFAULT 'pk',
        notes TEXT,
        ip_address VARCHAR(100),
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_coverage_requests_city ON coverage_requests(city);
      CREATE INDEX IF NOT EXISTS idx_coverage_requests_region ON coverage_requests(region);
      CREATE INDEX IF NOT EXISTS idx_coverage_requests_created_at ON coverage_requests(created_at DESC);
    `)
    tableReady = true
  } catch (err) {
    console.error('Failed to verify coverage_requests table:', err.message)
  }
}

function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

// POST /api/coverage/request → submit a city coverage request (public)
router.post('/request', async (req, res) => {
  await ensureCoverageTable()

  try {
    const { city, email, phone, role, notes, region } = req.body || {}

    const trimmedCity = typeof city === 'string' ? city.trim().slice(0, 255) : ''
    if (!trimmedCity || trimmedCity.length < 2) {
      return res.status(400).json({ message: 'Please enter a valid city name or ZIP code.' })
    }

    let cleanEmail = null
    if (email && typeof email === 'string' && email.trim()) {
      cleanEmail = email.trim().toLowerCase().slice(0, 255)
      if (!isValidEmail(cleanEmail)) {
        return res.status(400).json({ message: 'Please enter a valid email address.' })
      }
    }

    const cleanPhone = phone && typeof phone === 'string' ? phone.trim().slice(0, 50) : null
    const allowedRoles = ['driver', 'mechanic', 'business', 'other']
    const cleanRole = role && allowedRoles.includes(role.toLowerCase()) ? role.toLowerCase() : 'driver'
    const cleanNotes = notes && typeof notes === 'string' ? notes.trim().slice(0, 1000) : null

    // Determine region from body, or infer from headers / origin
    let cleanRegion = 'pk'
    if (region && typeof region === 'string' && (region.toLowerCase() === 'us' || region.toLowerCase() === 'pk')) {
      cleanRegion = region.toLowerCase()
    } else {
      const origin = req.headers.origin || req.headers.referer || ''
      if (origin.includes('gowingman.org') || origin.includes('/us')) {
        cleanRegion = 'us'
      }
    }

    // Capture requester IP for basic rate/geographic tracking
    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').toString().slice(0, 100)

    const insertResult = await db.query(
      `INSERT INTO coverage_requests (city, email, phone, role, region, notes, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, city, email, phone, role, region, created_at`,
      [trimmedCity, cleanEmail, cleanPhone, cleanRole, cleanRegion, cleanNotes, clientIp]
    )

    const saved = insertResult.rows[0]

    return res.status(201).json({
      ok: true,
      message: `Thank you! Your request for coverage in ${trimmedCity} has been recorded.`,
      request: saved,
    })
  } catch (err) {
    console.error('Submit coverage request error:', err)
    return res.status(500).json({ message: 'Could not record coverage request. Please try again.' })
  }
})

// GET /api/coverage/requests → list all coverage requests (Admin only)
router.get('/requests', requireAuth, requireRole('admin'), async (req, res) => {
  await ensureCoverageTable()

  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200)
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0)
    const region = req.query.region

    let queryText = `
      SELECT id, city, email, phone, role, region, notes, created_at
      FROM coverage_requests
    `
    const params = []

    if (region) {
      params.push(region)
      queryText += ` WHERE region = $${params.length}`
    }

    queryText += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`
    params.push(limit, offset)

    const listResult = await db.query(queryText, params)

    // Summary counts by city
    const summaryResult = await db.query(`
      SELECT city, region, COUNT(*) AS request_count, MAX(created_at) AS latest_request
      FROM coverage_requests
      GROUP BY city, region
      ORDER BY request_count DESC
      LIMIT 20
    `)

    return res.json({
      requests: listResult.rows,
      topRequestedCities: summaryResult.rows,
    })
  } catch (err) {
    console.error('List coverage requests error:', err)
    return res.status(500).json({ message: 'Could not retrieve coverage requests.' })
  }
})

export default router

