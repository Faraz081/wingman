// Receiving and cleaning uploaded files.
// - uploadPhotos / uploadDocument: read multipart files into memory with hard limits
// - processImage: checks the REAL format and re-encodes (removes all metadata)
// - processDocument: PDF (checked by its first bytes, kept as-is) or an image (processImage)
import multer from 'multer'
import sharp from 'sharp'
import rateLimit from 'express-rate-limit'
import {
  UPLOADS_PER_MINUTE,
  MAX_PHOTOS_PER_REQUEST,
  MAX_UPLOAD_BYTES,
  MAX_INPUT_PIXELS,
  PHOTO_MAX_WIDTH,
  DOCUMENT_MAX_WIDTH,
  JPEG_QUALITY,
  ALLOWED_IMAGE_FORMATS,
} from './config/uploads.js'

const PHOTO_FIELD = 'photos'
const DOCUMENT_FIELD = 'file'

// Per logged-in user, not per IP (many phones share one mobile-network IP).
// Each router creates its own instance; all use the same settings.
export function perUserUploadLimiter() {
  return rateLimit({
    windowMs: 60 * 1000,
    limit: UPLOADS_PER_MINUTE,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => `user:${req.user.id}`,
    message: { message: 'Too many uploads. Please wait a minute and try again.' },
  })
}

// A problem with what the user sent (→ 400), not a server problem (→ 500)
export class BadUploadError extends Error {
  constructor(message) {
    super(message)
    this.status = 400
  }
}

const parsePhotos = multer({
  storage: multer.memoryStorage(), // files stay in RAM as Buffers, never on disk
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: MAX_PHOTOS_PER_REQUEST,
    fields: 5, // we expect no text fields; stop abuse
    fieldSize: 1024,
  },
}).array(PHOTO_FIELD, MAX_PHOTOS_PER_REQUEST)

const parseDocument = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1, fields: 5, fieldSize: 1024 },
}).single(DOCUMENT_FIELD)

const MB = Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))

function photoMessage(err) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') return `Each photo must be ${MB} MB or smaller`
    if (err.code === 'LIMIT_FILE_COUNT') return `You can upload up to ${MAX_PHOTOS_PER_REQUEST} photos`
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return err.field === PHOTO_FIELD
        ? `You can upload up to ${MAX_PHOTOS_PER_REQUEST} photos`
        : `Photos must be sent in the "${PHOTO_FIELD}" field`
    }
  }
  return 'Invalid upload'
}

function documentMessage(err) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') return `Each file must be ${MB} MB or smaller`
    if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      return `Upload one file at a time in the "${DOCUMENT_FIELD}" field`
    }
  }
  return 'Invalid upload'
}

// Express middleware: req.files = [{ buffer, size, mimetype, originalname }, ...]
export function uploadPhotos(req, res, next) {
  parsePhotos(req, res, (err) => {
    if (err) return res.status(400).json({ message: photoMessage(err) })
    next()
  })
}

// Express middleware: req.file = { buffer, size, mimetype, originalname }
export function uploadDocument(req, res, next) {
  parseDocument(req, res, (err) => {
    if (err) return res.status(400).json({ message: documentMessage(err) })
    next()
  })
}

const NOT_AN_IMAGE = 'Only JPG, PNG or WEBP images are allowed'

// Checks the real format from the file's bytes, then re-encodes to a clean JPEG.
// sharp drops ALL metadata (EXIF incl. GPS, device info, ICC) unless asked to
// keep it — we never ask. .rotate() first applies the EXIF orientation to the pixels.
export async function processImage(buffer, { maxWidth = PHOTO_MAX_WIDTH } = {}) {
  const options = { limitInputPixels: MAX_INPUT_PIXELS }

  let meta
  try {
    meta = await sharp(buffer, options).metadata()
  } catch {
    throw new BadUploadError(NOT_AN_IMAGE) // not an image at all (e.g. text renamed .jpg)
  }
  if (!ALLOWED_IMAGE_FORMATS.includes(meta.format)) throw new BadUploadError(NOT_AN_IMAGE)

  try {
    const { data, info } = await sharp(buffer, options)
      .rotate()
      .resize({ width: maxWidth, withoutEnlargement: true })
      .jpeg({ quality: JPEG_QUALITY })
      .toBuffer({ resolveWithObject: true })
    return { buffer: data, width: info.width, height: info.height, sizeBytes: info.size }
  } catch {
    // Corrupt image data, or too many pixels (limitInputPixels)
    throw new BadUploadError('This photo could not be processed. Please try a different photo.')
  }
}

const isPdf = (buffer) => buffer.subarray(0, 5).toString('latin1') === '%PDF-'
const NOT_A_DOCUMENT = 'Only JPG, PNG, WEBP or PDF files are allowed'

// PDF → stored exactly as sent. Image → same cleaning as photos (rotate, no metadata), max 2000 px.
export async function processDocument(buffer) {
  if (isPdf(buffer)) {
    return { buffer, contentType: 'application/pdf', ext: 'pdf', sizeBytes: buffer.length }
  }
  try {
    const img = await processImage(buffer, { maxWidth: DOCUMENT_MAX_WIDTH })
    return { buffer: img.buffer, contentType: 'image/jpeg', ext: 'jpg', sizeBytes: img.sizeBytes }
  } catch (err) {
    // Same rule as photos, but the message should mention PDF too
    if (err instanceof BadUploadError && err.message === NOT_AN_IMAGE) throw new BadUploadError(NOT_A_DOCUMENT)
    throw err
  }
}
