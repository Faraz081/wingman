// Shared helpers for mechanic verification documents.
// Mechanics never get links or keys; only admins get short-lived signed URLs.
import { randomUUID } from 'node:crypto'
import { isDocumentStorageConfigured, documentsBucket, getSignedReadUrl, deleteObject } from './storage.js'
import { SIGNED_URL_SECONDS } from './config/uploads.js'
import { documentTypesFor } from './config/documents.js'

export function requireDocumentStorage(req, res, next) {
  if (!isDocumentStorageConfigured()) {
    return res.status(503).json({ message: 'File uploads are not available right now' })
  }
  next()
}

// Random key, never from user input: documents/<mechanicId>/<uuid>.<jpg|pdf>
export const newDocumentKey = (mechanicId, ext) => `documents/${mechanicId}/${randomUUID()}.${ext}`

// Display order = the mechanic's country list; other types (e.g. left after a
// country correction) come last (array_position → NULL, sorted last).
// Fixed code text (never user input); $2 must be documentTypeNames(country).
export const DOCUMENT_ORDER_SQL = 'array_position($2::text[], doc_type::text)'

export const documentTypeNames = (country) => documentTypesFor(country).map((d) => d.type)

// Complete = every REQUIRED type of that country is uploaded.
// A country without a list is never complete ("all of nothing" would be true).
export function isComplete(rows, country) {
  const required = documentTypesFor(country).filter((d) => d.required)
  if (required.length === 0) return false
  return required.every((d) => rows.some((r) => r.doc_type === d.type))
}

// What a mechanic may see about their own document (no url, no key)
export const toMechanicDocument = (row) => ({
  doc_type: row.doc_type,
  status: row.status,
  uploaded_at: row.uploaded_at,
  rejection_reason: row.rejection_reason,
})

// What an admin sees: everything except the key, plus a 5-minute link
export async function toAdminDocument(row) {
  return {
    id: row.id,
    doc_type: row.doc_type,
    content_type: row.content_type,
    size_bytes: row.size_bytes,
    status: row.status,
    rejection_reason: row.rejection_reason,
    uploaded_at: row.uploaded_at,
    reviewed_at: row.reviewed_at,
    url: await getSignedReadUrl(documentsBucket(), row.object_key, SIGNED_URL_SECONDS),
  }
}

// Best effort; a failure leaves an orphan file (logged, cleaned up in Part 5)
export async function deleteDocumentQuietly(key) {
  try {
    await deleteObject(documentsBucket(), key)
  } catch (err) {
    console.error(`Could not delete document object ${key}:`, err.message)
  }
}
