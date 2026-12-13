-- 001_demo_data.sql
-- PRACTICE DATA for testing the dashboard. Not real people or rescues.
-- Replace YOUR_EMAIL@example.com (3 places) before running.

-- ── 2 practice mechanics: user accounts (no password = can't log in) ──
INSERT INTO users (full_name, email, phone, avatar_url, role)
VALUES
  ('Ali Raza',    'ali.raza@wingman.test',    '+92 300 1112233', '/avatar-ali.jpg',      'mechanic'),
  ('Bilal Ahmed', 'bilal.ahmed@wingman.test', '+92 301 4445566', '/avatar-quickfix.jpg', 'mechanic')
ON CONFLICT (email) DO NOTHING;

-- ── Their mechanic profiles: already approved ──
INSERT INTO mechanics
  (user_id, tools, verification_status, verified_at, unit_label, vehicle_info, vehicle_plate,
   rating, rating_count, is_available)
SELECT u.id, m.tools, 'approved', NOW(), m.unit, m.vinfo, m.plate, m.rating, m.cnt, TRUE
FROM (VALUES
  ('ali.raza@wingman.test',
   ARRAY['Hydraulic Jack', 'Lug Wrench & Wheel Brace', 'Tow Strap & Shackles', 'Impact Wrench'],
   'Unit #4', 'Toyota Hilux 4x4 • White', 'ABC-1234', 4.9, 124),
  ('bilal.ahmed@wingman.test',
   ARRAY['Jump Starter & Booster Cables', 'Multimeter & Electrical Tester', 'OBD2 Diagnostic Scanner'],
   'Unit #7', 'Suzuki Bolan • Silver', 'LEB-7781', 4.7, 86)
) AS m(email, tools, unit, vinfo, plate, rating, cnt)
JOIN users u ON u.email = m.email
ON CONFLICT (user_id) DO NOTHING;

-- ── 3 completed rescues (in the past) ──
INSERT INTO service_requests
  (user_id, service_type_id, vehicle_id, vehicle_label, mechanic_id, status, urgency,
   location_text, quoted_price, final_price,
   created_at, accepted_at, en_route_at, arrived_at, started_at, completed_at)
SELECT
  u.id,
  (SELECT id FROM service_types WHERE slug = r.slug),
  v.id,
  CASE WHEN v.id IS NULL THEN NULL ELSE v.make || ' ' || v.model || ' • ' || v.plate_number END,
  (SELECT mc.id FROM mechanics mc JOIN users mu ON mu.id = mc.user_id WHERE mu.email = r.mechanic_email),
  'completed', 'normal',
  r.location, r.price, r.price,
  NOW() - r.days_ago * INTERVAL '1 day',
  NOW() - r.days_ago * INTERVAL '1 day' + INTERVAL '2 minutes',
  NOW() - r.days_ago * INTERVAL '1 day' + INTERVAL '3 minutes',
  NOW() - r.days_ago * INTERVAL '1 day' + r.arrive_min * INTERVAL '1 minute',
  NOW() - r.days_ago * INTERVAL '1 day' + (r.arrive_min + 2) * INTERVAL '1 minute',
  NOW() - r.days_ago * INTERVAL '1 day' + (r.arrive_min + 30) * INTERVAL '1 minute'
FROM users u
LEFT JOIN vehicles v ON v.user_id = u.id AND v.is_default
CROSS JOIN (VALUES
  ('battery_jumpstart', 'bilal.ahmed@wingman.test', 'DHA Phase 5, Sector C, Lahore',          1200, 30, 11),
  ('emergency_fuel',    'ali.raza@wingman.test',    'Lahore-Islamabad Motorway (M-2) KM 42', 3450, 45, 16),
  ('towing',            'ali.raza@wingman.test',    'Ring Road Northern Bypass, Lahore',     8500, 60, 14)
) AS r(slug, mechanic_email, location, price, days_ago, arrive_min)
WHERE u.email = '231622@students.au.edu.pk';

-- ── 1 active rescue (mechanic on the way right now) ──
INSERT INTO service_requests
  (user_id, service_type_id, vehicle_id, vehicle_label, mechanic_id, status, urgency,
   location_text, latitude, longitude, quoted_price, eta_minutes,
   created_at, accepted_at, en_route_at)
SELECT
  u.id,
  (SELECT id FROM service_types WHERE slug = 'flat_tire'),
  v.id,
  CASE WHEN v.id IS NULL THEN NULL ELSE v.make || ' ' || v.model || ' • ' || v.plate_number END,
  (SELECT mc.id FROM mechanics mc JOIN users mu ON mu.id = mc.user_id WHERE mu.email = 'ali.raza@wingman.test'),
  'en_route', 'high',
  'Gulberg III, Main Boulevard, Lahore', 31.510000, 74.343000, 1800, 12,
  NOW() - INTERVAL '6 minutes',
  NOW() - INTERVAL '4 minutes',
  NOW() - INTERVAL '3 minutes'
FROM users u
LEFT JOIN vehicles v ON v.user_id = u.id AND v.is_default
WHERE u.email = '231622@students.au.edu.pk';

-- ── Check the result ──
SELECT r.request_code, s.name AS service, r.status, r.vehicle_label,
       mu.full_name AS mechanic, r.final_price, r.created_at
FROM service_requests r
JOIN service_types s ON s.id = r.service_type_id
LEFT JOIN mechanics mc ON mc.id = r.mechanic_id
LEFT JOIN users mu ON mu.id = mc.user_id
WHERE r.user_id = (SELECT id FROM users WHERE email = '231622@students.au.edu.pk')
ORDER BY r.created_at DESC;