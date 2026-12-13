import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import db from '../db.js'
import requireAuth from '../middleware/requireAuth.js'
import requireRole from '../middleware/requireRole.js'

const router = Router()

// Auto-provision table and indexes if not already present
let tableReady = false
async function ensureContactTable() {
  if (tableReady) return
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS contact_messages (
        id SERIAL PRIMARY KEY,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100),
        email VARCHAR(255) NOT NULL,
        phone VARCHAR(50),
        subject VARCHAR(200),
        message TEXT NOT NULL,
        region VARCHAR(10) DEFAULT 'pk',
        ip_address VARCHAR(100),
        status VARCHAR(30) DEFAULT 'unread',
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_contact_messages_email ON contact_messages(email);
      CREATE INDEX IF NOT EXISTS idx_contact_messages_region ON contact_messages(region);
      CREATE INDEX IF NOT EXISTS idx_contact_messages_status ON contact_messages(status);
      CREATE INDEX IF NOT EXISTS idx_contact_messages_created_at ON contact_messages(created_at DESC);
    `)
    tableReady = true
  } catch (err) {
    console.error('Failed to verify contact_messages table:', err.message)
  }
}

// Gentle rate limiting for public contact inquiries (max 10 submissions per 15 min per IP)
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many messages sent. Please wait a few minutes before trying again.' },
})

function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

// POST /api/contact → Submit a new contact message (Public)
router.post('/', contactLimiter, async (req, res) => {
  await ensureContactTable()

  try {
    const { firstName, lastName, email, phone, subject, message, region } = req.body || {}

    // Validation
    const cleanFirstName = typeof firstName === 'string' ? firstName.trim().slice(0, 100) : ''
    if (!cleanFirstName || cleanFirstName.length < 2) {
      return res.status(400).json({ message: 'Please enter your first name (at least 2 characters).' })
    }

    const cleanLastName = typeof lastName === 'string' ? lastName.trim().slice(0, 100) : null

    if (!email || !isValidEmail(email)) {
      return res.status(400).json({ message: 'Please provide a valid email address.' })
    }
    const cleanEmail = email.trim().toLowerCase().slice(0, 255)

    const cleanMessage = typeof message === 'string' ? message.trim().slice(0, 5000) : ''
    if (!cleanMessage || cleanMessage.length < 10) {
      return res.status(400).json({ message: 'Please enter a message of at least 10 characters.' })
    }

    const cleanPhone = phone && typeof phone === 'string' ? phone.trim().slice(0, 50) : null
    const cleanSubject = subject && typeof subject === 'string' ? subject.trim().slice(0, 200) : null

    // Determine region from payload or origin headers
    let cleanRegion = 'pk'
    if (region && typeof region === 'string' && (region.toLowerCase() === 'us' || region.toLowerCase() === 'pk')) {
      cleanRegion = region.toLowerCase()
    } else {
      const origin = req.headers.origin || req.headers.referer || ''
      if (origin.includes('gowingman.org') || origin.includes('/us')) {
        cleanRegion = 'us'
      }
    }

    const clientIp = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').toString().slice(0, 100)

    const insertResult = await db.query(
      `INSERT INTO contact_messages (first_name, last_name, email, phone, subject, message, region, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, first_name, last_name, email, phone, subject, region, status, created_at`,
      [cleanFirstName, cleanLastName, cleanEmail, cleanPhone, cleanSubject, cleanMessage, cleanRegion, clientIp]
    )

    const saved = insertResult.rows[0]

    return res.status(201).json({
      ok: true,
      message: 'Thank you! Your message has been received. Our team will get back to you shortly.',
      data: saved,
    })
  } catch (err) {
    console.error('Contact submission error:', err)
    return res.status(500).json({ message: 'Unable to submit your message at this time. Please try again.' })
  }
})

// GET /api/contact/messages → List customer inquiries (Admin only)
router.get('/messages', requireAuth, requireRole('admin'), async (req, res) => {
  await ensureContactTable()

  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200)
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0)
    const { region, status } = req.query

    const whereClauses = []
    const params = []

    if (region) {
      params.push(region.toLowerCase())
      whereClauses.push(`region = $${params.length}`)
    }

    if (status) {
      params.push(status.toLowerCase())
      whereClauses.push(`status = $${params.length}`)
    }

    const whereSQL = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : ''

    const countResult = await db.query(`SELECT COUNT(*) AS total FROM contact_messages ${whereSQL}`, params)
    const total = parseInt(countResult.rows[0]?.total || 0, 10)

    params.push(limit, offset)
    const querySQL = `
      SELECT id, first_name, last_name, email, phone, subject, message, region, status, created_at
      FROM contact_messages
      ${whereSQL}
      ORDER BY created_at DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}
    `

    const messagesResult = await db.query(querySQL, params)

    return res.json({
      total,
      limit,
      offset,
      messages: messagesResult.rows,
    })
  } catch (err) {
    console.error('List contact messages error:', err)
    return res.status(500).json({ message: 'Failed to retrieve contact messages.' })
  }
})

// PATCH /api/contact/messages/:id/status → Update status (Admin only)
router.patch('/messages/:id/status', requireAuth, requireRole('admin'), async (req, res) => {
  await ensureContactTable()

  try {
    const { id } = req.params
    const { status } = req.body || {}

    const allowedStatuses = ['unread', 'in_progress', 'replied', 'archived']
    if (!status || !allowedStatuses.includes(status.toLowerCase())) {
      return res.status(400).json({ message: `Status must be one of: ${allowedStatuses.join(', ')}` })
    }

    const result = await db.query(
      `UPDATE contact_messages SET status = $1 WHERE id = $2 RETURNING id, status`,
      [status.toLowerCase(), id]
    )

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Message not found.' })
    }

    return res.json({ ok: true, message: 'Status updated.', data: result.rows[0] })
  } catch (err) {
    console.error('Update contact status error:', err)
    return res.status(500).json({ message: 'Failed to update message status.' })
  }
})

export default router

