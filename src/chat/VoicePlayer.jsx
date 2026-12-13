import React, { useState, useRef, useEffect, useId } from 'react';
import { Play, Pause } from 'lucide-react';
import './VoicePlayer.css';

// Seeded bar heights to create a consistent, natural audio waveform shape
const WAVE_BARS = [
  35, 60, 45, 80, 55, 90, 70, 40, 65, 85, 100, 75, 50, 85, 65, 95, 80, 45, 70, 60, 85, 40, 55, 30
];

function formatTime(sec) {
  if (!sec || isNaN(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

async function dataUriToBlob(dataUri) {
  if (!dataUri || typeof dataUri !== 'string') return null;
  // 1. Native fetch for clean Blob extraction
  try {
    const res = await fetch(dataUri);
    const blob = await res.blob();
    if (blob && blob.size > 0) return blob;
  } catch (e) {}

  // 2. Manual fallback with sanitization
  try {
    const parts = dataUri.split(',');
    if (parts.length < 2) return null;
    let mime = 'audio/webm';
    const match = parts[0].match(/data:([^;,]+)/);
    if (match) mime = match[1].split(';')[0].trim();
    let b64 = parts[1].replace(/\s/g, '');
    while (b64.length % 4 !== 0) b64 += '=';
    const binary = atob(b64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  } catch (err) {
    console.warn('dataUriToBlob error:', err);
    return null;
  }
}

export default function VoicePlayer({ audioUrl, duration = 0, isMine = false }) {
  const playerId = useId();
  const audioRef = useRef(null);
  const audioCtxRef = useRef(null);
  const sourceNodeRef = useRef(null);
  const progressTimerRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(duration || 0);
  const [speed, setSpeed] = useState(1);
  const [playableUrl, setPlayableUrl] = useState('');

  // Convert base64 data URLs to local Blob URLs for universal cross-browser playback
  useEffect(() => {
    let active = true;
    let createdUrl = null;

    if (!audioUrl) {
      setPlayableUrl('');
      return;
    }

    if (audioUrl.startsWith('blob:') || audioUrl.startsWith('http')) {
      setPlayableUrl(audioUrl);
      return;
    }

    dataUriToBlob(audioUrl).then((blob) => {
      if (active && blob) {
        createdUrl = URL.createObjectURL(blob);
        setPlayableUrl(createdUrl);
      } else if (active) {
        setPlayableUrl(audioUrl);
      }
    });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [audioUrl]);

  // Pause if another player begins playing
  useEffect(() => {
    const handleOtherPlay = (e) => {
      if (e.detail !== playerId && isPlaying) {
        stopAllPlayback();
      }
    };
    window.addEventListener('wm-voice-play', handleOtherPlay);
    return () => window.removeEventListener('wm-voice-play', handleOtherPlay);
  }, [playerId, isPlaying]);

  const stopAllPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.stop();
      } catch {}
      sourceNodeRef.current = null;
    }
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
    setIsPlaying(false);
  };

  const playViaWebAudio = async () => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx || !audioUrl) return false;

    let bufferData = null;
    try {
      const res = await fetch(playableUrl || audioUrl);
      bufferData = await res.arrayBuffer();
    } catch (e) {
      const blob = await dataUriToBlob(audioUrl);
      if (blob) {
        bufferData = await blob.arrayBuffer();
      }
    }
    if (!bufferData) return false;

    let ctx = audioCtxRef.current;
    if (!ctx || ctx.state === 'closed') {
      ctx = new AudioCtx();
      audioCtxRef.current = ctx;
    }
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    // Decode audio data with backward-compatible Promise / callback wrapper
    const audioBuffer = await new Promise((resolve, reject) => {
      try {
        const ret = ctx.decodeAudioData(bufferData, resolve, reject);
        if (ret && typeof ret.then === 'function') {
          ret.then(resolve).catch(reject);
        }
      } catch (err) {
        reject(err);
      }
    });

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.playbackRate.value = speed;
    source.connect(ctx.destination);
    sourceNodeRef.current = source;

    const bufDuration = Math.round(audioBuffer.duration) || totalDuration || duration || 1;
    setTotalDuration(bufDuration);
    const startAudioTime = ctx.currentTime;

    source.onended = () => {
      stopAllPlayback();
      setCurrentTime(0);
    };

    source.start(0);
    setIsPlaying(true);

    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    progressTimerRef.current = setInterval(() => {
      if (ctx) {
        const elapsed = (ctx.currentTime - startAudioTime) * speed;
        if (elapsed >= bufDuration) {
          stopAllPlayback();
          setCurrentTime(0);
        } else {
          setCurrentTime(elapsed);
        }
      }
    }, 100);

    return true;
  };

  const togglePlay = async () => {
    const audio = audioRef.current;

    if (isPlaying) {
      stopAllPlayback();
      return;
    }

    window.dispatchEvent(new CustomEvent('wm-voice-play', { detail: playerId }));

    // Try HTML5 <audio> first
    if (audio) {
      try {
        const srcToUse = playableUrl || audioUrl;
        if (srcToUse && audio.src !== srcToUse) {
          audio.src = srcToUse;
        }
        const effectiveDuration = totalDuration || duration || 1;
        if (audio.currentTime >= effectiveDuration && audio.currentTime > 0) {
          audio.currentTime = 0;
        }
        await audio.play();
        setIsPlaying(true);
        return;
      } catch (err) {
        console.warn('HTML5 audio play rejected, trying Web Audio API fallback:', err);
      }
    }

    // Fallback: Web Audio API decoding
    try {
      const ok = await playViaWebAudio();
      if (!ok) {
        setIsPlaying(false);
      }
    } catch (fallbackErr) {
      console.error('All audio playback methods failed:', fallbackErr);
      setIsPlaying(false);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current && (!duration || duration <= 0)) {
      const d = audioRef.current.duration;
      if (d && !isNaN(d) && isFinite(d) && d > 0) {
        setTotalDuration(Math.round(d));
      }
    }
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const handleSeek = (index) => {
    const effectiveDuration = totalDuration || duration || audioRef.current?.duration || 1;
    const targetTime = (index / WAVE_BARS.length) * effectiveDuration;

    if (audioRef.current && isFinite(targetTime)) {
      try {
        audioRef.current.currentTime = targetTime;
      } catch {}
    }
    setCurrentTime(targetTime);
  };

  const toggleSpeed = (e) => {
    e.stopPropagation();
    const nextSpeed = speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1;
    setSpeed(nextSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextSpeed;
    }
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.playbackRate.value = nextSpeed;
      } catch {}
    }
  };

  const effectiveDuration = totalDuration || duration || 0;
  const progressRatio = effectiveDuration > 0 ? currentTime / effectiveDuration : 0;
  const activeBarCount = Math.floor(progressRatio * WAVE_BARS.length);

  return (
    <div className={`wm-voice-player ${isMine ? 'is-user' : 'is-mechanic'}`}>
      <audio
        ref={audioRef}
        src={playableUrl || undefined}
        preload="metadata"
        playsInline
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
      />

      <button
        type="button"
        className="wm-voice-play-btn"
        onClick={togglePlay}
        title={isPlaying ? 'Pause' : 'Play voice message'}
      >
        {isPlaying ? <Pause size={16} /> : <Play size={16} style={{ marginLeft: 2 }} />}
      </button>

      <div className="wm-voice-body">
        <div className="wm-voice-waveform" title="Click to seek">
          {WAVE_BARS.map((heightPct, idx) => {
            const isActive = idx <= activeBarCount;
            return (
              <div
                key={idx}
                className={`wm-voice-bar ${isActive ? 'active' : 'inactive'}`}
                style={{ height: `${heightPct}%` }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSeek(idx);
                }}
              />
            );
          })}
        </div>

        <div className="wm-voice-footer">
          <span className="wm-voice-time">
            {isPlaying || currentTime > 0
              ? `${formatTime(currentTime)} / ${formatTime(effectiveDuration)}`
              : formatTime(effectiveDuration)}
          </span>

          <button
            type="button"
            className="wm-voice-speed-btn"
            onClick={toggleSpeed}
            title="Change playback speed"
          >
            {speed}x
          </button>
        </div>
      </div>
    </div>
  );
}
