import { Link } from 'react-router-dom'
import { useRegion } from '../../region/RegionContext'
import logoImg from '../../assets/Glossy-Chrome Blue-Winged- Emblem.png'
import './Footer.css'

export default function Footer() {
  const currentYear = new Date().getFullYear()
  const { t, link } = useRegion()

  const links = t.footer?.links || {}
  const meta = t.footer?.meta || {}

  const socials = [
    {
      label: 'X / Twitter',
      href: 'https://twitter.com',
      svg: <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />,
    },
    {
      label: 'Facebook',
      href: 'https://facebook.com',
      svg: <path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.82 0-1.611.21-1.928.535-.453.465-.453 1.254-.453 2.502v.944h4.156l-.587 3.667h-3.569v7.98H9.101z" />,
    },
    {
      label: 'Instagram',
      href: 'https://instagram.com',
      svg: <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />,
    },
    {
      label: 'LinkedIn',
      href: 'https://linkedin.com',
      svg: <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />,
    },
  ]

  const renderLink = (item) => {
    if (item.isExternal || item.href.startsWith('mailto:') || item.href.startsWith('tel:')) {
      return (
        <a href={item.href} className="ftr-block__link">
          <span>{item.label}</span>
          {item.badge && <span className="ftr-pill-badge">{item.badge}</span>}
        </a>
      )
    }

    return (
      <Link
        to={link(item.href)}
        className={`ftr-block__link ${item.isHighlight ? 'ftr-block__link--highlight' : ''}`}
      >
        <span>{item.label}</span>
        {item.badge && <span className="ftr-pill-badge">{item.badge}</span>}
      </Link>
    )
  }

  return (
    <footer className="ftr-footer">
      <div className="ftr-bg-atmosphere" aria-hidden="true">
        <div className="ftr-glow-cyan" />
        <div className="ftr-glow-navy" />
      </div>

      <div className="ftr-container">
        {/* Top Header: Brand Logo matching Navbar */}
        <div className="ftr-top-bar">
          <Link to={link('/')} className="ftr-brand-link" aria-label="Wingman Roadside Assistance">
            <div className="ftr-brand-mark">
              <img src={logoImg} alt="Wingman Logo" className="ftr-brand-img" />
            </div>
            <div className="ftr-brand-text">
              <span className="ftr-brand-name">
                <span className="ftr-brand-wing">WING</span>
                <span className="ftr-brand-man">MAN</span>
              </span>
              <span className="ftr-brand-tag">{t.nav?.brandTag || 'ROADSIDE ASSISTANCE'}</span>
            </div>
          </Link>
        </div>

        {/* 3 Clean Columns with Real Routes and Functional Actions (Zero # links) */}
        <div className="ftr-columns-grid">
          {/* Column 1: DISPATCH & SERVICES */}
          <div className="ftr-column-stack">
            <div className="ftr-block">
              <h4 className="ftr-block__header">{t.footer?.servicesHeader || 'DISPATCH & SERVICES'}</h4>
              <ul className="ftr-block__nav">
                {links.services?.map((item, i) => (
                  <li key={i} className="ftr-block__item">
                    {renderLink(item)}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Column 2: PLATFORM & PARTNERS */}
          <div className="ftr-column-stack">
            <div className="ftr-block">
              <h4 className="ftr-block__header">{t.footer?.companyHeader || 'PLATFORM & PARTNERS'}</h4>
              <ul className="ftr-block__nav">
                {links.company?.map((item, i) => (
                  <li key={i} className="ftr-block__item">
                    {renderLink(item)}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Column 3: DIRECT ASSISTANCE */}
          <div className="ftr-column-stack">
            <div className="ftr-block">
              <h4 className="ftr-block__header">{t.footer?.supportHeader || 'DIRECT ASSISTANCE'}</h4>
              <ul className="ftr-block__nav">
                {links.support?.map((item, i) => (
                  <li key={i} className="ftr-block__item">
                    {renderLink(item)}
                  </li>
                ))}
              </ul>

              <div className="ftr-meta-stack ftr-meta-stack--compact">
                <div className="ftr-meta-row">
                  <span className="ftr-meta-label">{meta.availabilityLabel || 'AVAILABILITY'}</span>
                  <span className="ftr-meta-value">{meta.availabilityValue || '24/7 / 365 Nationwide'}</span>
                </div>
                <div className="ftr-meta-row">
                  <span className="ftr-meta-label">{meta.etaLabel || 'RESPONSE TIME'}</span>
                  <span className="ftr-meta-value">{meta.etaValue || '15–30 Minutes Rapid Dispatch'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar: Copyright & Socials */}
        <div className="ftr-bottom-status-bar">
          <p className="ftr-copyright-text">
            © {currentYear} {t.footer?.copyright || 'Wingman. All rights reserved.'}
          </p>

          <div className="ftr-socials-row">
            {socials.map((s, i) => (
              <a
                key={i}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                aria-label={s.label}
                className="ftr-social-pill"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                  {s.svg}
                </svg>
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}
