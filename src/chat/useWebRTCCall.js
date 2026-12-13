import { useState, useEffect, useRef, useCallback } from 'react'
import { getSocket } from '../realtime/socket'
import { API_URL } from '../config'
import { getToken } from '../hooks/useCurrentUser'

const RTC_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:stun.services.mozilla.com' },
    {
      urls: 'turn:openrelay.metered.ca:80',
      username: 'openrelayproject',
      credential: 'openrelayproject',
    },
    {
      urls: 'turn:openrelay.metered.ca:443',
      username: 'openrelayproject',
      credential: 'openrelayproject',
    },
    {
      urls: 'turn:openrelay.metered.ca:443?transport=tcp',
      username: 'openrelayproject',
      credential: 'openrelayproject',
    },
  ],
  iceCandidatePoolSize: 10,
}

/**
 * Creates audio tones using Web Audio API (no external audio files required)
 */
function createCallAudioController() {
  let ctx = null
  let activeLoop = null

  const getCtx = () => {
    try {
      if (!ctx || ctx.state === 'closed') {
        const AudioCtx = window.AudioContext || window.webkitAudioContext
        if (AudioCtx) ctx = new AudioCtx()
      }
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {})
      }
      return ctx
    } catch {
      return null
    }
  }

  // Pre-unlock AudioContext on mobile touch/click
  const unlockAudio = () => {
    try {
      const c = getCtx()
      if (c && c.state === 'suspended') {
        c.resume().catch(() => {})
      }
    } catch {}
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('click', unlockAudio, { passive: true })
    window.addEventListener('touchstart', unlockAudio, { passive: true })
  }

  return {
    startOutgoingRing() {
      this.stopTones()
      const audioCtx = getCtx()
      if (!audioCtx) return

      let isPlaying = true
      const playBurst = () => {
        if (!isPlaying || !ctx || ctx.state === 'closed') return
        try {
          const now = ctx.currentTime
          const osc1 = ctx.createOscillator()
          const osc2 = ctx.createOscillator()
          const gain = ctx.createGain()

          osc1.frequency.setValueAtTime(440, now) // 440 Hz
          osc2.frequency.setValueAtTime(480, now) // 480 Hz
          gain.gain.setValueAtTime(0.08, now)
          gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2)

          osc1.connect(gain)
          osc2.connect(gain)
          gain.connect(ctx.destination)

          osc1.start(now)
          osc2.start(now)
          osc1.stop(now + 1.2)
          osc2.stop(now + 1.2)
        } catch {}
      }

      playBurst()
      const interval = setInterval(playBurst, 3200)
      activeLoop = () => {
        isPlaying = false
        clearInterval(interval)
      }
    },

    startIncomingRing() {
      this.stopTones()
      const audioCtx = getCtx()
      if (!audioCtx) return

      let isPlaying = true
      const playMelody = () => {
        if (!isPlaying || !ctx || ctx.state === 'closed') return
        try {
          const now = ctx.currentTime
          const notes = [587.33, 659.25, 880, 1046.5] // D5, E5, A5, C6
          notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator()
            const gain = ctx.createGain()
            const noteStart = now + idx * 0.16
            osc.frequency.setValueAtTime(freq, noteStart)
            gain.gain.setValueAtTime(0.12, noteStart)
            gain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.22)
            osc.connect(gain)
            gain.connect(ctx.destination)
            osc.start(noteStart)
            osc.stop(noteStart + 0.22)
          })
        } catch {}
      }

      playMelody()
      const interval = setInterval(playMelody, 2600)
      activeLoop = () => {
        isPlaying = false
        clearInterval(interval)
      }
    },

    playConnectedTone() {
      this.stopTones()
      const audioCtx = getCtx()
      if (!audioCtx) return
      try {
        const now = ctx.currentTime
        ;[523.25, 659.25, 783.99].forEach((freq, i) => {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          const t = now + i * 0.08
          osc.frequency.setValueAtTime(freq, t)
          gain.gain.setValueAtTime(0.1, t)
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14)
          osc.connect(gain)
          gain.connect(ctx.destination)
          osc.start(t)
          osc.stop(t + 0.14)
        })
      } catch {}
    },

    playEndTone() {
      this.stopTones()
      const audioCtx = getCtx()
      if (!audioCtx) return
      try {
        const now = ctx.currentTime
        ;[783.99, 523.25].forEach((freq, i) => {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          const t = now + i * 0.14
          osc.frequency.setValueAtTime(freq, t)
          gain.gain.setValueAtTime(0.09, t)
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2)
          osc.connect(gain)
          gain.connect(ctx.destination)
          osc.start(t)
          osc.stop(t + 0.2)
        })
      } catch {}
    },

    stopTones() {
      if (typeof activeLoop === 'function') {
        activeLoop()
        activeLoop = null
      }
    },
  }
}

