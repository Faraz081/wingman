-- 005_roles_mechanics_requests.sql
-- User roles + mechanic profiles + the central service_requests table

-- ── 1. Every user has a role ──
ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'customer'
  CHECK (role IN ('customer', 'mechanic', 'admin'));

-- ── 2. Mechanic profile (extra details for users with role = 'mechanic') ──
CREATE TABLE IF NOT EXISTS mechanics (
  id                         SERIAL PRIMARY KEY,
  user_id                    INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- Registration details
  tools                      TEXT[] NOT NULL DEFAULT '{}'
                             CHECK (cardinality(tools) <= 30),
  cnic_document_url          TEXT,
  character_certificate_url  TEXT,

  -- Admin verification
  verification_status        VARCHAR(20) NOT NULL DEFAULT 'pending'
                             CHECK (verification_status IN ('pending', 'approved', 'rejected')),
  rejection_reason           VARCHAR(200),
  verified_at                TIMESTAMPTZ,

  -- Service details (filled in later from the mechanic dashboard)
  workshop_name              VARCHAR(100),
  unit_label                 VARCHAR(30),       -- e.g. Unit #4
  vehicle_info               VARCHAR(100),      -- e.g. Toyota Hilux 4x4 • White
  vehicle_plate              VARCHAR(20),       -- e.g. ABC-1234

  -- Ratings (from customers, later)
  rating                     NUMERIC(2,1) CHECK (rating BETWEEN 0 AND 5),
  rating_count               INTEGER NOT NULL DEFAULT 0,

  -- Online / offline (only approved mechanics can go online)
  is_available               BOOLEAN NOT NULL DEFAULT FALSE,

  created_at                 TIMESTAMPTZ DEFAULT NOW(),
  updated_at                 TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mechanics_verification ON mechanics(verification_status);

-- ── 3. Service requests: one row every time someone asks for help ──
CREATE TABLE IF NOT EXISTS service_requests (
  id               SERIAL PRIMARY KEY,
  request_code     VARCHAR(20) GENERATED ALWAYS AS ('RQ-' || id::text) STORED,

  user_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  service_type_id  INTEGER NOT NULL REFERENCES service_types(id),
  vehicle_id       INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
  vehicle_label    VARCHAR(120),     -- copy of the car at request time, e.g. "Honda Civic • LEC-4421"
  mechanic_id      INTEGER REFERENCES mechanics(id) ON DELETE SET NULL,

  status           VARCHAR(20) NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'accepted', 'en_route', 'arrived',
                                     'in_progress', 'completed', 'cancelled')),
  urgency          VARCHAR(10) NOT NULL DEFAULT 'normal'
                   CHECK (urgency IN ('low', 'normal', 'high')),

  location_text    VARCHAR(200) NOT NULL,
  latitude         NUMERIC(9,6),
  longitude        NUMERIC(9,6),
  notes            TEXT,
  photo_url        TEXT,

  quoted_price     INTEGER CHECK (quoted_price >= 0),   -- PKR
  final_price      INTEGER CHECK (final_price >= 0),    -- PKR
  eta_minutes      INTEGER,

  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),  -- request sent
  accepted_at      TIMESTAMPTZ,                         -- mechanic assigned
  en_route_at      TIMESTAMPTZ,
  arrived_at       TIMESTAMPTZ,
  started_at       TIMESTAMPTZ,
  completed_at     TIMESTAMPTZ,
  cancelled_at     TIMESTAMPTZ,
  cancel_reason    VARCHAR(200),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Request codes start at RQ-3001
SELECT setval('service_requests_id_seq', 3000, false);

CREATE INDEX IF NOT EXISTS idx_requests_user_created ON service_requests(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_requests_status       ON service_requests(status);
CREATE INDEX IF NOT EXISTS idx_requests_mechanic     ON service_requests(mechanic_id);

-- A customer can have only ONE active request at a time
CREATE UNIQUE INDEX IF NOT EXISTS uniq_one_active_request_per_user
  ON service_requests(user_id)
  WHERE status NOT IN ('completed', 'cancelled');