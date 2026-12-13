-- 006_request_details.sql
-- Extra details captured by the Get Help wizard

-- Snapshot of the car at request time: { make, model, year, color, plate_number, vehicle_type }
ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS vehicle_details JSONB;

-- Service-specific answers, e.g. { "spareTire": "yes-trunk", "affectedTire": "Front Right" }
ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS service_details JSONB NOT NULL DEFAULT '{}'::jsonb;