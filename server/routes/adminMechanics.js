// Admin review of mechanics: list, detail, document decisions, approve / reject.
// Mounted in app.js behind the admin guard. Every decision: ONE transaction,
// the mechanic row locked FOR UPDATE (the same lock the mechanic's uploads take),
// an audit row in the same transaction, the live event only after COMMIT.
import { Router } from 'express'
import db from '../db.js'
import { notifyUser } from '../socket.js'
import { documentTypesFor } from '../config/documents.js'
import { DOCUMENT_ORDER_SQL, documentTypeNames, isComplete } from '../documents.js'
import { writeAudit } from '../adminAudit.js'

const router = Router()

const MAX_INT = 2147483647 // PostgreSQL INTEGER
const LIST_STATUSES = ['pending', 'approved', 'rejected']
const DECISIONS = ['approved', 'rejected']
const MECHANIC_REASON_MAX = 200 // mechanics.rejection_reason is VARCHAR(200)
const DOCUMENT_REASON_MAX = 500

const toId = (raw) => {
  const n = Number(raw)
  return Number.isInteger(n) && n >= 1 && n <= MAX_INT ? n : null
}

function cleanReason(raw, max) {
  if (typeof raw !== 'string' || !raw.trim()) return { error: 'Please give a reason' }
  const reason = raw.trim()
  if (reason.length > max) return { error: `The reason can be at most ${max} characters` }
  return { reason }
}

// Required documents of the mechanic's country that are NOT approved yet
function notApproved(country, docs) {
  const status = new Map(docs.map((d) => [d.doc_type, d.status]))
  return documentTypesFor(country)
    .filter((d) => d.required && status.get(d.type) !== 'approved')
    .map((d) => `${d.type} (${status.get(d.type) || 'missing'})`)
}

// Counts shown in the list and on the detail page
function summary(country, docs) {
  const required = documentTypesFor(country).filter((d) => d.required).map((d) => d.type)
  const status = new Map(docs.map((d) => [d.doc_type, d.status]))
  return {
    documents_required: required.length,
    documents_uploaded: required.filter((t) => status.has(t)).length,
    documents_approved: required.filter((t) => status.get(t) === 'approved').length,
    complete: isComplete(docs, country),
    // A country without a list is never ready (same rule as isComplete)
    ready: required.length > 0 && notApproved(country, docs).length === 0,
  }
}

