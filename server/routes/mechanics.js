import { Router } from 'express'
import db from '../db.js'
import requireAuth from '../middleware/requireAuth.js'
import requireRole from '../middleware/requireRole.js'
import rateLimit from 'express-rate-limit'
import { notifyUser } from '../socket.js'
import { LOCATION_FRESH_MINUTES, ACTIVE_JOB_STATUSES } from '../config/matching.js'
import { closeJobChat } from '../chat/index.js'
import { notifyCustomerOfLocation } from '../tracking.js'
import { requireStorage, listPhotos } from '../photos.js'
import { uploadDocument, processDocument, BadUploadError, perUserUploadLimiter } from '../uploads.js'
import { putObject, documentsBucket } from '../storage.js'
import {
  requireDocumentStorage, newDocumentKey, toMechanicDocument, isComplete, deleteDocumentQuietly,
  DOCUMENT_ORDER_SQL, documentTypeNames,
} from '../documents.js'
import { DOCUMENT_UPLOAD_STATUSES } from '../config/uploads.js'
import { ALL_DOCUMENT_TYPES, documentTypesFor } from '../config/documents.js'

const router = Router()

// Every route here: logged in AND role = mechanic
router.use(requireAuth, requireRole('mechanic'))

// Load the mechanic's profile once for every route (req.mechanic)
router.use(async (req, res, next) => {
  try {
    const result = await db.query(
      'SELECT id, verification_status, is_available, country FROM mechanics WHERE user_id = $1',
      [req.user.id]
    )
    if (!result.rows[0]) return res.status(404).json({ message: 'Mechanic profile not found' })
    req.mechanic = result.rows[0]
    next()
  } catch (err) {
    next(err)
  }
})



const PLATFORM_FEE_RATE = 0.05 // 5% Wingman fee (from the mechanic dashboard design)

// A job as the assigned mechanic sees it (customer contact included)
const JOB_SELECT = `
  SELECT
    r.id, r.request_code, r.status, r.urgency, r.location_text,
    r.latitude::float8 AS latitude, r.longitude::float8 AS longitude,
    r.notes, r.service_details, r.vehicle_details, r.vehicle_label,
    r.quoted_price, r.final_price, r.eta_minutes,
    r.created_at, r.accepted_at, r.en_route_at, r.arrived_at,
    r.started_at, r.completed_at, r.cancelled_at,
    json_build_object('slug', s.slug, 'name', s.name, 'icon', s.icon) AS service,
    json_build_object('id', cu.id, 'full_name', cu.full_name, 'phone', cu.phone, 'avatar_url', cu.avatar_url) AS customer,
    (SELECT json_build_object('rating', rv.rating, 'comment', rv.comment, 'created_at', rv.created_at)
       FROM reviews rv WHERE rv.request_id = r.id) AS review
  FROM service_requests r
  JOIN service_types s ON s.id = r.service_type_id
  JOIN users cu ON cu.id = r.user_id
`



// Max 20 location updates per minute (a phone sends ~2/min normally)
const locationLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many location updates. Please slow down.' },
})

// Checks a lat/lng pair. Returns { lat, lng } or { error }
function cleanCoords(rawLat, rawLng) {
  const lat = Number(rawLat)
  const lng = Number(rawLng)
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return { error: 'Invalid GPS coordinates' }
  }
  return { lat, lng }
}

// Allowed next step for each status, and which time column it fills
const NEXT_STEP = {
  accepted: { next: 'en_route', column: 'en_route_at' },
  en_route: { next: 'arrived', column: 'arrived_at' },
  arrived: { next: 'in_progress', column: 'started_at' },
  in_progress: { next: 'completed', column: 'completed_at' },
}

const netOf = (gross) => Math.round((gross || 0) * (1 - PLATFORM_FEE_RATE))

// ── Mechanic profile ──
const PROFILE_SELECT = `
  SELECT m.id, u.id AS user_id, u.full_name, u.email, u.phone, u.avatar_url,
         m.tools, m.services, m.verification_status, m.rejection_reason, m.verified_at,
         m.is_available, m.workshop_name, m.workshop_address, m.experience_years,
         m.service_radius_km, m.unit_label, m.vehicle_info, m.vehicle_plate,
         m.rating::float8 AS rating, m.rating_count, m.created_at, m.updated_at
  FROM mechanics m
  JOIN users u ON u.id = m.user_id
  WHERE m.id = $1
`

