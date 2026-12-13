import { Router } from 'express'
import db from '../db.js'
import requireAuth from '../middleware/requireAuth.js'
import requireRole from '../middleware/requireRole.js'
import { notifyUser } from '../socket.js'
import { notifyNearbyMechanics } from '../requestNotifications.js'
import { openJobChat, closeJobChat } from '../chat/index.js'
import { REVIEW_WINDOW_DAYS, REVIEW_COMMENT_MAX } from '../config/reviews.js'
import { TRACKING_STATUSES } from '../config/tracking.js'
import { trackingInfo } from '../tracking.js'
import { uploadPhotos, processImage, BadUploadError, perUserUploadLimiter } from '../uploads.js'
import { photosBucket, putObject, deleteObject } from '../storage.js'
import { requireStorage, newPhotoKey, toPublicPhoto, listPhotos, deleteObjectsQuietly } from '../photos.js'
import {
  MAX_PHOTOS_PER_REQUEST, PHOTO_UPLOAD_STATUSES, PHOTO_DELETE_STATUSES,
} from '../config/uploads.js'

const router = Router()
router.use(requireAuth, requireRole('customer')) // customers only

// Statuses grouped the way the app shows them
const STATUS_GROUPS = {
  active: ['pending', 'accepted', 'en_route', 'arrived', 'in_progress'],
  completed: ['completed'],
  cancelled: ['cancelled'],
}

// One request + its service + its mechanic, in a single query
const REQUEST_SELECT = `
  SELECT
    r.id, r.request_code, r.status, r.urgency, r.mechanic_id,
    r.location_text, r.latitude, r.longitude, r.notes, r.photo_url,
    r.vehicle_label, r.vehicle_details, r.service_details,
    r.quoted_price, r.final_price, r.eta_minutes,
    r.created_at, r.accepted_at, r.en_route_at, r.arrived_at,
    r.started_at, r.completed_at, r.cancelled_at, r.cancel_reason,
    json_build_object(
      'slug', s.slug,
      'name', s.name,
      'icon', s.icon,
      'short_description', s.short_description,
      'min_price', s.min_price,
      'max_price', s.max_price,
      'eta_min_minutes', s.eta_min_minutes,
      'eta_max_minutes', s.eta_max_minutes
    ) AS service,
    CASE WHEN mc.id IS NULL THEN NULL ELSE json_build_object(
      'id', mc.id,
      'user_id', mc.user_id,
      'full_name', mu.full_name,
      'avatar_url', mu.avatar_url,
      'phone', mu.phone,
      'unit_label', mc.unit_label,
      'vehicle_info', mc.vehicle_info,
      'vehicle_plate', mc.vehicle_plate,
      'rating', mc.rating::float8,
      'rating_count', mc.rating_count
    ) END AS mechanic,
    (SELECT json_build_object('rating', rv.rating, 'comment', rv.comment, 'created_at', rv.created_at)
       FROM reviews rv WHERE rv.request_id = r.id) AS review,
    (r.status = 'completed'
      AND r.mechanic_id IS NOT NULL
      AND r.completed_at > NOW() - make_interval(days => ${REVIEW_WINDOW_DAYS})
      AND NOT EXISTS (SELECT 1 FROM reviews rv2 WHERE rv2.request_id = r.id)) AS can_review
  FROM service_requests r
  JOIN service_types s ON s.id = r.service_type_id
  LEFT JOIN mechanics mc ON (mc.id = r.mechanic_id OR mc.user_id = r.mechanic_id)
  LEFT JOIN users mu ON mu.id = mc.user_id
`

// One offer + the mechanic who made it
const OFFER_SELECT = `
  SELECT
    o.id, o.price, o.eta_minutes, o.message, o.status, o.created_at,
    json_build_object(
      'id', mc.id,
      'full_name', mu.full_name,
      'avatar_url', mu.avatar_url,
      'unit_label', mc.unit_label,
      'vehicle_info', mc.vehicle_info,
      'vehicle_plate', mc.vehicle_plate,
      'rating', mc.rating::float8,
      'rating_count', mc.rating_count,
      'tools', mc.tools,
      'completed_jobs', (
        SELECT COUNT(*)::int FROM service_requests sr
        WHERE sr.mechanic_id = mc.id AND sr.status = 'completed'
      )
    ) AS mechanic
  FROM request_offers o
  JOIN mechanics mc ON mc.id = o.mechanic_id
  JOIN users mu ON mu.id = mc.user_id
`

