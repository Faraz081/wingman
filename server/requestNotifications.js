import db from './db.js'
import { notifyUser } from './socket.js'
import { LOCATION_FRESH_MINUTES, ACTIVE_JOB_STATUSES } from './config/matching.js'

// Mechanics who should hear about this request:
//  • SAME rules as GET /api/mechanics/jobs/open: service, radius, 15-min location freshness
//  • plus: approved, On Duty, not busy, and no offer on it yet
//    (mechanics with an offer get their own personal events instead)
const MATCHING_MECHANICS_SQL = `
  SELECT m.user_id
  FROM service_requests r
  JOIN service_types s ON s.id = r.service_type_id
  JOIN mechanics m
    ON m.verification_status = 'approved'
   AND m.is_available = TRUE
  WHERE r.id = $1
    AND (cardinality(m.services) = 0 OR s.slug = ANY(m.services))
    AND (
      r.latitude IS NULL OR r.longitude IS NULL
      OR NOT COALESCE(
           m.last_location IS NOT NULL
           AND m.last_location_at > NOW() - make_interval(mins => $2),
           FALSE)
      OR ST_DWithin(
           m.last_location,
           ST_SetSRID(ST_MakePoint(r.longitude::float8, r.latitude::float8), 4326)::geography,
           m.service_radius_km * 1000)
    )
    AND NOT EXISTS (
      SELECT 1 FROM service_requests busy
      WHERE busy.mechanic_id = m.id AND busy.status = ANY($3)
    )
    AND NOT EXISTS (
      SELECT 1 FROM request_offers o
      WHERE o.request_id = r.id AND o.mechanic_id = m.id
    )
  LIMIT 500
`

// Returns USER ids (not mechanics.id) because socket rooms use users.id
export async function findMechanicUsersForRequest(requestId) {
  const result = await db.query(MATCHING_MECHANICS_SQL, [
    requestId,
    LOCATION_FRESH_MINUTES,
    ACTIVE_JOB_STATUSES,
  ])
  return result.rows.map((row) => row.user_id)
}

// Tell matching mechanics about a request ('request:new' or 'request:closed').
// Never throws: if this fails, the request itself is still fine and
// mechanics see the change on their next queue refresh.
export async function notifyNearbyMechanics(requestId, event, code) {
  try {
    const userIds = await findMechanicUsersForRequest(requestId)
    for (const userId of userIds) notifyUser(userId, event, { code })
  } catch (err) {
    console.error(`Nearby notify failed (${event} ${code}):`, err.message)
  }
}