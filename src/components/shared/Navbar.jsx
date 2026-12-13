import { useState, useEffect, useRef } from 'react'
import {
  Menu,
  X,
  Bell,
  ChevronDown,
  ArrowUpRight,
  CircleDot,
  Truck,
  Zap,
  KeyRound,
  Fuel,
  Wrench,
  Gauge,
  ShieldAlert
} from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { getToken, dashboardPathFor } from '../../hooks/useCurrentUser'
import { useRegion } from '../../region/RegionContext'
import RegionSwitcher from './RegionSwitcher'

import logoImg from '../../assets/Glossy-Chrome Blue-Winged- Emblem.png'

const MEGA_ICONS = {
  CircleDot,
  Truck,
  Zap,
  KeyRound,
  Fuel,
  Wrench,
  Gauge,
  ShieldAlert,
}

// Reads the user saved at login/signup
function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('user'))
  } catch {
    return null
  }
}

// Google photo if available, otherwise initials
function UserAvatar({ user }) {
  const fullName = user?.full_name || ''
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="nav-shell__user-avatar-wrap">
      {user?.avatar_url ? (
        <img
          src={user.avatar_url}
          alt={fullName}
          className="nav-shell__user-avatar"
          referrerPolicy="no-referrer"
        />
      ) : (
        <div className="nav-shell__user-avatar nav-shell__user-initials">
          {initials || '?'}
        </div>
      )}
      <span className="nav-shell__user-online" />
    </div>
  )
}

