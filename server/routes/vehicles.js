import { Router } from 'express'
import db from '../db.js'
import requireAuth from '../middleware/requireAuth.js'
import requireRole from '../middleware/requireRole.js'

const router = Router()
router.use(requireAuth, requireRole('customer')) // customers only

const MAX_VEHICLES_PER_USER = 10
const VEHICLE_TYPES = ['car', 'suv', 'pickup', 'van', 'motorcycle', 'truck']
const PLATE_REGEX = /^[A-Z0-9\- ]{2,20}$/

const VEHICLE_COLUMNS = `
  id, make, model, year, color, plate_number, vehicle_type,
  is_default, created_at, updated_at
`

// Allowed fields: request name → database column + rules
const FIELDS = {
  make:        { column: 'make',         kind: 'text',  max: 50, required: true, label: 'Make' },
  model:       { column: 'model',        kind: 'text',  max: 50, required: true, label: 'Model' },
  year:        { column: 'year',         kind: 'year',                           label: 'Year' },
  color:       { column: 'color',        kind: 'text',  max: 30,                 label: 'Color' },
  plateNumber: { column: 'plate_number', kind: 'plate', max: 20, required: true, label: 'Plate number' },
  vehicleType: { column: 'vehicle_type', kind: 'type',                           label: 'Vehicle type' },
}

// Cleans and checks one field. Returns { value } or { error }.
function cleanField(rule, raw) {
  if (rule.kind === 'year') {
    if (raw === null || raw === undefined || raw === '') return { value: null }
    const year = Number(raw)
    const maxYear = new Date().getFullYear() + 1
    if (!Number.isInteger(year) || year < 1950 || year > maxYear) {
      return { error: `${rule.label} must be between 1950 and ${maxYear}` }
    }
    return { value: year }
  }

  if (rule.kind === 'type') {
    const type = String(raw ?? '').trim().toLowerCase()
    if (!VEHICLE_TYPES.includes(type)) {
      return { error: `${rule.label} must be one of: ${VEHICLE_TYPES.join(', ')}` }
    }
    return { value: type }
  }

  // text / plate
  if (raw !== null && raw !== undefined && typeof raw !== 'string') {
    return { error: `${rule.label} must be text` }
  }
  let value = (raw ?? '').trim()
  if (rule.kind === 'plate') value = value.toUpperCase().replace(/\s+/g, ' ')

  if (!value) {
    return rule.required ? { error: `${rule.label} is required` } : { value: null }
  }
  if (value.length > rule.max) {
    return { error: `${rule.label} is too long (max ${rule.max} characters)` }
  }
  if (rule.kind === 'plate' && !PLATE_REGEX.test(value)) {
    return { error: 'Plate number can only contain letters, numbers, spaces and dashes' }
  }
  return { value }
}

// Reads the request body. partial=true → only sent fields (for PATCH)
function parseVehicleBody(body = {}, partial) {
  const data = {}
  for (const [key, rule] of Object.entries(FIELDS)) {
    if (!(key in body)) {
      if (!partial && rule.required) return { error: `${rule.label} is required` }
      continue
    }
    const result = cleanField(rule, body[key])
    if (result.error) return { error: result.error }
    data[rule.column] = result.value
  }
  return { data }
}

function parseId(param) {
  const id = Number(param)
  return Number.isInteger(id) && id > 0 ? id : null
}

function handleDbError(err, res, context) {
  if (err.code === '23505') {
    return res.status(409).json({ message: 'You already saved a vehicle with this plate number' })
  }
  console.error(`${context} error:`, err)
  return res.status(500).json({ message: 'Server error' })
}

