-- 003_vehicles.sql
-- Saved vehicles for each user

CREATE TABLE IF NOT EXISTS vehicles (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  make          VARCHAR(50)  NOT NULL,               -- Toyota
  model         VARCHAR(50)  NOT NULL,               -- Corolla
  year          SMALLINT CHECK (year BETWEEN 1950 AND 2100),
  color         VARCHAR(30),                          -- White
  plate_number  VARCHAR(20)  NOT NULL,               -- LEC-4421
  vehicle_type  VARCHAR(20)  NOT NULL DEFAULT 'car'
                CHECK (vehicle_type IN ('car', 'suv', 'pickup', 'van', 'motorcycle', 'truck')),
  is_default    BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ  DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  DEFAULT NOW()
);

-- Fast lookup of a user's vehicles
CREATE INDEX IF NOT EXISTS idx_vehicles_user ON vehicles(user_id);

-- The same user can't save the same plate twice
CREATE UNIQUE INDEX IF NOT EXISTS uniq_vehicles_user_plate ON vehicles(user_id, plate_number);

-- Each user can have only ONE default vehicle
CREATE UNIQUE INDEX IF NOT EXISTS uniq_vehicles_one_default
  ON vehicles(user_id) WHERE is_default;