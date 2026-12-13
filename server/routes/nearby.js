import { Router } from 'express'
import db from '../db.js'
import requireAuth from '../middleware/requireAuth.js'
import requireRole from '../middleware/requireRole.js'

const router = Router()
router.use(requireAuth, requireRole('customer'))

const LOCATION_FRESH_MINUTES = 15
const MAX_SEARCH_KM = 100 // largest radius a mechanic can choose

// ── GET /api/nearby/mechanics?lat=..&lng=..&service=flat_tire ──
// How many available mechanics would come to this point.
// Privacy: no names, no exact positions (rounded to ~1 km).
router.get('/mechanics', async (req, res) => {
  try {
    const lat = Number(req.query.lat)
    const lng = Number(req.query.lng)
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({ message: 'Please send valid lat and lng' })
    }
    const service = req.query.service ? String(req.query.service).slice(0, 50) : null

    const result = await db.query(
      `WITH p AS (
         SELECT ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography AS pt
       )
       SELECT
         ROUND((ST_Distance(m.last_location, p.pt) / 1000)::numeric, 1)::float8 AS km,
         ROUND(ST_Y(m.last_location::geometry)::numeric, 2)::float8 AS approx_lat,
         ROUND(ST_X(m.last_location::geometry)::numeric, 2)::float8 AS approx_lng
       FROM mechanics m
       CROSS JOIN p
       WHERE m.verification_status = 'approved'
         AND m.is_available
         AND m.last_location IS NOT NULL
         AND m.last_location_at > NOW() - make_interval(mins => $4)
         -- quick pre-filter that uses the index
         AND ST_DWithin(m.last_location, p.pt, $5 * 1000)
         -- the mechanic's own service radius
         AND ST_DWithin(m.last_location, p.pt, m.service_radius_km * 1000)
         -- offers this service (or offers everything)
         AND ($3::text IS NULL OR cardinality(m.services) = 0 OR $3 = ANY(m.services))
       ORDER BY km
       LIMIT 50`,
      [lat, lng, service, LOCATION_FRESH_MINUTES, MAX_SEARCH_KM]
    )

    const rows = result.rows
    res.json({
      count: rows.length,
      nearestKm: rows.length ? Math.max(0.5, Math.round(rows[0].km * 2) / 2) : null, // rounded to 0.5 km
      mechanics: rows.map((r) => ({ approxLat: r.approx_lat, approxLng: r.approx_lng })),
    })
  } catch (err) {
    console.error('Nearby mechanics error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router