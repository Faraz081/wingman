import { X, Check, ArrowRight, ShieldAlert, ShieldCheck, Sparkles, TrendingDown } from 'lucide-react'
import './PricingComparison.css'

export default function PricingComparison() {
  const comparisonItems = [
    {
      title: 'Pricing & Quotes',
      traditional: {
        bold: 'Arbitrary 2x–3x roadside surge',
        desc: 'Prices spike whenever you are stranded at night or on the highway with zero regulation.'
      },
      wingman: {
        bold: 'You set the deal or let mechanics bid',
        desc: 'Multiple verified mechanics nearby send transparent competing quotes within 2 minutes.'
      }
    },
    {
      title: 'Arrival & Tracking',
      traditional: {
        bold: '60–90+ min blind wait times',
        desc: 'No GPS tracking, unanswered calls, and vague dispatch estimates while you wait stranded.'
      },
      wingman: {
        bold: '18 min avg. arrival with live GPS',
        desc: 'Watch the mechanic move towards your pin in real-time with verified vehicle details & phone.'
      }
    },
    {
      title: 'Fees & Middlemen',
      traditional: {
        bold: 'Hidden commissions & part markups',
        desc: 'Roadside operators and dispatchers add arbitrary broker commissions onto your bill.'
      },
      wingman: {
        bold: 'Rs. 0 hidden platform fees',
        desc: 'Pay the agreed price directly to the mechanic via Cash, JazzCash, EasyPaisa, or Card.'
      }
    },
    {
      title: 'Trust & Safety',
      traditional: {
        bold: 'Unscreened roadside strangers',
        desc: 'No identity verification, no background check, and no accountability if parts go missing.'
      },
      wingman: {
        bold: '100% CNIC & skill verified',
        desc: 'Every mechanic has CNIC verification, police criminal clearance, and genuine driver ratings.'
      }
    }
  ]

  return (
    <section id="why-wingman" className="cmp-light-section">
      {/* Background ambient lighting */}
      <div className="cmp-light-glow" aria-hidden="true" />

      <div className="container cmp-light-container">
        
        {/* Section Header */}
        <div className="cmp-light-header">
          <div className="cmp-light-eyebrow">
            <span className="cmp-light-eyebrow-dot" />
            <Sparkles size={13} className="cmp-light-eyebrow__icon" />
            <span>FAIR PRICING PROMISE</span>
          </div>

          <h2 className="cmp-light-title">
            You set the deal, <br />
            <span className="cmp-light-title-accent">not an algorithm.</span>
          </h2>

          <p className="cmp-light-subtitle">
            Traditional roadside assistance exploits breakdown emergencies with monopoly pricing. Wingman replaces panic with transparent peer-to-peer bidding.
          </p>
        </div>

        {/* Single Unified Split Card */}
        <div className="cmp-light-unified-card">
          
          {/* Floating Winner Ribbon */}
          <div className="cmp-light-ribbon">
            <Sparkles size={13} />
            <span>THE WINGMAN DIFFERENCE</span>
          </div>

          {/* Central VS Divider */}
          <div className="cmp-light-vs-divider">
            <div className="cmp-light-vs-line cmp-light-vs-line--top" />
            <div className="cmp-light-vs-badge">
              <span>VS</span>
            </div>
            <div className="cmp-light-vs-line cmp-light-vs-line--bottom" />
          </div>

          {/* Left Side: Traditional Roadside */}
          <div className="cmp-light-side cmp-light-side--traditional">
            <div className="cmp-light-side__header">
              <div className="cmp-light-badge cmp-light-badge--danger">
                <ShieldAlert size={14} />
                <span>TRADITIONAL ROADSIDE</span>
              </div>
              <h3 className="cmp-light-side__title">Surge pricing & long blind waits</h3>
              <p className="cmp-light-side__desc">
                Unregulated roadside operators and towing monopolies capitalizing on stranded panic.
              </p>
            </div>

            <div className="cmp-light-list">
              {comparisonItems.map((item, idx) => (
                <div key={idx} className="cmp-light-item cmp-light-item--traditional">
                  <div className="cmp-light-icon-box cmp-light-icon-box--x">
                    <X size={15} strokeWidth={2.5} />
                  </div>
                  <div className="cmp-light-item__content">
                    <div className="cmp-light-item__category">{item.title}</div>
                    <div className="cmp-light-item__bold">{item.traditional.bold}</div>
                    <div className="cmp-light-item__desc">{item.traditional.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="cmp-light-side__footer">
              <div className="cmp-light-note cmp-light-note--danger">
                <span className="cmp-light-note__dot cmp-light-note__dot--danger" />
                <span>Unpredictable panic surcharges up to +150%</span>
              </div>
            </div>
          </div>

          {/* Right Side: Wingman Peer-to-Peer */}
          <div className="cmp-light-side cmp-light-side--wingman">
            <div className="cmp-light-side__header">
              <div className="cmp-light-badge cmp-light-badge--wingman">
                <ShieldCheck size={14} />
                <span>WINGMAN PEER-TO-PEER</span>
              </div>
              <h3 className="cmp-light-side__title cmp-light-side__title--wingman">Open bids & honest direct prices</h3>
              <p className="cmp-light-side__desc">
                Nearby verified mechanics compete for your job with locked-in prices before arriving.
              </p>
            </div>

            <div className="cmp-light-list">
              {comparisonItems.map((item, idx) => (
                <div key={idx} className="cmp-light-item cmp-light-item--wingman">
                  <div className="cmp-light-icon-box cmp-light-icon-box--check">
                    <Check size={15} strokeWidth={2.5} />
                  </div>
                  <div className="cmp-light-item__content">
                    <div className="cmp-light-item__category cmp-light-item__category--wingman">{item.title}</div>
                    <div className="cmp-light-item__bold cmp-light-item__bold--wingman">{item.wingman.bold}</div>
                    <div className="cmp-light-item__desc cmp-light-item__desc--wingman">{item.wingman.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="cmp-light-side__footer">
              <div className="cmp-light-note cmp-light-note--success">
                <TrendingDown size={15} />
                <span>Drivers save an average of 35%–40% per breakdown</span>
              </div>
              <a href="#book" className="cmp-light-cta-btn">
                <span>Experience Fair Pricing</span>
                <ArrowRight size={16} />
              </a>
            </div>
          </div>

        </div>

      </div>
    </section>
  )
}
