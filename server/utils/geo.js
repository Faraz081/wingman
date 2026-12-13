// Distance and rough travel time, calculated locally (free, no routing service).

const EARTH_RADIUS_KM = 6371
const toRad = (deg) => (deg * Math.PI) / 180
const isNum = (v) => v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v))

// Straight-line ("as the crow flies") distance in km between two { lat, lng } points, or null
export function distanceKm(a, b) {
  if (!a || !b || ![a.lat, a.lng, b.lat, b.lng].every(isNum)) return null
  const lat1 = Number(a.lat)
  const lat2 = Number(b.lat)
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(Number(b.lng) - Number(a.lng))
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h))
}

// Rough travel time in whole minutes (at least 1), or null without a distance
export function etaMinutes(km, speedKmh) {
  if (!isNum(km) || !(speedKmh > 0)) return null
  return Math.max(1, Math.round((Number(km) / speedKmh) * 60))
}