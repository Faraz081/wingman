// /admin/mechanics — mechanics waiting for review (and the rejected/approved ones).
// Tab and page live in the URL (?status=pending&page=2): Back button and shared links work.
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import useAdminMechanics, { PAGE_SIZE, COUNTRY_NAMES } from '../../hooks/useAdminMechanics'
import { formatDate } from '../../utils/format'
import './AdminMechanics.css'

const TABS = [
  { status: 'pending', label: 'Pending' },
  { status: 'rejected', label: 'Rejected' },
  { status: 'approved', label: 'Approved' },
]

export default function AdminMechanics() {
  const [searchParams, setSearchParams] = useSearchParams()
  const status = TABS.some((t) => t.status === searchParams.get('status')) ? searchParams.get('status') : 'pending'
  const page = Math.max(1, Number.parseInt(searchParams.get('page'), 10) || 1)
  const { mechanics, total, loading, error, refresh } = useAdminMechanics(status, (page - 1) * PAGE_SIZE)
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const go = (next) => setSearchParams({ status: next.status ?? status, page: String(next.page ?? 1) })

  return (
    <div className="adm-page">
      <header className="adm-header">
        <Link to="/admin" className="adm-back"><ArrowLeft size={16} aria-hidden="true" /> Admin dashboard</Link>
        <div className="adm-title-row">
          <h1>Mechanic verification</h1>
          <button type="button" className="adm-btn adm-btn-ghost" onClick={refresh} disabled={loading}>
            <RefreshCw size={16} aria-hidden="true" /> Reload
          </button>
        </div>
        <p className="adm-muted">Oldest sign-ups first. Open a mechanic to check their documents.</p>
      </header>

      <div className="adm-tabs" role="tablist" aria-label="Verification status">
        {TABS.map((t) => (
          <button
            key={t.status} type="button" role="tab" aria-selected={t.status === status}
            className={`adm-tab ${t.status === status ? 'is-active' : ''}`}
            onClick={() => go({ status: t.status })}
          >
            {t.label}
          </button>
        ))}
      </div>

      <section className="adm-card" aria-busy={loading}>
        {error && <p className="adm-error" role="alert">{error}</p>}
        {loading && <p className="adm-muted" role="status">Loading…</p>}
        {!loading && !error && mechanics.length === 0 && <p className="adm-muted">No {status} mechanics.</p>}
        {!loading && mechanics.length > 0 && (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th scope="col">Mechanic</th>
                  <th scope="col">Country</th>
                  <th scope="col">Signed up</th>
                  <th scope="col">Documents</th>
                  <th scope="col">Ready</th>
                </tr>
              </thead>
              <tbody>
                {mechanics.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <Link to={`/admin/mechanics/${m.id}`} className="adm-link">{m.full_name || 'No name'}</Link>
                      <div className="adm-muted adm-small">{m.email}</div>
                    </td>
                    <td>{COUNTRY_NAMES[m.country] || m.country}</td>
                    <td>{formatDate(m.created_at)}</td>
                    <td>
                      {m.documents_uploaded}/{m.documents_required} uploaded
                      <div className="adm-muted adm-small">{m.documents_approved} approved</div>
                    </td>
                    <td>
                      {m.ready
                        ? <span className="adm-chip is-approved"><CheckCircle2 size={14} aria-hidden="true" /> Ready</span>
                        : <span className="adm-chip is-missing">Not yet</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pages > 1 && (
          <nav className="adm-pager" aria-label="Pages">
            <button type="button" className="adm-btn adm-btn-ghost" disabled={page <= 1} onClick={() => go({ page: page - 1 })}>
              <ChevronLeft size={16} aria-hidden="true" /> Previous
            </button>
            <span className="adm-muted">Page {page} of {pages} · {total} total</span>
            <button type="button" className="adm-btn adm-btn-ghost" disabled={page >= pages} onClick={() => go({ page: page + 1 })}>
              Next <ChevronRight size={16} aria-hidden="true" />
            </button>
          </nav>
        )}
      </section>
    </div>
  )
}
