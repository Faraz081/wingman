-- 016_mechanic_document_countries.sql — verification documents per country.
--  • mechanics.country: ISO code (PK, US …), set ONCE at signup from the site region.
--    Not editable by the mechanic. Existing mechanics are all Pakistani → 'PK'.
--    The CHECK only checks the format; which countries we support (and their
--    documents) lives in server/config/documents.js.
--  • mechanic_documents.doc_type: widened to all 8 known types, so offering a
--    planned type later (insurance, towing licence) is a config change only.
--  • mechanic_documents.expires_at: filled later by admin review, never by the mechanic.
-- The doc_type CHECK name was checked on the test branch (pg_constraint).
-- DROP CONSTRAINT has no IF EXISTS on purpose: if the name were different, the
-- migration must FAIL instead of silently keeping the old 3-type check.

BEGIN;

ALTER TABLE mechanics
  ADD COLUMN IF NOT EXISTS country CHAR(2) NOT NULL DEFAULT 'PK'
  CONSTRAINT mechanics_country_check CHECK (country ~ '^[A-Z]{2}$');

ALTER TABLE mechanic_documents DROP CONSTRAINT mechanic_documents_doc_type_check;
ALTER TABLE mechanic_documents ADD CONSTRAINT mechanic_documents_doc_type_check
  CHECK (doc_type IN (
    'cnic_front', 'cnic_back', 'character_certificate',                     -- PK
    'drivers_license_front', 'drivers_license_back', 'vehicle_registration', -- US
    'insurance_certificate', 'towing_license'                               -- US, planned
  ));

ALTER TABLE mechanic_documents ADD COLUMN IF NOT EXISTS expires_at DATE;

COMMIT;
