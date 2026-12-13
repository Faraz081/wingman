import { Check, QrCode, ArrowRight, Sparkles, Download } from 'lucide-react'
import { useRegion } from '../../region/RegionContext'
import './AppDownload.css'

export default function AppDownload() {
  const { t } = useRegion()

  return (
    <section id="download" className="apd-dark-section">
      {/* Cinematic multi-tone radiance */}
      <div className="apd-dark-glow apd-dark-glow--cyan" aria-hidden="true" />
      <div className="apd-dark-glow apd-dark-glow--purple" aria-hidden="true" />
      <div className="apd-dark-grid-texture" aria-hidden="true" />

      <div className="container apd-dark-container">

        {/* Master Dark Obsidian Showcase Card */}
        <div className="apd-dark-card">

          {/* Top holographic gradient neon accent line */}
          <div className="apd-dark-card__top-line" />

          {/* Inner Two-Column Grid */}
          <div className="apd-dark-inner">

            {/* ── Left Content Column ── */}
            <div className="apd-dark-content">



              {/* Heading */}
              <h2 className="apd-dark-title">
                {t.download.title}
              </h2>

              <p className="apd-dark-subtitle">
                {t.download.subtitle}
              </p>

              {/* Store Download Buttons */}
              <div className="apd-dark-store-row">
                {/* Apple App Store */}
                <a href="#app-store" className="apd-dark-store-btn" aria-label="Download on Apple App Store">
                  <svg className="apd-dark-store-icon" viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.61-.75 1.04-1.8 1.01-2.87-.96.04-2.13.65-2.77 1.4-.55.63-.99 1.69-.94 2.74 1.08.08 2.15-.55 2.7-1.27z" />
                  </svg>
                  <div className="apd-dark-store-text">
                    <span className="apd-dark-store-name">{t.download.appStoreText}</span>
                  </div>
                </a>

                {/* Google Play Store */}
                <a href="#google-play" className="apd-dark-store-btn" aria-label="Get it on Google Play">
                  <svg className="apd-dark-store-icon" viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                    <path d="M3.609 1.814L13.792 12 3.61 22.186a2.38 2.38 0 0 1-.22-.977V2.791c0-.361.08-.695.219-.977zm11.235 11.238l2.25 2.25-11.83 6.83 9.58-9.08zm0-2.104L5.264 1.868l11.83 6.83-2.25 2.25zm1.096 1.052l3.415 1.972c.983.568.983 1.493 0 2.062l-3.415 1.972-2.115-2.115 2.115-1.891z" />
                  </svg>
                  <div className="apd-dark-store-text">
                    <span className="apd-dark-store-name">{t.download.googlePlayText}</span>
                  </div>
                </a>
              </div>

              {/* Zero fee reassurance */}
              <div className="apd-dark-trust">
                <Check size={15} className="apd-dark-trust__icon" />
                <span>{t.download.trust}</span>
              </div>
            </div>

            {/* ── Right QR & Telemetry Column ── */}
            <div className="apd-dark-qr-col">

              {/* Backlight halo glow */}
              <div className="apd-dark-qr-glow" aria-hidden="true" />

              {/* Glowing Holographic QR Card */}
              <div className="apd-dark-qr-card">
                <div className="apd-dark-qr-frame">
                  {/* Stylized QR Code with Wingman Neon Cyan Highlights */}
                  <svg className="apd-dark-qr-svg" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect width="160" height="160" rx="14" fill="#080e18" />
                    {/* Corner Squares */}
                    <rect x="16" y="16" width="36" height="36" rx="8" stroke="#38bdf8" strokeWidth="3.5" />
                    <rect x="24" y="24" width="20" height="20" rx="3" fill="#38bdf8" />
                    <rect x="108" y="16" width="36" height="36" rx="8" stroke="#38bdf8" strokeWidth="3.5" />
                    <rect x="116" y="24" width="20" height="20" rx="3" fill="#38bdf8" />
                    <rect x="16" y="108" width="36" height="36" rx="8" stroke="#38bdf8" strokeWidth="3.5" />
                    <rect x="24" y="116" width="20" height="20" rx="3" fill="#38bdf8" />
                    {/* QR Pixel Matrix */}
                    <g fill="#FFFFFF" opacity="0.92">
                      <rect x="64" y="20" width="8" height="8" rx="2" />
                      <rect x="80" y="20" width="8" height="8" rx="2" />
                      <rect x="64" y="36" width="8" height="8" rx="2" />
                      <rect x="88" y="36" width="8" height="8" rx="2" />
                      <rect x="20" y="64" width="8" height="8" rx="2" />
                      <rect x="36" y="64" width="8" height="8" rx="2" />
                      <rect x="20" y="80" width="8" height="8" rx="2" />
                      <rect x="36" y="88" width="8" height="8" rx="2" />
                      <rect x="64" y="64" width="12" height="12" rx="3" fill="#38bdf8" />
                      <rect x="84" y="64" width="8" height="8" rx="2" />
                      <rect x="108" y="64" width="8" height="8" rx="2" />
                      <rect x="124" y="64" width="16" height="8" rx="2" />
                      <rect x="64" y="84" width="8" height="12" rx="2" />
                      <rect x="80" y="84" width="16" height="8" rx="2" />
                      <rect x="108" y="84" width="8" height="8" rx="2" />
                      <rect x="128" y="80" width="8" height="16" rx="2" />
                      <rect x="64" y="108" width="16" height="8" rx="2" />
                      <rect x="88" y="108" width="8" height="8" rx="2" />
                      <rect x="108" y="108" width="12" height="8" rx="2" />
                      <rect x="128" y="108" width="12" height="8" rx="2" />
                      <rect x="64" y="124" width="8" height="16" rx="2" />
                      <rect x="80" y="124" width="12" height="8" rx="2" />
                      <rect x="104" y="124" width="8" height="16" rx="2" />
                      <rect x="120" y="124" width="20" height="8" rx="2" />
                    </g>
                    {/* Center Logo */}
                    <circle cx="80" cy="80" r="15" fill="#080e18" stroke="#38bdf8" strokeWidth="2.5" />
                    <text x="80" y="84" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="900" fontFamily="sans-serif">W</text>
                  </svg>
                </div>

                <div className="apd-dark-qr-label">
                  <QrCode size={14} className="apd-dark-qr-label__icon" />
                  <span>Scan to download instantly</span>
                </div>

                {/* Live Platform Pill */}
                <div className="apd-dark-qr-available">
                  <span className="apd-dark-qr-available__dot" />
                  <span>iOS & Android Ready</span>
                </div>
              </div>

              {/* Direct Download Action Button */}
              <a href="#get-app" className="apd-dark-cta-btn">
                <Download size={16} />
                <span>Get Wingman App</span>
                <ArrowRight size={15} />
              </a>
            </div>

          </div>
        </div>

      </div>
    </section>
  )
}
