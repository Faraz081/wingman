// Shared photo helpers for customer and mechanic routes.
// Replies never contain object keys — only short-lived signed URLs.
import { randomUUID } from 'node:crypto'
import db from './db.js'
import { isStorageConfigured, photosBucket, getSignedReadUrl, deleteObject } from './storage.js'
import { SIGNED_URL_SECONDS } from './config/uploads.js'

export function requireStorage(req, res, next) {
  if (!isStorageConfigured()) {
    return res.status(503).json({ message: 'File uploads are not available right now' })
  }
  next()
}

// Random key, never from user input: requests/<requestId>/<uuid>.jpg
export const newPhotoKey = (requestId) => `requests/${requestId}/${randomUUID()}.jpg`

export async function toPublicPhoto(row) {
  return {
    id: row.id,
    url: await getSignedReadUrl(photosBucket(), row.object_key, SIGNED_URL_SECONDS),
    width: row.width,
    height: row.height,
    created_at: row.created_at,
  }
}

export async function listPhotos(requestId) {
  const result = await db.query(
    `SELECT id, object_key, width, height, created_at
     FROM request_photos WHERE request_id = $1 ORDER BY id`,
    [requestId]
  )
  return Promise.all(result.rows.map(toPublicPhoto))
}

// Best effort (used when an upload is rolled back). Logs instead of throwing.
export async function deleteObjectsQuietly(keys) {
  const results = await Promise.allSettled(keys.map((key) => deleteObject(photosBucket(), key)))
  results.forEach((r, i) => {
    if (r.status === 'rejected') console.error(`Could not delete orphan photo ${keys[i]}:`, r.reason?.message)
  })
}
