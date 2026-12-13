// Live tracking: send the assigned mechanic's position to the job's customer.
import db from './db.js'
import { notifyUser } from './socket.js'
import { TRACKING_STATUSES, CITY_SPEED_KMH, ROAD_FACTOR } from './config/tracking.js'
import { distanceKm, etaMinutes } from './utils/geo.js'

// Rough road distance and ETA between mechanic and customer (null if either position is missing).
// Before launch, this is the ONE function to replace with a routing service.
export function trackingInfo(mechanicPos, customerPos) {
  const straight = distanceKm(mechanicPos, customerPos)
  const roadKm = straight == null ? null : straight * ROAD_FACTOR
  return {
    distanceKm: roadKm == null ? null : Math.round(roadKm * 10) / 10,
    etaMinutes: etaMinutes(roadKm, CITY_SPEED_KMH),
  }
}

// Called after a mechanic saves a new position. Never throws.
export async function notifyCustomerOfLocation(mechanicId, pos) {
  try {
    const result = await db.query(
      `SELECT request_code, user_id,
              latitude::float8 AS lat, longitude::float8 AS lng
       FROM service_requests
       WHERE mechanic_id = $1 AND status = ANY($2)
       LIMIT 1`,
      [mechanicId, TRACKING_STATUSES]
    )
    const job = result.rows[0]
    if (!job) return // no job on the way → position stays private

    const customerPos = job.lat != null && job.lng != null ? { lat: job.lat, lng: job.lng } : null
    notifyUser(job.user_id, 'mechanic:location', {
      code: job.request_code,
      lat: pos.lat,
      lng: pos.lng,
      accuracy: pos.accuracy,
      at: pos.at,
      ...trackingInfo(pos, customerPos),
    })
  } catch (err) {
    console.error('Tracking notify failed:', err.message)
  }
}