// ── Validation for new requests ──
const VEHICLE_TYPES = ['car', 'suv', 'pickup', 'van', 'motorcycle', 'truck']
const URGENCY_LEVELS = ['normal', 'high']

// Only these service-specific answers are accepted (anything else is ignored)
const SERVICE_DETAIL_RULES = {
  spareTire: ['yes-trunk', 'no-spare', 'completely-shredded'],
  affectedTire: ['Front Left', 'Front Right', 'Rear Left', 'Rear Right', 'Multiple Wheels Affected'],
}

function cleanText(value, max) {
  if (value === null || value === undefined) return ''
  if (typeof value !== 'string') return null // wrong type
  const text = value.trim()
  return text.length > max ? null : text
}

// Checks a typed-in vehicle. Returns { vehicle } or { error }
function cleanManualVehicle(raw) {
  if (!raw || typeof raw !== 'object') {
    return { error: 'Please choose a saved vehicle or enter your vehicle details' }
  }
  const make = cleanText(raw.make, 50)
  const model = cleanText(raw.model, 50)
  const color = cleanText(raw.color, 30)
  const plate = cleanText(raw.plateNumber, 20)

  if (!make) return { error: 'Vehicle make is required (max 50 characters)' }
  if (!model) return { error: 'Vehicle model is required (max 50 characters)' }
  if (color === null) return { error: 'Color is too long (max 30 characters)' }
  if (plate === null) return { error: 'Plate number is too long (max 20 characters)' }

  let year = null
  if (raw.year !== undefined && raw.year !== null && raw.year !== '') {
    year = Number(raw.year)
    const maxYear = new Date().getFullYear() + 1
    if (!Number.isInteger(year) || year < 1950 || year > maxYear) {
      return { error: `Year must be between 1950 and ${maxYear}` }
    }
  }

  const vehicleType = raw.vehicleType ? String(raw.vehicleType).toLowerCase() : 'car'
  if (!VEHICLE_TYPES.includes(vehicleType)) {
    return { error: `Vehicle type must be one of: ${VEHICLE_TYPES.join(', ')}` }
  }

  return {
    vehicle: {
      make,
      model,
      year,
      color: color || null,
      plate_number: plate ? plate.toUpperCase() : null,
      vehicle_type: vehicleType,
    },
  }
}

// "Honda Civic • LEC-4421"
function vehicleLabel(v) {
  return `${v.make} ${v.model}${v.plate_number ? ` • ${v.plate_number}` : ''}`
}

