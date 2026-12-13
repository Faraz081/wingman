// One row in admin_audit_log (migration 017).
// Pass the TRANSACTION's client: the row is saved together with the decision, or not at all.
// Never pass links, storage keys or file contents.
export async function writeAudit(client, {
  adminUserId, action, mechanicId, documentId = null, docType = null, documentUploadedAt = null, reason = null,
}) {
  await client.query(
    `INSERT INTO admin_audit_log
       (admin_user_id, action, mechanic_id, document_id, doc_type, document_uploaded_at, reason)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [adminUserId, action, mechanicId, documentId, docType, documentUploadedAt, reason]
  )
}
