import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, X, ArrowRight } from 'lucide-react';
import './IncomingMessageToast.css';

export default function IncomingMessageToast({
  message,
  senderName = 'Driver / Customer',
  senderRole,
  senderAvatar,
  onReply,
  onClose,
  duration = 9000,
}) {
  const timerRef = useRef(null);

  useEffect(() => {
    if (!message) return;

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (onClose) onClose();
    }, duration);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [message, duration, onClose]);

  const handleMouseEnter = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  };

  const handleMouseLeave = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (onClose) onClose();
    }, 4000);
  };

  if (!message) return null;

  let displayText = message.text || '';
  let isVoice = false;
  let voiceDuration = 0;
  if (typeof displayText === 'string' && displayText.startsWith('{"type":"voice"')) {
    try {
      const parsed = JSON.parse(displayText);
      if (parsed.type === 'voice') {
        isVoice = true;
        voiceDuration = parsed.duration || 0;
        displayText = `🎙️ Voice message (${voiceDuration ? voiceDuration + 's' : 'Audio'})`;
      }
    } catch {}
  }

  const roleLabel = senderRole === 'mechanic' ? 'Mechanic' : senderRole === 'customer' ? 'Customer' : '';
  const displayName = senderName || (roleLabel ? `${roleLabel}` : 'Incoming Message');

  return (
    <AnimatePresence>
      <div
        className="wm-chat-toast-container"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <motion.div
          className="wm-chat-toast"
          initial={{ opacity: 0, y: -24, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -16, scale: 0.95 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
          onClick={onReply}
          role="alert"
          aria-live="polite"
        >
          <div className="wm-chat-toast-icon-wrap">
            {senderAvatar ? (
              <img src={senderAvatar} alt={displayName} style={{ width: '100%', height: '100%', borderRadius: '10px', objectFit: 'cover' }} referrerPolicy="no-referrer" />
            ) : (
              <MessageSquare size={20} />
            )}
            <span className="wm-chat-toast-pulse" />
          </div>

          <div className="wm-chat-toast-content">
            <div className="wm-chat-toast-header">
              <span className="wm-chat-toast-sender">
                💬 {displayName}
              </span>
              <span className="wm-chat-toast-time">Just now</span>
            </div>

            <p className="wm-chat-toast-body">{displayText}</p>

            <div className="wm-chat-toast-actions">
              <button
                type="button"
                className="wm-chat-toast-reply-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  if (onReply) onReply();
                }}
              >
                <span>Reply</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </div>

          <button
            type="button"
            className="wm-chat-toast-close-btn"
            title="Dismiss notification"
            onClick={(e) => {
              e.stopPropagation();
              if (onClose) onClose();
            }}
          >
            <X size={16} />
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

