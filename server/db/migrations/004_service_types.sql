-- 004_service_types.sql
-- The services Wingman offers (matches the Get Help screen)

CREATE TABLE IF NOT EXISTS service_types (
  id                SERIAL PRIMARY KEY,
  slug              VARCHAR(40)  UNIQUE NOT NULL,   -- fixed code name, e.g. flat_tire
  name              VARCHAR(80)  NOT NULL,          -- shown to users, e.g. Flat Tire
  short_description VARCHAR(200) NOT NULL,          -- text under the name on cards
  icon              VARCHAR(30)  NOT NULL,          -- which icon to show
  badge             VARCHAR(30),                    -- small label, e.g. HEAVY DUTY
  min_price         INTEGER      NOT NULL CHECK (min_price >= 0),          -- PKR
  max_price         INTEGER      NOT NULL CHECK (max_price >= min_price),  -- PKR
  eta_min_minutes   INTEGER      NOT NULL DEFAULT 10,
  eta_max_minutes   INTEGER      NOT NULL DEFAULT 30,
  sort_order        INTEGER      NOT NULL DEFAULT 0,       -- display order
  is_featured       BOOLEAN      NOT NULL DEFAULT FALSE,   -- shown on dashboard
  is_active         BOOLEAN      NOT NULL DEFAULT TRUE,    -- FALSE = hidden everywhere
  created_at        TIMESTAMPTZ  DEFAULT NOW(),
  updated_at        TIMESTAMPTZ  DEFAULT NOW()
);

INSERT INTO service_types
  (slug, name, short_description, icon, badge, min_price, max_price,
   eta_min_minutes, eta_max_minutes, sort_order, is_featured)
VALUES
  ('flat_tire',         'Flat Tire',      'Puncture repair, spare tire change, air refill',
   'disc',    'AVG 12 MIN',  2000,  3500, 10, 20, 1, TRUE),

  ('towing',            'Need a Tow',     'Hydraulic zero-drag flatbed or wheel-lift',
   'truck',   'HEAVY DUTY',  5000, 12000, 20, 40, 2, TRUE),

  ('battery_jumpstart', 'Dead Battery',   'Rapid booster cables or replacement test',
   'battery', '12V / 24V',   1500,  3000, 10, 20, 3, TRUE),

  ('lockout',           'Locked Out',     'Damage-free door unlock & key recovery',
   'key',     'SPECIALIST',  2000,  4000, 15, 30, 4, FALSE),

  ('emergency_fuel',    'Out of Gas',     '5L–10L Petrol or Diesel canister delivered',
   'fuel',    'RAPID RUN',   2500,  4500, 15, 30, 5, TRUE),

  ('engine_trouble',    'Engine Trouble', 'OBD-II computer scan, overheating, belt issues',
   'wrench',  'CERTIFIED',   2500,  6000, 15, 35, 6, FALSE),

  ('accident',          'Accident Help',  'Off-road ditch winch recovery & towing',
   'alert',   'EMERGENCY',   8000, 20000, 15, 35, 7, FALSE),

  ('other',             'Other Issue',    'Brake failure, transmission, or general help',
   'more',    'CUSTOM',      1500,  5000, 15, 40, 8, FALSE)
ON CONFLICT (slug) DO NOTHING;