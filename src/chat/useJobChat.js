import { useState, useEffect, useRef, useCallback } from 'react'
import { getSocket } from '../realtime/socket'
import { API_URL } from '../config'
import { getToken } from '../hooks/useCurrentUser'

function playIncomingChime() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) return
    const ctx = new AudioContextClass()
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    // Two quick pleasant tones: D5 (587.33Hz) -> A5 (880Hz)
    osc.frequency.setValueAtTime(587.33, now)
    osc.frequency.setValueAtTime(880, now + 0.1)
    gain.gain.setValueAtTime(0.18, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.28)
  } catch (err) {
    // Ignore audio autoplay restrictions
  }
}

export function useJobChat({ jobId, token: customToken, isChatOpen = false, requestStatus = null } = {}) {
  const token = customToken || getToken()
  const [messages, setMessages] = useState([])
  const [status, setStatus] = useState('loading') // 'loading' | 'open' | 'closed' | 'unavailable'
  const [otherTyping, setOtherTyping] = useState(false)
  const [otherReadUpTo, setOtherReadUpTo] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [lastIncomingMessage, setLastIncomingMessage] = useState(null)

  const [me, setMe] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user')) || null
    } catch {
      return null
    }
  })

  const socketRef = useRef(null)
  const typingTimeoutRef = useRef(null)
  const lastTypingSentRef = useRef(0)
  const optimisticIdsRef = useRef(new Set())
  const isChatOpenRef = useRef(isChatOpen)

  // Keep `isChatOpenRef` updated
  useEffect(() => {
    isChatOpenRef.current = Boolean(isChatOpen)
  }, [isChatOpen])

  // Keep `me` up-to-date from localStorage
  useEffect(() => {
    try {
      const u = JSON.parse(localStorage.getItem('user'))
      if (u) setMe(u)
    } catch {}
  }, [])

  // Socket connection & lifecycle
  useEffect(() => {
    if (!jobId || !token) {
      setStatus('unavailable')
      setMessages([])
      setUnreadCount(0)
      setLastIncomingMessage(null)
      return
    }

    const socket = getSocket()
    if (!socket) {
      setStatus('unavailable')
      return
    }
    socketRef.current = socket

    const handleJoin = () => {
      socket.emit('join_chat', { jobId }, (res) => {
        if (!res || res.error) {
          const isAccepted = ['accepted', 'en_route', 'arrived', 'in_progress'].includes(requestStatus)
          setStatus(res?.status || (isAccepted ? 'open' : 'unavailable'))
          return
        }
        setStatus(res.status || 'open')
        setOtherReadUpTo(res.otherReadUpTo || 0)

        if (Array.isArray(res.messages)) {
          setMessages((prev) => {
            const serverMsgs = res.messages.map((m) => ({ ...m, status: 'sent' }))
            const existingClientIds = new Set(serverMsgs.map((m) => m.client_id).filter(Boolean))
            const existingDbIds = new Set(serverMsgs.map((m) => m.id).filter(Boolean))
            const pendingOrFailed = prev.filter(
              (m) =>
                (m.status === 'pending' || m.status === 'failed') &&
                (!m.client_id || !existingClientIds.has(m.client_id)) &&
                (!m.id || !existingDbIds.has(m.id))
            )
            return [...serverMsgs, ...pendingOrFailed]
          })
          setHasMore(res.messages.length >= 30)

          const myReadUpTo = Number(res.myReadUpTo || 0)
          if (!isChatOpenRef.current) {
            const currentUserId = me?.id ? Number(me.id) : null
            const unread = res.messages.filter(
              (m) =>
                Number(m.id) > myReadUpTo &&
                (!currentUserId || Number(m.sender_id) !== currentUserId)
            )
            if (unread.length > 0) {
              setUnreadCount(unread.length)
            }
          }
        }
      })
    }

    if (socket.connected) {
      handleJoin()
    }
    socket.on('connect', handleJoin)

    socket.on('chat_joined', (res) => {
      if (res?.status) setStatus(res.status)
      if (res?.otherReadUpTo !== undefined) setOtherReadUpTo(res.otherReadUpTo)
      if (Array.isArray(res?.messages)) {
        setMessages((prev) => {
          const serverMsgs = res.messages.map((m) => ({ ...m, status: 'sent' }))
          const existingClientIds = new Set(serverMsgs.map((m) => m.client_id).filter(Boolean))
          const existingDbIds = new Set(serverMsgs.map((m) => m.id).filter(Boolean))
          const pendingOrFailed = prev.filter(
            (m) =>
              (m.status === 'pending' || m.status === 'failed') &&
              (!m.client_id || !existingClientIds.has(m.client_id)) &&
              (!m.id || !existingDbIds.has(m.id))
          )
          return [...serverMsgs, ...pendingOrFailed]
        })
      }
    })

    socket.on('new_message', (msg) => {
      setMessages((prev) => {
        // If we already had an optimistic version with same client_id, replace it
        if (msg.client_id) {
          const idx = prev.findIndex((m) => m.client_id === msg.client_id)
          if (idx !== -1) {
            const next = [...prev]
            next[idx] = { ...msg, status: 'sent' }
            return next
          }
        }
        // Avoid duplicate by id
        if (prev.some((m) => m.id === msg.id)) {
          return prev
        }
        return [...prev, { ...msg, status: 'sent' }]
      })

      // Check if this message was sent by the other party
      const currentUserId = me?.id ? Number(me.id) : null
      const isFromMe =
        (currentUserId && msg.sender_id && Number(msg.sender_id) === currentUserId) ||
        (msg.client_id && optimisticIdsRef.current.has(msg.client_id))

      if (!isFromMe) {
        if (isChatOpenRef.current) {
          // Chat is currently open and visible
          socket.emit('mark_read', { jobId, messageId: msg.id })
        } else {
          // Chat drawer is closed! Show visual notification & play subtle chime
          setUnreadCount((c) => c + 1)
          setLastIncomingMessage(msg)
          playIncomingChime()
        }
      }
    })

    socket.on('typing', ({ isTyping }) => {
      setOtherTyping(Boolean(isTyping))
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
      if (isTyping) {
        typingTimeoutRef.current = setTimeout(() => {
          setOtherTyping(false)
        }, 3000)
      }
    })

    socket.on('messages_read', ({ readUpTo }) => {
      if (readUpTo) {
        setOtherReadUpTo((prev) => Math.max(prev, Number(readUpTo)))
      }
    })

    socket.on('chat_status', ({ status: newStatus, jobId: statusJobId }) => {
      if (newStatus) {
        setStatus(newStatus)
        if (newStatus === 'open') {
          socket.emit('join_chat', { jobId }, (res) => {
            if (res && !res.error && res.status) {
              setStatus(res.status)
              if (Array.isArray(res.messages)) {
                setMessages(res.messages.map((m) => ({ ...m, status: 'sent' })))
              }
            }
          })
        }
      }
    })

    socket.on('chat_opened', (payload) => {
      if (!payload || !jobId) return
      if (!payload.jobId || String(payload.jobId) === String(jobId) || payload.status === 'open') {
        setStatus('open')
        socket.emit('join_chat', { jobId }, (res) => {
          if (res && !res.error && res.status) {
            setStatus(res.status)
            if (Array.isArray(res.messages)) {
              setMessages(res.messages.map((m) => ({ ...m, status: 'sent' })))
            }
          }
        })
      }
    })

    socket.on('disconnect', (reason) => {
      // If a send was in-flight when connection dropped, mark it failed so user can retry
      setMessages((prev) =>
        prev.map((m) => (m.status === 'pending' ? { ...m, status: 'failed' } : m))
      )
    })

    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
      socket.emit('leave_chat', { jobId })
      socket.off('connect', handleJoin)
      socket.off('chat_joined')
      socket.off('new_message')
      socket.off('typing')
      socket.off('messages_read')
      socket.off('chat_status')
      socket.off('chat_opened')
      socket.off('disconnect')
      socketRef.current = null
    }
  }, [jobId, token])

  // When request status transitions to an accepted/active state or chat opens, re-join if unavailable
  useEffect(() => {
    const isAccepted = ['accepted', 'en_route', 'arrived', 'in_progress'].includes(requestStatus)
    if (isAccepted && (status === 'unavailable' || status === 'loading')) {
      setStatus('open')
    }

    if (!socketRef.current || !jobId) return
    if ((isAccepted || isChatOpen) && status === 'unavailable') {
      socketRef.current.emit('join_chat', { jobId }, (res) => {
        if (res && !res.error && res.status) {
          setStatus(res.status)
          if (Array.isArray(res.messages)) {
            setMessages(res.messages.map((m) => ({ ...m, status: 'sent' })))
          }
        }
      })
    }
  }, [requestStatus, isChatOpen, status, jobId])

  const send = useCallback(
    (text) => {
      const trimmed = text ? text.trim() : ''
      if (!trimmed || !jobId || status === 'closed') return

      const clientId = `c_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
      optimisticIdsRef.current.add(clientId)

      const optimisticMsg = {
        client_id: clientId,
        job_id: String(jobId),
        sender_id: me?.id ? Number(me.id) : null,
        text: trimmed,
        created_at: new Date().toISOString(),
        status: 'pending',
      }

      setMessages((prev) => [...prev, optimisticMsg])

      const socket = socketRef.current
      if (!socket || !socket.connected) {
        setMessages((prev) =>
          prev.map((m) => (m.client_id === clientId ? { ...m, status: 'failed' } : m))
        )
        return
      }

      socket.emit('send_message', { jobId, clientId, text: trimmed }, (ack) => {
        if (!ack || !ack.success || ack.error) {
          setMessages((prev) =>
            prev.map((m) => (m.client_id === clientId ? { ...m, status: 'failed' } : m))
          )
        } else if (ack.message) {
          setMessages((prev) =>
            prev.map((m) =>
              m.client_id === clientId ? { ...ack.message, status: 'sent' } : m
            )
          )
        }
      })
    },
    [jobId, status, me]
  )

  const sendVoice = useCallback(
    ({ audio, duration = 0 }) => {
      if (!audio || !jobId || status === 'closed') return

      const clientId = `v_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
      optimisticIdsRef.current.add(clientId)

      const payloadText = JSON.stringify({
        type: 'voice',
        audioUrl: audio,
        duration: Math.round(duration),
      })

      const optimisticMsg = {
        client_id: clientId,
        job_id: String(jobId),
        sender_id: me?.id ? Number(me.id) : null,
        text: payloadText,
        created_at: new Date().toISOString(),
        status: 'pending',
      }

      setMessages((prev) => [...prev, optimisticMsg])

      const socket = socketRef.current
      if (!socket || !socket.connected) {
        setMessages((prev) =>
          prev.map((m) => (m.client_id === clientId ? { ...m, status: 'failed' } : m))
        )
        return
      }

      const ackTimeout = setTimeout(() => {
        setMessages((prev) =>
          prev.map((m) => (m.client_id === clientId && m.status === 'pending' ? { ...m, status: 'failed' } : m))
        )
      }, 15000)

      socket.emit('send_message', { jobId, clientId, text: payloadText }, (ack) => {
        clearTimeout(ackTimeout)
        if (!ack || !ack.success || ack.error) {
          setMessages((prev) =>
            prev.map((m) => (m.client_id === clientId ? { ...m, status: 'failed' } : m))
          )
        } else if (ack.message) {
          setMessages((prev) =>
            prev.map((m) =>
              m.client_id === clientId ? { ...ack.message, status: 'sent' } : m
            )
          )
        }
      })
    },
    [jobId, status, me]
  )

  const retry = useCallback(
    (clientId) => {
      const msg = messages.find((m) => m.client_id === clientId)
      if (!msg || !jobId || status === 'closed') return

      setMessages((prev) =>
        prev.map((m) => (m.client_id === clientId ? { ...m, status: 'pending' } : m))
      )

      const socket = socketRef.current
      if (!socket || !socket.connected) {
        setMessages((prev) =>
          prev.map((m) => (m.client_id === clientId ? { ...m, status: 'failed' } : m))
        )
        return
      }

      socket.emit('send_message', { jobId, clientId, text: msg.text }, (ack) => {
        if (!ack || !ack.success || ack.error) {
          setMessages((prev) =>
            prev.map((m) => (m.client_id === clientId ? { ...m, status: 'failed' } : m))
          )
        } else if (ack.message) {
          setMessages((prev) =>
            prev.map((m) =>
              m.client_id === clientId ? { ...ack.message, status: 'sent' } : m
            )
          )
        }
      })
    },
    [jobId, messages, status]
  )

  const notifyTyping = useCallback(() => {
    if (!jobId || status === 'closed') return
    const now = Date.now()
    if (now - lastTypingSentRef.current > 1500) {
      lastTypingSentRef.current = now
      socketRef.current?.emit('typing', { jobId, isTyping: true })
    }
  }, [jobId, status])

  const markRead = useCallback(() => {
    if (!jobId) return
    setUnreadCount(0)
    setLastIncomingMessage(null)
    const lastMsg = [...messages].reverse().find((m) => m.id)
    if (lastMsg && lastMsg.id) {
      socketRef.current?.emit('mark_read', { jobId, messageId: lastMsg.id })
    }
  }, [jobId, messages])

  const clearIncomingAlert = useCallback(() => {
    setLastIncomingMessage(null)
  }, [])

  // Auto mark as read and clear alerts when chat opens
  useEffect(() => {
    if (isChatOpen) {
      setUnreadCount(0)
      setLastIncomingMessage(null)
      markRead()
    }
  }, [isChatOpen, markRead])

  const loadOlder = useCallback(() => {
    if (!jobId || !hasMore || !messages.length) return
    const firstMsg = messages.find((m) => m.id)
    if (!firstMsg) return

    socketRef.current?.emit(
      'load_older',
      { jobId, beforeId: firstMsg.id, limit: 30 },
      (res) => {
        if (res && Array.isArray(res.messages) && res.messages.length > 0) {
          setMessages((prev) => [
            ...res.messages.map((m) => ({ ...m, status: 'sent' })),
            ...prev,
          ])
          setHasMore(Boolean(res.hasMore))
        } else {
          setHasMore(false)
        }
      }
    )
  }, [jobId, hasMore, messages])

  return {
    messages,
    status,
    otherTyping,
    otherReadUpTo,
    hasMore,
    send,
    sendVoice,
    retry,
    notifyTyping,
    markRead,
    loadOlder,
    me,
    unreadCount,
    lastIncomingMessage,
    clearIncomingAlert,
  }
}

export default useJobChat
