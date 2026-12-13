import { ShieldCheck, BadgeDollarSign, Star, Zap } from 'lucide-react'
import './IndustrySolutions.css'

const telemetryStats = [
  {
    id: 'arrival',
    code: '01 // SPEED',
    metric: '18',
    unit: 'MIN',
    label: 'Average Arrival',
    desc: 'Rapid GPS dispatch across all major city highways & ring roads.',
    status: 'FASTEST: 8 MIN (LAHORE)',
    icon: Zap,
    accent: '#FF3D24',
    badgeClass: 'trust-chip--red',
  },
  {
    id: 'verified',
    code: '02 // SAFETY',
    metric: '100',
    unit: '%',
    label: 'Verified Mechanics',
    desc: 'CNIC, biometric identity & criminal background clearance.',
    status: 'NADRA & POLICE CLEARED',
    icon: ShieldCheck,
    accent: '#FF3D24',
    badgeClass: 'trust-chip--green',
  },
  {
    id: 'pricing',
    code: '03 // HONESTY',
    metric: 'Rs. 0',
    unit: 'COMMISSION',
    label: 'Zero Hidden Fees',
    desc: 'Direct mechanic bids. You set the price, not an algorithm.',
    status: '100% DIRECT TO MECHANIC',
    icon: BadgeDollarSign,
    accent: '#FF3D24',
    badgeClass: 'trust-chip--blue',
  },
  {
    id: 'rating',
    code: '04 // TRUST',
    metric: '4.9',
    unit: '★',
    label: 'Driver Satisfaction',
    desc: 'Trusted by over 50,000 stranded motorists across the world.',
    status: '50K+ VERIFIED REVIEWS',
    icon: Star,
    accent: '#FF3D24',
    badgeClass: 'trust-chip--amber',
  },
]

export default function IndustrySolutions() {
  return (
    <section className="trust-section">
      {/* Cinematic ambient glows */}
      <div className="trust-glow trust-glow--top" />
      <div className="trust-glow trust-glow--ambient" />
      <div className="trust-grid-pattern" />

      <div className="container trust-container">

        {/* Section Header */}
        <div className="trust-header">
          {/* Live Telemetry Pill */}
          <div className="trust-telemetry-badge">
            <span className="trust-telemetry-dot" />
            <span>LIVE NETWORK PERFORMANCE</span>
          </div>

          {/* Headline with Ghost Watermark */}
          <div className="trust-ghost-wrap">
            <span className="trust-ghost-text">METRICS</span>
            <h2 className="trust-title">
              Proven <span className="trust-title-accent">Reliability</span>
            </h2>
          </div>

          <p className="trust-subtitle">
            Every metric here is recorded live on world roads — verified mechanics, fair bids, and zero extortion.
          </p>
        </div>

        {/* Telemetry HUD Grid */}
        <div className="trust-grid">
          {telemetryStats.map((s) => {
            const Icon = s.icon
            return (
              <div
                key={s.id}
                className="trust-card"
                style={{ '--accent': s.accent }}
              >
                {/* Laser top bar */}
                <div className="trust-card__laser" />
                <div className="trust-card__corner-glow" />

                {/* Top Meta Bar */}
                <div className="trust-card__head">
                  <div className="trust-card__icon-wrap">
                    <Icon size={20} strokeWidth={2.2} className="trust-card__icon" />
                  </div>
                  <span className="trust-card__code">{s.code}</span>
                </div>

                {/* Main Metric */}
                <div className="trust-card__metric">
                  <span className="trust-card__number">{s.metric}</span>
                  <span className="trust-card__unit">{s.unit}</span>
                </div>

                {/* Label & Description */}
                <h3 className="trust-card__label">{s.label}</h3>
                <p className="trust-card__desc">{s.desc}</p>

                {/* Bottom Technical Status Chip */}
                <div className="trust-card__footer">
                  <div className={`trust-card__chip ${s.badgeClass}`}>
                    <span className="trust-card__chip-dot" />
                    <span>{s.status}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

      </div>
    </section>
  )
}
