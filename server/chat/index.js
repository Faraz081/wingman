// server/chat/index.js
// Real-time chat between a job's customer and its assigned mechanic.
// Uses the app's single Socket.IO server; the login check happens in server/socket.js.
//
// Security rules for EVERY action:
//  • Only the job's customer, its assigned mechanic, or an admin may join, read, type or send.
//  • Permission comes from service_requests, so it works even before the chat exists.
//  • One room per job: job:<service_requests.id>. Never built from unchecked input.

import { createChatDb } from './db.js'

const TEXT_MAX = 5000
// Voice notes are stored as text (data URL) until file storage is decided. Keep them small.
const VOICE_MAX = 1_500_000
const RATE_LIMIT = { count: 20, windowMs: 10_000 } // per connection
const CHAT_STATUSES = ['accepted', 'en_route', 'arrived', 'in_progress', 'completed']

let ioInstance = null
let chatDb = null
let queryFn = null

const jobRoom = (requestId) => `job:${requestId}`

// Reply through the client's callback, if it sent one
const reply = (callback, payload) => {
  if (typeof callback === 'function') callback(payload)
}

// ── Who may use this job's chat? ──

// The request behind a jobId ("123" or "RQ-3041"), with its customer's and mechanic's USER ids
async function loadJob(jobId) {
  const raw = String(jobId ?? '').trim()
  if (!raw || raw.length > 64) return null
  const byId = /^\d+$/.test(raw)
  // The WHERE part is chosen from two fixed strings, never from user input
  const result = await queryFn(
    `SELECT r.id, r.request_code, r.status,
            r.user_id AS customer_user_id,
            m.user_id AS mechanic_user_id
     FROM service_requests r
     LEFT JOIN mechanics m ON m.id = r.mechanic_id
     WHERE ${byId ? 'r.id = $1' : 'r.request_code = $1'}`,
    [byId ? Number(raw) : raw.toUpperCase()]
  )
  return result.rows[0] || null
}

function roleIn(job, user) {
  if (!job || !user) return null
  if (Number(user.id) === Number(job.customer_user_id)) return 'customer'
  if (job.mechanic_user_id != null && Number(user.id) === Number(job.mechanic_user_id)) return 'mechanic'
  if (user.role === 'admin') return 'admin'
  return null
}

// { job, role } if this user may use the job's chat, otherwise null
async function authorize(jobId, user) {
  const job = await loadJob(jobId)
  const role = roleIn(job, user)
  return role ? { job, role } : null
}

// The job's chat. Created automatically for accepted jobs (closed for completed ones).
async function getOrOpenConversation(job) {
  const existing = await chatDb.getConversation(job)
  if (existing || !job.mechanic_user_id || !CHAT_STATUSES.includes(job.status)) return existing

  const opened = await chatDb.openConversation({
    jobId: String(job.id),
    customerId: job.customer_user_id,
    mechanicId: job.mechanic_user_id,
  })
  if (job.status === 'completed') {
    return (await chatDb.closeConversation(String(job.id))) || opened
  }
  return opened
}

// ── Message checks ──

function isVoicePayload(text) {
  if (text.startsWith('data:audio/')) return true
  if (!text.startsWith('{')) return false
  try {
    const obj = JSON.parse(text)
    return obj?.type === 'voice' && typeof obj.audioUrl === 'string' && obj.audioUrl.startsWith('data:audio/')
  } catch {
    return false
  }
}

// { value } or { error }
function cleanMessageText(text) {
  if (typeof text !== 'string') return { error: 'Message must be text' }
  const trimmed = text.trim()
  if (!trimmed) return { error: 'Message is empty' }
  if (isVoicePayload(trimmed)) {
    return trimmed.length > VOICE_MAX ? { error: 'Voice note is too long' } : { value: trimmed }
  }
  return trimmed.length > TEXT_MAX
    ? { error: `Message is too long (max ${TEXT_MAX} characters)` }
    : { value: trimmed }
}

// Simple spam limit: at most RATE_LIMIT.count messages per window, per connection
function allowMessage(socket) {
  const now = Date.now()
  const recent = (socket.data.chatSendTimes || []).filter((t) => now - t < RATE_LIMIT.windowMs)
  const allowed = recent.length < RATE_LIMIT.count
  if (allowed) recent.push(now)
  socket.data.chatSendTimes = recent
  return allowed
}

// ── Chats this connection has joined (checked on join, reused by typing / read / load) ──

function rememberJoin(socket, jobId, job, role) {
  const entry = { requestId: job.id, code: job.request_code, role }
  socket.data.chatJobs.set(String(jobId), entry)
  socket.data.chatJobs.set(String(job.id), entry)
}

const joinedJob = (socket, jobId) => socket.data.chatJobs.get(String(jobId ?? '')) || null