// ── GET /api/vehicles → my vehicles (default first) ──
router.get('/', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT ${VEHICLE_COLUMNS} FROM vehicles
       WHERE user_id = $1
       ORDER BY is_default DESC, created_at ASC`,
      [req.user.id]
    )
    res.json({ vehicles: result.rows })
  } catch (err) {
    handleDbError(err, res, 'List vehicles')
  }
})

// ── POST /api/vehicles → add a vehicle ──
router.post('/', async (req, res) => {
  const { data, error } = parseVehicleBody(req.body, false)
  if (error) return res.status(400).json({ message: error })

  const userId = req.user.id
  const client = await db.pool.connect()
  try {
    await client.query('BEGIN')

    const countResult = await client.query(
      'SELECT COUNT(*)::int AS count FROM vehicles WHERE user_id = $1',
      [userId]
    )
    const count = countResult.rows[0].count
    if (count >= MAX_VEHICLES_PER_USER) {
      await client.query('ROLLBACK')
      return res.status(400).json({ message: `You can save up to ${MAX_VEHICLES_PER_USER} vehicles` })
    }

    // First vehicle is always the default; otherwise only if asked
    const makeDefault = count === 0 || req.body.isDefault === true
    if (makeDefault) {
      await client.query(
        'UPDATE vehicles SET is_default = FALSE WHERE user_id = $1 AND is_default',
        [userId]
      )
    }

    const columns = [...Object.keys(data), 'user_id', 'is_default']
    const values = [...Object.values(data), userId, makeDefault]
    const placeholders = values.map((_, i) => `$${i + 1}`)

    const result = await client.query(
      `INSERT INTO vehicles (${columns.join(', ')})
       VALUES (${placeholders.join(', ')})
       RETURNING ${VEHICLE_COLUMNS}`,
      values
    )

    await client.query('COMMIT')
    res.status(201).json({ message: 'Vehicle added', vehicle: result.rows[0] })
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {})
    handleDbError(err, res, 'Add vehicle')
  } finally {
    client.release()
  }
})

// ── PATCH /api/vehicles/:id → edit a vehicle (only sent fields) ──
router.patch('/:id', async (req, res) => {
  const vehicleId = parseId(req.params.id)
  if (!vehicleId) return res.status(404).json({ message: 'Vehicle not found' })

  const { data, error } = parseVehicleBody(req.body, true)
  if (error) return res.status(400).json({ message: error })

  const makeDefault = req.body.isDefault === true
  if (Object.keys(data).length === 0 && !makeDefault) {
    return res.status(400).json({ message: 'No valid fields to update' })
  }

  const userId = req.user.id
  const client = await db.pool.connect()
  try {
    await client.query('BEGIN')

    // Make sure this vehicle belongs to the logged-in user
    const owned = await client.query(
      'SELECT id FROM vehicles WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [vehicleId, userId]
    )
    if (!owned.rows[0]) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Vehicle not found' })
    }

    if (makeDefault) {
      await client.query(
        'UPDATE vehicles SET is_default = FALSE WHERE user_id = $1 AND is_default AND id <> $2',
        [userId, vehicleId]
      )
      data.is_default = true
    }

    const columns = Object.keys(data)
    const values = Object.values(data)
    const setParts = columns.map((col, i) => `${col} = $${i + 1}`)
    values.push(vehicleId, userId)

    const result = await client.query(
      `UPDATE vehicles
       SET ${setParts.join(', ')}, updated_at = NOW()
       WHERE id = $${values.length - 1} AND user_id = $${values.length}
       RETURNING ${VEHICLE_COLUMNS}`,
      values
    )

    await client.query('COMMIT')
    res.json({ message: 'Vehicle updated', vehicle: result.rows[0] })
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {})
    handleDbError(err, res, 'Update vehicle')
  } finally {
    client.release()
  }
})

// ── DELETE /api/vehicles/:id → remove a vehicle ──
router.delete('/:id', async (req, res) => {
  const vehicleId = parseId(req.params.id)
  if (!vehicleId) return res.status(404).json({ message: 'Vehicle not found' })

  const userId = req.user.id
  const client = await db.pool.connect()
  try {
    await client.query('BEGIN')

    const deleted = await client.query(
      'DELETE FROM vehicles WHERE id = $1 AND user_id = $2 RETURNING is_default',
      [vehicleId, userId]
    )
    if (!deleted.rows[0]) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Vehicle not found' })
    }

    // If we deleted the default, make the newest remaining vehicle the default
    if (deleted.rows[0].is_default) {
      await client.query(
        `UPDATE vehicles SET is_default = TRUE
         WHERE id = (
           SELECT id FROM vehicles WHERE user_id = $1
           ORDER BY created_at DESC LIMIT 1
         )`,
        [userId]
      )
    }

    await client.query('COMMIT')
    res.json({ message: 'Vehicle deleted' })
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {})
    handleDbError(err, res, 'Delete vehicle')
  } finally {
    client.release()
  }
})

export default router