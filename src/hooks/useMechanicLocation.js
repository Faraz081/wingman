// src/hooks/useMechanicLocation.js
// While enabled (mechanic approved + On Duty), watches the device GPS and sends it to the backend.
//  • normal: when moved 100+ m or every 30 s, plus a 60 s heartbeat (keeps the location "fresh")
//  • fast (a job is accepted / on the way, the customer is watching): 50 m / 10 s, 15 s heartbeat
// Never more than one update every 5 s (the server allows 20 per minute).
import { useEffect, useRef, useState } from 'react'
import { apiFetch } from '../api/client'

const SETTINGS = {
  normal: { sendEveryMs: 30 * 1000, minMoveMeters: 100, heartbeatMs: 60 * 1000 },
  fast: { sendEveryMs: 10 * 1000, minMoveMeters: 50, heartbeatMs: 15 * 1000 },
}
const MIN_GAP_MS = 5 * 1000

// Straight-line distance between two GPS points, in metres
function metersBetween(a, b) {
  const R = 6371000
  const toRad = (d) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(x))
}

export default function useMechanicLocation({ enabled, fast = false }) {
  // status: 'waiting' | 'sharing' | 'denied' | 'error'  (+ 'off' / 'unsupported', derived below)
  const [state, setState] = useState({ status: 'waiting', position: null, error: '' })
  const lastSentRef = useRef({ at: 0, pos: null })
  const latestRef = useRef(null)

  const supported = typeof navigator !== 'undefined' && 'geolocation' in navigator

  useEffect(() => {
    if (!enabled || !supported) return
    let stopped = false
    const cfg = fast ? SETTINGS.fast : SETTINGS.normal

    const send = (pos, force = false) => {
      const now = Date.now()
      const last = lastSentRef.current
      const sinceLast = now - last.at
      if (sinceLast < MIN_GAP_MS) return // protects the server's rate limit
      const moved = last.pos ? metersBetween(last.pos, pos) : Infinity
      if (!force && sinceLast < cfg.sendEveryMs && moved < cfg.minMoveMeters) return

      lastSentRef.current = { at: now, pos }
      apiFetch('/api/mechanics/me/location', {
        method: 'PATCH',
        body: { latitude: pos.lat, longitude: pos.lng, accuracy: pos.accuracy },
      })
        .then(() => {
          if (!stopped) setState({ status: 'sharing', position: pos, error: '' })
        })
        .catch((err) => {
          if (!stopped) setState((s) => ({ ...s, status: 'error', error: err.message }))
        })
    }

    const watchId = navigator.geolocation.watchPosition(
      (p) => {
        const pos = {
          lat: Number(p.coords.latitude.toFixed(6)),
          lng: Number(p.coords.longitude.toFixed(6)),
          accuracy: Math.round(p.coords.accuracy || 0),
        }
        latestRef.current = pos
        send(pos)
      },
      (err) => {
        if (stopped) return
        setState((s) => ({
          ...s,
          status: err.code === 1 ? 'denied' : 'error',
          error: err.code === 1 ? 'Location permission was denied' : 'Could not get your location',
        }))
      },
      { enableHighAccuracy: true, maximumAge: fast ? 5000 : 15000, timeout: 30000 }
    )

    // Keep the location fresh even if the mechanic isn't moving
    const heartbeat = setInterval(() => {
      if (latestRef.current) send(latestRef.current, true)
    }, cfg.heartbeatMs)

    // While a customer is watching: ask the phone to keep the screen on.
    // (Browsers pause GPS when the screen turns off or the tab is hidden; this reduces that.)
    let wakeLock = null
    const requestWakeLock = async () => {
      if (!fast || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return
      try {
        wakeLock = await navigator.wakeLock.request('screen')
      } catch {
        // Not allowed on this device or browser: tracking still works while the page is open
      }
    }
    // Coming back to the tab: keep the screen on again and send a position right away
    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return
      requestWakeLock()
      if (latestRef.current) send(latestRef.current, true)
    }
    requestWakeLock()
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      stopped = true
      navigator.geolocation.clearWatch(watchId)
      clearInterval(heartbeat)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      wakeLock?.release().catch(() => {})
    }
  }, [enabled, supported, fast])

  if (!enabled) return { status: 'off', position: null, error: '' }
  if (!supported) return { status: 'unsupported', position: null, error: 'This browser cannot share location' }
  return state
}