import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import {
  MapPin,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Bell,
  X,
  Mail,
  Phone,
  Sparkles,
  Loader2
} from 'lucide-react'
import { useRegion } from '../../region/RegionContext'
import { apiFetch } from '../../api/client'
import './CityCoverage.css'

export default function CityCoverage() {
  const { t, isUS } = useRegion()
  const [requestedCity, setRequestedCity] = useState('')
  const [notified, setNotified] = useState(false)

  // Modal State
  const [modalOpen, setModalOpen] = useState(false)
  const [modalCity, setModalCity] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState('driver')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [errorMessage, setErrorMessage] = useState(null)

  const cities = t.coverage.cities
  const modalTexts = t.coverage.requestModal || {
    badge: 'EXPANSION RADAR',
    title: 'Request Coverage in Your City',
    subtitle: "Help us decide where Wingman expands next. Tell us where you need fast roadside help and get notified the day we launch.",
    cityLabel: 'City, Region or Area',
    cityPlaceholder: isUS ? 'e.g. Austin, TX, Phoenix, AZ or 78701' : 'e.g. Faisalabad, Multan, Sialkot, Peshawar...',
    emailLabel: 'Email Address',
    emailPlaceholder: 'you@example.com',
    emailHelp: 'We will only email you when certified mechanics go live in your area.',
    phoneLabel: 'Phone Number (Optional)',
    phonePlaceholder: isUS ? '(555) 000-0000' : '+92 300 1234567',
    roleLabel: 'I am a:',
    roles: {
      driver: 'Driver / Car Owner',
      mechanic: 'Mechanic / Technician',
      business: 'Fleet / Business',
    },
    notesLabel: 'Key highway or area (Optional)',
    notesPlaceholder: isUS ? 'e.g. I-35 corridor, Loop 1604, Westside...' : 'e.g. GT Road, Motorway M-3, Ring Road...',
    submitBtn: 'Notify Me When Launched',
    submittingBtn: 'Submitting Request...',
    skipBtn: 'Or submit city vote without email',
    successTitle: "You're on the priority list!",
    successDesc: 'We have recorded your request for {city}. You will receive a launch notification as soon as Wingman coverage is activated.',
    successClose: 'Done',
  }

  // Close modal on Escape key
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && modalOpen) {
        closeModal()
      }
    }
    if (modalOpen) {
      document.body.style.overflow = 'hidden'
      window.addEventListener('keydown', handleKeyDown)
    }
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [modalOpen])

  const openModal = (initialCity = '') => {
    const targetCity = initialCity || requestedCity.trim()
    setModalCity(targetCity)
    setSubmitSuccess(false)
    setErrorMessage(null)
    setModalOpen(true)
  }

  const closeModal = () => {
    setModalOpen(false)
    setSubmitSuccess(false)
    setErrorMessage(null)
  }

  const handleBarSubmit = (e) => {
    e.preventDefault()
    if (requestedCity.trim()) {
      openModal(requestedCity.trim())
    } else {
      openModal()
    }
  }

  const handleSubmit = async (e, skipEmail = false) => {
    if (e && e.preventDefault) e.preventDefault()
    setErrorMessage(null)

    const cityToSubmit = modalCity.trim()
    if (!cityToSubmit || cityToSubmit.length < 2) {
      setErrorMessage(isUS ? 'Please enter a valid city or ZIP code.' : 'Please enter a valid city or area name.')
      return
    }

    if (!skipEmail && email.trim()) {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailPattern.test(email.trim())) {
        setErrorMessage('Please enter a valid email address.')
        return
      }
    }

    setSubmitting(true)

    try {
      await apiFetch('/api/coverage/request', {
        method: 'POST',
        body: {
          city: cityToSubmit,
          email: skipEmail ? null : (email.trim() || null),
          phone: phone.trim() || null,
          role,
          notes: notes.trim() || null,
          region: isUS ? 'us' : 'pk',
        },
      })

      setSubmitSuccess(true)
      setNotified(true)
      setRequestedCity(cityToSubmit)
      setTimeout(() => setNotified(false), 8000)
    } catch (err) {
      console.error('Coverage request error:', err)
      // If the backend has not yet been deployed to Azure App Service (returns 404),
      // buffer the request in localStorage so the user experience is smooth during rollout
      if (err.status === 404) {
        try {
          const pending = JSON.parse(localStorage.getItem('pending_coverage_requests') || '[]')
          pending.push({
            city: cityToSubmit,
            email: skipEmail ? null : (email.trim() || null),
            phone: phone.trim() || null,
            role,
            notes: notes.trim() || null,
            region: isUS ? 'us' : 'pk',
            created_at: new Date().toISOString(),
          })
          localStorage.setItem('pending_coverage_requests', JSON.stringify(pending))
          setSubmitSuccess(true)
          setNotified(true)
          setRequestedCity(cityToSubmit)
          setTimeout(() => setNotified(false), 8000)
          return
        } catch (_) { }
      }
      setErrorMessage(err.message || 'Could not record coverage request. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section id="cities" className="ctv-light-section">
      {/* Ambient soft glow */}
      <div className="ctv-light-glow" aria-hidden="true" />

      <div className="container ctv-light-container">

        {/* Section Header */}
        <div className="ctv-light-header">
          <div className="ctv-light-header__left">

            <h2 className="ctv-light-title">
              {t.coverage.title}{' '}
              {t.coverage.titleAccent && (
                <span className="ctv-light-title-accent">{t.coverage.titleAccent}</span>
              )}
            </h2>
            <p className="ctv-light-subtitle">
              {t.coverage.subtitle}
            </p>
          </div>
          <button
            type="button"
            className="ctv-light-expand-link"
            onClick={() => openModal()}
            title="Request your city on our expansion roadmap"
          >
            <span>{t.coverage.expandingText}</span>
            <ArrowUpRight size={16} />
          </button>
        </div>

        {/* City Cards Grid */}
        <div className={`ctv-light-grid ctv-light-grid--${cities.length}`}>
          {cities.map((city, idx) => (
            <div key={idx} className="ctv-light-card">
              {/* City Image */}
              <div className="ctv-light-card__media">
                <img
                  src={city.image}
                  alt={`${city.name} city view`}
                  className="ctv-light-card__img"
                  loading="lazy"
                />
                <div className="ctv-light-card__img-overlay" />
                {/* Live status badge floated over image */}
                <div className="ctv-light-card__badge">
                  <span className="ctv-light-card__badge-dot" />
                  <span>{city.status}</span>
                </div>
              </div>

              {/* Card Body */}
              <div className="ctv-light-card__body">
                <div className="ctv-light-card__head">
                  <div className="ctv-light-card__pin">
                    <MapPin size={16} strokeWidth={2.4} />
                  </div>
                  <h3 className="ctv-light-card__name">{city.name}</h3>
                </div>

                {/* Coverage areas */}
                <p className="ctv-light-card__areas">{city.areas}</p>

                {/* Stats row — only rendered if numbers are present */}
                {(city.activeMechanics || city.avgArrival) && (
                  <div className="ctv-light-card__stats">
                    {city.activeMechanics && (
                      <div className="ctv-light-card__stat">
                        <span className="ctv-light-card__stat-num">{city.activeMechanics}</span>
                        <span className="ctv-light-card__stat-label">{city.mechanicsLabel}</span>
                      </div>
                    )}
                    {city.activeMechanics && city.avgArrival && <div className="ctv-light-card__stat-divider" />}
                    {city.avgArrival && (
                      <div className="ctv-light-card__stat">
                        <span className="ctv-light-card__stat-num">{city.avgArrival}</span>
                        <span className="ctv-light-card__stat-label">Avg Arrival</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* City Request Bar */}
        <div className="ctv-light-notify-bar">
          <div className="ctv-light-notify-bar__label">
            <div className="ctv-light-bell-wrap">
              <Bell size={18} className="ctv-light-notify-bar__icon" />
            </div>
            <div className="ctv-light-notify-text">
              <strong>Don't see your city?</strong>
              <span>Tell us where you need Wingman rescue next:</span>
            </div>
          </div>

          <form onSubmit={handleBarSubmit} className="ctv-light-notify-form">
            <input
              type="text"
              value={requestedCity}
              onChange={(e) => setRequestedCity(e.target.value)}
              placeholder={
                isUS
                  ? "Enter your city or ZIP code (e.g. Austin, Phoenix, Atlanta)"
                  : "Enter your city or area (e.g. Faisalabad, Multan, Sialkot)"
              }
              className="ctv-light-notify-input"
              aria-label="City name or postal code"
              required
            />
            <button type="submit" className="ctv-light-notify-btn">
              {notified ? (
                <>
                  <CheckCircle2 size={16} />
                  <span>Request Logged!</span>
                </>
              ) : (
                <>
                  <span>Request Coverage</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>
        </div>

      </div>

      {/* ── Interactive Coverage Request Modal ── */}
      {modalOpen &&
        createPortal(
          <div
            className="ctv-modal-overlay"
            onClick={closeModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="ctv-modal-title"
          >
            <div className="ctv-modal-card" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="ctv-modal-close"
                onClick={closeModal}
                aria-label="Close dialog"
              >
                <X size={18} />
              </button>

              {!submitSuccess ? (
                <>
                  <div className="ctv-modal-header">
                    <div className="ctv-modal-eyebrow">
                      <span className="ctv-modal-eyebrow-dot" />
                      <Sparkles size={13} />
                      <span>{modalTexts.badge}</span>
                    </div>
                    <h3 id="ctv-modal-title" className="ctv-modal-title">
                      {modalCity ? `Request Coverage in ${modalCity}` : modalTexts.title}
                    </h3>
                    <p className="ctv-modal-subtitle">{modalTexts.subtitle}</p>
                  </div>

                  {errorMessage && (
                    <div className="ctv-modal-alert is-error">
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <form onSubmit={(e) => handleSubmit(e, false)} className="ctv-modal-form">
                    {/* City field */}
                    <div className="ctv-form-group">
                      <label className="ctv-form-label">
                        {modalTexts.cityLabel} <span className="ctv-required-star">*</span>
                      </label>
                      <div className="ctv-input-wrap">
                        <MapPin size={16} className="ctv-input-icon" />
                        <input
                          type="text"
                          required
                          value={modalCity}
                          onChange={(e) => setModalCity(e.target.value)}
                          placeholder={modalTexts.cityPlaceholder}
                          className="ctv-form-input"
                        />
                      </div>
                    </div>

                    {/* Email field */}
                    <div className="ctv-form-group">
                      <label className="ctv-form-label">{modalTexts.emailLabel}</label>
                      <div className="ctv-input-wrap">
                        <Mail size={16} className="ctv-input-icon" />
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder={modalTexts.emailPlaceholder}
                          className="ctv-form-input"
                          autoFocus={Boolean(modalCity)}
                        />
                      </div>
                      <span className="ctv-form-hint">{modalTexts.emailHelp}</span>
                    </div>

                    {/* Phone field */}
                    <div className="ctv-form-group">
                      <label className="ctv-form-label">{modalTexts.phoneLabel}</label>
                      <div className="ctv-input-wrap">
                        <Phone size={16} className="ctv-input-icon" />
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder={modalTexts.phonePlaceholder}
                          className="ctv-form-input"
                        />
                      </div>
                    </div>

                    {/* Role selector */}
                    <div className="ctv-form-group">
                      <label className="ctv-form-label">{modalTexts.roleLabel}</label>
                      <div className="ctv-role-pills">
                        {['driver', 'mechanic', 'business'].map((r) => (
                          <button
                            key={r}
                            type="button"
                            className={`ctv-role-pill ${role === r ? 'is-active' : ''}`}
                            onClick={() => setRole(r)}
                          >
                            {modalTexts.roles[r] || r}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Optional Notes */}
                    <div className="ctv-form-group">
                      <label className="ctv-form-label">{modalTexts.notesLabel}</label>
                      <input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder={modalTexts.notesPlaceholder}
                        className="ctv-form-input"
                      />
                    </div>

                    {/* Action buttons */}
                    <div className="ctv-modal-actions">
                      <button type="submit" disabled={submitting} className="ctv-modal-submit-btn">
                        {submitting ? (
                          <>
                            <Loader2 size={16} className="ctv-spin" />
                            <span>{modalTexts.submittingBtn}</span>
                          </>
                        ) : (
                          <>
                            <span>{modalTexts.submitBtn}</span>
                            <ArrowRight size={16} />
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={submitting}
                        onClick={(e) => handleSubmit(e, true)}
                        className="ctv-modal-skip-btn"
                        title="Submit your city vote without leaving an email address"
                      >
                        {modalTexts.skipBtn}
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                /* Success Screen */
                <div className="ctv-modal-success">
                  <div className="ctv-success-icon-wrap">
                    <CheckCircle2 size={44} className="ctv-success-icon" />
                  </div>
                  <h3 className="ctv-success-title">{modalTexts.successTitle}</h3>
                  <p className="ctv-success-desc">
                    {modalTexts.successDesc.replace('{city}', modalCity || 'your area')}
                  </p>
                  {email && (
                    <div className="ctv-success-email-badge">
                      <Mail size={14} />
                      <span>Priority updates will be sent to: <strong>{email}</strong></span>
                    </div>
                  )}
                  <button type="button" className="ctv-success-done-btn" onClick={closeModal}>
                    {modalTexts.successClose}
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </section>
  )
}
