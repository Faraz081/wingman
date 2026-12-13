import { useRef, useState, useEffect } from 'react'
import {
  Play,
  Pause,
  X,
  Volume2,
  VolumeX,
  Clock,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  BadgeDollarSign
} from 'lucide-react'
import { useRegion } from '../../region/RegionContext'
import './Hero.css'

export default function Hero() {
  const { t } = useRegion()
  const heroRef = useRef(null)
  const modalVideoRef = useRef(null)
  const [currentSlide, setCurrentSlide] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  // Video modal state
  const [videoModalOpen, setVideoModalOpen] = useState(false)
  const [isClosing, setIsClosing] = useState(false)
  const [isPlaying, setIsPlaying] = useState(true)
  const [isMuted, setIsMuted] = useState(false)

  const heroImages = t.hero.images
  const totalSlides = heroImages.length

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % totalSlides)
  }

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides)
  }

  // Auto advance slides every 3 seconds unless video modal is open or controls are hovered
  useEffect(() => {
    if (isPaused || videoModalOpen) return
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % totalSlides)
    }, 3000)
    return () => clearInterval(timer)
  }, [isPaused, videoModalOpen, totalSlides])

  // Track cursor position for subtle reactive spotlight
  const handleMouseMove = (e) => {
    if (!heroRef.current) return
    const rect = heroRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    heroRef.current.style.setProperty('--mouse-x', `${x}%`)
    heroRef.current.style.setProperty('--mouse-y', `${y}%`)
  }

  // Video modal handlers
  const openVideoModal = (e) => {
    e.preventDefault()
    setIsClosing(false)
    setVideoModalOpen(true)
    setIsPlaying(true)
  }

  const closeVideoModal = () => {
    setIsClosing(true)
    setTimeout(() => {
      setVideoModalOpen(false)
      setIsClosing(false)
      if (modalVideoRef.current) {
        modalVideoRef.current.pause()
      }
    }, 450)
  }

  const togglePlay = () => {
    if (!modalVideoRef.current) return
    if (modalVideoRef.current.paused) {
      modalVideoRef.current.play()
      setIsPlaying(true)
    } else {
      modalVideoRef.current.pause()
      setIsPlaying(false)
    }
  }

  const toggleMute = () => {
    if (!modalVideoRef.current) return
    modalVideoRef.current.muted = !modalVideoRef.current.muted
    setIsMuted(modalVideoRef.current.muted)
  }

  const renderBadgeIcon = (iconType) => {
    switch (iconType) {
      case 'clock':
        return <Clock size={14} className="wm-angular-hero__trust-icon" />
      case 'dollar':
        return <BadgeDollarSign size={14} className="wm-angular-hero__trust-icon" />
      case 'shield':
      default:
        return <ShieldCheck size={14} className="wm-angular-hero__trust-icon" />
    }
  }

  return (
    <section
      className="wm-angular-hero"
      id="home"
      ref={heroRef}
      onMouseMove={handleMouseMove}
      aria-label="Wingman Roadside Assistance & Auto Care"
    >
      {/* ── Background Cyber Telemetry, Radar Pulse & Ambient Waves (Back Left) ── */}
      <div className="wm-angular-hero__bg" aria-hidden="true">
        {/* Base dark charcoal/navy radial glow */}
        <div className="wm-angular-hero__bg-radial" />

        {/* Soft atmospheric aurora ambient glow */}
        <div className="wm-angular-hero__aurora wm-angular-hero__aurora--left" />
        <div className="wm-angular-hero__aurora wm-angular-hero__aurora--center" />

        {/* Ambient deep teal / blue glowing telemetry blocks (softened & refined) */}
        <div className="wm-angular-hero__block wm-angular-hero__block--1" />
        <div className="wm-angular-hero__block wm-angular-hero__block--2" />

        {/* Floating telemetry particles */}
        <div className="wm-angular-hero__particles">
          <span className="wm-particle wm-particle--1" />
          <span className="wm-particle wm-particle--2" />
          <span className="wm-particle wm-particle--3" />
          <span className="wm-particle wm-particle--4" />
          <span className="wm-particle wm-particle--5" />
        </div>

        {/* Interactive Mouse Spotlight Glow */}
        <div className="wm-angular-hero__spotlight" />

        {/* Faint precision grid mesh */}
        <div className="wm-angular-hero__grid-mesh" />

        {/* Fluid flowing vector highway waves on the back left */}
        <svg
          className="wm-angular-hero__wave-svg"
          viewBox="0 0 1000 800"
          fill="none"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="wmFlowGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#818cf8" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="wmFlowGrad2" x1="0%" y1="0%" x2="100%" y2="80%">
              <stop offset="0%" stopColor="#0284c7" stopOpacity="0.65" />
              <stop offset="60%" stopColor="#38bdf8" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#c084fc" stopOpacity="0" />
            </linearGradient>
            <filter id="wmFlowGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Smooth flowing wave lines */}
          <path
            className="wm-angular-hero__flow-line wm-angular-hero__flow-line--1"
            d="M -100,200 C 120,130 260,320 520,230 C 780,140 850,280 1100,210"
            stroke="url(#wmFlowGrad1)"
            strokeWidth="2.2"
            strokeLinecap="round"
            filter="url(#wmFlowGlow)"
          />
          <path
            className="wm-angular-hero__flow-line wm-angular-hero__flow-line--2"
            d="M -80,290 C 160,390 320,180 580,310 C 820,430 940,210 1120,300"
            stroke="url(#wmFlowGrad2)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            className="wm-angular-hero__flow-line wm-angular-hero__flow-line--3"
            d="M -120,410 C 100,470 260,330 490,430 C 720,530 840,380 1120,470"
            stroke="rgba(56, 189, 248, 0.28)"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeDasharray="6 10"
          />
        </svg>
      </div>

      {/* ── Unified Hero Scene Container ── */}
      <div className="wm-angular-hero__container">
        {/* ── LEFT CONTENT ── */}
        <div className="wm-angular-hero__left">
          <div className="wm-angular-hero__content">
            {/* Main Headline */}
            <h1 className="wm-angular-hero__headline">
              {t.hero.headlineLine1} <br /> {t.hero.headlineLine2}
            </h1>

            {/* Subtext */}
            <p className="wm-angular-hero__subtext">
              {t.hero.subtext}
            </p>

            {/* Action Buttons */}
            <div className="wm-angular-hero__buttons-group">
              <a href="#services" className="wm-angular-hero__btn wm-angular-hero__btn--primary" id="hero-get-help-btn">
                <span>{t.hero.getHelpBtn}</span>
              </a>

              <button
                type="button"
                onClick={openVideoModal}
                className="wm-angular-hero__btn wm-angular-hero__btn--secondary"
                aria-label="Watch video demonstration"
              >
                <Play size={14} fill="currentColor" className="wm-angular-hero__btn-icon" />
                <span>{t.hero.watchVideoBtn}</span>
              </button>
            </div>

            {/* Trust Features Strip: Frosted Glass Micro-Pills */}
            <div className="wm-angular-hero__trust-strip">
              {t.hero.badges.map((badge, idx) => (
                <div key={idx} className="wm-angular-hero__trust-item">
                  <div className="wm-angular-hero__trust-icon-box">
                    {renderBadgeIcon(badge.icon)}
                  </div>
                  <span>{badge.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── RIGHT INTEGRATED SCENE SHOWCASE ── */}
        <div className="wm-angular-hero__right">
          {/* Seamless Scene Image Canvas integrated with the hero backdrop */}
          <div className="wm-angular-hero__polygon-frame">
            {heroImages.map((item, idx) => (
              <div
                key={item.id}
                className={`wm-angular-hero__slide${idx === currentSlide ? ' wm-angular-hero__slide--active' : ''}`}
              >
                {/* Blurred fill of the same photo so the full-height panel has no empty bands */}
                <img
                  src={item.image}
                  alt=""
                  aria-hidden="true"
                  decoding="async"
                  className="wm-angular-hero__slide-backdrop"
                  loading="eager"
                  onError={(e) => {
                    if (item.fallbackImage && e.currentTarget.src !== window.location.origin + item.fallbackImage) {
                      e.currentTarget.src = item.fallbackImage
                    }
                  }}
                />
                <img
                  src={item.image}
                  alt={item.alt}
                  decoding="async"
                  fetchPriority={idx === 0 ? 'high' : 'auto'}
                  onError={(e) => {
                    if (item.fallbackImage && e.currentTarget.src !== window.location.origin + item.fallbackImage) {
                      e.currentTarget.src = item.fallbackImage
                    }
                  }}
                  className="wm-angular-hero__slide-image"
                  loading="eager"
                />
                <div className="wm-angular-hero__slide-vignette" />
              </div>
            ))}
          </div>

          {/* Slide Navigation Controls (outside the masked canvas so they stay fully visible) */}
          <div
            className="wm-angular-hero__slider-controls"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <button
              type="button"
              onClick={prevSlide}
              className="wm-angular-hero__nav-btn"
              aria-label="Previous image"
            >
              <ChevronLeft size={18} />
            </button>
            <div className="wm-angular-hero__dots">
              {heroImages.map((_, dotIdx) => (
                <button
                  key={dotIdx}
                  type="button"
                  onClick={() => setCurrentSlide(dotIdx)}
                  className={`wm-angular-hero__dot${dotIdx === currentSlide ? ' wm-angular-hero__dot--active' : ''}`}
                  aria-label={`Jump to image ${dotIdx + 1}`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={nextSlide}
              className="wm-angular-hero__nav-btn"
              aria-label="Next image"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Interactive Video Modal Overlay ── */}
      {videoModalOpen && (
        <div
          className={`wm-video-modal${isClosing ? ' wm-video-modal--closing' : ''}`}
          onClick={closeVideoModal}
          role="dialog"
          aria-modal="true"
          aria-label={t.hero.videoModal.dialogLabel}
        >
          <div className="wm-video-modal__backdrop" />

          <div
            className={`wm-video-modal__content${isClosing ? ' wm-video-modal__content--closing' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="wm-video-modal__glow" aria-hidden="true" />

            <button
              type="button"
              onClick={closeVideoModal}
              className="wm-video-modal__close"
              aria-label="Close video modal"
            >
              <X size={20} />
            </button>

            <div className="wm-video-modal__player-frame">
              <video
                ref={modalVideoRef}
                src={t.hero.videoModal.videoSrc}
                className="wm-video-modal__video"
                autoPlay
                loop
                muted={isMuted}
                playsInline
              />

              <div className="wm-video-modal__top-badge">
                <span className="wm-video-modal__dot" />
                <span>{t.hero.videoModal.badgeText}</span>
              </div>

              <div className="wm-video-modal__controls">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="wm-video-modal__ctrl-btn"
                  aria-label={isPlaying ? "Pause video" : "Play video"}
                >
                  {isPlaying ? <Pause size={16} /> : <Play size={16} fill="currentColor" />}
                </button>

                <div className="wm-video-modal__meter">
                  <span className="wm-video-modal__meter-fill" />
                </div>

                <button
                  type="button"
                  onClick={toggleMute}
                  className="wm-video-modal__ctrl-btn"
                  aria-label={isMuted ? "Unmute audio" : "Mute audio"}
                >
                  {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