const PLATE_REGEX = /^[A-Z0-9\- ]{2,20}$/
const MAX_TOOLS = 30

// Text field: trims, empty → null, checks length. Returns { value } or { error }
function cleanText(raw, max, label) {
  if (raw === null || raw === undefined) return { value: null }
  if (typeof raw !== 'string') return { error: `${label} must be text` }
  const value = raw.trim()
  if (value.length > max) return { error: `${label} is too long (max ${max} characters)` }
  return { value: value || null }
}

// Whole number in a range (null allowed if optional)
function cleanInt(raw, min, max, label, { optional = true } = {}) {
  if (raw === null || raw === undefined || raw === '') {
    return optional ? { value: null } : { error: `${label} is required` }
  }
  const n = Number(raw)
  if (!Number.isInteger(n) || n < min || n > max) {
    return { error: `${label} must be a whole number between ${min} and ${max}` }
  }
  return { value: n }
}

// Tools list: trims, removes empties/duplicates, at least 1, max 30
function cleanTools(raw) {
  if (!Array.isArray(raw)) return { error: 'Tools must be a list' }
  const tools = [...new Set(raw.filter((t) => typeof t === 'string').map((t) => t.trim()).filter(Boolean))]
  if (tools.length === 0) return { error: 'Please keep at least one tool' }
  if (tools.length > MAX_TOOLS) return { error: `You can list up to ${MAX_TOOLS} tools` }
  if (tools.some((t) => t.length > 60)) return { error: 'Each tool name must be 60 characters or less' }
  return { value: tools }
}

// Only approved mechanics may see jobs or send offers
function requireApproved(req, res, next) {
  if (req.mechanic.verification_status !== 'approved') {
    return res.status(403).json({ message: 'Your account is still under review' })
  }
  next()
}

