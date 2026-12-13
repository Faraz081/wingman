// src/hooks/useAdminMechanic.js
// One mechanic for the admin detail page:
//  - detail (profile + document statuses, NO links, not logged) loads automatically
//  - files (5-minute links) load ONLY when the admin clicks "Load files" (logged on the server)
//  - decisions: document approve/reject (always sends uploadedAt of the file the admin opened),
//    mechanic approve/reject
import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from '../api/client'

// Server links last 5 minutes; stop offering them 30 s earlier so a click never hits an expired link
export const LINK_LIFETIME_MS = 4.5 * 60 * 1000

const NO_FILES = { key: null, byType: {}, loadedAt: 0, loading: false, error: '' }

export default function useAdminMechanic(mechanicId) {
  const base = `/api/admin/mechanics/${encodeURIComponent(mechanicId)}`
  const [version, setVersion] = useState(0)
  const [detail, setDetail] = useState({ key: null, data: null, error: '', status: 0 })
  const [files, setFiles] = useState(NO_FILES)
  const [expiredCheck, setExpiredCheck] = useState(0) // set by a timer when links expire
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    apiFetch(base)
      .then((data) => {
        if (!cancelled) setDetail({ key: mechanicId, data, error: '', status: 200 })
      })
      .catch((err) => {
        if (!cancelled) setDetail({ key: mechanicId, data: null, error: err.message, status: err.status || 0 })
      })
    return () => {
      cancelled = true
    }
  }, [base, mechanicId, version])

  // When the links expire, re-render so the page stops showing them
  useEffect(() => {
    if (!files.loadedAt) return
    const wait = Math.max(0, files.loadedAt + LINK_LIFETIME_MS - Date.now())
    const timer = setTimeout(() => setExpiredCheck(Date.now()), wait)
    return () => clearTimeout(timer)
  }, [files.loadedAt])

  const loadFiles = useCallback(async () => {
    setFiles((f) => ({ ...f, loading: true, error: '' }))
    try {
      const data = await apiFetch(`${base}/documents`)
      const byType = Object.fromEntries((data.documents || []).map((d) => [d.doc_type, d]))
      setFiles({ key: mechanicId, byType, loadedAt: Date.now(), loading: false, error: '' })
    } catch (err) {
      setFiles({ ...NO_FILES, error: err.message })
    }
  }, [base, mechanicId])

  const refresh = useCallback(() => setVersion((v) => v + 1), [])

  // Runs one decision, then reloads the detail. Returns { ok, message }.
  const decide = useCallback(async (path, method, body) => {
    setBusy(true)
    try {
      await apiFetch(path, { method, body })
      return { ok: true }
    } catch (err) {
      return { ok: false, message: err.message, status: err.status }
    } finally {
      setBusy(false)
      setVersion((v) => v + 1)
    }
  }, [])

  const filesReady = files.key === mechanicId && files.loadedAt > 0
  const linksValid = filesReady && expiredCheck < files.loadedAt + LINK_LIFETIME_MS

  const decideDocument = useCallback(async (docType, status, rejectionReason) => {
    const file = files.byType[docType]
    if (!file) return { ok: false, message: 'Load the files and look at this document first.' }
    const result = await decide(`/api/admin/documents/${file.id}`, 'PATCH', {
      status,
      ...(status === 'rejected' ? { rejectionReason } : {}),
      uploadedAt: file.uploaded_at, // the file the admin opened (server: 409 if replaced since)
    })
    if (result.status === 409) setFiles(NO_FILES) // force a fresh look at the current file
    return result
  }, [files.byType, decide])

  const approveMechanic = useCallback(() => decide(`${base}/approve`, 'POST'), [base, decide])
  const rejectMechanic = useCallback((reason) => decide(`${base}/reject`, 'POST', { reason }), [base, decide])

  const current = detail.key === mechanicId
  return {
    data: current ? detail.data : null,
    error: current ? detail.error : '',
    notFound: current && detail.status === 404,
    loading: !current,
    refresh,
    files: filesReady ? files.byType : {},
    filesLoading: files.loading,
    filesError: files.error,
    linksValid,
    loadFiles,
    busy,
    decideDocument,
    approveMechanic,
    rejectMechanic,
  }
}
