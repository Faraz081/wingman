-- 010_reporting_views.sql
-- Safe, read-only views for analytics tools (Power BI).
-- No passwords, tokens, document links, plates or exact phone numbers.

CREATE SCHEMA IF NOT EXISTS reporting;

CREATE OR REPLACE VIEW reporting.users AS
SELECT id, full_name, role, city, created_at
FROM public.users;

CREATE OR REPLACE VIEW reporting.mechanics AS
SELECT m.id, m.user_id, u.full_name, m.verification_status, m.verified_at,
       m.is_available, m.services, m.tools, m.experience_years, m.service_radius_km,
       m.workshop_name, m.rating, m.rating_count, m.created_at
FROM public.mechanics m
JOIN public.users u ON u.id = m.user_id;

CREATE OR REPLACE VIEW reporting.service_types AS
SELECT id, slug, name, min_price, max_price, eta_min_minutes, eta_max_minutes, is_active
FROM public.service_types;

-- Locations rounded to ~1 km (good for heat maps, not exact addresses)
CREATE OR REPLACE VIEW reporting.service_requests AS
SELECT r.id, r.request_code, r.user_id AS customer_id, r.mechanic_id,
       s.slug AS service_slug, s.name AS service_name,
       r.status, r.urgency,
       ROUND(r.latitude::numeric, 2)  AS approx_latitude,
       ROUND(r.longitude::numeric, 2) AS approx_longitude,
       r.vehicle_details ->> 'vehicle_type' AS vehicle_type,
       r.quoted_price, r.final_price, r.eta_minutes, r.cancel_reason,
       r.created_at, r.accepted_at, r.en_route_at, r.arrived_at,
       r.started_at, r.completed_at, r.cancelled_at
FROM public.service_requests r
JOIN public.service_types s ON s.id = r.service_type_id;

CREATE OR REPLACE VIEW reporting.request_offers AS
SELECT id, request_id, mechanic_id, price, eta_minutes, status, created_at
FROM public.request_offers;

CREATE OR REPLACE VIEW reporting.vehicles AS
SELECT id, user_id AS customer_id, make, model, year, vehicle_type, created_at
FROM public.vehicles;