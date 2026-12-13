// src/hooks/useMyDocuments.js
// The logged-in mechanic's verification documents (status only, never links),
// plus which documents their country needs (document_types, from the server).
// refresh() reloads them, e.g. after an upload.
import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../api/client'

export default function useMyDocuments() {
  const [state, setState] = useState({
    documents: [], documentTypes: [], country: '', complete: false, loading: true, error: '',
  })
  const [version, setVersion] = useState(0) // bump → load again

  useEffect(() => {
    let cancelled = false
    apiFetch('/api/mechanics/me/documents')
      .then((data) => {
        if (!cancelled) {
          setState({
            documents: data.documents || [],
            documentTypes: data.document_types || [],
            country: data.country || '',
            complete: Boolean(data.complete),
            loading: false,
            error: '',
          })
        }
      })
      .catch((err) => {
        if (!cancelled) setState((s) => ({ ...s, loading: false, error: err.message }))
      })
    return () => {
      cancelled = true
    }
  }, [version])

  const refresh = useCallback(() => setVersion((v) => v + 1), [])

  return { ...state, refresh }
}
