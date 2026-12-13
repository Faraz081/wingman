// src/hooks/useNearbyMechanics.js
// How many available mechanics are near a point (customer side).
// Privacy: the API only returns a count, the nearest distance and ~1 km rounded positions.
import { useEffect, useState } from 'react'
import { apiFetch } from '../api/client'

export default function useNearbyMechanics(coords, serviceSlug) {
  // Rounded to ~100 m so tiny pin moves don't refetch
  const key = coords
    ? `${coords.lat.toFixed(3)}|${coords.lng.toFixed(3)}|${serviceSlug || ''}`
    : null

  const [result, setResult] = useState({ key: null, data: null })

  useEffect(() => {
    if (!key) return
    const [lat, lng, service] = key.split('|')
    const params = new URLSearchParams({ lat, lng })
    if (service) params.set('service', service)

    let cancelled = false
    apiFetch(`/api/nearby/mechanics?${params}`)
      .then((data) => {
        if (!cancelled) setResult({ key, data })
      })
      .catch(() => {
        if (!cancelled) setResult({ key, data: null })
      })
    return () => {
      cancelled = true
    }
  }, [key])

  return {
    nearby: result.key === key ? result.data : null, // { count, nearestKm, mechanics: [{approxLat, approxLng}] }
    loading: Boolean(key) && result.key !== key,
  }
}