-- 014_request_photos.sql — photos a customer attaches to a help request
-- The image itself lives in object storage (private bucket); this table only
-- stores where it is. Max 3 per request is enforced in the API under a row lock
-- on service_requests (FOR UPDATE), because a count limit can't be a simple constraint.
-- NOTE: ON DELETE CASCADE removes rows only — storage objects must be deleted
-- by the app BEFORE rows are removed (test cleanup, later retention cleanup).

BEGIN;

CREATE TABLE IF NOT EXISTS request_photos (
  id            SERIAL PRIMARY KEY,
  request_id    INTEGER NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  object_key    VARCHAR(200) UNIQUE NOT NULL,  -- requests/<requestId>/<uuid>.jpg (never user input)
  content_type  VARCHAR(50) NOT NULL,          -- always image/jpeg after re-encoding
  size_bytes    INTEGER NOT NULL CHECK (size_bytes > 0),
  width         INTEGER,
  height        INTEGER,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- "Photos of this request"
CREATE INDEX IF NOT EXISTS idx_request_photos_request
  ON request_photos (request_id);

COMMIT;
