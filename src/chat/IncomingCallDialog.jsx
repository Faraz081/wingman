import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Phone, PhoneOff, ShieldCheck } from 'lucide-react'

export function IncomingCallDialog({ incomingCall, onAccept, onDecline }) {
  if (!incomingCall) return null

  const name = incomingCall.callerName || (incomingCall.callerRole === 'mechanic' ? 'Mechanic' : 'Customer')
  const roleLabel = incomingCall.callerRole === 'mechanic' ? 'Assigned Provider' : 'Driver / Customer'
  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <AnimatePresence>
      <motion.div
        className="wm-incoming-call-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="wm-incoming-call-card"
          initial={{ opacity: 0, scale: 0.88, y: -20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.88, y: -20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        >
          <div className="wm-inc-top">
            <span className="wm-inc-pill">
              <ShieldCheck size={13} />
              Wingman VoIP
            </span>
            <span className="wm-inc-live-tag">Incoming Call</span>
          </div>

          <div className="wm-inc-avatar-box">
            <div className="wm-inc-ring ring-1" />
            <div className="wm-inc-ring ring-2" />
            <div className="wm-inc-ring ring-3" />
            <div className="wm-inc-avatar">
              {incomingCall.callerAvatar ? (
                <img src={incomingCall.callerAvatar} alt={name} referrerPolicy="no-referrer" />
              ) : (
                <div className="wm-inc-initials">{initials}</div>
              )}
            </div>
          </div>

          <div className="wm-inc-meta">
            <h3 className="wm-inc-name">{name}</h3>
            <p className="wm-inc-role">{roleLabel}</p>
            <p className="wm-inc-ringing-text">Calling you via Wingman HD Voice...</p>
          </div>

          <div className="wm-inc-actions">
            <button
              type="button"
              className="wm-inc-btn wm-inc-btn-decline"
              onClick={onDecline}
              title="Decline Call"
            >
              <PhoneOff size={22} />
              <span>Decline</span>
            </button>

            <button
              type="button"
              className="wm-inc-btn wm-inc-btn-accept"
              onClick={onAccept}
              title="Accept Call"
            >
              <Phone size={22} />
              <span>Accept</span>
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

export default IncomingCallDialog