// ── GET /api/requests/active → my current request (or null) ──
router.get('/active', async (req, res) => {
  try {
    const result = await db.query(
      `${REQUEST_SELECT}
       WHERE r.user_id = $1 AND r.status = ANY($2)
       ORDER BY r.created_at DESC
       LIMIT 1`,
      [req.user.id, STATUS_GROUPS.active]
    )
    res.json({ request: result.rows[0] || null })
  } catch (err) {
    console.error('Active request error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── GET /api/requests → my requests, newest first ──
// Optional query: ?status=all|active|completed|cancelled &service=<slug> &limit=20 &offset=0
router.get('/', async (req, res) => {
  try {
    const status = String(req.query.status || 'all')
    if (status !== 'all' && !STATUS_GROUPS[status]) {
      return res.status(400).json({ message: 'status must be all, active, completed or cancelled' })
    }

    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50)
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0)

    const conditions = ['r.user_id = $1']
    const params = [req.user.id]

    if (status !== 'all') {
      params.push(STATUS_GROUPS[status])
      conditions.push(`r.status = ANY($${params.length})`)
    }
    if (req.query.service) {
      params.push(String(req.query.service))
      conditions.push(`s.slug = $${params.length}`)
    }

    const where = conditions.join(' AND ')

    const countResult = await db.query(
      `SELECT COUNT(*)::int AS total
       FROM service_requests r
       JOIN service_types s ON s.id = r.service_type_id
       WHERE ${where}`,
      params
    )

    const listResult = await db.query(
      `${REQUEST_SELECT}
       WHERE ${where}
       ORDER BY r.created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    )

    res.json({
      requests: listResult.rows,
      total: countResult.rows[0].total,
      limit,
      offset,
    })
  } catch (err) {
    console.error('List requests error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── GET /api/requests/:code → one of my requests, e.g. RQ-3004 ──
router.get('/:code', async (req, res) => {
  try {
    const code = String(req.params.code).toUpperCase()
    const result = await db.query(
      `${REQUEST_SELECT}
       WHERE r.user_id = $1 AND r.request_code = $2`,
      [req.user.id, code]
    )
    if (!result.rows[0]) return res.status(404).json({ message: 'Request not found' })
    res.json({ request: result.rows[0] })
  } catch (err) {
    console.error('Get request error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── POST /api/requests → create a new help request (customers only) ──
router.post('/', requireRole('customer'), async (req, res) => {
  try {
    const body = req.body || {}
    const userId = req.user.id

    // 1. Service must exist and be active
    const serviceResult = await db.query(
      'SELECT id FROM service_types WHERE slug = $1 AND is_active = TRUE',
      [String(body.serviceSlug || '')]
    )
    const service = serviceResult.rows[0]
    if (!service) return res.status(400).json({ message: 'Please choose a valid service' })

    // 2. Location text is required; GPS is optional but must be valid
    const locationText = cleanText(body.locationText, 200)
    if (!locationText || locationText.length < 3) {
      return res.status(400).json({ message: 'Please enter your location (3–200 characters)' })
    }

    let latitude = null
    let longitude = null
    if (body.latitude !== undefined && body.latitude !== null) {
      latitude = Number(body.latitude)
      longitude = Number(body.longitude)
      if (
        !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
        latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180
      ) {
        return res.status(400).json({ message: 'Invalid GPS coordinates' })
      }
    }

    // 3. Vehicle: a saved one (must be mine) OR typed-in details
    let vehicleId = null
    let vehicle
    if (body.vehicleId) {
      const owned = await db.query(
        `SELECT id, make, model, year, color, plate_number, vehicle_type
         FROM vehicles WHERE id = $1 AND user_id = $2`,
        [Number(body.vehicleId), userId]
      )
      if (!owned.rows[0]) return res.status(400).json({ message: 'Selected vehicle not found' })
      const { id, ...details } = owned.rows[0]
      vehicleId = id
      vehicle = details
    } else {
      const cleaned = cleanManualVehicle(body.vehicle)
      if (cleaned.error) return res.status(400).json({ message: cleaned.error })
      vehicle = cleaned.vehicle
    }

    // 4. Urgency + notes
    const urgency = body.urgency ? String(body.urgency) : 'normal'
    if (!URGENCY_LEVELS.includes(urgency)) {
      return res.status(400).json({ message: 'Urgency must be normal or high' })
    }
    const notes = cleanText(body.notes, 1000)
    if (notes === null) return res.status(400).json({ message: 'Notes are too long (max 1000 characters)' })

    // 5. Service-specific answers: only known keys + allowed values
    const serviceDetails = {}
    const rawDetails = body.serviceDetails && typeof body.serviceDetails === 'object' ? body.serviceDetails : {}
    for (const [key, allowed] of Object.entries(SERVICE_DETAIL_RULES)) {
      if (rawDetails[key] === undefined || rawDetails[key] === null || rawDetails[key] === '') continue
      if (!allowed.includes(rawDetails[key])) {
        return res.status(400).json({ message: `Invalid value for ${key}` })
      }
      serviceDetails[key] = rawDetails[key]
    }

    // 6. Save (database blocks a 2nd active request for the same user)
    const inserted = await db.query(
      `INSERT INTO service_requests
         (user_id, service_type_id, vehicle_id, vehicle_label, vehicle_details, service_details,
          urgency, location_text, latitude, longitude, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING id`,
      [
        userId, service.id, vehicleId, vehicleLabel(vehicle), vehicle, serviceDetails,
        urgency, locationText, latitude, longitude, notes || null,
      ]
    )

    // 7. Reply with the full request (same shape as the GET routes)
    const created = await db.query(`${REQUEST_SELECT} WHERE r.id = $1`, [inserted.rows[0].id])

    // 8. Ping matching nearby mechanics (never throws)
    await notifyNearbyMechanics(inserted.rows[0].id, 'request:new', created.rows[0].request_code)

    res.status(201).json({ message: 'Request sent', request: created.rows[0] })
  } catch (err) {
    if (err.code === '23505' && err.constraint === 'uniq_one_active_request_per_user') {
      const active = await db.query(
        `SELECT request_code FROM service_requests
         WHERE user_id = $1 AND status = ANY($2) LIMIT 1`,
        [req.user.id, STATUS_GROUPS.active]
      )
      const code = active.rows[0]?.request_code
      return res.status(409).json({
        message: `You already have an active request${code ? ` (${code})` : ''}. Please finish or cancel it first.`,
        activeRequestCode: code || null,
      })
    }
    console.error('Create request error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── POST /api/requests/:code/cancel → cancel my request ──
// Allowed only before the mechanic is on the way (pending / accepted).
// One transaction: the request and its offers are closed together, or not at all.
router.post('/:code/cancel', requireRole('customer'), async (req, res) => {
  const code = String(req.params.code).toUpperCase()
  const reason = cleanText(req.body?.reason, 200)
  if (reason === null) return res.status(400).json({ message: 'Reason is too long (max 200 characters)' })

  const client = await db.pool.connect()
  try {
    await client.query('BEGIN')

    const result = await client.query(
      `UPDATE service_requests
       SET status = 'cancelled', cancelled_at = NOW(), cancel_reason = $3, updated_at = NOW()
       WHERE user_id = $1 AND request_code = $2 AND status IN ('pending', 'accepted')
       RETURNING id, mechanic_id`,
      [req.user.id, code, reason || null]
    )
    const cancelled = result.rows[0]

    if (!cancelled) {
      await client.query('ROLLBACK')
      const exists = await db.query(
        'SELECT status FROM service_requests WHERE user_id = $1 AND request_code = $2',
        [req.user.id, code]
      )
      if (!exists.rows[0]) return res.status(404).json({ message: 'Request not found' })
      return res.status(400).json({
        message: `This request can't be cancelled anymore (status: ${exists.rows[0].status}). Please contact support.`,
      })
    }

    // Close offers still waiting on this request; get those mechanics' USER ids
    const closedOffers = await client.query(
      `UPDATE request_offers o
       SET status = 'rejected', updated_at = NOW()
       FROM mechanics m
       WHERE o.request_id = $1 AND o.status = 'pending' AND m.id = o.mechanic_id
       RETURNING m.user_id`,
      [cancelled.id]
    )

    // If a mechanic was already assigned (status was 'accepted'), they must know too
    let assignedUserId = null
    if (cancelled.mechanic_id) {
      const assigned = await client.query('SELECT user_id FROM mechanics WHERE id = $1', [cancelled.mechanic_id])
      assignedUserId = assigned.rows[0]?.user_id ?? null
    }

    await client.query('COMMIT')

    try {
      await closeJobChat(String(cancelled.id))
    } catch (chatErr) {
      console.error('Failed to close job chat:', chatErr)
    }

    // Only after COMMIT: tell each affected mechanic once
    const mechanicUserIds = new Set(
      [...closedOffers.rows.map((r) => r.user_id), assignedUserId].filter((id) => id != null)
    )
    for (const userId of mechanicUserIds) notifyUser(userId, 'request:cancelled', { code })

    // Was still pending (no mechanic assigned) → remove it from nearby queues.
    // If it was accepted, nearby mechanics already got request:closed at accept time.
    if (!cancelled.mechanic_id) {
      await notifyNearbyMechanics(cancelled.id, 'request:closed', code)
    }
    res.json({ message: 'Request cancelled' })
  } catch (err) {
    await client.query('ROLLBACK').catch(() => { })
    console.error('Cancel request error:', err)
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
})

// ── GET /api/requests/:code/offers → offers on my request ──
router.get('/:code/offers', requireRole('customer'), async (req, res) => {
  try {
    const code = String(req.params.code).toUpperCase()
    const requestResult = await db.query(
      'SELECT id, status FROM service_requests WHERE user_id = $1 AND request_code = $2',
      [req.user.id, code]
    )
    const request = requestResult.rows[0]
    if (!request) return res.status(404).json({ message: 'Request not found' })

    const offers = await db.query(
      `${OFFER_SELECT}
       WHERE o.request_id = $1 AND o.status IN ('pending', 'accepted')
       ORDER BY (o.status = 'accepted') DESC, o.price ASC, o.created_at ASC`,
      [request.id]
    )
    res.json({ requestStatus: request.status, offers: offers.rows })
  } catch (err) {
    console.error('List offers error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── POST /api/requests/:code/offers/:offerId/accept → choose a mechanic ──
router.post('/:code/offers/:offerId/accept', requireRole('customer'), async (req, res) => {
  const code = String(req.params.code).toUpperCase()
  const offerId = parseInt(req.params.offerId, 10)
  if (!Number.isInteger(offerId) || offerId < 1) {
    return res.status(404).json({ message: 'Offer not found' })
  }

  const client = await db.pool.connect()
  try {
    await client.query('BEGIN')

    // Lock my request so nothing else changes it at the same moment
    const requestResult = await client.query(
      `SELECT id, user_id, status FROM service_requests
       WHERE user_id = $1 AND request_code = $2 FOR UPDATE`,
      [req.user.id, code]
    )
    const request = requestResult.rows[0]
    if (!request) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Request not found' })
    }
    if (request.status !== 'pending') {
      await client.query('ROLLBACK')
      return res.status(400).json({ message: 'This request already has a mechanic or is closed' })
    }

    const offerResult = await client.query(
      `SELECT o.id, o.mechanic_id, o.price, o.eta_minutes, m.verification_status
       FROM request_offers o
       JOIN mechanics m ON m.id = o.mechanic_id
       WHERE o.id = $1 AND o.request_id = $2 AND o.status = 'pending'
       FOR UPDATE OF o`,
      [offerId, request.id]
    )
    const offer = offerResult.rows[0]
    if (!offer) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'This offer is no longer available' })
    }
    if (offer.verification_status !== 'approved') {
      await client.query('ROLLBACK')
      return res.status(400).json({ message: 'This mechanic is not available right now' })
    }

    // 1. Assign the mechanic and lock the price
    await client.query(
      `UPDATE service_requests
       SET status = 'accepted', mechanic_id = $1, quoted_price = $2, eta_minutes = $3,
           accepted_at = NOW(), updated_at = NOW()
       WHERE id = $4`,
      [offer.mechanic_id, offer.price, offer.eta_minutes, request.id]
    )

    // 2. This offer → accepted, other offers on this request → rejected
    //    (joined with mechanics to get each mechanic's USER id for notifications)
    const decided = await client.query(
      `UPDATE request_offers o
       SET status = CASE WHEN o.id = $1 THEN 'accepted' ELSE 'rejected' END, updated_at = NOW()
       FROM mechanics m
       WHERE o.request_id = $2 AND o.status = 'pending' AND m.id = o.mechanic_id
       RETURNING o.status, m.user_id`,
      [offer.id, request.id]
    )

    // 3. The mechanic is busy now → withdraw their offers on other requests
    //    (get those customers' ids so their offer lists refresh)
    const withdrawn = await client.query(
      `UPDATE request_offers o
       SET status = 'withdrawn', updated_at = NOW()
       FROM service_requests r
       WHERE o.mechanic_id = $1 AND o.status = 'pending'
         AND o.request_id <> $2 AND r.id = o.request_id
       RETURNING r.user_id, r.request_code`,
      [offer.mechanic_id, request.id]
    )

    await client.query('COMMIT')

    try {
      const mechUser = await db.query('SELECT user_id FROM mechanics WHERE id = $1 OR user_id = $1', [offer.mechanic_id])
      const mechUserId = mechUser.rows[0]?.user_id || offer.mechanic_id
      if (mechUserId) {
        await openJobChat({
          jobId: String(request.id),
          customerId: req.user.id || request.user_id,
          mechanicId: mechUserId,
        })
      }
    } catch (chatErr) {
      console.error('Failed to open job chat:', chatErr)
    }

    // Notify customer about the accepted request
    notifyUser(req.user.id, 'request:updated', { code, status: 'accepted' })

    // Only after COMMIT. Sent before the final SELECT so they go out even if that fails.
    for (const row of decided.rows) {
      notifyUser(row.user_id, row.status === 'accepted' ? 'offer:accepted' : 'offer:rejected', { code })
    }
    for (const row of withdrawn.rows) {
      notifyUser(row.user_id, 'offer:withdrawn', { code: row.request_code })
    }

    // Other nearby mechanics: this request is gone from their queue
    await notifyNearbyMechanics(request.id, 'request:closed', code)

    const full = await db.query(`${REQUEST_SELECT} WHERE r.id = $1`, [request.id])
    res.json({ message: 'Offer accepted — your mechanic is on the way', request: full.rows[0] })
  } catch (err) {
    await client.query('ROLLBACK').catch(() => { })
    if (err.code === '23505' && err.constraint === 'uniq_one_active_job_per_mechanic') {
      return res.status(409).json({
        message: 'This mechanic has just started another job. Please choose another offer.',
      })
    }
    console.error('Accept offer error:', err)
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
})

// ── POST /api/requests/:code/offers/:offerId/reject → turn down one offer ──
router.post('/:code/offers/:offerId/reject', requireRole('customer'), async (req, res) => {
  try {
    const code = String(req.params.code).toUpperCase()
    const offerId = parseInt(req.params.offerId, 10)
    const result = await db.query(
      `UPDATE request_offers o
       SET status = 'rejected', updated_at = NOW()
       FROM service_requests r, mechanics m
       WHERE o.id = $1 AND o.request_id = r.id
         AND r.user_id = $2 AND r.request_code = $3 AND o.status = 'pending'
         AND m.id = o.mechanic_id
       RETURNING o.id, m.user_id AS mechanic_user_id`,
      [Number.isInteger(offerId) ? offerId : 0, req.user.id, code]
    )
    if (!result.rows[0]) return res.status(404).json({ message: 'Offer not found or no longer pending' })

    notifyUser(result.rows[0].mechanic_user_id, 'offer:rejected', { code })
    res.json({ message: 'Offer declined' })
  } catch (err) {
    console.error('Reject offer error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── POST /api/requests/:code/review → rate the mechanic of my completed job ──
// Body: { rating: 1–5 (whole number), comment?: string up to 500 characters }
router.post('/:code/review', async (req, res) => {
  const code = String(req.params.code).toUpperCase()
  const { rating, comment: rawComment } = req.body || {}

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'Rating must be a whole number from 1 to 5' })
  }
  if (rawComment !== undefined && rawComment !== null && typeof rawComment !== 'string') {
    return res.status(400).json({ message: 'Comment must be text' })
  }
  const comment = typeof rawComment === 'string' ? rawComment.trim() : ''
  if (comment.length > REVIEW_COMMENT_MAX) {
    return res.status(400).json({ message: `Comment is too long (max ${REVIEW_COMMENT_MAX} characters)` })
  }

  const client = await db.pool.connect()
  try {
    await client.query('BEGIN')

    const jobResult = await client.query(
      `SELECT id, status, mechanic_id,
              (completed_at < NOW() - make_interval(days => $3)) AS too_old
       FROM service_requests
       WHERE user_id = $1 AND request_code = $2`,
      [req.user.id, code, REVIEW_WINDOW_DAYS]
    )
    const job = jobResult.rows[0]
    if (!job) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Request not found' })
    }
    if (job.status !== 'completed' || !job.mechanic_id) {
      await client.query('ROLLBACK')
      return res.status(400).json({ message: 'You can rate a job once it is completed' })
    }
    if (job.too_old) {
      await client.query('ROLLBACK')
      return res.status(400).json({ message: `Jobs can be rated up to ${REVIEW_WINDOW_DAYS} days after completion` })
    }

    // Lock this mechanic's row. Two reviews for the same mechanic at the same moment
    // now take turns, so each average is calculated with all saved reviews.
    const mechanicResult = await client.query(
      'SELECT user_id FROM mechanics WHERE id = $1 FOR UPDATE',
      [job.mechanic_id]
    )

    // UNIQUE(request_id) in the database blocks a second review for this job
    const inserted = await client.query(
      `INSERT INTO reviews (request_id, mechanic_id, customer_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING rating, comment, created_at`,
      [job.id, job.mechanic_id, req.user.id, rating, comment || null]
    )

    // Recalculate from all real reviews (rating column keeps 1 decimal)
    await client.query(
      `UPDATE mechanics m
       SET rating = s.avg_rating, rating_count = s.review_count, updated_at = NOW()
       FROM (SELECT ROUND(AVG(rating)::numeric, 1) AS avg_rating, COUNT(*)::int AS review_count
             FROM reviews WHERE mechanic_id = $1) s
       WHERE m.id = $1`,
      [job.mechanic_id]
    )

    await client.query('COMMIT')

    notifyUser(mechanicResult.rows[0].user_id, 'review:new', { code })
    res.status(201).json({ message: 'Thanks for your rating!', review: inserted.rows[0] })
  } catch (err) {
    await client.query('ROLLBACK').catch(() => { })
    if (err.code === '23505') {
      return res.status(409).json({ message: 'You have already rated this job' })
    }
    console.error('Review error:', err)
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
})

// ── GET /api/requests/:code/tracking → where is my mechanic? (first load / after reconnect) ──
// Only for my own request, only while the mechanic is on the way.
router.get('/:code/tracking', async (req, res) => {
  try {
    const code = String(req.params.code).toUpperCase()
    const result = await db.query(
      `SELECT r.status,
              r.latitude::float8 AS lat, r.longitude::float8 AS lng,
              ST_Y(m.last_location::geometry) AS m_lat,
              ST_X(m.last_location::geometry) AS m_lng,
              m.last_location_at, m.last_location_accuracy_m
       FROM service_requests r
       LEFT JOIN mechanics m ON m.id = r.mechanic_id
       WHERE r.user_id = $1 AND r.request_code = $2`,
      [req.user.id, code]
    )
    const row = result.rows[0]
    if (!row) return res.status(404).json({ message: 'Request not found' })

    if (!TRACKING_STATUSES.includes(row.status) || row.m_lat == null) {
      return res.json({ status: row.status, tracking: null })
    }

    const mechanicPos = { lat: row.m_lat, lng: row.m_lng }
    const customerPos = row.lat != null && row.lng != null ? { lat: row.lat, lng: row.lng } : null
    res.json({
      status: row.status,
      tracking: {
        code,
        ...mechanicPos,
        accuracy: row.last_location_accuracy_m,
        at: row.last_location_at, // the screen can show "updated 2 min ago" if old
        ...trackingInfo(mechanicPos, customerPos),
      },
    })
  } catch (err) {
    console.error('Tracking error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── Photos ──
const photoUploadLimiter = perUserUploadLimiter() // per logged-in customer

const tooManyPhotos = (existing) =>
  `A request can have up to ${MAX_PHOTOS_PER_REQUEST} photos (this one has ${existing})`
const cantAddPhotos = (status) => `Photos can't be added to a request that is ${status}`

// ── POST /api/requests/:code/photos → attach 1–3 photos (multipart field "photos") ──
router.post('/:code/photos', requireStorage, photoUploadLimiter, uploadPhotos, async (req, res) => {
  const code = String(req.params.code).toUpperCase()
  const files = req.files || []
  if (files.length === 0) return res.status(400).json({ message: 'Please choose at least one photo' })

  let request
  let processed
  try {
    // 1. Quick checks before any image work
    const found = await db.query(
      `SELECT r.id, r.status,
              (SELECT COUNT(*)::int FROM request_photos p WHERE p.request_id = r.id) AS photo_count
       FROM service_requests r WHERE r.user_id = $1 AND r.request_code = $2`,
      [req.user.id, code]
    )
    request = found.rows[0]
    if (!request) return res.status(404).json({ message: 'Request not found' })
    if (!PHOTO_UPLOAD_STATUSES.includes(request.status)) {
      return res.status(400).json({ message: cantAddPhotos(request.status) })
    }
    if (request.photo_count + files.length > MAX_PHOTOS_PER_REQUEST) {
      return res.status(400).json({ message: tooManyPhotos(request.photo_count) })
    }

    // 2. Check + re-encode ALL files before uploading anything (one at a time: small server)
    processed = []
    for (const f of files) processed.push(await processImage(f.buffer))
  } catch (err) {
    if (err instanceof BadUploadError) return res.status(400).json({ message: err.message })
    console.error('Photo upload (prepare) error:', err)
    return res.status(500).json({ message: 'Server error' })
  }

  // 3. Upload to storage
  const keys = processed.map(() => newPhotoKey(request.id))
  const uploaded = []
  try {
    for (let i = 0; i < processed.length; i++) {
      await putObject(photosBucket(), keys[i], processed[i].buffer, 'image/jpeg')
      uploaded.push(keys[i])
    }
  } catch (err) {
    console.error('Photo upload (storage) error:', err)
    await deleteObjectsQuietly(uploaded)
    return res.status(500).json({ message: 'Could not save the photos. Please try again.' })
  }

  // 4. Save rows in ONE transaction; re-check under a lock (two uploads at once take turns)
  const client = await db.pool.connect()
  let rows
  try {
    await client.query('BEGIN')
    const locked = await client.query('SELECT status FROM service_requests WHERE id = $1 FOR UPDATE', [request.id])
    const count = await client.query('SELECT COUNT(*)::int AS n FROM request_photos WHERE request_id = $1', [request.id])
    const status = locked.rows[0].status
    const existing = count.rows[0].n

    let refusal = null
    if (!PHOTO_UPLOAD_STATUSES.includes(status)) refusal = cantAddPhotos(status)
    else if (existing + processed.length > MAX_PHOTOS_PER_REQUEST) refusal = tooManyPhotos(existing)
    if (refusal) {
      await client.query('ROLLBACK')
      await deleteObjectsQuietly(uploaded)
      return res.status(400).json({ message: refusal })
    }

    rows = []
    for (let i = 0; i < processed.length; i++) {
      const p = processed[i]
      const inserted = await client.query(
        `INSERT INTO request_photos (request_id, object_key, content_type, size_bytes, width, height)
         VALUES ($1, $2, 'image/jpeg', $3, $4, $5)
         RETURNING id, object_key, width, height, created_at`,
        [request.id, keys[i], p.sizeBytes, p.width, p.height]
      )
      rows.push(inserted.rows[0])
    }
    await client.query('COMMIT')
  } catch (err) {
    await client.query('ROLLBACK').catch(() => { })
    await deleteObjectsQuietly(uploaded)
    console.error('Photo upload (save) error:', err)
    return res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }

  try {
    res.status(201).json({ message: 'Photos added', photos: await Promise.all(rows.map(toPublicPhoto)) })
  } catch (err) {
    console.error('Photo upload (reply) error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── GET /api/requests/:code/photos → my request's photos (fresh 5-minute links) ──
router.get('/:code/photos', requireStorage, async (req, res) => {
  try {
    const code = String(req.params.code).toUpperCase()
    const found = await db.query(
      'SELECT id FROM service_requests WHERE user_id = $1 AND request_code = $2',
      [req.user.id, code]
    )
    if (!found.rows[0]) return res.status(404).json({ message: 'Request not found' })
    res.json({ photos: await listPhotos(found.rows[0].id) })
  } catch (err) {
    console.error('List photos error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})

// ── DELETE /api/requests/:code/photos/:photoId → remove one photo (pending / accepted only) ──
// The file is deleted BEFORE commit: if storage fails, the photo stays listed and the user can retry.
router.delete('/:code/photos/:photoId', requireStorage, async (req, res) => {
  const code = String(req.params.code).toUpperCase()
  const photoId = Number(req.params.photoId)
  if (!Number.isInteger(photoId) || photoId < 1) return res.status(404).json({ message: 'Photo not found' })

  const client = await db.pool.connect()
  try {
    await client.query('BEGIN')
    const found = await client.query(
      'SELECT id, status FROM service_requests WHERE user_id = $1 AND request_code = $2 FOR UPDATE',
      [req.user.id, code]
    )
    const request = found.rows[0]
    if (!request) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Request not found' })
    }
    if (!PHOTO_DELETE_STATUSES.includes(request.status)) {
      await client.query('ROLLBACK')
      return res.status(400).json({ message: `Photos can't be removed once the mechanic is ${request.status.replace('_', ' ')}` })
    }

    const deleted = await client.query(
      'DELETE FROM request_photos WHERE id = $1 AND request_id = $2 RETURNING object_key',
      [photoId, request.id]
    )
    if (!deleted.rows[0]) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Photo not found' })
    }

    await deleteObject(photosBucket(), deleted.rows[0].object_key)
    await client.query('COMMIT')
    res.json({ message: 'Photo removed' })
  } catch (err) {
    await client.query('ROLLBACK').catch(() => { })
    console.error('Delete photo error:', err)
    res.status(500).json({ message: 'Could not remove the photo. Please try again.' })
  } finally {
    client.release()
  }
})

export default router