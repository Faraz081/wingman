import { PhoneCall, ArrowRight, AlertTriangle } from 'lucide-react'

export default function EmergencyBanner() {
  return (
    <section id="emergency" className="emergency-banner-section">
      <div className="container">
        <div className="emergency-banner-box">
          {/* Ambient decorative glow */}
          <div className="emergency-glow-orb"></div>

          <div className="emergency-content">
            <div className="emergency-tag">
              <AlertTriangle size={14} className="text-orange" />
              <span>EMERGENCY ROADSIDE DISPATCH</span>
            </div>

            <h2 className="emergency-title">Stuck on the road right now?</h2>
            
            <p className="emergency-subtitle">
              Don't stay stranded. Request help in 60 seconds and get competitive bids from verified mechanics nearby.
            </p>

            <div className="emergency-cta-buttons">
              <a href="#request-now" className="btn-emergency-primary">
                <span>Request Help Now</span>
                <ArrowRight size={18} />
              </a>

              <a href="tel:042111946462" className="btn-emergency-secondary">
                <PhoneCall size={18} />
                <span>Call Emergency Helpline (042-111-WING)</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
