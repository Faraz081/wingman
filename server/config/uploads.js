// File upload rules, used by the API (multer limits, image processing,
// signed URLs). Change them only here.
export const MAX_PHOTOS_PER_REQUEST = 3 // per help request, in total
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024 // 5 MB per file (before re-encoding)
export const PHOTO_MAX_WIDTH = 1600 // px; smaller images are never enlarged
export const JPEG_QUALITY = 80 // re-encoded output quality (1–100)
export const SIGNED_URL_SECONDS = 300 // presigned GET links expire after 5 minutes
export const PHOTO_RETENTION_DAYS = 90 // kept 90 days after the job ends (cleanup: later part)
export const UPLOADS_PER_MINUTE = 10 // per customer (rate limit on POST …/photos)

// Request statuses in which the customer may add / remove photos
export const PHOTO_UPLOAD_STATUSES = Object.freeze(['pending', 'accepted', 'en_route', 'arrived'])
export const PHOTO_DELETE_STATUSES = Object.freeze(['pending', 'accepted'])

// ── Mechanic verification documents ──
// Which documents (per country): see config/documents.js
export const DOCUMENT_MAX_WIDTH = 2000 // px; wider than photos so text on a CNIC stays readable
// Mechanic verification statuses in which documents may be uploaded / replaced
export const DOCUMENT_UPLOAD_STATUSES = Object.freeze(['pending', 'rejected'])

// Protects the server from "decompression bombs" (tiny file, huge image):
// a 5 MB PNG can decode to hundreds of megapixels and use >1 GB of RAM.
export const MAX_INPUT_PIXELS = 50_000_000 // 50 megapixels (normal phone photos are 12–48 MP)

// Real formats we accept, as reported by sharp metadata (NOT the file name).
export const ALLOWED_IMAGE_FORMATS = Object.freeze(['jpeg', 'png', 'webp'])
