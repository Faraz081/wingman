// server/chat/db.js — database queries for chat. All values are parameters ($1, $2...).

export function createChatDb(query) {
  return {
    // The chat of one request. Older rows may use the RQ code as job_id, so check both.
    async getConversation(job) {
      const res = await query(
        `SELECT * FROM chat_conversations
         WHERE job_id IN ($1, $2)
         ORDER BY (job_id = $1) DESC
         LIMIT 1`,
        [String(job.id), String(job.request_code || '')]
      )
      return res.rows[0] || null
    },

    async openConversation({ jobId, customerId, mechanicId }) {
      const cId = Number(customerId)
      const mId = Number(mechanicId)
      if (!jobId || !Number.isInteger(cId) || !Number.isInteger(mId)) {
        throw new Error(`Invalid conversation params: jobId=${jobId}, customerId=${customerId}, mechanicId=${mechanicId}`)
      }
      const res = await query(
        `INSERT INTO chat_conversations (job_id, customer_id, mechanic_id, status, created_at, closed_at)
         VALUES ($1, $2, $3, 'open', NOW(), NULL)
         ON CONFLICT (job_id) DO UPDATE SET
           customer_id = EXCLUDED.customer_id,
           mechanic_id = EXCLUDED.mechanic_id,
           status = 'open',
           closed_at = NULL
         RETURNING *`,
        [String(jobId), cId, mId]
      )
      return res.rows[0]
    },

    async closeConversation(jobId) {
      const res = await query(
        `UPDATE chat_conversations
         SET status = 'closed', closed_at = NOW()
         WHERE job_id = $1
         RETURNING *`,
        [String(jobId)]
      )
      return res.rows[0] || null
    },

    // Messages of ONE conversation, oldest first. beforeId → older page.
    async getMessages(conversationId, { beforeId, limit = 40 } = {}) {
      const params = [conversationId]
      let sql = `
        SELECT id, conversation_id, job_id, sender_id, client_id, text, created_at
        FROM chat_messages
        WHERE conversation_id = $1`
      if (beforeId) {
        params.push(Number(beforeId))
        sql += ` AND id < $${params.length}`
      }
      params.push(Number(limit))
      sql += ` ORDER BY id DESC LIMIT $${params.length}`

      const res = await query(sql, params)
      return res.rows.reverse()
    },

    async insertMessage({ conversationId, jobId, senderId, clientId, text }) {
      const res = await query(
        `INSERT INTO chat_messages (conversation_id, job_id, sender_id, client_id, text, created_at)
         VALUES ($1, $2, $3, $4, $5, NOW())
         RETURNING id, conversation_id, job_id, sender_id, client_id, text, created_at`,
        [conversationId, String(jobId), Number(senderId), clientId || null, text]
      )
      return res.rows[0]
    },

    // role: 'customer' | 'mechanic'. The column name comes from this fixed choice, never from input.
    async updateReadUpTo(conversationId, role, messageId) {
      const column = role === 'customer' ? 'customer_read_up_to' : 'mechanic_read_up_to'
      const res = await query(
        `UPDATE chat_conversations
         SET ${column} = GREATEST(COALESCE(${column}, 0), $2)
         WHERE id = $1
         RETURNING *`,
        [conversationId, Number(messageId)]
      )
      return res.rows[0] || null
    },
  }
}