export default function Navbar() {
  const { t, link } = useRegion()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [servicesDropdownOpen, setServicesDropdownOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()
  const dropdownTimeoutRef = useRef(null)

  // Re-check login on every page change (e.g. after login or sign out)
  const isLoggedIn = Boolean(getToken())
  const user = readStoredUser()
  const myDashboard = dashboardPathFor(user?.role)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close menus when the page changes (done during render, as React recommends)
  const currentPath = location.pathname + location.hash
  const [lastPath, setLastPath] = useState(currentPath)
  if (currentPath !== lastPath) {
    setLastPath(currentPath)
    setServicesDropdownOpen(false)
    setMobileMenuOpen(false)
  }

  const handleMouseEnter = () => {
    if (dropdownTimeoutRef.current) {
      clearTimeout(dropdownTimeoutRef.current)
    }
    setServicesDropdownOpen(true)
  }

  const handleMouseLeave = () => {
    dropdownTimeoutRef.current = setTimeout(() => {
      setServicesDropdownOpen(false)
    }, 220)
  }

  const firstName = (user?.full_name || '').split(' ')[0] || t.nav.userProfile

  // Highlight the link of the page we're actually on
  const isLinkActive = (href) => {
    return href === '/' ? location.pathname === '/' : location.pathname.startsWith(href)
  }

  const navLinks = t.nav.links
  const megaServices = t.nav.megaServices

  return (
    <header className={`nav-shell${scrolled ? ' nav-shell--scrolled' : ''}`}>
      <div className="nav-shell__inner container wm-content-container">

        {/* ── Brand Logo Lockup ── */}
        <Link to={link('/')} className="nav-shell__brand" aria-label="Wingman Roadside Assistance">
          <div className="nav-shell__brand-mark">
            <img src={logoImg} alt="Wingman Logo" className="nav-shell__brand-img" />
          </div>
          <div className="nav-shell__brand-text">
            <span className="nav-shell__brand-name">
              <span className="nav-shell__brand-wing">WING</span>
              <span className="nav-shell__brand-man">MAN</span>
            </span>
            <span className="nav-shell__brand-tag">{t.nav.brandTag}</span>
          </div>
        </Link>

        {/* ── Desktop links ── */}
        <nav className="nav-shell__links" aria-label="Main Navigation">
          {navLinks.map((navItem) => {
            const resolvedHref = link(navItem.href)

            // Services mega menu dropdown
            if (navItem.hasDropdown) {
              return (
                <div
                  key={navItem.label}
                  className={`nav-shell__item-dropdown-wrapper${servicesDropdownOpen ? ' is-open' : ''}`}
                  onMouseEnter={handleMouseEnter}
                  onMouseLeave={handleMouseLeave}
                >
                  <Link
                    to={resolvedHref}
                    className="nav-shell__link nav-shell__link--dropdown"
                    onClick={() => setServicesDropdownOpen(false)}
                  >
                    <span>{navItem.label}</span>
                    <ChevronDown
                      size={14}
                      className={`nav-shell__link-chevron${servicesDropdownOpen ? ' nav-shell__link-chevron--open' : ''}`}
                    />
                  </Link>

                  <div
                    className={`nav-mega-menu${servicesDropdownOpen ? ' nav-mega-menu--visible' : ''}`}
                    role="region"
                    aria-label="Services Menu"
                  >
                    <div className="nav-mega-menu__container">
                      <Link
                        to={link('/services')}
                        className="nav-mega-left"
                        onClick={() => setServicesDropdownOpen(false)}
                      >
                        <div className="nav-mega-left__glow" />
                        <div className="nav-mega-left__top">
                          <h3 className="nav-mega-left__title" style={{ whiteSpace: 'pre-line' }}>
                            {t.nav.megaDiscoverTitle}
                          </h3>
                          <div className="nav-mega-left__arrow-btn" aria-hidden="true">
                            <ArrowUpRight size={17} />
                          </div>
                        </div>

                        <div className="nav-mega-left__schematic">
                          <svg
                            className="nav-mega-left__circuit"
                            viewBox="0 0 240 200"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              d="M 20 60 H 80 C 110 60 110 110 140 110 H 220"
                              stroke="rgba(255, 255, 255, 0.28)"
                              strokeWidth="2"
                              fill="none"
                            />
                            <path
                              d="M 60 180 V 130 C 60 110 90 110 110 110 H 180"
                              stroke="rgba(255, 255, 255, 0.28)"
                              strokeWidth="2"
                              fill="none"
                            />
                            <path
                              d="M 170 190 V 160 C 170 135 150 135 130 135 H 10"
                              stroke="rgba(255, 255, 255, 0.15)"
                              strokeWidth="1.5"
                              fill="none"
                            />
                          </svg>

                          <div className="nav-mega-node nav-mega-node--radar">
                            <div className="nav-mega-node__radar-rings">
                              <span />
                              <span />
                              <span />
                            </div>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9" />
                              <path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5" />
                              <circle cx="12" cy="12" r="2" />
                              <path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5" />
                              <path d="M19.1 4.9C23 8.8 23 15.2 19.1 19.1" />
                            </svg>
                          </div>

                          <div className="nav-mega-node nav-mega-node--car">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
                              <circle cx="7" cy="17" r="2" />
                              <path d="M9 17h6" />
                              <circle cx="17" cy="17" r="2" />
                            </svg>
                          </div>
                        </div>
                      </Link>

                      <div className="nav-mega-right">
                        <div className="nav-mega-right__label">{t.nav.megaRightLabel}</div>
                        <div className="nav-mega-right__list">
                          {megaServices.map((srv) => {
                            const IconComponent = MEGA_ICONS[srv.iconName] || CircleDot
                            return (
                              <Link
                                key={srv.id}
                                to={link(srv.href)}
                                className="nav-mega-item"
                                onClick={() => setServicesDropdownOpen(false)}
                              >
                                <div className="nav-mega-item__icon-wrap">
                                  <IconComponent size={20} className="nav-mega-item__icon" />
                                </div>
                                <div className="nav-mega-item__body">
                                  <span className="nav-mega-item__title">{srv.title}</span>
                                  <span className="nav-mega-item__subtitle">{srv.subtitle}</span>
                                </div>
                              </Link>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
            }

            return (
              <Link
                key={navItem.label}
                to={resolvedHref}
                className="nav-shell__link"
              >
                {navItem.label}
              </Link>
            )
          })}
        </nav>

        {/* ── Right CTAs & Region Switcher ── */}
        <div className="nav-shell__actions">
          <RegionSwitcher />
          {isLoggedIn ? (
            <>
              <Link to={link('/get-help')} className="nav-shell__cta-btn">
                <span className="nav-shell__cta-dot" />
                <span>{t.nav.getHelp}</span>
              </Link>
              <Link to={link(myDashboard)} className="nav-shell__user-pill" title={t.nav.userDashboard}>
                <UserAvatar user={user} />
                <span className="nav-shell__user-label">{firstName}</span>
                <div className="nav-shell__user-notif-wrap" title={t.nav.unreadNotifications}>
                  <Bell size={15} className="nav-shell__user-bell" />
                  <span className="nav-shell__user-badge">2</span>
                </div>
              </Link>
            </>
          ) : (
            <>
              <Link to={link('/login')} className="nav-shell__login-btn">
                {t.nav.logIn}
              </Link>
              <Link to={link('/get-help')} className="nav-shell__cta-btn">
                <span className="nav-shell__cta-dot" />
                <span>{t.nav.getHelp}</span>
              </Link>
            </>
          )}
        </div>

        {/* ── Mobile toggle ── */}
        <button
          type="button"
          className="nav-shell__toggle"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle navigation"
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* ── Mobile drawer ── */}
      {mobileMenuOpen && (
        <div className="nav-shell__drawer">
          <div className="nav-shell__drawer-region">
            <RegionSwitcher />
          </div>
          {navLinks.map((navItem) => (
            <Link
              key={navItem.label}
              to={link(navItem.href)}
              className="nav-shell__drawer-link"
              onClick={() => setMobileMenuOpen(false)}
            >
              {navItem.label}
            </Link>
          ))}
          <div className="nav-shell__drawer-actions">
            {isLoggedIn ? (
              <Link
                to={link(myDashboard)}
                className="nav-shell__drawer-user-pill"
                onClick={() => setMobileMenuOpen(false)}
              >
                <UserAvatar user={user} />
                <span className="nav-shell__user-label">{firstName}</span>
                <div className="nav-shell__user-notif-wrap">
                  <Bell size={15} className="nav-shell__user-bell" />
                  <span className="nav-shell__user-badge">2</span>
                </div>
              </Link>
            ) : (
              <>
                <Link
                  to={link('/login')}
                  className="nav-shell__drawer-signin"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {t.nav.logIn}
                </Link>
                <Link
                  to={link('/get-help')}
                  className="nav-shell__drawer-cta"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {t.nav.getHelpNow}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