// Shared shape of every decision: BEGIN → work(client) → COMMIT, ROLLBACK on error.
// work() returns { status, body } to reply with, plus optional notify = [userId, event, data].
// A refused decision (status >= 300) is rolled back: no audit row, no live event.
async function inTransaction(res, label, work) {
  const client = await db.pool.connect()
  let result
  try {
    await client.query('BEGIN')
    result = await work(client)
    await client.query(result.status < 300 ? 'COMMIT' : 'ROLLBACK')
  } catch (err) {
    await client.query('ROLLBACK').catch(() => { })
    console.error(`${label} error:`, err)
    return res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
  if (result.status < 300 && result.notify) notifyUser(...result.notify) // only after COMMIT
  res.status(result.status).json(result.body)
}

// ── GET /api/admin/mechanics?status=pending&limit=20&offset=0 → oldest first, no links ──
router.get('/mechanics', async (req, res) => {
  const status = req.query.status === undefined ? 'pending' : String(req.query.status)
  if (!LIST_STATUSES.includes(status)) {
    return res.status(400).json({ message: 'status must be pending, approved or rejected' })
  }
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50)
  const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0)
  try {
    const count = await db.query(
      'SELECT COUNT(*)::int AS total FROM mechanics WHERE verification_status = $1', [status]
    )
    const result = await db.query(
      `SELECT m.id, u.full_name, u.email, m.country, m.created_at,
              COALESCE(json_agg(json_build_object('doc_type', d.doc_type, 'status', d.status))
                       FILTER (WHERE d.id IS NOT NULL), '[]') AS docs
       FROM mechanics m
       JOIN users u ON u.id = m.user_id
       LEFT JOIN mechanic_documents d ON d.mechanic_id = m.id
       WHERE m.verification_status = $1
       GROUP BY m.id, u.id
       ORDER BY m.created_at, m.id
       LIMIT $2 OFFSET $3`,
      [status, limit, offset]
    )
    res.json({
      mechanics: result.rows.map(({ docs, ...m }) => ({ ...m, verification_status: status, ...summary(m.country, docs) })),
      total: count.rows[0].total,
    })
  } catch (err) {
    console.error('Admin mechanics list error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── GET /api/admin/mechanics/:mechanicId → profile + document statuses (no links, not logged) ──
router.get('/mechanics/:mechanicId', async (req, res) => {
  const mechanicId = toId(req.params.mechanicId)
  if (!mechanicId) return res.status(404).json({ message: 'Mechanic not found' })
  try {
    const found = await db.query(
      `SELECT m.id, u.full_name, u.email, u.phone, m.country, m.verification_status, m.rejection_reason,
              m.verified_at, m.created_at, m.services, m.tools, m.workshop_name, m.experience_years
       FROM mechanics m JOIN users u ON u.id = m.user_id
       WHERE m.id = $1`,
      [mechanicId]
    )
    const mechanic = found.rows[0]
    if (!mechanic) return res.status(404).json({ message: 'Mechanic not found' })
    const docs = await db.query(
      `SELECT id, doc_type, status, rejection_reason, uploaded_at, reviewed_at
       FROM mechanic_documents WHERE mechanic_id = $1
       ORDER BY ${DOCUMENT_ORDER_SQL}`,
      [mechanicId, documentTypeNames(mechanic.country)]
    )
    res.json({
      mechanic,
      document_types: documentTypesFor(mechanic.country),
      documents: docs.rows,
      ...summary(mechanic.country, docs.rows),
    })
  } catch (err) {
    console.error('Admin mechanic detail error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── PATCH /api/admin/documents/:documentId → { status, rejectionReason?, uploadedAt? } ──
router.patch('/documents/:documentId', async (req, res) => {
  const documentId = toId(req.params.documentId)
  if (!documentId) return res.status(404).json({ message: 'Document not found' })
  const body = req.body || {}
  if (!DECISIONS.includes(body.status)) {
    return res.status(400).json({ message: 'status must be approved or rejected' })
  }
  let reason = null
  if (body.status === 'rejected') {
    const r = cleanReason(body.rejectionReason, DOCUMENT_REASON_MAX)
    if (r.error) return res.status(400).json({ message: r.error })
    reason = r.reason
  }
  // The file version the admin was shown (optional; the admin page always sends it)
  let seenAt = null
  if (body.uploadedAt !== undefined) {
    seenAt = new Date(body.uploadedAt)
    if (typeof body.uploadedAt !== 'string' || Number.isNaN(seenAt.getTime())) {
      return res.status(400).json({ message: 'uploadedAt must be a date' })
    }
  }

  await inTransaction(res, 'Admin document decision', async (client) => {
    const found = await client.query('SELECT mechanic_id FROM mechanic_documents WHERE id = $1', [documentId])
    if (!found.rows[0]) return { status: 404, body: { message: 'Document not found' } }
    // Lock the MECHANIC first (same order as the upload route → they take turns, no deadlock)
    const m = (await client.query(
      'SELECT id, user_id, verification_status FROM mechanics WHERE id = $1 FOR UPDATE',
      [found.rows[0].mechanic_id]
    )).rows[0]
    if (m.verification_status === 'approved') {
      return { status: 409, body: { message: 'This mechanic is already approved; their documents are locked' } }
    }
    const doc = (await client.query(
      'SELECT id, doc_type, uploaded_at FROM mechanic_documents WHERE id = $1 AND mechanic_id = $2',
      [documentId, m.id]
    )).rows[0]
    if (!doc) return { status: 404, body: { message: 'Document not found' } }
    if (seenAt && seenAt.getTime() !== doc.uploaded_at.getTime()) {
      return { status: 409, body: { message: 'This document was replaced. Please look at the new file first.' } }
    }

    const updated = await client.query(
      `UPDATE mechanic_documents
       SET status = $1, rejection_reason = $2, reviewed_by = $3, reviewed_at = NOW()
       WHERE id = $4
       RETURNING id, doc_type, status, rejection_reason, uploaded_at, reviewed_at`,
      [body.status, reason, req.user.id, documentId]
    )
    const saved = updated.rows[0]
    await writeAudit(client, {
      adminUserId: req.user.id,
      action: body.status === 'approved' ? 'document_approved' : 'document_rejected',
      mechanicId: m.id,
      documentId,
      docType: saved.doc_type,
      documentUploadedAt: saved.uploaded_at,
      reason,
    })
    return {
      status: 200,
      body: { message: body.status === 'approved' ? 'Document approved' : 'Document rejected', document: saved },
      notify: [m.user_id, 'document:reviewed', { type: saved.doc_type, status: saved.status }],
    }
  })
})

// ── POST /api/admin/mechanics/:mechanicId/approve → only if EVERY required document is approved ──
router.post('/mechanics/:mechanicId/approve', async (req, res) => {
  const mechanicId = toId(req.params.mechanicId)
  if (!mechanicId) return res.status(404).json({ message: 'Mechanic not found' })

  await inTransaction(res, 'Admin approve mechanic', async (client) => {
    const m = (await client.query(
      'SELECT id, user_id, country, verification_status FROM mechanics WHERE id = $1 FOR UPDATE',
      [mechanicId]
    )).rows[0]
    if (!m) return { status: 404, body: { message: 'Mechanic not found' } }
    if (m.verification_status !== 'pending') {
      return { status: 409, body: { message: `Only pending mechanics can be approved (this one is ${m.verification_status})` } }
    }
    const docs = (await client.query(
      'SELECT doc_type, status FROM mechanic_documents WHERE mechanic_id = $1', [m.id]
    )).rows
    if (!summary(m.country, docs).ready) {
      const open = notApproved(m.country, docs)
      return {
        status: 409,
        body: {
          message: open.length
            ? `Not all required documents are approved: ${open.join(', ')}`
            : 'No verification documents are configured for this country',
        },
      }
    }
    await client.query(
      `UPDATE mechanics SET verification_status = 'approved', verified_at = NOW(),
              rejection_reason = NULL, updated_at = NOW()
       WHERE id = $1`,
      [m.id]
    )
    await writeAudit(client, { adminUserId: req.user.id, action: 'mechanic_approved', mechanicId: m.id })
    return {
      status: 200,
      body: { message: 'Mechanic approved', mechanic: { id: m.id, verification_status: 'approved' } },
      notify: [m.user_id, 'mechanic:verification', { status: 'approved' }],
    }
  })
})

// ── POST /api/admin/mechanics/:mechanicId/reject → { reason } (documents are NOT touched) ──
router.post('/mechanics/:mechanicId/reject', async (req, res) => {
  const mechanicId = toId(req.params.mechanicId)
  if (!mechanicId) return res.status(404).json({ message: 'Mechanic not found' })
  const r = cleanReason((req.body || {}).reason, MECHANIC_REASON_MAX)
  if (r.error) return res.status(400).json({ message: r.error })

  await inTransaction(res, 'Admin reject mechanic', async (client) => {
    const m = (await client.query(
      'SELECT id, user_id, verification_status FROM mechanics WHERE id = $1 FOR UPDATE', [mechanicId]
    )).rows[0]
    if (!m) return { status: 404, body: { message: 'Mechanic not found' } }
    if (m.verification_status !== 'pending') {
      // Revoking an approved mechanic is out of scope (active jobs, chat, On Duty)
      return { status: 409, body: { message: `Only pending mechanics can be rejected (this one is ${m.verification_status})` } }
    }
    await client.query(
      `UPDATE mechanics SET verification_status = 'rejected', rejection_reason = $2,
              is_available = FALSE, updated_at = NOW()
       WHERE id = $1`,
      [m.id, r.reason]
    )
    await writeAudit(client, { adminUserId: req.user.id, action: 'mechanic_rejected', mechanicId: m.id, reason: r.reason })
    return {
      status: 200,
      body: { message: 'Mechanic rejected', mechanic: { id: m.id, verification_status: 'rejected' } },
      notify: [m.user_id, 'mechanic:verification', { status: 'rejected' }],
    }
  })
})

export default router
