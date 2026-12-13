import jwt from 'jsonwebtoken'
import db from '../../db.js'
import {
  deleteObject, isStorageConfigured, photosBucket, isDocumentStorageConfigured, documentsBucket,
} from '../../storage.js'

// Every test user's email matches this pattern. Cleanup deletes ONLY these.
const TEST_EMAIL_PATTERN = 'itest-%@example.test'
let counter = 0
export const testEmail = () =>
  `itest-${Date.now()}-${++counter}-${Math.random().toString(36).slice(2, 8)}@example.test`

// Same payload shape as /api/auth/login → { id, email, role }
export const tokenFor = (user) =>
  jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' })

export async function createCustomer() {
  const r = await db.query(
    `INSERT INTO users (full_name, email, role) VALUES ('ITest Customer', $1, 'customer')
     RETURNING id, email, role`,
    [testEmail()]
  )
  const user = r.rows[0]
  return { ...user, token: tokenFor(user) }
}

export async function createAdmin() {
  const r = await db.query(
    `INSERT INTO users (full_name, email, role) VALUES ('ITest Admin', $1, 'admin')
     RETURNING id, email, role`,
    [testEmail()]
  )
  const user = r.rows[0]
  return { ...user, token: tokenFor(user) }
}

// Mechanic with options. mechanicId (mechanics.id) is NOT the same as id (users.id)!
export async function createMechanic({
  approved = true,
  available = true,
  services = [],
  radiusKm = 10,
  country = 'PK', // mechanics.country (migration 016)
} = {}) {
  const u = await db.query(
    `INSERT INTO users (full_name, email, role) VALUES ('ITest Mechanic', $1, 'mechanic')
     RETURNING id, email, role`,
    [testEmail()]
  )
  const user = u.rows[0]
  const m = await db.query(
    `INSERT INTO mechanics
       (user_id, tools, verification_status, verified_at, is_available, services, service_radius_km, country)
     VALUES ($1, ARRAY['Jack'], $2, CASE WHEN $3 THEN NOW() END, $4, $5, $6, $7)
     RETURNING id`,
    [user.id, approved ? 'approved' : 'pending', approved, available, services, radiusKm, country]
  )
  return { ...user, mechanicId: m.rows[0].id, token: tokenFor(user) }
}

export async function createRequest(customer, { lat = null, lng = null } = {}) {
  const r = await db.query(
    `INSERT INTO service_requests
       (user_id, service_type_id, vehicle_label, vehicle_details, service_details,
        urgency, location_text, latitude, longitude)
     VALUES ($1, (SELECT id FROM service_types WHERE slug = 'flat_tire'),
             'ITest Car', '{}', '{}', 'normal', 'ITest location', $2, $3)
     RETURNING id, request_code`,
    [customer.id, lat, lng]
  )
  return { id: r.rows[0].id, code: r.rows[0].request_code }
}
export async function createOffer(request, mechanic, price = 1500) {
  const r = await db.query(
    `INSERT INTO request_offers (request_id, mechanic_id, price, eta_minutes)
     VALUES ($1, $2, $3, 20) RETURNING id`,
    [request.id, mechanic.mechanicId, price]
  )
  return { id: r.rows[0].id, price }
}

// Deletes ONLY rows belonging to itest-…@example.test users (children first)
export async function cleanupTestData() {
  const testUsers = `SELECT id FROM users WHERE email LIKE '${TEST_EMAIL_PATTERN}'`

  // Photos: delete the FILES first. Rows go with their requests (ON DELETE CASCADE),
  // but storage objects would be left behind forever.
  const photos = await db.query(
    `SELECT p.object_key FROM request_photos p
     JOIN service_requests r ON r.id = p.request_id
     WHERE r.user_id IN (${testUsers})`
  )
  if (photos.rows.length && isStorageConfigured()) {
    for (const { object_key } of photos.rows) {
      try {
        await deleteObject(photosBucket(), object_key)
      } catch (err) {
        console.warn(`Test cleanup: could not delete ${object_key}: ${err.message}`)
      }
    }
  }

  // Documents: delete the FILES first (rows go with the mechanic via ON DELETE CASCADE)
  const docs = await db.query(
    `SELECT d.object_key FROM mechanic_documents d
     JOIN mechanics m ON m.id = d.mechanic_id
     WHERE m.user_id IN (${testUsers})`
  )
  if (docs.rows.length && isDocumentStorageConfigured()) {
    for (const { object_key } of docs.rows) {
      try {
        await deleteObject(documentsBucket(), object_key)
      } catch (err) {
        console.warn(`Test cleanup: could not delete ${object_key}: ${err.message}`)
      }
    }
  }

  // Admin audit rows of test admins / test mechanics (migration 017). BEFORE the users:
  // ON DELETE SET NULL would otherwise keep these rows forever, without an owner.
  await db.query(
    `DELETE FROM admin_audit_log
     WHERE admin_user_id IN (${testUsers})
        OR mechanic_id IN (SELECT id FROM mechanics WHERE user_id IN (${testUsers}))`
  )

  await db.query(
    `DELETE FROM request_offers
     WHERE request_id IN (SELECT id FROM service_requests WHERE user_id IN (${testUsers}))
        OR mechanic_id IN (SELECT id FROM mechanics WHERE user_id IN (${testUsers}))`
  )
  await db.query(`DELETE FROM service_requests WHERE user_id IN (${testUsers})`)
  await db.query(`DELETE FROM mechanics WHERE user_id IN (${testUsers})`)
    // Chat rows have no foreign keys yet, so delete test chats explicitly (messages cascade)
  await db.query(
    `DELETE FROM chat_conversations WHERE customer_id IN (${testUsers}) OR mechanic_id IN (${testUsers})`
  )
  await db.query(`DELETE FROM users WHERE email LIKE '${TEST_EMAIL_PATTERN}'`)
}

// Saves a mechanic's GPS position, optionally "minutesAgo" old (to test staleness)
export async function setLocation(mechanic, { lat, lng }, minutesAgo = 0) {
  await db.query(
    `UPDATE mechanics
     SET last_location = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
         last_location_at = NOW() - make_interval(mins => $3)
     WHERE id = $4`,
    [lng, lat, minutesAgo, mechanic.mechanicId] // longitude first!
  )
}

// Gives a mechanic an active (accepted) job, so they count as busy
export async function giveActiveJob(mechanic) {
  const customer = await createCustomer()
  const request = await createRequest(customer)
  await db.query(
    `UPDATE service_requests
     SET status = 'accepted', mechanic_id = $1, quoted_price = 1500, accepted_at = NOW()
     WHERE id = $2`,
    [mechanic.mechanicId, request.id]
  )
}


// A job that this mechanic finished for this customer, `daysAgo` days ago
export async function createCompletedJob(customer, mechanic, { daysAgo = 0, price = 2000 } = {}) {
  const request = await createRequest(customer)
  await db.query(
    `UPDATE service_requests
     SET status = 'completed', mechanic_id = $1, quoted_price = $2, final_price = $3,
         accepted_at  = NOW() - make_interval(days => $4) - INTERVAL '1 hour',
         completed_at = NOW() - make_interval(days => $4)
     WHERE id = $5`,
    [mechanic.mechanicId, price, price, daysAgo, request.id]
  )
  return request
}