export function useWebRTCCall({ jobId, currentUser = null } = {}) {
  const [callStatus, setCallStatus] = useState('idle') // 'idle' | 'calling' | 'incoming' | 'connected' | 'ended'
  const [callDuration, setCallDuration] = useState(0)
  const [isMuted, setIsMuted] = useState(false)
  const [isSpeaker, setIsSpeaker] = useState(true)
  const [incomingCall, setIncomingCall] = useState(null)
  const [activeCallMeta, setActiveCallMeta] = useState(null)
  const [callError, setCallError] = useState(null)

  const socketRef = useRef(null)
  const pcRef = useRef(null)
  const localStreamRef = useRef(null)
  const remoteAudioRef = useRef(null)
  const soundControllerRef = useRef(null)
  const timeoutTimerRef = useRef(null)
  const durationTimerRef = useRef(null)
  const pendingIceCandidatesRef = useRef([])
  const peerUserIdRef = useRef(null)

  // Initialize Sound Controller & Hidden Remote Audio Player
  useEffect(() => {
    soundControllerRef.current = createCallAudioController()

    const audioEl = document.createElement('audio')
    audioEl.autoplay = true
    audioEl.playsInline = true
    audioEl.muted = false
    audioEl.volume = 1.0
    // Avoid display: none which pauses or throttles audio playback on mobile browsers
    audioEl.style.position = 'fixed'
    audioEl.style.top = '-9999px'
    audioEl.style.left = '-9999px'
    audioEl.style.width = '1px'
    audioEl.style.height = '1px'
    audioEl.style.opacity = '0.01'
    audioEl.style.pointerEvents = 'none'
    document.body.appendChild(audioEl)
    remoteAudioRef.current = audioEl

    return () => {
      soundControllerRef.current?.stopTones()
      if (audioEl.parentNode) {
        audioEl.parentNode.removeChild(audioEl)
      }
    }
  }, [])

  // Call Duration Counter
  useEffect(() => {
    if (callStatus === 'connected') {
      setCallDuration(0)
      durationTimerRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1)
      }, 1000)
    } else {
      if (durationTimerRef.current) {
        clearInterval(durationTimerRef.current)
        durationTimerRef.current = null
      }
      if (callStatus === 'idle') {
        setCallDuration(0)
      }
    }
    return () => {
      if (durationTimerRef.current) clearInterval(durationTimerRef.current)
    }
  }, [callStatus])

  // Cleanup helper
  const cleanUpCallResources = useCallback(() => {
    soundControllerRef.current?.stopTones()
    if (timeoutTimerRef.current) {
      clearTimeout(timeoutTimerRef.current)
      timeoutTimerRef.current = null
    }
    if (durationTimerRef.current) {
      clearInterval(durationTimerRef.current)
      durationTimerRef.current = null
    }

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        try {
          track.stop()
        } catch {}
      })
      localStreamRef.current = null
    }

    if (pcRef.current) {
      try {
        pcRef.current.close()
      } catch {}
      pcRef.current = null
    }

    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null
    }

    pendingIceCandidatesRef.current = []
    peerUserIdRef.current = null
    setIsMuted(false)
  }, [])

  // Socket connection for signaling
  useEffect(() => {
    const token = getToken()
    if (!token) return

    const socket = getSocket()
    if (!socket) return
    socketRef.current = socket

    const joinRoom = () => {
      if (jobId) {
        socket.emit('join_job_room', { jobId })
      }
    }

    if (socket.connected) {
      joinRoom()
    }
    socket.on('connect', joinRoom)

    // Incoming Call from peer
    socket.on('call_incoming', (payload) => {
      const myJob = jobId ? String(jobId) : null
      const matchesJob =
        !myJob ||
        !payload.jobId ||
        String(payload.jobId) === myJob ||
        String(payload.canonicalJobId) === myJob ||
        String(payload.requestCode) === myJob

      if (!matchesJob) {
        return
      }

      // If we are already on a call, auto-reject busy
      if (callStatus !== 'idle') {
        socket.emit('call_reject', {
          jobId: payload.jobId,
          callerId: payload.callerId,
          reason: 'busy',
        })
        return
      }

      peerUserIdRef.current = payload.callerId || null
      setIncomingCall(payload)
      setCallStatus('incoming')
      soundControllerRef.current?.startIncomingRing()

      // Vibrate mobile device if supported
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate([400, 200, 400, 200, 500])
        } catch {}
      }

      // Auto-dismiss if no answer after 30 seconds
      if (timeoutTimerRef.current) clearTimeout(timeoutTimerRef.current)
      timeoutTimerRef.current = setTimeout(() => {
        soundControllerRef.current?.stopTones()
        setIncomingCall(null)
        setCallStatus('idle')
      }, 30000)
    })

    // Call Accepted by peer (we are the caller)
    socket.on('call_accepted', async (payload) => {
      if (payload?.responderId) {
        peerUserIdRef.current = payload.responderId
      }
      soundControllerRef.current?.playConnectedTone()
      if (timeoutTimerRef.current) clearTimeout(timeoutTimerRef.current)
      setCallStatus('connected')

      // Create Peer Connection and Send Offer
      try {
        const pc = new RTCPeerConnection(RTC_CONFIG)
        pcRef.current = pc

        pc.onicecandidate = (event) => {
          if (event.candidate && socketRef.current) {
            socketRef.current.emit('call_ice_candidate', {
              jobId,
              targetUserId: peerUserIdRef.current,
              candidate: event.candidate,
            })
          }
        }

        pc.oniceconnectionstatechange = () => {
          if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
            setCallStatus('connected')
          } else if (pc.iceConnectionState === 'failed') {
            pc.restartIce?.()
          }
        }

        pc.ontrack = (event) => {
          const remoteStream =
            event.streams && event.streams[0]
              ? event.streams[0]
              : new MediaStream([event.track])

          if (remoteAudioRef.current) {
            remoteAudioRef.current.srcObject = remoteStream
            remoteAudioRef.current.muted = false
            remoteAudioRef.current.volume = 1.0
            const p = remoteAudioRef.current.play()
            if (p !== undefined) {
              p.catch((err) => console.warn('[WebRTC] remoteAudio play error:', err))
            }
          }
        }

        if (localStreamRef.current) {
          localStreamRef.current.getAudioTracks().forEach((track) => {
            track.enabled = true
          })
          localStreamRef.current.getTracks().forEach((track) => {
            pc.addTrack(track, localStreamRef.current)
          })
        }

        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: false,
        })
        await pc.setLocalDescription(offer)

        socket.emit('call_offer', {
          jobId,
          targetUserId: peerUserIdRef.current,
          sdp: offer,
        })
      } catch (err) {
        console.error('Error starting WebRTC offer:', err)
        setCallError('Connection error')
        cleanUpCallResources()
        setCallStatus('idle')
      }
    })

    // Call Rejected by peer
    socket.on('call_rejected', ({ reason }) => {
      soundControllerRef.current?.playEndTone()
      setCallError(reason === 'busy' ? 'User is on another call' : 'Call declined')
      setCallStatus('ended')
      cleanUpCallResources()
      setTimeout(() => {
        setCallStatus('idle')
        setCallError(null)
      }, 2500)
    })

    // Receive WebRTC Offer (we are the receiver)
    socket.on('call_offer', async ({ sdp, fromUserId }) => {
      if (fromUserId) peerUserIdRef.current = fromUserId
      try {
        const pc = pcRef.current
        if (!pc) return

        await pc.setRemoteDescription(new RTCSessionDescription(sdp))

        // Process any queued ICE candidates
        while (pendingIceCandidatesRef.current.length > 0) {
          const cand = pendingIceCandidatesRef.current.shift()
          try {
            await pc.addIceCandidate(new RTCIceCandidate(cand))
          } catch {}
        }

        const answer = await pc.createAnswer()
        await pc.setLocalDescription(answer)

        socket.emit('call_answer', {
          jobId,
          targetUserId: peerUserIdRef.current || fromUserId,
          sdp: answer,
        })
      } catch (err) {
        console.error('Error handling WebRTC offer:', err)
      }
    })

    // Receive WebRTC Answer (we are the caller)
    socket.on('call_answer', async ({ sdp, fromUserId }) => {
      if (fromUserId) peerUserIdRef.current = fromUserId
      try {
        const pc = pcRef.current
        if (!pc) return

        await pc.setRemoteDescription(new RTCSessionDescription(sdp))

        // Process any queued ICE candidates
        while (pendingIceCandidatesRef.current.length > 0) {
          const cand = pendingIceCandidatesRef.current.shift()
          try {
            await pc.addIceCandidate(new RTCIceCandidate(cand))
          } catch {}
        }
      } catch (err) {
        console.error('Error handling WebRTC answer:', err)
      }
    })

    // Receive ICE candidate
    socket.on('call_ice_candidate', async ({ candidate }) => {
      if (!candidate) return
      const pc = pcRef.current
      if (pc && pc.remoteDescription && pc.remoteDescription.type) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate))
        } catch {}
      } else {
        pendingIceCandidatesRef.current.push(candidate)
      }
    })

    // Call ended by peer
    socket.on('call_ended', () => {
      soundControllerRef.current?.playEndTone()
      setCallStatus('ended')
      cleanUpCallResources()
      setTimeout(() => {
        setCallStatus('idle')
        setActiveCallMeta(null)
      }, 1500)
    })

    return () => {
      cleanUpCallResources()
      socket.off('connect', joinRoom)
      socket.off('call_incoming')
      socket.off('call_accepted')
      socket.off('call_rejected')
      socket.off('call_offer')
      socket.off('call_answer')
      socket.off('call_ice_candidate')
      socket.off('call_ended')
      socketRef.current = null
    }
  }, [jobId, callStatus, cleanUpCallResources])

  // Start outgoing call
  const startCall = useCallback(
    async ({ recipientId, recipientName, recipientAvatar, recipientRole, vehicleInfo, phone } = {}) => {
      if (!jobId) {
        setCallError('Active job required to start a call')
        return
      }

      peerUserIdRef.current = recipientId || null
      setCallError(null)
      setActiveCallMeta({
        name: recipientName || 'Provider',
        avatar: recipientAvatar || null,
        role: recipientRole || 'Mechanic',
        vehicleInfo: vehicleInfo || null,
        phone: phone || null,
      })

      // Unlock remote audio element inside caller user click gesture
      if (remoteAudioRef.current) {
        remoteAudioRef.current.play().catch(() => {})
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: false,
        })
        localStreamRef.current = stream

        setCallStatus('calling')
        soundControllerRef.current?.startOutgoingRing()

        if (socketRef.current) {
          socketRef.current.emit('call_initiate', {
            jobId,
            recipientId,
            callerName: currentUser?.full_name || currentUser?.name || 'Wingman User',
            callerAvatar: currentUser?.avatar_url || null,
            callerRole: currentUser?.role || 'customer',
          })
        }

        // 28 seconds ring timeout (if not answered)
        if (timeoutTimerRef.current) clearTimeout(timeoutTimerRef.current)
        timeoutTimerRef.current = setTimeout(() => {
          soundControllerRef.current?.playEndTone()
          setCallError('No answer. Try messaging or phone dialing.')
          setCallStatus('ended')
          cleanUpCallResources()
          setTimeout(() => {
            setCallStatus('idle')
          }, 3000)
        }, 28000)
      } catch (err) {
        console.error('Microphone access failed:', err)
        setCallError('Microphone permission required to start audio call')
        setCallStatus('idle')
        cleanUpCallResources()
      }
    },
    [jobId, currentUser, cleanUpCallResources]
  )

  // Accept incoming call
  const acceptCall = useCallback(async () => {
    if (!incomingCall) return
    soundControllerRef.current?.stopTones()
    if (timeoutTimerRef.current) clearTimeout(timeoutTimerRef.current)

    peerUserIdRef.current = incomingCall.callerId || null

    setActiveCallMeta({
      name: incomingCall.callerName || 'Customer',
      avatar: incomingCall.callerAvatar || null,
      role: incomingCall.callerRole || 'Customer',
      vehicleInfo: null,
      phone: null,
    })

    // Unlock remote audio playback inside user click gesture
    if (remoteAudioRef.current) {
      remoteAudioRef.current.play().catch(() => {})
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      })
      localStreamRef.current = stream

      const pc = new RTCPeerConnection(RTC_CONFIG)
      pcRef.current = pc

      pc.onicecandidate = (event) => {
        if (event.candidate && socketRef.current) {
          socketRef.current.emit('call_ice_candidate', {
            jobId: incomingCall.jobId || jobId,
            targetUserId: peerUserIdRef.current,
            candidate: event.candidate,
          })
        }
      }

      pc.oniceconnectionstatechange = () => {
        if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
          setCallStatus('connected')
        } else if (pc.iceConnectionState === 'failed') {
          pc.restartIce?.()
        }
      }

      pc.ontrack = (event) => {
        const remoteStream =
          event.streams && event.streams[0]
            ? event.streams[0]
            : new MediaStream([event.track])

        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = remoteStream
          remoteAudioRef.current.muted = false
          remoteAudioRef.current.volume = 1.0
          const p = remoteAudioRef.current.play()
          if (p !== undefined) {
            p.catch((err) => console.warn('[WebRTC] remoteAudio play error:', err))
          }
        }
      }

      stream.getAudioTracks().forEach((track) => {
        track.enabled = true
      })
      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream)
      })

      setCallStatus('connected')
      soundControllerRef.current?.playConnectedTone()

      if (socketRef.current) {
        socketRef.current.emit('call_accept', {
          jobId: incomingCall.jobId || jobId,
          callerId: incomingCall.callerId,
        })
      }
      setIncomingCall(null)
    } catch (err) {
      console.error('Failed to accept call:', err)
      setCallError('Microphone permission required to answer call')
      rejectCall('Microphone not accessible')
    }
  }, [incomingCall, jobId])

  // Reject incoming call
  const rejectCall = useCallback(
    (reason = 'declined') => {
      soundControllerRef.current?.stopTones()
      if (timeoutTimerRef.current) clearTimeout(timeoutTimerRef.current)

      if (incomingCall && socketRef.current) {
        socketRef.current.emit('call_reject', {
          jobId: incomingCall.jobId || jobId,
          callerId: incomingCall.callerId,
          reason,
        })
      }
      setIncomingCall(null)
      setCallStatus('idle')
      cleanUpCallResources()
    },
    [incomingCall, jobId, cleanUpCallResources]
  )

  // End active call
  const endCall = useCallback(() => {
    soundControllerRef.current?.playEndTone()
    if (socketRef.current && jobId) {
      socketRef.current.emit('call_end', {
        jobId,
        targetUserId: peerUserIdRef.current,
      })
    }
    setCallStatus('ended')
    cleanUpCallResources()
    setTimeout(() => {
      setCallStatus('idle')
      setActiveCallMeta(null)
    }, 1200)
  }, [jobId, cleanUpCallResources])

  // Toggle Mute
  const toggleMute = useCallback(() => {
    if (localStreamRef.current) {
      const audioTracks = localStreamRef.current.getAudioTracks()
      audioTracks.forEach((track) => {
        track.enabled = !track.enabled
      })
      setIsMuted((prev) => !prev)
    }
  }, [])

  // Toggle Speaker (adjust volume)
  const toggleSpeaker = useCallback(() => {
    if (remoteAudioRef.current) {
      const nextSpeaker = !isSpeaker
      remoteAudioRef.current.volume = nextSpeaker ? 1.0 : 0.4
      setIsSpeaker(nextSpeaker)
    }
  }, [isSpeaker])

  return {
    callStatus,
    callDuration,
    isMuted,
    isSpeaker,
    incomingCall,
    activeCallMeta,
    callError,
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleSpeaker,
  }
}

export default useWebRTCCall
