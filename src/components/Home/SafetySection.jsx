import { useState } from 'react'
import {
  ShieldCheck,
  Share2,
  PhoneCall,
  LockKeyhole,
  ArrowRight,
  AlertTriangle
} from 'lucide-react'
import { useRegion } from '../../region/RegionContext'
import './SafetySection.css'

const PILLAR_ICONS = {
  cnic: ShieldCheck,
  gps: Share2,
  sos: PhoneCall,
  escrow: LockKeyhole,
}

export default function SafetySection() {
  const { t } = useRegion()
  const [copiedToast, setCopiedToast] = useState(false)
  const [sosActive, setSosActive] = useState(false)
  const [selectedPillar, setSelectedPillar] = useState(0)

  const safetyPillars = t.safety.pillars.map((p) => ({
    ...p,
    icon: PILLAR_ICONS[p.id] || ShieldCheck,
  }))

  const handleShareLive = (e) => {
    e.preventDefault()
    setCopiedToast(true)
    setTimeout(() => setCopiedToast(false), 3800)
  }

  const handleSosClick = (e) => {
    e.preventDefault()
    setSosActive(true)
    setTimeout(() => setSosActive(false), 4500)
  }

  const activePillar = safetyPillars[selectedPillar] || safetyPillars[0]
  const ActiveIcon = activePillar.icon

  return (
    <section id="safety" className="sft-light-section">
      {/* Ambient background soft glow */}
      <div className="sft-light-glow" aria-hidden="true" />

      <div className="sft-light-container">

        {/* ── Section Header ── */}
        <div className="sft-light-header">


          {/* Headline */}
          <h2 className="sft-light-title">
            {t.safety.title} <br />
            <span className="sft-light-title-accent"> {t.safety.titleAccent}</span>
          </h2>

          <p className="sft-light-subtitle">
            {t.safety.subtitle}
          </p>
        </div>

        {/* ── Non-Card Interactive Security Console / Protocol Matrix ── */}
        <div className="sft-protocol-board">

          {/* Left Column: Interactive Protocol Accordion / Step Feed */}
          <div className="sft-protocol-list">
            {safetyPillars.map((pillar, index) => {
              const Icon = pillar.icon
              const isSelected = selectedPillar === index

              return (
                <div
                  key={pillar.id}
                  className={`sft-protocol-row ${isSelected ? 'sft-protocol-row--active' : ''}`}
                  onClick={() => setSelectedPillar(index)}
                  onMouseEnter={() => setSelectedPillar(index)}
                >
                  <div className="sft-protocol-num-box">
                    <span className="sft-protocol-line" />
                  </div>

                  <div className="sft-protocol-icon-wrap">
                    <Icon size={20} strokeWidth={2.2} />
                  </div>

                  <div className="sft-protocol-info">
                    <div className="sft-protocol-title-row">
                      <h3 className="sft-protocol-title">{pillar.title}</h3>
                      <span className="sft-protocol-tag" style={{ color: pillar.accent }}>
                        {pillar.badge}
                      </span>
                    </div>
                    <p className="sft-protocol-desc">{pillar.desc}</p>
                  </div>

                  <div className="sft-protocol-chevron">
                    <ArrowRight size={16} />
                  </div>
                </div>
              )
            })}
          </div>

          {/* Right Column: Live Safety Shield HUD / Interactive Telemetry Display */}
          <div className="sft-shield-display">
            <div className="sft-shield-card">



              {/* Dynamic Focus Graphic & Info */}
              <div className="sft-shield-body">
                <div className="sft-shield-icon-halo">
                  <ActiveIcon size={48} strokeWidth={1.8} className="sft-shield-main-icon" />
                </div>

                <div className="sft-shield-focus-content">
                  <span
                    className="sft-shield-badge-pill"
                    style={{ color: activePillar.accent, borderColor: activePillar.accent }}
                  >
                    {activePillar.badge}
                  </span>
                  <h4 className="sft-shield-focus-title">{activePillar.title}</h4>
                  <p className="sft-shield-focus-desc">{activePillar.desc}</p>
                </div>

                {/* Simulated Live Telemetry Attributes */}
                <div className="sft-telemetry-metrics">
                  <div className="sft-telemetry-row">
                    <span className="sft-telemetry-label">Security Protocol:</span>
                    <strong className="sft-telemetry-val">{t.safety.telemetry.protocolVal}</strong>
                  </div>
                  <div className="sft-telemetry-row">
                    <span className="sft-telemetry-label">Location Privacy:</span>
                    <strong className="sft-telemetry-val">{t.safety.telemetry.privacyVal}</strong>
                  </div>
                  <div className="sft-telemetry-row">
                    <span className="sft-telemetry-label">Payment Security:</span>
                    <strong className="sft-telemetry-val">{t.safety.telemetry.paymentVal}</strong>
                  </div>
                </div>

              </div>

            </div>
          </div>

        </div>

      </div>

      {/* Interactive Toast Notifications */}
      {copiedToast && (
        <div className="sft-toast">
          <Share2 size={18} color="#22c55e" />
          <div>
            <strong>{t.safety.toasts.shareTitle}</strong>
            <div style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.7)', marginTop: '2px' }}>
              {t.safety.toasts.shareDesc}
            </div>
          </div>
        </div>
      )}

      {sosActive && (
        <div className="sft-toast" style={{ borderColor: 'rgba(239, 68, 68, 0.6)' }}>
          <AlertTriangle size={18} color="#ef4444" />
          <div>
            <strong style={{ color: '#f87171' }}>{t.safety.toasts.sosTitle}</strong>
            <div style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.7)', marginTop: '2px' }}>
              {t.safety.toasts.sosDesc}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
