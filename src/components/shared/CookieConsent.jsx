import { useState, useEffect } from 'react'
import { ShieldCheck } from 'lucide-react'
import { useRegion } from '../../region/RegionContext'
import './CookieConsent.css'

const STORAGE_KEY = 'wm_us_cookie_consent'

export default function CookieConsent() {
  const { isUS } = useRegion()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!isUS) {
      setVisible(false)
      return
    }
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) {
      setVisible(true)
    }
  }, [isUS])

  const handleChoice = (choice) => {
    try {
      localStorage.setItem(STORAGE_KEY, choice)
    } catch {
      // Storage unavailable
    }
    setVisible(false)
  }

  if (!visible || !isUS) return null

  return (
    <aside
      className="wm-cookie-banner"
      role="region"
      aria-label="Cookie and Privacy Preferences"
    >
      <div className="wm-cookie-banner__header">
        <ShieldCheck size={18} className="wm-cookie-banner__icon" />
        <h3 className="wm-cookie-banner__title">Your Privacy Choices</h3>
      </div>
      <p className="wm-cookie-banner__text">
        We use essential cookies to operate our dispatch network, and optional analytics to improve your experience. You can customize your preferences at any time.
      </p>
      <div className="wm-cookie-banner__actions">
        <button
          type="button"
          className="wm-cookie-banner__btn wm-cookie-banner__btn--reject"
          onClick={() => handleChoice('rejected_optional')}
        >
          Reject optional
        </button>
        <button
          type="button"
          className="wm-cookie-banner__btn wm-cookie-banner__btn--accept"
          onClick={() => handleChoice('accepted_all')}
        >
          Accept all
        </button>
      </div>
    </aside>
  )
}

