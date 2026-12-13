// src/hooks/useAdminMechanics.js
// Admin list of mechanics for one status tab (oldest first), PAGE_SIZE per page.
// "Keyed result": the result remembers which (status, offset) it belongs to,
// so the effect never calls setState directly in its body.
import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../api/client'

export const PAGE_SIZE = 20

// Display names for mechanics.country (used by the list and the detail page)
export const COUNTRY_NAMES = { PK: 'Pakistan', US: 'United States' }

export default function useAdminMechanics(status, offset) {
  const key = `${status}:${offset}`
  const [version, setVersion] = useState(0) // bump → load again
  const [result, setResult] = useState({ key: null, mechanics: [], total: 0, error: '' })

  useEffect(() => {
    let cancelled = false
    const params = new URLSearchParams({ status, limit: String(PAGE_SIZE), offset: String(offset) })
    apiFetch(`/api/admin/mechanics?${params}`)
      .then((data) => {
        if (!cancelled) setResult({ key, mechanics: data.mechanics || [], total: Number(data.total) || 0, error: '' })
      })
      .catch((err) => {
        if (!cancelled) setResult({ key, mechanics: [], total: 0, error: err.message })
      })
    return () => {
      cancelled = true
    }
  }, [key, status, offset, version])

  const refresh = useCallback(() => setVersion((v) => v + 1), [])
  const loading = result.key !== key
  return { ...(loading ? { mechanics: [], total: 0, error: '' } : result), loading, refresh }
}