export function setupChat({ io, query }) {
  if (!io) throw new Error("setupChat needs the app's Socket.IO server (io)")
  if (!query) throw new Error('setupChat needs a database query function')
  ioInstance = io
  queryFn = query
  chatDb = createChatDb(query)

  io.on('connection', (socket) => {
    const user = socket.data.user // set by the login check in server/socket.js
    if (!user) {
      socket.disconnect(true)
      return
    }
    socket.data.chatJobs = new Map()

    socket.on('join_chat', async (data, callback) => {
      try {
        const access = await authorize(data?.jobId, user)
        if (!access) return reply(callback, { error: 'Unauthorized for this chat' })
        const { job, role } = access

        // Participants wait in the job's room, even before the chat exists
        socket.join(jobRoom(job.id))
        rememberJoin(socket, data.jobId, job, role)

        const conv = await getOrOpenConversation(job)
        if (!conv) {
          return reply(callback, { status: 'unavailable', messages: [], otherReadUpTo: 0, myReadUpTo: 0 })
        }

        const messages = await chatDb.getMessages(conv.id, { limit: 50 })
        const isCustomer = role === 'customer'
        const payload = {
          status: conv.status, // 'open' | 'closed'
          messages,
          otherReadUpTo: Number((isCustomer ? conv.mechanic_read_up_to : conv.customer_read_up_to) || 0),
          myReadUpTo: Number((isCustomer ? conv.customer_read_up_to : conv.mechanic_read_up_to) || 0),
          conversation: {
            id: conv.id,
            job_id: conv.job_id,
            status: conv.status,
            customer_id: conv.customer_id,
            mechanic_id: conv.mechanic_id,
          },
        }
        if (typeof callback === 'function') callback(payload)
        else socket.emit('chat_joined', payload)
      } catch (err) {
        console.error('Chat join error:', err)
        reply(callback, { error: 'Server error joining chat' })
      }
    })

    socket.on('send_message', async (data, callback) => {
      try {
        if (!allowMessage(socket)) return reply(callback, { error: 'Too many messages. Please slow down.' })

        const cleaned = cleanMessageText(data?.text)
        if (cleaned.error) return reply(callback, { error: cleaned.error })

        // Checked again on every send (not only on join): sending changes data
        const access = await authorize(data?.jobId, user)
        if (!access) return reply(callback, { error: 'Unauthorized' })

        const conv = await getOrOpenConversation(access.job)
        if (!conv) return reply(callback, { error: 'Chat not found' })
        if (conv.status === 'closed') return reply(callback, { error: 'This job has ended' })

        const clientId =
          typeof data.clientId === 'string' && data.clientId.length <= 64 ? data.clientId : null

        const message = await chatDb.insertMessage({
          conversationId: conv.id,
          jobId: conv.job_id,
          senderId: user.id,
          clientId,
          text: cleaned.value,
        })

        io.to(jobRoom(access.job.id)).emit('new_message', { ...message, sender_role: access.role })
        reply(callback, { success: true, message })
      } catch (err) {
        console.error('Chat send error:', err)
        reply(callback, { error: 'Failed to save message' })
      }
    })

    socket.on('typing', (data) => {
      const joined = joinedJob(socket, data?.jobId)
      if (!joined) return
      socket.to(jobRoom(joined.requestId)).emit('typing', {
        userId: user.id,
        isTyping: Boolean(data.isTyping),
      })
    })

    socket.on('mark_read', async (data) => {
      try {
        const joined = joinedJob(socket, data?.jobId)
        const messageId = Number(data?.messageId)
        if (!joined || !Number.isInteger(messageId) || messageId < 1) return
        if (joined.role !== 'customer' && joined.role !== 'mechanic') return

        const conv = await chatDb.getConversation({ id: joined.requestId, request_code: joined.code })
        if (!conv) return
        await chatDb.updateReadUpTo(conv.id, joined.role, messageId)
        socket.to(jobRoom(joined.requestId)).emit('messages_read', { readerId: user.id, readUpTo: messageId })
      } catch (err) {
        console.error('Chat mark-read error:', err)
      }
    })

    socket.on('load_older', async (data, callback) => {
      try {
        const joined = joinedJob(socket, data?.jobId)
        if (!joined) return reply(callback, { error: 'Unauthorized' })

        const beforeId = Number(data?.beforeId)
        const limit = Math.min(Math.max(parseInt(data?.limit, 10) || 30, 1), 50)
        if (!Number.isInteger(beforeId) || beforeId < 1) return reply(callback, { messages: [], hasMore: false })

        const conv = await chatDb.getConversation({ id: joined.requestId, request_code: joined.code })
        if (!conv) return reply(callback, { messages: [], hasMore: false })

        const messages = await chatDb.getMessages(conv.id, { beforeId, limit })
        reply(callback, { messages, hasMore: messages.length >= limit })
      } catch (err) {
        console.error('Chat load-older error:', err)
        reply(callback, { error: 'Failed to load older messages' })
      }
    })

    socket.on('leave_chat', (data) => {
      const joined = joinedJob(socket, data?.jobId)
      if (!joined) return
      for (const [key, entry] of socket.data.chatJobs) {
        if (entry.requestId === joined.requestId) socket.data.chatJobs.delete(key)
      }
      socket.leave(jobRoom(joined.requestId))
    })
  })

  return { io, openJobChat, closeJobChat }
}

// Called by the accept route (after COMMIT). jobId = String(service_requests.id).
// customerId / mechanicId are USER ids.
export async function openJobChat({ jobId, customerId, mechanicId }) {
  if (!chatDb) throw new Error('Chat DB not initialized')
  const conv = await chatDb.openConversation({ jobId, customerId, mechanicId })
  if (ioInstance) {
    const payload = { jobId: String(jobId), status: 'open', conversation: conv }
    // Only verified participants are in the job room (see join_chat), plus each user's own room
    const rooms = [jobRoom(jobId), `user:${customerId}`, `user:${mechanicId}`]
    ioInstance.to(rooms).emit('chat_opened', payload)
    ioInstance.to(rooms).emit('chat_status', { status: 'open', jobId: String(jobId) })
  }
  return conv
}

// Called by the cancel route (after COMMIT)
export async function closeJobChat(jobId) {
  if (!chatDb) throw new Error('Chat DB not initialized')
  const conv = await chatDb.closeConversation(jobId)
  if (ioInstance) {
    ioInstance.to(jobRoom(jobId)).emit('chat_status', { status: 'closed', jobId: String(jobId) })
  }
  return conv
}

export default { setupChat, openJobChat, closeJobChat }