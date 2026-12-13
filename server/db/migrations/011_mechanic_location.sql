-- 011_mechanic_location.sql
-- Mechanic live location for nearby search (PostGIS)

-- Turn on PostGIS (distance maths + geo index)
CREATE EXTENSION IF NOT EXISTS postgis;

-- Latest position while On Duty
ALTER TABLE mechanics ADD COLUMN IF NOT EXISTS last_location geography(Point, 4326);
ALTER TABLE mechanics ADD COLUMN IF NOT EXISTS last_location_at TIMESTAMPTZ;
ALTER TABLE mechanics ADD COLUMN IF NOT EXISTS last_location_accuracy_m INTEGER;

-- Fast "who is near this point?" lookups
CREATE INDEX IF NOT EXISTS idx_mechanics_last_location
  ON mechanics USING GIST (last_location);