// /admin/mechanics/:id — one mechanic: profile, documents (open + decide), final decision.
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, FileSearch, RefreshCw } from 'lucide-react'
import useAdminMechanic from '../../hooks/useAdminMechanic'
import { COUNTRY_NAMES } from '../../hooks/useAdminMechanics'
import { formatDate, formatDateTime } from '../../utils/format'
import './AdminMechanics.css'

const STATUS = {
  missing: { label: 'Not uploaded', className: 'is-missing' },
  pending: { label: 'Waiting for review', className: 'is-pending' },
  approved: { label: 'Approved', className: 'is-approved' },
  rejected: { label: 'Rejected', className: 'is-rejected' },
}

// services/tools may be arrays, JSON, or text — show them as plain text
function listText(value) {
  if (Array.isArray(value)) return value.length ? value.join(', ') : '—'
  if (value && typeof value === 'object') return Object.keys(value).join(', ') || '—'
  return value ? String(value) : '—'
}

// A small inline "reason" form (instead of window.prompt): accessible and has a length limit
function ReasonForm({ label, maxLength, busy, onSubmit, onCancel }) {
  const [reason, setReason] = useState('')
  const trimmed = reason.trim()
  return (
    <form className="adm-reason" onSubmit={(e) => { e.preventDefault(); if (trimmed) onSubmit(trimmed) }}>
      <label className="adm-small">
        {label}
        <textarea value={reason} maxLength={maxLength} rows={2} required onChange={(e) => setReason(e.target.value)} autoFocus />
      </label>
      <div className="adm-actions">
        <span className="adm-muted adm-small">{reason.length}/{maxLength}</span>
        <button type="button" className="adm-btn adm-btn-ghost" onClick={onCancel} disabled={busy}>Cancel</button>
        <button type="submit" className="adm-btn adm-btn-danger" disabled={busy || !trimmed}>Confirm reject</button>
      </div>
    </form>
  )
}

