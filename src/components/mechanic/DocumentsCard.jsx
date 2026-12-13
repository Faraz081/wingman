// Mechanic verification documents: status per document + upload / replace.
// Browser checks are only for quick feedback; the server is the real check.
import { useId, useState } from 'react'
import { Car, FileCheck, IdCard, ShieldCheck } from 'lucide-react'
import { apiUpload } from '../../api/client'
import './DocumentsCard.css'

// Which documents (and their labels) come from the server, per the mechanic's country
// (server/config/documents.js). Only the icon is chosen here; unknown types get FileCheck.
const ICONS = {
  cnic_front: IdCard,
  cnic_back: IdCard,
  drivers_license_front: IdCard,
  drivers_license_back: IdCard,
  vehicle_registration: Car,
}

// Same limits as server/config/uploads.js (the server checks again)
const MAX_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']

const STATUS = {
  none: { label: 'Not uploaded', className: 'is-none' },
  pending: { label: 'Under review', className: 'is-pending' },
  approved: { label: 'Approved', className: 'is-approved' },
  rejected: { label: 'Rejected', className: 'is-rejected' },
}

function checkFile(file) {
  if (file.size > MAX_BYTES) return 'This file is larger than 5 MB'
  // Some browsers report no type: then the server decides
  if (file.type && !ALLOWED_TYPES.includes(file.type)) return 'Only JPG, PNG, WEBP or PDF files are allowed'
  return ''
}

function friendlyError(err) {
  return err.status ? err.message : 'Could not reach the server. Please check your connection and try again.'
}

function DocumentRow({ row, doc, readOnly, onUploaded }) {
  const inputId = useId()
  const [file, setFile] = useState(null)
  const [inputKey, setInputKey] = useState(0) // bump → fresh, empty file input
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState({ text: '', isError: false })

  const status = STATUS[doc?.status] || STATUS.none
  const problem = file ? checkFile(file) : ''

  const handlePick = (e) => {
    setFile(e.target.files?.[0] || null)
    setMessage({ text: '', isError: false })
  }

  const handleUpload = async () => {
    if (!file || problem) return
    setBusy(true)
    setMessage({ text: '', isError: false })
    try {
      const formData = new FormData()
      formData.append('file', file)
      const data = await apiUpload(`/api/mechanics/me/documents/${row.type}`, { method: 'PUT', formData })
      setFile(null)
      setInputKey((k) => k + 1)
      setMessage({ text: data.message || 'Uploaded', isError: false })
      onUploaded()
    } catch (err) {
      setMessage({ text: friendlyError(err), isError: true })
    } finally {
      setBusy(false)
    }
  }

  const Icon = ICONS[row.type] || FileCheck
  const TitleTag = readOnly ? 'span' : 'label'

  return (
    <li className="docs-card-row">
      <div className="docs-card-row-head">
        <Icon size={18} className="docs-card-row-icon" aria-hidden="true" />
        <TitleTag className="docs-card-row-title" {...(readOnly ? {} : { htmlFor: inputId })}>
          {row.label}
          {!row.required && ' (optional)'}
        </TitleTag>
        <span className={`docs-card-chip ${status.className}`}>{status.label}</span>
      </div>

      {doc?.status === 'rejected' && doc.rejection_reason && (
        <p className="docs-card-reason">Reason: {doc.rejection_reason}</p>
      )}

      {!readOnly && (
        <div className="docs-card-actions">
          <input
            key={inputKey}
            id={inputId}
            type="file"
            accept={ALLOWED_TYPES.join(',')}
            className="docs-card-input"
            onChange={handlePick}
            disabled={busy}
          />
          <button
            type="button"
            className="docs-card-btn"
            onClick={handleUpload}
            disabled={!file || !!problem || busy}
          >
            {busy ? 'Uploading…' : doc ? 'Replace' : 'Upload'}
          </button>
        </div>
      )}

      {problem && <p className="docs-card-msg is-error" role="alert">{problem}</p>}
      {message.text && (
        <p className={`docs-card-msg ${message.isError ? 'is-error' : 'is-ok'}`} role={message.isError ? 'alert' : 'status'}>
          {message.text}
        </p>
      )}
    </li>
  )
}

// onUploaded (optional): called after a successful upload, e.g. to reload the user
// (an upload moves a rejected mechanic back to pending on the server)
export default function DocumentsCard({ docs, approved = false, readOnly = false, onUploaded }) {
  const titleId = useId() // before the early return: same hook order on every render

  if (approved) {
    return (
      <section className="docs-card docs-card-verified" aria-label="Verification documents">
        <ShieldCheck size={20} aria-hidden="true" />
        <strong>Documents verified</strong>
      </section>
    )
  }

  const { documents, documentTypes, complete, loading, error, refresh } = docs
  const byType = (type) => documents.find((d) => d.doc_type === type)
  const required = documentTypes.filter((t) => t.required)
  const uploaded = required.filter((t) => byType(t.type)).length

  return (
    <section className="docs-card" aria-labelledby={titleId}>
      <div className="docs-card-header">
        <h3 id={titleId} className="docs-card-title">Verification documents</h3>
        {!loading && (
          <p className="docs-card-summary">
            {complete
              ? 'All documents uploaded — our team will review them.'
              : `${uploaded} of ${required.length} required documents uploaded. Your account can be reviewed once all of them are uploaded.`}
          </p>
        )}
      </div>

      {loading && <p className="docs-card-summary">Loading your documents…</p>}
      {error && <p className="docs-card-msg is-error" role="alert">{error}</p>}

      <ul className="docs-card-list">
        {documentTypes.map((row) => (
          <DocumentRow
            key={row.type} row={row} doc={byType(row.type)} readOnly={readOnly}
            onUploaded={() => { refresh(); onUploaded?.() }}
          />
        ))}
      </ul>

      {!readOnly && <p className="docs-card-hint">JPG, PNG, WEBP or PDF · max 5 MB per file</p>}
    </section>
  )
}
