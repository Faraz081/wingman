-- 015_mechanic_documents.sql — verification documents a mechanic uploads
-- (CNIC front/back, character certificate). Files live in the PRIVATE documents
-- bucket; this table stores where they are. One current document per type
-- (UNIQUE): uploading the same type again replaces the row.
-- Only admins can view the files (short-lived signed URLs).
-- The old mechanics.cnic_document_url / character_certificate_url columns are not used.
-- NOTE: ON DELETE CASCADE removes rows only — storage objects must be deleted
-- by the app first (test cleanup now, retention cleanup in Part 5).

BEGIN;

CREATE TABLE IF NOT EXISTS mechanic_documents (
  id                SERIAL PRIMARY KEY,
  mechanic_id       INTEGER NOT NULL REFERENCES mechanics(id) ON DELETE CASCADE,  -- mechanics.id, NOT users.id
  doc_type          VARCHAR(30) NOT NULL
                    CHECK (doc_type IN ('cnic_front', 'cnic_back', 'character_certificate')),
  object_key        VARCHAR(200) UNIQUE NOT NULL,  -- documents/<mechanicId>/<uuid>.<jpg|pdf> (never user input)
  content_type      VARCHAR(50) NOT NULL
                    CHECK (content_type IN ('image/jpeg', 'application/pdf')),
  size_bytes        INTEGER NOT NULL CHECK (size_bytes > 0),
  status            VARCHAR(20) NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'approved', 'rejected')),
  rejection_reason  TEXT,
  uploaded_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_by       INTEGER REFERENCES users(id) ON DELETE SET NULL,  -- the admin's users.id
  reviewed_at       TIMESTAMPTZ,
  UNIQUE (mechanic_id, doc_type)  -- one current document per type (also indexes mechanic_id)
);

COMMIT;
