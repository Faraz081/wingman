-- 002_user_profile.sql
-- Profile details + emergency (ICE) contact

ALTER TABLE users ADD COLUMN IF NOT EXISTS phone             VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS city              VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS ice_contact_name  VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS ice_contact_phone VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at        TIMESTAMPTZ DEFAULT NOW();