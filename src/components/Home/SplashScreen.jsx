import { useState, useEffect } from 'react'
import './SplashScreen.css'
import logoImg from '../../assets/logo.jpeg'

export default function SplashScreen({ onComplete }) {
  const [phase, setPhase] = useState('entering') // 'entering' | 'loading' | 'ready' | 'exiting'
  const [progress, setProgress] = useState(0)
  const [statusText, setStatusText] = useState('INITIALIZING DISPATCH ENGINE...')

  useEffect(() => {
    // Lock background scroll during splash
    document.body.style.overflow = 'hidden'

    // Phase 1: Logo enters & radar calibrates
    const t1 = setTimeout(() => {
      setPhase('loading')
      setStatusText('CONNECTING VERIFIED MECHANICS...')
    }, 700)

    // Progress bar animation paced smoothly over ~3.5 seconds
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval)
          return 100
        }
        const next = prev + Math.floor(Math.random() * 5) + 3
        if (next > 40 && prev <= 40) {
          setStatusText('SYNCING LIVE GPS DISPATCH ROUTES...')
        } else if (next > 75 && prev <= 75) {
          setStatusText('CALIBRATING 24/7 ROADSIDE CREWS...')
        }
        return next >= 100 ? 100 : next
      })
    }, 0)

    // Phase 2: Ready state with full glow
    const t2 = setTimeout(() => {
      setPhase('ready')
      setStatusText('ALL SYSTEMS OPERATIONAL — READY')
    }, 3400)

    // Phase 3: Smooth exit transition
    const t3 = setTimeout(() => {
      setPhase('exiting')
    }, 4200)

    // Phase 4: Complete and remove
    const t4 = setTimeout(() => {
      document.body.style.overflow = ''
      if (onComplete) onComplete()
    }, 4900)

    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
      clearTimeout(t4)
      clearInterval(interval)
      document.body.style.overflow = ''
    }
  }, [onComplete])

  const handleSkip = () => {
    setPhase('exiting')
    setTimeout(() => {
      document.body.style.overflow = ''
      if (onComplete) onComplete()
    }, 500)
  }

  return (
    <div
      className={`wm-splash wm-splash--${phase}`}
      onClick={handleSkip}
      role="dialog"
      aria-label="Welcome to Wingman"
    >
      {/* Background ambient lighting */}
      <div className="wm-splash__glow wm-splash__glow--center" />
      <div className="wm-splash__glow wm-splash__glow--ambient" />
      <div className="wm-splash__grid" />
      <div className="wm-splash__vignette" />

      {/* Main Center Content */}
      <div className="wm-splash__content">
        {/* Logo Container with Animated Rings & Neon Frame */}
        <div className="wm-splash__logo-stage">
          <div className="wm-splash__radar-ring wm-splash__radar-ring--1" />
          <div className="wm-splash__radar-ring wm-splash__radar-ring--2" />
          <div className="wm-splash__radar-ring wm-splash__radar-ring--3" />

          <div className="wm-splash__logo-wrap">
            <div className="wm-splash__logo-glow-ring" />
            <div className="wm-splash__logo-shimmer" />
            <img
              src={logoImg}
              alt="Wingman Roadside Rescue & Car Fixing"
              className="wm-splash__logo-img"
            />
          </div>
        </div>

        {/* Brand Tagline */}
        <div className="wm-splash__meta">
          <div className="wm-splash__pill">
            <span className="wm-splash__pill-dot" />
            <span>24/7 EMERGENCY ASSISTANCE</span>
          </div>

          <h2 className="wm-splash__brand-title">
            <span className="wm-splash__brand-wing">WING</span>
            <span className="wm-splash__brand-man">MAN</span>
          </h2>
          <p className="wm-splash__brand-sub">ROADSIDE RESCUE & CAR FIXING</p>
        </div>

        {/* High-tech Progress Line */}
        <div className="wm-splash__loader">
          <div className="wm-splash__loader-bar">
            <div
              className="wm-splash__loader-fill"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="wm-splash__loader-info">
            <span className="wm-splash__status-text">{statusText}</span>
            <span className="wm-splash__percent">{progress}%</span>
          </div>
        </div>
      </div>

      {/* Subtle Skip Hint */}
      <button
        type="button"
        className="wm-splash__skip-btn"
        onClick={(e) => {
          e.stopPropagation()
          handleSkip()
        }}
        aria-label="Skip intro"
      >
        <span>TAP TO ENTER</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M5 12h14M12 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  )
}