// ── GET /api/mechanics/me → my mechanic profile ──
router.get('/me', async (req, res) => {
  try {
    const result = await db.query(PROFILE_SELECT, [req.mechanic.id])
    res.json({ mechanic: result.rows[0] })
  } catch (err) {
    console.error('Mechanic profile error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── PATCH /api/mechanics/me → update my profile (only the fields sent) ──
// Allowed even while pending: a complete profile helps approval.
// Name/phone are updated via PATCH /api/users/me (shared with customers).
router.patch('/me', async (req, res) => {
  try {
    const body = req.body || {}
    const updates = {} // column → value

    const textFields = [
      ['workshopName', 'workshop_name', 100, 'Workshop name'],
      ['workshopAddress', 'workshop_address', 200, 'Workshop address'],
      ['vehicleInfo', 'vehicle_info', 100, 'Service vehicle'],
    ]
    for (const [key, column, max, label] of textFields) {
      if (!(key in body)) continue
      const r = cleanText(body[key], max, label)
      if (r.error) return res.status(400).json({ message: r.error })
      updates[column] = r.value
    }

    if ('vehiclePlate' in body) {
      const r = cleanText(body.vehiclePlate, 20, 'Vehicle plate')
      if (r.error) return res.status(400).json({ message: r.error })
      const plate = r.value ? r.value.toUpperCase().replace(/\s+/g, ' ') : null
      if (plate && !PLATE_REGEX.test(plate)) {
        return res.status(400).json({ message: 'Vehicle plate can only contain letters, numbers, spaces and dashes' })
      }
      updates.vehicle_plate = plate
    }

    if ('experienceYears' in body) {
      const r = cleanInt(body.experienceYears, 0, 60, 'Years of experience')
      if (r.error) return res.status(400).json({ message: r.error })
      updates.experience_years = r.value
    }

    if ('serviceRadiusKm' in body) {
      const r = cleanInt(body.serviceRadiusKm, 1, 100, 'Service radius (km)', { optional: false })
      if (r.error) return res.status(400).json({ message: r.error })
      updates.service_radius_km = r.value
    }

    if ('tools' in body) {
      const r = cleanTools(body.tools)
      if (r.error) return res.status(400).json({ message: r.error })
      updates.tools = r.value
    }

    if ('services' in body) {
      if (!Array.isArray(body.services)) {
        return res.status(400).json({ message: 'Services must be a list of service codes' })
      }
      const wanted = [...new Set(body.services.map(String))]
      const valid = await db.query(
        'SELECT slug FROM service_types WHERE is_active = TRUE AND slug = ANY($1)',
        [wanted]
      )
      const validSlugs = valid.rows.map((r) => r.slug)
      const unknown = wanted.filter((s) => !validSlugs.includes(s))
      if (unknown.length) {
        return res.status(400).json({ message: `Unknown service: ${unknown.join(', ')}` })
      }
      updates.services = wanted
    }

    const columns = Object.keys(updates)
    if (columns.length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' })
    }

    // Column names come from our own list above, never from the user
    const values = Object.values(updates)
    const setParts = columns.map((col, i) => `${col} = $${i + 1}`)
    values.push(req.mechanic.id)

    await db.query(
      `UPDATE mechanics SET ${setParts.join(', ')}, updated_at = NOW() WHERE id = $${values.length}`,
      values
    )

    const result = await db.query(PROFILE_SELECT, [req.mechanic.id])
    res.json({ message: 'Profile updated', mechanic: result.rows[0] })
  } catch (err) {
    console.error('Update mechanic profile error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})
// ── PATCH /api/mechanics/me/availability → go On Duty / Offline ──
router.patch('/me/availability', async (req, res) => {
  try {
    const { isAvailable } = req.body || {}
    if (typeof isAvailable !== 'boolean') {
      return res.status(400).json({ message: 'isAvailable must be true or false' })
    }
    if (isAvailable && req.mechanic.verification_status !== 'approved') {
      return res.status(403).json({ message: 'You can go On Duty once your account is approved' })
    }

    const result = await db.query(
      `UPDATE mechanics SET is_available = $1, updated_at = NOW()
       WHERE id = $2 RETURNING is_available`,
      [isAvailable, req.mechanic.id]
    )
    res.json({
      message: isAvailable ? 'You are now On Duty' : 'You are now Offline',
      isAvailable: result.rows[0].is_available,
    })
  } catch (err) {
    console.error('Availability error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── PATCH /api/mechanics/me/location → save my current GPS (while On Duty) ──
// Body: { latitude, longitude, accuracy? (metres) }
router.patch('/me/location', locationLimiter, requireApproved, async (req, res) => {
  try {
    if (!req.mechanic.is_available) {
      return res.status(400).json({ message: 'Go On Duty to share your location' })
    }

    const coords = cleanCoords(req.body?.latitude, req.body?.longitude)
    if (coords.error) return res.status(400).json({ message: coords.error })

    let accuracy = null
    if (req.body?.accuracy !== undefined && req.body?.accuracy !== null) {
      accuracy = Math.round(Number(req.body.accuracy))
      if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 100000) accuracy = null
    }

    // ST_MakePoint takes (longitude, latitude) — longitude first!
    const result = await db.query(
      `UPDATE mechanics
       SET last_location = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
           last_location_at = NOW(),
           last_location_accuracy_m = $3
       WHERE id = $4
       RETURNING last_location_at`,
      [coords.lng, coords.lat, accuracy, req.mechanic.id]
    )
    // Live tracking: tell the customer of my active job where I am (only while on the way)
    await notifyCustomerOfLocation(req.mechanic.id, {
      lat: coords.lat,
      lng: coords.lng,
      accuracy,
      at: result.rows[0].last_location_at,
    })

    res.json({ message: 'Location updated', updatedAt: result.rows[0].last_location_at })
  } catch (err) {
    console.error('Update location error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── Verification documents ──
const LOCKED = 'Your documents are locked after approval. Please contact support.'
const documentUploadLimiter = perUserUploadLimiter() // per logged-in mechanic

// Checks the document type for MY country BEFORE multer reads the file, so a
// wrong type never costs a 5 MB upload. After the rate limiter on purpose:
// refused attempts still count towards the limit.
function checkDocumentType(req, res, next) {
  const type = String(req.params.type)
  const mine = documentTypeNames(req.mechanic.country)
  if (!ALL_DOCUMENT_TYPES.includes(type)) {
    return res.status(400).json({ message: `Unknown document type. Use one of: ${mine.join(', ')}` })
  }
  if (!mine.includes(type)) {
    return res.status(400).json({ message: `This document is not used in your country. Use one of: ${mine.join(', ')}` })
  }
  next()
}

// ── PUT /api/mechanics/me/documents/:type → upload or replace one document (multipart "file") ──
// Only types of my country; allowed while my verification is pending or rejected; locked after approval.
router.put('/me/documents/:type', requireDocumentStorage, documentUploadLimiter, checkDocumentType, uploadDocument, async (req, res) => {
  const type = String(req.params.type)
  if (!req.file) return res.status(400).json({ message: 'Please choose a file' })
  if (!DOCUMENT_UPLOAD_STATUSES.includes(req.mechanic.verification_status)) {
    return res.status(409).json({ message: LOCKED })
  }

  let doc
  try {
    doc = await processDocument(req.file.buffer)
  } catch (err) {
    if (err instanceof BadUploadError) return res.status(400).json({ message: err.message })
    console.error('Document upload (prepare) error:', err)
    return res.status(500).json({ message: 'Server error' })
  }

  const key = newDocumentKey(req.mechanic.id, doc.ext)
  try {
    await putObject(documentsBucket(), key, doc.buffer, doc.contentType)
  } catch (err) {
    console.error('Document upload (storage) error:', err)
    return res.status(500).json({ message: 'Could not save the file. Please try again.' })
  }

  const client = await db.pool.connect()
  let saved
  let oldKey = null
  try {
    await client.query('BEGIN')
    // Lock MY mechanic row: my uploads take turns (even the very first one of a type),
    // and an approval happening right now can't be overtaken
    const me = await client.query('SELECT verification_status FROM mechanics WHERE id = $1 FOR UPDATE', [req.mechanic.id])
    if (!DOCUMENT_UPLOAD_STATUSES.includes(me.rows[0].verification_status)) {
      await client.query('ROLLBACK')
      await deleteDocumentQuietly(key)
      return res.status(409).json({ message: LOCKED })
    }
    // A rejected mechanic who uploads again goes back into the admin queue
    if (me.rows[0].verification_status === 'rejected') {
      await client.query(
        `UPDATE mechanics SET verification_status = 'pending', rejection_reason = NULL, updated_at = NOW()
         WHERE id = $1`,
        [req.mechanic.id]
      )
    }

    const old = await client.query(
      'SELECT object_key FROM mechanic_documents WHERE mechanic_id = $1 AND doc_type = $2 FOR UPDATE',
      [req.mechanic.id, type]
    )
    oldKey = old.rows[0]?.object_key ?? null

    const result = await client.query(
      `INSERT INTO mechanic_documents (mechanic_id, doc_type, object_key, content_type, size_bytes)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (mechanic_id, doc_type) DO UPDATE
         SET object_key = EXCLUDED.object_key, content_type = EXCLUDED.content_type,
             size_bytes = EXCLUDED.size_bytes, status = 'pending', rejection_reason = NULL,
             uploaded_at = NOW(), reviewed_by = NULL, reviewed_at = NULL,
             expires_at = NULL -- a new file has no reviewed expiry date yet
       RETURNING doc_type, status, uploaded_at, rejection_reason`,
      [req.mechanic.id, type, key, doc.contentType, doc.sizeBytes]
    )
    saved = result.rows[0]
    await client.query('COMMIT')
  } catch (err) {
    await client.query('ROLLBACK').catch(() => { })
    await deleteDocumentQuietly(key)
    console.error('Document upload (save) error:', err)
    return res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }

  // Only after COMMIT: the old file is no longer referenced
  if (oldKey) await deleteDocumentQuietly(oldKey)

  res.status(oldKey ? 200 : 201).json({
    message: oldKey ? 'Document replaced' : 'Document uploaded',
    document: toMechanicDocument(saved),
  })
})

// ── GET /api/mechanics/me/documents → which documents my country needs, mine (no links), complete? ──
router.get('/me/documents', async (req, res) => {
  try {
    const { country } = req.mechanic
    const result = await db.query(
      `SELECT doc_type, status, rejection_reason, uploaded_at
       FROM mechanic_documents WHERE mechanic_id = $1
       ORDER BY ${DOCUMENT_ORDER_SQL}`,
      [req.mechanic.id, documentTypeNames(country)]
    )
    res.json({
      country,
      document_types: documentTypesFor(country),
      documents: result.rows.map(toMechanicDocument),
      complete: isComplete(result.rows, country),
    })
  } catch (err) {
    console.error('My documents error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── GET /api/mechanics/jobs/open → requests waiting for offers, near me ──
// Rules:
//  • only services I offer (if I picked any)
//  • if I shared a fresh location: only requests within my radius (requests without GPS still shown)
//  • emergencies first, then nearest, then newest
router.get('/jobs/open', requireApproved, async (req, res) => {
  try {
    const result = await db.query(
      `WITH me AS (
         SELECT last_location AS loc,
                (last_location IS NOT NULL
                  AND last_location_at > NOW() - make_interval(mins => $2)) AS has_loc,
                service_radius_km,
                services
         FROM mechanics WHERE id = $1
       ),
       pending AS (
         SELECT r.*,
                CASE WHEN r.latitude IS NOT NULL AND r.longitude IS NOT NULL
                     THEN ST_SetSRID(ST_MakePoint(r.longitude::float8, r.latitude::float8), 4326)::geography
                END AS point
         FROM service_requests r
         WHERE r.status = 'pending'
       )
       SELECT
         p.request_code, p.status, p.urgency, p.location_text,
         p.latitude::float8 AS latitude, p.longitude::float8 AS longitude,
         p.notes, p.service_details, p.vehicle_details, p.vehicle_label, p.created_at,
         json_build_object(
           'slug', s.slug, 'name', s.name, 'icon', s.icon,
           'min_price', s.min_price, 'max_price', s.max_price
         ) AS service,
         split_part(cu.full_name, ' ', 1) AS customer_first_name,
         CASE WHEN me.has_loc AND p.point IS NOT NULL
              THEN ROUND((ST_Distance(me.loc, p.point) / 1000)::numeric, 1)::float8
         END AS distance_km,
         (SELECT COUNT(*)::int FROM request_offers o
            WHERE o.request_id = p.id AND o.status = 'pending') AS offers_count,
         (SELECT json_build_object(
                   'id', o.id, 'price', o.price, 'eta_minutes', o.eta_minutes,
                   'message', o.message, 'status', o.status)
            FROM request_offers o
            WHERE o.request_id = p.id AND o.mechanic_id = $1
              AND o.status IN ('pending', 'accepted')
            LIMIT 1) AS my_offer
       FROM pending p
       CROSS JOIN me
       JOIN service_types s ON s.id = p.service_type_id
       JOIN users cu ON cu.id = p.user_id
       WHERE
         (cardinality(me.services) = 0 OR s.slug = ANY(me.services))
         AND (
           NOT me.has_loc
           OR p.point IS NULL
           OR ST_DWithin(me.loc, p.point, me.service_radius_km * 1000)
         )
       ORDER BY (p.urgency = 'high') DESC, distance_km ASC NULLS LAST, p.created_at DESC
       LIMIT 50`,
      [req.mechanic.id, LOCATION_FRESH_MINUTES]
    )

    const me = await db.query(
      `SELECT service_radius_km,
              (last_location IS NOT NULL
                AND last_location_at > NOW() - make_interval(mins => $2)) AS has_loc
       FROM mechanics WHERE id = $1`,
      [req.mechanic.id, LOCATION_FRESH_MINUTES]
    )

    res.json({
      jobs: result.rows,
      locationUsed: me.rows[0].has_loc, // false → frontend should ask to share location
      radiusKm: me.rows[0].service_radius_km,
    })
  } catch (err) {
    console.error('Open jobs error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── POST /api/mechanics/jobs/:code/offers → send an offer ──
router.post('/jobs/:code/offers', requireApproved, async (req, res) => {
  try {
    const code = String(req.params.code).toUpperCase()
    const { price, etaMinutes, message } = req.body || {}

    const priceNum = Number(price)
    const etaNum = Number(etaMinutes)
    if (!Number.isInteger(priceNum) || priceNum < 100 || priceNum > 500000) {
      return res.status(400).json({ message: 'Price must be a whole number between 100 and 500,000 PKR' })
    }
    if (!Number.isInteger(etaNum) || etaNum < 1 || etaNum > 240) {
      return res.status(400).json({ message: 'ETA must be between 1 and 240 minutes' })
    }
    if (message !== undefined && message !== null && (typeof message !== 'string' || message.length > 300)) {
      return res.status(400).json({ message: 'Message must be text up to 300 characters' })
    }

    if (!req.mechanic.is_available) {
      return res.status(400).json({ message: 'Go On Duty to send offers' })
    }

    const busy = await db.query(
      'SELECT request_code FROM service_requests WHERE mechanic_id = $1 AND status = ANY($2) LIMIT 1',
      [req.mechanic.id, ACTIVE_JOB_STATUSES]
    )
    if (busy.rows[0]) {
      return res.status(400).json({
        message: `Finish your current job (${busy.rows[0].request_code}) before sending new offers`,
      })
    }

    const requestResult = await db.query(
      'SELECT id, status, user_id FROM service_requests WHERE request_code = $1',
      [code]
    )
    const request = requestResult.rows[0]
    if (!request) return res.status(404).json({ message: 'Request not found' })
    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'This request is no longer accepting offers' })
    }

    const inserted = await db.query(
      `INSERT INTO request_offers (request_id, mechanic_id, price, eta_minutes, message)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, price, eta_minutes, message, status, created_at`,
      [request.id, req.mechanic.id, priceNum, etaNum, message?.trim() || null]
    )
    notifyUser(request.user_id, 'offer:new', { code })
    res.status(201).json({ message: 'Offer sent', offer: inserted.rows[0] })
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        message: 'You already sent an offer on this request. Withdraw it to send a new one.',
      })
    }
    console.error('Send offer error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── DELETE /api/mechanics/jobs/:code/offers → withdraw my pending offer ──
router.delete('/jobs/:code/offers', requireApproved, async (req, res) => {
  try {
    const code = String(req.params.code).toUpperCase()
    const result = await db.query(
      `UPDATE request_offers o
       SET status = 'withdrawn', updated_at = NOW()
       FROM service_requests r
       WHERE o.request_id = r.id AND r.request_code = $1
         AND o.mechanic_id = $2 AND o.status = 'pending'
       RETURNING o.id, r.user_id AS customer_user_id`,
      [code, req.mechanic.id]
    )
    if (!result.rows[0]) return res.status(404).json({ message: 'No pending offer to withdraw' })

    notifyUser(result.rows[0].customer_user_id, 'offer:withdrawn', { code })
    res.json({ message: 'Offer withdrawn' })
  } catch (err) {
    console.error('Withdraw offer error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── GET /api/mechanics/jobs/current → my active job (or null) ──
router.get('/jobs/current', requireApproved, async (req, res) => {
  try {
    const result = await db.query(
      `${JOB_SELECT} WHERE r.mechanic_id = $1 AND r.status = ANY($2) LIMIT 1`,
      [req.mechanic.id, ACTIVE_JOB_STATUSES]
    )
    res.json({ job: result.rows[0] || null })
  } catch (err) {
    console.error('Current job error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── GET /api/mechanics/jobs/:code/photos → photos of a request I may see ──
// Any approved mechanic while it's pending (to price an offer); afterwards only the assigned one.
router.get('/jobs/:code/photos', requireStorage, requireApproved, async (req, res) => {
  try {
    const code = String(req.params.code).toUpperCase()
    const found = await db.query(
      `SELECT id FROM service_requests
       WHERE request_code = $1 AND (status = 'pending' OR mechanic_id = $2)`,
      [code, req.mechanic.id] // mechanics.id, not users.id
    )
    if (!found.rows[0]) return res.status(404).json({ message: 'Job not found' })
    res.json({ photos: await listPhotos(found.rows[0].id) })
  } catch (err) {
    console.error('Mechanic photos error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── PATCH /api/mechanics/jobs/:code/status → move my job to its next step ──
// Body: { "status": "en_route" | "arrived" | "in_progress" | "completed" }
router.patch('/jobs/:code/status', requireApproved, async (req, res) => {
  try {
    const code = String(req.params.code).toUpperCase()
    const wanted = String(req.body?.status || '')

    const current = await db.query(
      'SELECT id, status, user_id FROM service_requests WHERE request_code = $1 AND mechanic_id = $2',
      [code, req.mechanic.id]
    )
    const job = current.rows[0]
    if (!job) return res.status(404).json({ message: 'Job not found' })

    const step = NEXT_STEP[job.status]
    if (!step) return res.status(400).json({ message: `This job is already ${job.status}` })
    if (wanted !== step.next) {
      return res.status(400).json({ message: `Next step for this job is "${step.next}"` })
    }

    // step.column comes from our own list above, never from the user
    const updated = await db.query(
      `UPDATE service_requests
       SET status = $1, ${step.column} = NOW(), updated_at = NOW()
           ${step.next === 'completed' ? ', final_price = quoted_price' : ''}
       WHERE id = $2 AND status = $3
       RETURNING id`,
      [step.next, job.id, job.status]
    )
    if (!updated.rows[0]) {
      return res.status(409).json({ message: 'This job was just updated. Please refresh.' })
    }
    notifyUser(job.user_id, 'job:status', { code, status: step.next })

    if (step.next === 'completed') {
      try {
        await closeJobChat(String(job.id))
      } catch (chatErr) {
        console.error('Failed to close job chat:', chatErr)
      }
    }

    const full = await db.query(`${JOB_SELECT} WHERE r.id = $1`, [job.id])
    const labels = {
      en_route: 'Marked as on the way',
      arrived: 'Marked as arrived',
      in_progress: 'Repair started',
      completed: 'Job completed — great work!',
    }
    res.json({ message: labels[step.next], job: full.rows[0] })
  } catch (err) {
    console.error('Job status error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── GET /api/mechanics/jobs/history → my finished jobs ──
router.get('/jobs/history', requireApproved, async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50)
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0)

    const total = await db.query(
      `SELECT COUNT(*)::int AS total FROM service_requests
       WHERE mechanic_id = $1 AND status IN ('completed', 'cancelled')`,
      [req.mechanic.id]
    )
    const result = await db.query(
      `${JOB_SELECT}
       WHERE r.mechanic_id = $1 AND r.status IN ('completed', 'cancelled')
       ORDER BY COALESCE(r.completed_at, r.cancelled_at) DESC
       LIMIT $2 OFFSET $3`,
      [req.mechanic.id, limit, offset]
    )

    // Past customers: name only (no phone), plus earnings per job
    const jobs = result.rows.map((job) => ({
      ...job,
      customer: { full_name: job.customer.full_name, avatar_url: job.customer.avatar_url },
      platform_fee: job.final_price ? job.final_price - netOf(job.final_price) : 0,
      net_earned: netOf(job.final_price),
    }))

    res.json({ jobs, total: total.rows[0].total, limit, offset })
  } catch (err) {
    console.error('Job history error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── GET /api/mechanics/me/stats → numbers for the mechanic dashboard ──
router.get('/me/stats', async (req, res) => {
  try {
    const jobs = await db.query(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'completed')::int AS jobs_completed,
         COALESCE(SUM(final_price) FILTER (WHERE status = 'completed'), 0)::int AS gross_earnings,
         COALESCE(SUM(final_price) FILTER (
           WHERE status = 'completed'
             AND completed_at >= (date_trunc('day', NOW() AT TIME ZONE 'Asia/Karachi') AT TIME ZONE 'Asia/Karachi')
         ), 0)::int AS gross_today
       FROM service_requests
       WHERE mechanic_id = $1`,
      [req.mechanic.id]
    )
    const offers = await db.query(
      `SELECT
         COUNT(*) FILTER (WHERE status <> 'withdrawn')::int AS offers_sent,
         COUNT(*) FILTER (WHERE status = 'accepted')::int   AS offers_accepted
       FROM request_offers
       WHERE mechanic_id = $1`,
      [req.mechanic.id]
    )
    const profile = await db.query(
      'SELECT rating::float8 AS rating, rating_count FROM mechanics WHERE id = $1',
      [req.mechanic.id]
    )

    const j = jobs.rows[0]
    const o = offers.rows[0]
    res.json({
      stats: {
        jobs_completed: j.jobs_completed,
        gross_earnings: j.gross_earnings,
        platform_fee: j.gross_earnings - netOf(j.gross_earnings),
        net_earnings: netOf(j.gross_earnings),
        net_today: netOf(j.gross_today),
        offers_sent: o.offers_sent,
        offers_accepted: o.offers_accepted,
        acceptance_rate: o.offers_sent ? Math.round((o.offers_accepted / o.offers_sent) * 100) : null,
        rating: profile.rows[0].rating,
        rating_count: profile.rows[0].rating_count,
      },
    })
  } catch (err) {
    console.error('Mechanic stats error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router