import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  ShieldCheck,
  Shield,
  Scale,
  Heart,
  Smartphone,
  Bell,
  MapPin,
  CreditCard,
} from 'lucide-react';
import { useRegion } from '../region/RegionContext';
import './Services.css'; // Reuse exact Services & Mechanic hero styles
import './HowItWorks.css'; // Reuse How It Works 4-step section styles
import './About.css';

export default function About() {
  const { t, link } = useRegion();
  const navigate = useNavigate();
  const [activePillar, setActivePillar] = useState(0);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [isStepsPaused, setIsStepsPaused] = useState(false);

  const ap = t.aboutPage;
  const heroImg = ap.hero.heroImage || '/images/about/about-team-hero.jpg';
  const showcaseImg = ap.ethos?.showcaseImage || '/images/about/about-mission-showcase.jpg';
  const aboutPillars = ap.metrics?.items || [];

  const STEP_MAIN_ICONS = [Smartphone, Bell, MapPin, CreditCard];
  const howItWorksSteps = (t.howItWorksPage?.customersSection?.segments || []).map((segment, idx) => ({
    ...segment,
    mainIcon: STEP_MAIN_ICONS[idx] || Smartphone,
  }));
  const activeStepData = howItWorksSteps[activeStepIdx] || howItWorksSteps[0];

  const VALUE_ICONS = {
    'shield': Shield,
    'shield-check': ShieldCheck,
    'scale': Scale,
    'heart': Heart,
  };

  const coreValues = (ap.values?.pillars || []).map((val) => ({
    ...val,
    icon: VALUE_ICONS[val.icon] || Shield,
  }));

  useEffect(() => {
    window.scrollTo(0, 0);

    const revealSelectors = [
      '.about-ref-ethos__media',
      '.about-ref-metric-item',
      '.values-pillars-track',
      '.about-ref-cta-inner',
    ].join(', ');

    const elements = document.querySelectorAll(revealSelectors);
    elements.forEach((el) => {
      el.classList.add('scroll-reveal-card');
      const siblingIndex = el.parentElement
        ? Array.from(el.parentElement.children).indexOf(el)
        : 0;
      el.style.setProperty('--card-reveal-delay', `${Math.min(siblingIndex * 0.08, 0.36)}s`);
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-card-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -30px 0px',
      }
    );

    elements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.9 && rect.bottom > 0) {
        el.classList.add('is-card-revealed');
      } else {
        observer.observe(el);
      }
    });

    return () => observer.disconnect();
  }, []);

  // Auto-advance the 4 How It Works steps unless hovered
  useEffect(() => {
    if (isStepsPaused || howItWorksSteps.length === 0) return;
    const stepTimer = setInterval(() => {
      setActiveStepIdx((prev) => (prev + 1) % howItWorksSteps.length);
    }, 5000);
    return () => clearInterval(stepTimer);
  }, [isStepsPaused, howItWorksSteps.length]);

  return (
    <div className="about-ref-page">
      {/* ====================================================================
          1. DARK HERO SECTION (Matching For Mechanic Page Hero & Image Style)
          ==================================================================== */}
      <section className="section services-hero">
        <div className="services-hero__bg" aria-hidden="true">
          <div className="services-hero__bg-radial" />
          <div className="services-hero__grid-mesh" />
        </div>

        <div className="container services-hero-container">
          <div className="services-hero-content">

            <h1 className="services-headline">
              {ap.hero.headlineLine1 || 'Your Trusted'} <br />
              {ap.hero.headlineLine3 || 'Wingman'}
            </h1>
            <p className="section-lead services-subheadline">
              {ap.hero.subheadline}
            </p>
          </div>

          <div className="services-hero-image-wrapper">
            <div className="services-hero-3d-container">
              <div className="services-3d-slide active">
                <img
                  src={heroImg}
                  alt={ap.hero.headline}
                  className="services-hero-img"
                  loading="eager"
                  decoding="async"
                  fetchPriority="high"
                />
                <div className="hero-img-glow"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          2. WIDE CINEMATIC SHOWCASE IMAGE
          ==================================================================== */}
      <section className="about-ref-ethos">
        <div className="about-ref-container">
          {(ap.ethos?.heading || ap.ethos?.description) && (
            <div className="about-ref-ethos__intro">
              {ap.ethos?.heading && (
                <h2 className="about-ref-ethos__heading">{ap.ethos.heading}</h2>
              )}
              {ap.ethos?.description && (
                <p className="about-ref-ethos__desc">{ap.ethos.description}</p>
              )}
            </div>
          )}

          <div className="about-ref-ethos__media">
            <img
              src={showcaseImg}
              alt={ap.ethos?.showcaseAlt || 'Wingman roadside assistance in action'}
              className="about-ref-ethos__img"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {/* ====================================================================
          3. DARK SLATE 4-COLUMN ABOUT WINGMAN OVERVIEW
          ==================================================================== */}
      <section className="about-ref-metrics">
        <div className="about-ref-container">
          <h2 className="about-ref-metrics__heading">
            {ap.metrics?.title || 'About Wingman'}
          </h2>

          <div className="about-ref-metrics__grid">
            {aboutPillars.map((item, idx) => (
              <div key={item.num || idx} className="about-ref-metric-item">
                <div className="about-ref-metric-item__label">{item.label}</div>
                <div className="about-ref-metric-item__val">{item.title}</div>
                <p className="about-ref-metric-item__desc">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          4. HOW IT WORKS (4-STEP INTERACTIVE SECTION)
          ==================================================================== */}
      {howItWorksSteps.length > 0 && (
        <section className="hiw-simple-steps-section">
          <div
            className="hiw-simple-steps-card"
            onMouseEnter={() => setIsStepsPaused(true)}
            onMouseLeave={() => setIsStepsPaused(false)}
          >
            <div className="hiw-simple-steps__header">
              <h2 className="hiw-simple-steps__title">How it works</h2>
              <p className="hiw-simple-steps__subtitle">
                {t.workflow?.subtitle || 'No confusion or delays. Just fast and reliable roadside rescue.'}
              </p>
            </div>

            <div className="hiw-simple-steps__grid">
              <div className="hiw-simple-steps__visual-col">
                <div className="hiw-simple-steps__photo-frame">
                  <img
                    key={activeStepData.image}
                    src={activeStepData.image}
                    alt={activeStepData.navLabel}
                    className="hiw-simple-steps__photo"
                  />
                </div>
              </div>

              <div className="hiw-simple-steps__list-col" role="tablist" aria-label="How Wingman works steps">
                {howItWorksSteps.map((segment, idx) => {
                  const isActive = idx === activeStepIdx;
                  const StepIcon = segment.mainIcon;

                  return (
                    <div
                      key={segment.id}
                      role="tab"
                      tabIndex={0}
                      aria-selected={isActive}
                      className={`hiw-simple-step-item ${isActive ? 'is-active' : ''}`}
                      onClick={() => setActiveStepIdx(idx)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveStepIdx(idx);
                        }
                      }}
                    >
                      <div className="hiw-simple-step-item__rail">
                        <span className="hiw-simple-step-item__rail-fill" />
                      </div>

                      <div className="hiw-simple-step-item__icon-box">
                        <StepIcon size={22} strokeWidth={2.1} />
                      </div>

                      <div className="hiw-simple-step-item__content">
                        <h3 className="hiw-simple-step-item__title">{segment.navLabel}</h3>
                        <p className="hiw-simple-step-item__desc">{segment.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ====================================================================
          5. OUR VALUES (INTERACTIVE EXPANDING PILLARS DECK)
          ==================================================================== */}
      <section className="about-ref-values-section">
        <div className="about-ref-container">
          <div className="about-ref-values-header">

            <h2 className="about-ref-values-title">{ap.values.title}</h2>
            <p className="about-ref-values-subtitle">{ap.values.subtitle}</p>
          </div>

          <div className="values-pillars-track" role="tablist" aria-label="Our Core Values">
            {coreValues.map((val, idx) => {
              const isActive = activePillar === idx;
              const Icon = val.icon;

              return (
                <div
                  key={val.num}
                  role="tab"
                  aria-selected={isActive}
                  tabIndex={0}
                  className={`values-pillar ${isActive ? 'values-pillar--active' : ''}`}
                  style={{ '--pillar-accent': val.accent }}
                  onMouseEnter={() => setActivePillar(idx)}
                  onClick={() => setActivePillar(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActivePillar(idx);
                    }
                  }}
                >
                  <div className="pillar-ambient-glow" aria-hidden="true" />
                  <div className="pillar-watermark-icon" aria-hidden="true">
                    <Icon size={220} strokeWidth={1} />
                  </div>

                  {/* Collapsed View */}
                  <div className="pillar-collapsed-view" aria-hidden={isActive}>
                    <div className="pillar-collapsed-top">
                      <div className="pillar-collapsed-icon-wrap">
                        <Icon size={18} strokeWidth={2.4} />
                      </div>
                    </div>

                    <div className="pillar-collapsed-label">
                      <span>{val.shortTitle}</span>
                    </div>

                    <div className="pillar-collapsed-indicator">
                      <span className="pillar-collapsed-indicator-dot" />
                    </div>
                  </div>

                  {/* Expanded View */}
                  <div className="pillar-expanded-view" aria-hidden={!isActive}>
                    <div className="pillar-expanded-header">
                      <div className="pillar-expanded-badge-row">
                        <span className="pillar-expanded-tag">{val.tag}</span>
                      </div>
                      <div className="pillar-expanded-icon-box">
                        <Icon size={24} strokeWidth={2.2} />
                      </div>
                    </div>

                    <div className="pillar-expanded-main">
                      <h3 className="pillar-expanded-title">{val.title}</h3>
                      <p className="pillar-expanded-desc">{val.desc}</p>

                      <div className="pillar-quote-box">
                        <span className="pillar-quote-bar" />
                        <p className="pillar-quote-text">&ldquo;{val.quote}&rdquo;</p>
                      </div>
                    </div>

                    <div className="pillar-expanded-footer">
                      <div className="pillar-metric-group">
                        <span className="pillar-metric-stat">{val.metric}</span>
                        <span className="pillar-metric-tagline">{val.metricLabel}</span>
                      </div>

                      <div className="pillar-active-status">
                        <span className="pillar-live-pulse" />
                        <span>{ap.values.verifiedStandardLabel}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ====================================================================
          7. CLEAN CLOSING CTA SECTION WITH CURVED ACCENT LINES
          ==================================================================== */}
      <section className="about-ref-cta-section">
        {/* Subtle curved geometric accent lines matching reference layout */}
        <svg
          className="about-ref-cta-curves about-ref-cta-curves--left"
          viewBox="0 0 260 320"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="wmAboutCurveL" x1="0" y1="0" x2="0" y2="320" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0284c7" stopOpacity="0.55" />
              <stop offset="60%" stopColor="#38bdf8" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#818cf8" stopOpacity="0.15" />
            </linearGradient>
          </defs>
          <path
            d="M 160 0 V 140 C 160 195 120 220 65 220 H 0"
            stroke="url(#wmAboutCurveL)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M 225 180 V 320"
            stroke="url(#wmAboutCurveL)"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.65"
          />
        </svg>

        <svg
          className="about-ref-cta-curves about-ref-cta-curves--right"
          viewBox="0 0 260 320"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="wmAboutCurveR" x1="0" y1="0" x2="260" y2="320" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.55" />
              <stop offset="60%" stopColor="#818cf8" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0.15" />
            </linearGradient>
          </defs>
          <path
            d="M 260 110 H 190 C 130 110 95 150 95 215 V 320"
            stroke="url(#wmAboutCurveR)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>

        <div className="about-ref-container">
          <div className="about-ref-cta-inner">
            <h2 className="about-ref-cta__title">
              <span>{ap.cta?.titleLead || "Let's Get"}</span>{' '}
              <span className="about-ref-cta__title-accent">
                {ap.cta?.titleAccent || 'Started!'}
              </span>
            </h2>

            <button
              type="button"
              className="about-ref-cta__btn"
              onClick={() => navigate(link('/get-help'))}
            >
              {ap.cta?.primaryBtn || 'Get Help Now'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
