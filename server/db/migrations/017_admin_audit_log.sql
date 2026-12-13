-- 017_admin_audit_log.sql — who did what in the admin review of mechanics.
-- One row per document view (when signed links are handed out) and per decision.
-- Written in the SAME transaction as the decision: no decision without a row,
-- no row for a refused attempt. Never contains links, storage keys or file contents.
--  • admin_user_id = users.id of the admin; mechanic_id = mechanics.id (NOT users.id).
--  • document_id alone is not enough: replacing a document keeps the same row id.
--    doc_type + document_uploaded_at record WHICH file version was reviewed.
--  • ON DELETE SET NULL: the history stays when a user/mechanic/document is deleted.
--    (Test cleanup deletes the rows of itest users first.)

BEGIN;

CREATE TABLE IF NOT EXISTS admin_audit_log (
  id                    BIGSERIAL PRIMARY KEY,
  admin_user_id         INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action                VARCHAR(30) NOT NULL
                        CONSTRAINT admin_audit_log_action_check CHECK (action IN (
                          'documents_viewed',
                          'document_approved', 'document_rejected',
                          'mechanic_approved', 'mechanic_rejected'
                        )),
  mechanic_id           INTEGER REFERENCES mechanics(id) ON DELETE SET NULL,
  document_id           INTEGER REFERENCES mechanic_documents(id) ON DELETE SET NULL,
  doc_type              VARCHAR(30),
  document_uploaded_at  TIMESTAMPTZ,
  reason                TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_log_mechanic ON admin_audit_log (mechanic_id, created_at);
CREATE INDEX IF NOT EXISTS idx_admin_audit_log_admin    ON admin_audit_log (admin_user_id, created_at);

COMMIT;
