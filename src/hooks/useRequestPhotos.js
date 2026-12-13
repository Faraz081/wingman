// src/hooks/useRequestPhotos.js
// Photos of one request, with fresh signed links (they expire after 5 minutes).
//   role 'customer' → my own request:            GET /api/requests/:code/photos
//   role 'mechanic' → a job I may see:            GET /api/mechanics/jobs/:code/photos
// Does nothing while `code` is empty. refresh() loads again (new links).
import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../api/client'

const PATHS = {
  customer: (code) => `/api/requests/${encodeURIComponent(code)}/photos`,
  mechanic: (code) => `/api/mechanics/jobs/${encodeURIComponent(code)}/photos`,
}

export default function useRequestPhotos(code, role = 'customer') {
  const [version, setVersion] = useState(0) // bump → load again
  // "Keyed result": we remember which path + version the data belongs to,
  // so `loading` can be worked out during render (no setState in the effect body).
  const [result, setResult] = useState({ path: null, version: -1, photos: [], error: '' })

  const path = code && PATHS[role] ? PATHS[role](code) : null

  useEffect(() => {
    if (!path) return
    let cancelled = false
    apiFetch(path)
      .then((data) => {
        if (!cancelled) setResult({ path, version, photos: data.photos || [], error: '' })
      })
      .catch((err) => {
        // Old links are useless after an error, so we don't keep them
        if (!cancelled) setResult({ path, version, photos: [], error: err.message })
      })
    return () => {
      cancelled = true
    }
  }, [path, version])

  const refresh = useCallback(() => setVersion((v) => v + 1), [])

  // Keep showing the previous photos of the SAME request while a refresh loads (no flicker)
  const samePath = Boolean(path) && result.path === path
  return {
    photos: samePath ? result.photos : [],
    loading: Boolean(path) && !(samePath && result.version === version),
    error: samePath ? result.error : '',
    refresh,
  }
}
