// Customer side of live tracking: the assigned mechanic's latest position + estimated ETA.
// Loads once (and after reconnecting), then updates live from 'mechanic:location' events.
import { useEffect, useState } from 'react'
import { apiFetch } from '../api/client'
import { useLiveUpdates } from './useLiveUpdates'

const STALE_AFTER_MS = 60 * 1000 // no update for a minute → "signal lost"

export default function useMechanicTracking(code, { enabled }) {
  const [result, setResult] = useState({ code: null, tracking: null, receivedAt: 0 })
  const [reloadTick, setReloadTick] = useState(0)
  const [now, setNow] = useState(0) // a clock for the "signal lost" check (updated by the timer)

  // First load, and again after a reconnect
  useEffect(() => {
    if (!enabled || !code) return undefined
    let cancelled = false
    apiFetch(`/api/requests/${code}/tracking`)
      .then((data) => {
        if (!cancelled) setResult({ code, tracking: data.tracking, receivedAt: Date.now() })
      })
      .catch(() => {
        // Network problem: keep what's on screen
      })
    return () => {
      cancelled = true
    }
  }, [code, enabled, reloadTick])

  // Live positions for THIS request
  useLiveUpdates(
    ['mechanic:location'],
    (data) => {
      if (data) setResult({ code, tracking: data, receivedAt: Date.now() })
      else setReloadTick((t) => t + 1) // reconnected: reload
    },
    { match: (data) => data?.code === code }
  )

  // Re-check freshness every 10 s
  useEffect(() => {
    if (!enabled) return undefined
    const id = setInterval(() => setNow(Date.now()), 10 * 1000)
    return () => clearInterval(id)
  }, [enabled])

  const tracking = enabled && result.code === code ? result.tracking : null
  const isStale = Boolean(tracking && now > 0 && now - result.receivedAt > STALE_AFTER_MS)
  return { tracking, isStale }
}