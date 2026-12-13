-- 012_reviews.sql — customer ratings for completed jobs
-- One review per job (UNIQUE), rating 1–5 and comment length enforced by the database.

BEGIN;

CREATE TABLE IF NOT EXISTS reviews (
  id          SERIAL PRIMARY KEY,
  request_id  INTEGER NOT NULL UNIQUE REFERENCES service_requests(id) ON DELETE CASCADE,
  mechanic_id INTEGER NOT NULL REFERENCES mechanics(id) ON DELETE CASCADE,
  customer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating      SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment     TEXT CHECK (comment IS NULL OR char_length(comment) <= 500),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- "This mechanic's reviews, newest first"
CREATE INDEX IF NOT EXISTS idx_reviews_mechanic_created
  ON reviews (mechanic_id, created_at DESC);

COMMIT;