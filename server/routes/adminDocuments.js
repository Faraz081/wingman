import { Router } from 'express'
import db from '../db.js'
import {
  requireDocumentStorage, toAdminDocument, DOCUMENT_ORDER_SQL, documentTypeNames, isComplete,
} from '../documents.js'
import { writeAudit } from '../adminAudit.js'

// Admin-only view of mechanic verification documents.
// Mounted in app.js behind the admin guard (token role + database re-check).
const router = Router()

const MAX_INT = 2147483647 // PostgreSQL INTEGER

// ── GET /api/admin/mechanics/:mechanicId/documents → documents with 5-minute links ──
// :mechanicId is mechanics.id (not users.id)
router.get('/mechanics/:mechanicId/documents', requireDocumentStorage, async (req, res) => {
  try {
    const mechanicId = Number(req.params.mechanicId)
    if (!Number.isInteger(mechanicId) || mechanicId < 1 || mechanicId > MAX_INT) {
      return res.status(404).json({ message: 'Mechanic not found' })
    }
    const mechanic = await db.query('SELECT id, country FROM mechanics WHERE id = $1', [mechanicId])
    if (!mechanic.rows[0]) return res.status(404).json({ message: 'Mechanic not found' })
    const { country } = mechanic.rows[0]

    const result = await db.query(
      `SELECT id, doc_type, object_key, content_type, size_bytes, status,
              rejection_reason, uploaded_at, reviewed_at
       FROM mechanic_documents WHERE mechanic_id = $1
       ORDER BY ${DOCUMENT_ORDER_SQL}`,
      [mechanicId, documentTypeNames(country)]
    )
    const documents = await Promise.all(result.rows.map(toAdminDocument))
    // Links are handed out → log the view. If logging fails, no links are sent (500).
    await writeAudit(db, { adminUserId: req.user.id, action: 'documents_viewed', mechanicId })
    res.json({ country, complete: isComplete(result.rows, country), documents })
  } catch (err) {
    console.error('Admin documents error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router
