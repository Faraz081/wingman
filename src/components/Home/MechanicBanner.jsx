import { useNavigate } from 'react-router-dom'
import { ArrowRight, Wrench, Settings, Handshake, CircleDollarSign, Clock, Zap, ShieldCheck, UserCog, CheckCircle2, TrendingUp, Award } from 'lucide-react'
import { useRegion } from '../../region/RegionContext'
import './MechanicBanner.css'

export default function MechanicBanner() {
  const navigate = useNavigate()
  const { t, link } = useRegion()
  const banner = t.mechanicPage.banner

  const ICON_MAP = {
    'user-cog': UserCog,
    'handshake': Handshake,
    'dollar': CircleDollarSign,
    'clock': Clock,
    'zap': Zap,
    'shield': ShieldCheck
  }

  const features = banner.features.map(f => ({
    ...f,
    icon: ICON_MAP[f.icon] || UserCog
  }))

  return (
    <section id="mechanics" className="section mb-light-section">
      {/* Ambient background soft light radiance */}
      <div className="mb-light-glow" aria-hidden="true" />

      <div className="container mb-light-container">

        {/* ── Left Content Column ── */}
        <div className="mb-light-content">

          {/* Heading Block */}
          <div className="heading-block mb-light-header-block">


            <h2 className="section-title mb-light-title">
              {banner.title} <br />
              <span className="mb-light-title-accent">{banner.titleAccent}</span>
            </h2>

            <p className="section-lead mb-light-desc">
              {banner.desc}
            </p>
          </div>

          {/* 6 Feature cards with clean light cards */}
          <div className="mb-light-features-grid">
            {features.map((item, idx) => {
              const Icon = item.icon
              return (
                <div key={idx} className="card mb-light-feature-card">
                  <div className="mb-light-feature-icon-box">
                    <Icon size={20} strokeWidth={2.2} />
                  </div>
                  <div className="mb-light-feature-text">
                    <h3 className="card-title mb-light-feature-title">{item.title}</h3>
                    <p className="card-desc mb-light-feature-desc">{item.desc}</p>
                  </div>
                </div>
              )
            })}
          </div>

          {/* CTA & Trust Badges */}
          <div className="mb-light-action-row">
            <button
              type="button"
              className="mb-light-btn-primary"
              onClick={() => navigate(link('/signup?role=mechanic'))}
            >
              <span>{banner.ctaBtn}</span>
              <ArrowRight size={18} />
            </button>


          </div>
        </div>

        {/* ── Right Column: Clean Photography Frame Only ── */}
        <div className="mb-light-photo-col">
          <div className="mb-light-stage-wrapper">
            <div className="mb-light-image-card">
              <img
                src={banner.image || '/images/hero/hero-engine-diagnostics.jpg'}
                alt="Professional Wingman technician"
                className="mb-light-main-img"
              />
            </div>
          </div>
        </div>

      </div>
    </section>
  )
}
