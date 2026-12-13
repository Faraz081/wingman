import { useLocation } from 'react-router-dom'
import { useRegion } from '../../region/RegionContext'
import './RegionSwitcher.css'

export default function RegionSwitcher({ className = '' }) {
  const { code } = useRegion()
  const location = useLocation()

  const suffix = location.pathname + location.search + location.hash
  const pkHref = `https://www.wingman-llc.com${suffix}`
  const usHref = `https://www.gowingman.org${suffix}`

  return (
    <div
      className={`wm-region-switcher ${className}`.trim()}
      role="group"
      aria-label="Select country or region"
    >
      <a
        href={pkHref}
        className={`wm-region-switcher__btn ${code === 'pk' ? 'wm-region-switcher__btn--active' : ''}`}
        aria-pressed={code === 'pk'}
        title="Switch to Pakistan (PK)"
      >
        <span className="wm-region-switcher__flag" aria-hidden="true">🇵🇰</span>
        <span className="wm-region-switcher__code">PK</span>
      </a>

      <a
        href={usHref}
        className={`wm-region-switcher__btn ${code === 'us' ? 'wm-region-switcher__btn--active' : ''}`}
        aria-pressed={code === 'us'}
        title="Switch to United States (US)"
      >
        <span className="wm-region-switcher__flag" aria-hidden="true">🇺🇸</span>
        <span className="wm-region-switcher__code">US</span>
      </a>
    </div>
  )
}