export default function AdminMechanicDetail() {
  const { id } = useParams()
  const validId = /^\d{1,10}$/.test(id || '') ? id : '0' // '0' → server answers 404
  const m = useAdminMechanic(validId)
  const [rejectingDoc, setRejectingDoc] = useState('') // doc type with an open reason form
  const [rejectingMechanic, setRejectingMechanic] = useState(false)
  const [message, setMessage] = useState({ text: '', isError: false })

  const show = (result, okText) => setMessage(result.ok ? { text: okText, isError: false } : { text: result.message, isError: true })

  if (m.loading) return <div className="adm-page"><p className="adm-muted" role="status">Loading…</p></div>
  if (m.notFound || !m.data) {
    return (
      <div className="adm-page">
        <Link to="/admin/mechanics" className="adm-back"><ArrowLeft size={16} aria-hidden="true" /> All mechanics</Link>
        <p className="adm-error" role="alert">{m.notFound ? 'Mechanic not found.' : m.error}</p>
      </div>
    )
  }

  const { mechanic, document_types: types, documents, documents_required: required, documents_approved: approvedCount, ready } = m.data
  const byType = Object.fromEntries(documents.map((d) => [d.doc_type, d]))
  const isPending = mechanic.verification_status === 'pending'
  const isApproved = mechanic.verification_status === 'approved'
  const mStatus = STATUS[mechanic.verification_status] || STATUS.pending

  const onDecideDoc = async (type, status, reason) => {
    const result = await m.decideDocument(type, status, reason)
    if (result.ok) setRejectingDoc('')
    show(result, status === 'approved' ? 'Document approved.' : 'Document rejected.')
  }
  const onApproveMechanic = async () => {
    if (!window.confirm(`Approve ${mechanic.full_name || 'this mechanic'}? They can then receive jobs.`)) return
    show(await m.approveMechanic(), 'Mechanic approved.')
  }
  const onRejectMechanic = async (reason) => {
    const result = await m.rejectMechanic(reason)
    if (result.ok) setRejectingMechanic(false)
    show(result, 'Mechanic rejected.')
  }

  return (
    <div className="adm-page">
      <header className="adm-header">
        <Link to={`/admin/mechanics?status=${mechanic.verification_status}`} className="adm-back">
          <ArrowLeft size={16} aria-hidden="true" /> All mechanics
        </Link>
        <div className="adm-title-row">
          <h1>{mechanic.full_name || 'No name'}</h1>
          <span className={`adm-chip ${mStatus.className}`}>{mechanic.verification_status}</span>
          <button type="button" className="adm-btn adm-btn-ghost" onClick={m.refresh} disabled={m.busy}>
            <RefreshCw size={16} aria-hidden="true" /> Reload
          </button>
        </div>
      </header>

      <p className={message.isError ? 'adm-error' : 'adm-success'} role="status" aria-live="polite">{message.text}</p>

      <section className="adm-card" aria-labelledby="adm-profile">
        <h2 id="adm-profile">Profile</h2>
        <dl className="adm-dl">
          <dt>Email</dt><dd>{mechanic.email}</dd>
          <dt>Phone</dt><dd>{mechanic.phone || '—'}</dd>
          <dt>Country</dt><dd>{COUNTRY_NAMES[mechanic.country] || mechanic.country}</dd>
          <dt>Workshop</dt><dd>{mechanic.workshop_name || '—'}</dd>
          <dt>Experience</dt><dd>{mechanic.experience_years != null ? `${mechanic.experience_years} years` : '—'}</dd>
          <dt>Services</dt><dd>{listText(mechanic.services)}</dd>
          <dt>Tools</dt><dd>{listText(mechanic.tools)}</dd>
          <dt>Signed up</dt><dd>{formatDate(mechanic.created_at)}</dd>
          {mechanic.verified_at && (<><dt>Decision on</dt><dd>{formatDateTime(mechanic.verified_at)}</dd></>)}
          {mechanic.rejection_reason && (<><dt>Rejection reason</dt><dd>{mechanic.rejection_reason}</dd></>)}
        </dl>
      </section>

      <section className="adm-card" aria-labelledby="adm-docs">
        <div className="adm-title-row">
          <h2 id="adm-docs">Documents ({approvedCount}/{required} approved)</h2>
          <button type="button" className="adm-btn adm-btn-primary" onClick={m.loadFiles} disabled={m.filesLoading}>
            <FileSearch size={16} aria-hidden="true" /> {m.linksValid ? 'Load files again' : 'Load files'}
          </button>
        </div>
        <p className="adm-muted adm-small">
          Loading files is recorded in the audit log. Links work for 5 minutes. Look at a file before you decide.
        </p>
        {m.filesError && <p className="adm-error" role="alert">{m.filesError}</p>}

        <ul className="adm-doc-list">
          {types.map((t) => {
            const doc = byType[t.type]
            const st = STATUS[doc?.status || 'missing']
            const file = m.files[t.type]
            const canDecide = Boolean(doc && file && m.linksValid && !isApproved && !m.busy)
            return (
              <li key={t.type} className="adm-doc">
                <div className="adm-doc-main">
                  <strong>{t.label}</strong>
                  <span className={`adm-chip ${st.className}`}>{st.label}</span>
                  {doc && <span className="adm-muted adm-small">Uploaded {formatDateTime(doc.uploaded_at)}</span>}
                </div>
                {doc?.rejection_reason && <p className="adm-small adm-reason-text">Reason: {doc.rejection_reason}</p>}

                {doc && (
                  <div className="adm-actions">
                    {file && m.linksValid
                      ? <a className="adm-btn adm-btn-ghost" href={file.url} target="_blank" rel="noopener noreferrer">
                          <ExternalLink size={16} aria-hidden="true" /> Open <span className="adm-sr">{t.label} (new tab)</span>
                        </a>
                      : <span className="adm-muted adm-small">Load files to open</span>}
                    <button type="button" className="adm-btn adm-btn-success" disabled={!canDecide || doc.status === 'approved'}
                      onClick={() => onDecideDoc(t.type, 'approved')}>Approve</button>
                    <button type="button" className="adm-btn adm-btn-danger" disabled={!canDecide || doc.status === 'rejected'}
                      onClick={() => setRejectingDoc(t.type)}>Reject</button>
                  </div>
                )}
                {rejectingDoc === t.type && (
                  <ReasonForm label="Why is this document rejected? (the mechanic sees this)" maxLength={500} busy={m.busy}
                    onSubmit={(reason) => onDecideDoc(t.type, 'rejected', reason)} onCancel={() => setRejectingDoc('')} />
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <section className="adm-card" aria-labelledby="adm-decision">
        <h2 id="adm-decision">Decision</h2>
        {isApproved && <p className="adm-muted">Approved. Revoking an approval is not available yet.</p>}
        {mechanic.verification_status === 'rejected' && (
          <p className="adm-muted">Rejected. The mechanic goes back to Pending when they upload a new document.</p>
        )}
        {isPending && (
          <>
            {!ready && <p className="adm-muted adm-small">Approve every required document first ({approvedCount}/{required} approved).</p>}
            <div className="adm-actions">
              <button type="button" className="adm-btn adm-btn-success" disabled={!ready || m.busy} onClick={onApproveMechanic}>
                Approve mechanic
              </button>
              <button type="button" className="adm-btn adm-btn-danger" disabled={m.busy} onClick={() => setRejectingMechanic(true)}>
                Reject mechanic
              </button>
            </div>
            {rejectingMechanic && (
              <ReasonForm label="Why is this mechanic rejected? (the mechanic sees this)" maxLength={200} busy={m.busy}
                onSubmit={onRejectMechanic} onCancel={() => setRejectingMechanic(false)} />
            )}
          </>
        )}
      </section>
    </div>
  )
}
