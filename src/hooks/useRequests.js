import { useEffect, useState } from 'react'
import { apiFetch } from '../api/client'

// Loads one API path; reloads when the path changes.
// Keeps the previous data while new data loads (no flicker when filtering).
function useApiData(path) {
  const [result, setResult] = useState({ path: null, data: null, error: '' })

  useEffect(() => {
    let cancelled = false
    apiFetch(path)
      .then((data) => {
        if (!cancelled) setResult({ path, data, error: '' })
      })
      .catch((err) => {
        if (!cancelled) setResult({ path, data: null, error: err.message })
      })
    return () => {
      cancelled = true
    }
  }, [path])

  return { data: result.data, error: result.error, loading: result.path !== path }
}

// My current request (or null).
// Optional: useActiveRequest({ intervalMs: 15000 }) re-checks the server regularly.
export function useActiveRequest({ intervalMs = 0 } = {}) {
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!intervalMs) return
    const id = setInterval(() => setTick((t) => t + 1), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])

  // The ?t= part only changes the address so the data is fetched again
  const { data, loading, error } = useApiData(`/api/requests/active${tick ? `?t=${tick}` : ''}`)

  return {
    activeRequest: data?.request || null,
    loading,
    error,
    refresh: () => setTick((t) => t + 1),
  }
}

// My requests, newest first. status: all | active | completed | cancelled
export function useRequestHistory({ status = 'completed', service = '', limit = 20 } = {}) {
  const params = new URLSearchParams({ status, limit: String(limit) })
  if (service) params.set('service', service)
  const { data, loading, error } = useApiData(`/api/requests?${params}`)
  return { requests: data?.requests || [], total: data?.total || 0, loading, error }
}

// Numbers for the dashboard cards
export function useUserStats() {
  const { data, loading, error } = useApiData('/api/users/me/stats')
  return { stats: data?.stats || null, loading, error }
}

// Offers on one of my requests. Re-checks the server every `intervalMs`
// (simple polling until real-time updates are added).
export function useRequestOffers(code, { intervalMs = 10000 } = {}) {
  const [result, setResult] = useState({ code: null, offers: [], requestStatus: null, error: '' })
  const [tick, setTick] = useState(0)

  // Load (and re-load on every tick)
  useEffect(() => {
    if (!code) return
    let cancelled = false
    apiFetch(`/api/requests/${code}/offers`)
      .then((data) => {
        if (!cancelled) {
          setResult({ code, offers: data.offers, requestStatus: data.requestStatus, error: '' })
        }
      })
      .catch((err) => {
        if (!cancelled) setResult((prev) => ({ ...prev, code, error: err.message }))
      })
    return () => {
      cancelled = true
    }
  }, [code, tick])

  // Timer that triggers a reload
  useEffect(() => {
    if (!code) return
    const id = setInterval(() => setTick((t) => t + 1), intervalMs)
    return () => clearInterval(id)
  }, [code, intervalMs])

  const isCurrent = result.code === code
  return {
    offers: isCurrent ? result.offers : [],
    requestStatus: isCurrent ? result.requestStatus : null,
    error: isCurrent ? result.error : '',
    loading: Boolean(code) && !isCurrent,
    refresh: () => setTick((t) => t + 1),
  }
}