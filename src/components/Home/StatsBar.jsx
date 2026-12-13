import { Clock, ShieldCheck, Handshake, Star } from 'lucide-react'

const stats = [
  {
    icon: Clock,
    value: '18 min',
    label: 'Avg Arrival',
    subtitle: 'Fast dispatch across all major city routes',
    accent: true,
  },
  {
    icon: ShieldCheck,
    value: '100%',
    label: 'Verified Mechanics',
    subtitle: 'CNIC, criminal background & skill verified',
  },
  {
    icon: Handshake,
    value: 'Fair',
    label: 'Direct Pricing',
    subtitle: 'Bid & agree on price before work starts',
  },
  {
    icon: Star,
    value: '4.9/5',
    label: 'User Rating',
    subtitle: 'Trusted by 50,000+ drivers in Pakistan',
  },
]

export default function StatsBar() {
  return (
    <section className="statsbar">
      <div className="statsbar__inner">
        {stats.map((stat, idx) => {
          const Icon = stat.icon
          return (
            <div key={idx} className={`statsbar__item${stat.accent ? ' statsbar__item--accent' : ''}`}>
              {/* Left: icon */}
              <div className="statsbar__icon">
                <Icon size={22} strokeWidth={1.8} />
              </div>

              {/* Center: value + label */}
              <div className="statsbar__body">
                <div className="statsbar__value-row">
                  <span className="statsbar__value">{stat.value}</span>
                  <span className="statsbar__label">{stat.label}</span>
                </div>
                <p className="statsbar__subtitle">{stat.subtitle}</p>
              </div>

              {/* Divider (except last) */}
              {idx < stats.length - 1 && (
                <div className="statsbar__divider" aria-hidden="true" />
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
