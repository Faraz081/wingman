-- 008_mechanic_profile.sql
-- Extra mechanic profile details (workshop, experience, radius, services offered)

ALTER TABLE mechanics ADD COLUMN IF NOT EXISTS workshop_address  VARCHAR(200);
ALTER TABLE mechanics ADD COLUMN IF NOT EXISTS experience_years  SMALLINT
  CHECK (experience_years BETWEEN 0 AND 60);
ALTER TABLE mechanics ADD COLUMN IF NOT EXISTS service_radius_km SMALLINT NOT NULL DEFAULT 10
  CHECK (service_radius_km BETWEEN 1 AND 100);

-- Which Wingman services this mechanic offers (service_types.slug values)
ALTER TABLE mechanics ADD COLUMN IF NOT EXISTS services TEXT[] NOT NULL DEFAULT '{}'
  CHECK (cardinality(services) <= 20);