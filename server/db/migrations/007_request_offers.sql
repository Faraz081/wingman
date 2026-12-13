-- 007_request_offers.sql
-- Mechanic offers on customer requests

CREATE TABLE IF NOT EXISTS request_offers (
  id           SERIAL PRIMARY KEY,
  request_id   INTEGER NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  mechanic_id  INTEGER NOT NULL REFERENCES mechanics(id) ON DELETE CASCADE,
  price        INTEGER NOT NULL CHECK (price > 0),                      -- PKR
  eta_minutes  INTEGER NOT NULL CHECK (eta_minutes BETWEEN 1 AND 240),
  message      VARCHAR(300),
  status       VARCHAR(20) NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending', 'accepted', 'rejected', 'withdrawn')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_offers_request  ON request_offers(request_id);
CREATE INDEX IF NOT EXISTS idx_offers_mechanic ON request_offers(mechanic_id, created_at DESC);

-- One live offer per mechanic per request
CREATE UNIQUE INDEX IF NOT EXISTS uniq_live_offer_per_mechanic
  ON request_offers(request_id, mechanic_id)
  WHERE status IN ('pending', 'accepted');

-- A mechanic can have only ONE active job at a time
CREATE UNIQUE INDEX IF NOT EXISTS uniq_one_active_job_per_mechanic
  ON service_requests(mechanic_id)
  WHERE mechanic_id IS NOT NULL AND status IN ('accepted', 'en_route', 'arrived', 'in_progress');