// The ONLY file that knows which storage provider we use (Neon Object Storage,
// S3-compatible). Routes call these functions and never import the AWS SDK.
// Buckets are private: reading happens only through short-lived signed URLs.
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

// Storage is optional: the server still starts without it, and the upload
// endpoints answer 503. (Not in REQUIRED_ENV on purpose.)
const CONNECTION_ENV = [
  'STORAGE_ENDPOINT',
  'STORAGE_REGION',
  'STORAGE_ACCESS_KEY_ID',
  'STORAGE_SECRET_ACCESS_KEY',
]

export function isStorageConfigured() {
  return [...CONNECTION_ENV, 'STORAGE_PHOTOS_BUCKET'].every((name) => !!process.env[name])
}

export function photosBucket() {
  return process.env.STORAGE_PHOTOS_BUCKET
}

export function documentsBucket() {
  return process.env.STORAGE_DOCUMENTS_BUCKET
}

// Documents use their own private bucket; photos keep working without it
export function isDocumentStorageConfigured() {
  return [...CONNECTION_ENV, 'STORAGE_DOCUMENTS_BUCKET'].every((name) => !!process.env[name])
}

let client = null

// Created on first use, then reused (one connection pool for the whole server)
function getClient() {
  if (!client) {
    client = new S3Client({
      endpoint: process.env.STORAGE_ENDPOINT,
      region: process.env.STORAGE_REGION,
      credentials: {
        accessKeyId: process.env.STORAGE_ACCESS_KEY_ID,
        secretAccessKey: process.env.STORAGE_SECRET_ACCESS_KEY,
      },
      forcePathStyle: true, // endpoint/bucket/key — needed by most S3-compatible providers
      // Newer AWS SDKs add CRC32 checksums to every request by default;
      // many S3-compatible services reject them. Only send when required.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
    })
  }
  return client
}

export async function putObject(bucket, key, body, contentType) {
  await getClient().send(
    new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType })
  )
}

// A temporary link that lets the holder download ONE object for `seconds` seconds
export async function getSignedReadUrl(bucket, key, seconds) {
  return getSignedUrl(getClient(), new GetObjectCommand({ Bucket: bucket, Key: key }), {
    expiresIn: seconds,
  })
}

// Deleting a key that does not exist is not an error in S3
export async function deleteObject(bucket, key) {
  await getClient().send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))
}
