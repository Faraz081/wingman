import { useState } from 'react'
import { AlertCircle, Radio, Navigation, Wallet, ArrowRight, CheckCircle2 } from 'lucide-react'
import { useRegion } from '../../region/RegionContext'
import './HowItWorks.css'

const STEP_ICONS = {
  AlertCircle,
  Radio,
  Navigation,
  Wallet,
}

export default function HowItWorks() {
  const { t } = useRegion()
  const [activeStep, setActiveStep] = useState(0)

  const steps = t.workflow.steps

  return (
    <section id="how-it-works" className="hiw-timeline-section">
      <div className="hiw-timeline-container">

        {/* ── Center Header with Floating Pill ── */}
        <div className="hiw-timeline-header">


          <h2 className="hiw-timeline-title">
            {t.workflow.title}
          </h2>

          <p className="hiw-timeline-subtitle">
            {t.workflow.subtitle}
          </p>
        </div>

        {/* ── Interactive Connected Stepper Bar ── */}
        <div className="hiw-stepper-nav" role="tablist">
          {steps.map((step, idx) => {
            const isActive = activeStep === idx
            const isCompleted = idx < activeStep

            return (
              <button
                key={step.num}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`hiw-stepper-btn ${isActive ? 'hiw-stepper-btn--active' : ''} ${isCompleted ? 'hiw-stepper-btn--completed' : ''}`}
                onClick={() => setActiveStep(idx)}
              >
                <div className="hiw-stepper-meta">
                  <span className="hiw-stepper-phase">{step.phase}</span>
                  <span className="hiw-stepper-label">{step.title}</span>
                </div>
              </button>
            )
          })}
        </div>

        {/* ── Dynamic Stage Showcase: Left Deep Glass Dashboard + Right Interactive Stage Card ── */}
        <div className="hiw-stage-showcase">
          {/* Left Column: Stage Detail Dashboard */}
          <div className="hiw-stage-info-card">
            <div className="hiw-stage-badge-row">
              <span className="hiw-stage-num-badge">STEP {steps[activeStep].num}</span>
              <span className="hiw-stage-tagline">{steps[activeStep].tagline}</span>
            </div>

            <h3 className="hiw-stage-heading">
              {steps[activeStep].title}
            </h3>

            <p className="hiw-stage-desc">
              {steps[activeStep].description}
            </p>

            {/* Checklist highlights */}
            <div className="hiw-stage-features-list">
              {steps[activeStep].features.map((feat, i) => (
                <div key={i} className="hiw-stage-feature-item">
                  <span className="hiw-stage-feature-dot" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>

            {/* Step navigation buttons */}
            <div className="hiw-stage-controls">
              <button
                type="button"
                className="hiw-stage-prev-btn"
                disabled={activeStep === 0}
                onClick={() => setActiveStep((prev) => Math.max(0, prev - 1))}
              >
                Previous Step
              </button>

              <button
                type="button"
                className="hiw-stage-next-btn"
                onClick={() => setActiveStep((prev) => (prev + 1) % steps.length)}
              >
                <span>{activeStep === steps.length - 1 ? 'Start Over' : 'Next Step'}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>

          {/* Right Column: Visual Stage Frame with Real Imagery & Holographic Accents */}
          <div className="hiw-stage-visual-card">
            <div className="hiw-stage-visual-glow" aria-hidden="true" />

            <div className="hiw-stage-media-wrap">
              <img
                key={steps[activeStep].image}
                src={steps[activeStep].image}
                alt={steps[activeStep].title}
                onError={(e) => {
                  if (steps[activeStep].fallbackImage && e.currentTarget.src !== window.location.origin + steps[activeStep].fallbackImage) {
                    e.currentTarget.src = steps[activeStep].fallbackImage
                  }
                }}
                className="hiw-stage-img"
              />
              <div className="hiw-stage-img-sheen" />

              {/* Floating Stage Overlay Pill */}
              <div className="hiw-stage-floating-tag">
                <span className="hiw-stage-radar-ping" />
                <span>PHASE {steps[activeStep].num}: {steps[activeStep].phase}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── Bottom Step Preview Strip (All 4 cards preview at a glance) ── */}
        <div className="hiw-preview-strip">
          {steps.map((step, idx) => {
            const isActive = activeStep === idx
            const Icon = STEP_ICONS[step.iconName] || AlertCircle

            return (
              <div
                key={step.num}
                className={`hiw-preview-card ${isActive ? 'hiw-preview-card--active' : ''}`}
                onClick={() => setActiveStep(idx)}
              >
                <div className="hiw-preview-top">
                  <Icon size={16} className="hiw-preview-icon" />
                </div>
                <h4 className="hiw-preview-title">{step.title}</h4>
                <p className="hiw-preview-sub">{step.tagline}</p>
                <div className="hiw-preview-progress" />
              </div>
            )
          })}
        </div>

      </div>
    </section>
  )
}
