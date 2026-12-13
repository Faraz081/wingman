import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  CircleDot,
  Truck,
  Zap,
  KeyRound,
  Fuel,
  Gauge,
  ShieldAlert,
  Wrench,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Star,
  Activity,
  Layers,
  Sparkles,
  PhoneCall,
  Clock,
  ShieldCheck,
  Radio
} from 'lucide-react';
import { useRegion } from '../region/RegionContext';
import './Services.css';

export default function Services() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, link } = useRegion();
  const [currentHeroImage, setCurrentHeroImage] = useState(0);
  const [activeCategory, setActiveCategory] = useState('all');
  const [hoveredCard, setHoveredCard] = useState(null);

  const sp = t.servicesPage;
  const heroCarouselImages = sp.hero.carouselImages;

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentHeroImage((prev) => (prev + 1) % heroCarouselImages.length);
    }, 2800);
    return () => clearInterval(interval);
  }, [heroCarouselImages.length]);

  // Open at the top, or scroll to a specific service when the URL has #service-id
  // (e.g. picked from the navbar Services dropdown). Re-runs on every navigation,
  // so choosing another service while already on this page also scrolls.
  useEffect(() => {
    const targetId = decodeURIComponent(location.hash.replace('#', ''));
    if (!targetId) {
      window.scrollTo(0, 0);
      return;
    }

    // Wait a moment so the page has rendered and the global scroll-to-top has run
    const timer = setTimeout(() => {
      const target = document.getElementById(targetId);
      if (!target) return;
      const navOffset = -120; // keep the card clear of the fixed floating navbar
      if (window.lenis) {
        window.lenis.scrollTo(target, { offset: navOffset, duration: 1.2 });
      } else {
        const top = target.getBoundingClientRect().top + window.scrollY + navOffset;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [location.key, location.hash]);

  // Scroll reveal animation matching Home page for cards and content
  useEffect(() => {
    const cardSelectors = [
      '.services-telemetry-header',
      '.services-telemetry-card',
      '.services-sidebar-content-box',
      '.honk-feature-card'
    ].join(', ');

    const cards = document.querySelectorAll(cardSelectors);

    cards.forEach((card) => {
      card.classList.add('scroll-reveal-card');
      // Assign subtle stagger delay index based on sibling position
      const siblingIndex = card.parentElement ? Array.from(card.parentElement.children).indexOf(card) : 0;
      card.style.setProperty('--card-reveal-delay', `${Math.min(siblingIndex * 0.08, 0.4)}s`);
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
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    cards.forEach((card) => {
      const rect = card.getBoundingClientRect();
      // If already in top viewport, reveal immediately
      if (rect.top < window.innerHeight * 0.9 && rect.bottom > 0) {
        card.classList.add('is-card-revealed');
      } else {
        observer.observe(card);
      }
    });

    return () => observer.disconnect();
  }, [activeCategory]);

  const ICON_MAP = {
    'flat-tire': CircleDot,
    'towing': Truck,
    'dead-battery': Zap,
    'locked-out': KeyRound,
    'out-of-gas': Fuel,
    'engine-trouble': Gauge,
    'accident-help': ShieldAlert,
    'more-services': Wrench,
  };

  const servicesList = sp.showcase.services.map((service) => ({
    ...service,
    icon: ICON_MAP[service.id] || Wrench,
  }));

  const filteredServices = activeCategory === 'all'
    ? servicesList
    : servicesList.filter((s) => s.category === activeCategory);

  return (
    <div className="services-page hiw-modern-wrapper">
      {/* ====================================================================
          1. DARK HERO SECTION WITH 3D CAROUSEL (AS IN SCREENSHOT TOP)
          ==================================================================== */}
      <section className="section services-hero">
        <div className="services-hero__bg" aria-hidden="true">
          <div className="services-hero__bg-radial" />
          <div className="services-hero__grid-mesh" />
        </div>

        <div className="container services-hero-container">
          <div className="services-hero-content">
            <h1 className="services-headline">
              {sp.hero.headlineLine1}
              <br />
              {sp.hero.headlineLine2}
            </h1>
            <p className="section-lead services-subheadline">
              {sp.hero.subheadline}
            </p>
            <div className="services-hero-actions">
              <button className="wm-btn-large btn-primary-horiz" onClick={() => navigate(link('/get-help'))}>
                {sp.hero.ctaBtn}
              </button>
            </div>
          </div>

          {/* 3D Multi-Slide Carousel */}
          <div className="services-hero-image-wrapper">
            <div className="services-hero-3d-container">
              {heroCarouselImages.map((src, idx) => {
                const offset = (idx - currentHeroImage + heroCarouselImages.length) % heroCarouselImages.length;
                let classes = 'services-3d-slide';
                if (offset === 0) classes += ' active';
                else if (offset === 1) classes += ' next';
                else if (offset === heroCarouselImages.length - 1) classes += ' prev';
                else classes += ' hidden';

                return (
                  <div key={idx} className={classes}>
                    <img
                      src={src}
                      alt="Elite Roadside Assistance"
                      className="services-hero-img"
                      loading="eager"
                      decoding="async"
                      fetchPriority={idx === 0 ? 'high' : 'auto'}
                    />
                    <div className="hero-img-glow"></div>
                  </div>
                );
              })}
            </div>

            {/* Navigation Dots */}
            <div className="services-carousel-dots">
              {heroCarouselImages.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Go to slide ${idx + 1}`}
                  onClick={() => setCurrentHeroImage(idx)}
                  className={`services-carousel-dot ${idx === currentHeroImage ? 'active' : ''}`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          2. DARK TELEMETRY DISPATCH CONSOLE BANNER (MATCHING SCREENSHOT PART 2)
          "We've got roadside assistance covered."
          ==================================================================== */}
      <section className="section services-telemetry-banner">
        <div className="services-telemetry__bg" aria-hidden="true">
          <div className="services-telemetry__bg-radial" />
          <div className="services-telemetry__grid-mesh" />
        </div>
        <div className="container services-telemetry-container">
          <div className="services-telemetry-header">
            <h2 className="section-title services-telemetry-title">
              {sp.telemetry.titleLine1}<br />
              {sp.telemetry.titleLine2}
            </h2>
            <p className="section-lead services-telemetry-subtitle">
              {sp.telemetry.subtitle}
            </p>
          </div>

          <div className="card services-telemetry-card">
            <div className="services-telemetry-card-inner">
              <div className="services-telemetry-left">
                <div className="chip telemetry-chip-pulse">
                  <span className="telemetry-live-dot" />
                  <span>{sp.telemetry.chip}</span>
                </div>
                <h3 className="card-title telemetry-headline">
                  {sp.telemetry.headline}
                </h3>
                <p className="card-desc telemetry-body">
                  {sp.telemetry.body}
                </p>
                <div className="telemetry-stats-row">
                  <div className="telemetry-stat">
                    <span className="telemetry-stat-num">{sp.telemetry.stat1Num}</span>
                    <span className="text-supporting telemetry-stat-label">{sp.telemetry.stat1Label}</span>
                  </div>
                  <div className="telemetry-stat">
                    <span className="telemetry-stat-num">{sp.telemetry.stat2Num}</span>
                    <span className="text-supporting telemetry-stat-label">{sp.telemetry.stat2Label}</span>
                  </div>
                </div>
              </div>

              <div className="services-telemetry-right">
                <div className="telemetry-map-display">
                  <div className="telemetry-radar-grid" />
                  <div className="telemetry-radar-sweep" />
                  <div className="telemetry-blip blip-1" />
                  <div className="telemetry-blip blip-2" />
                  <div className="telemetry-blip blip-3" />
                  <div className="telemetry-overlay-box">
                    <div className="telemetry-overlay-head">
                      <Radio size={14} className="telemetry-overlay-icon" />
                      <span>{sp.telemetry.overlayHead}</span>
                    </div>
                    <div className="telemetry-overlay-val">{sp.telemetry.overlayVal}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          3. CLEAN LIGHT WHITE SECTION (MATCHING SCREENSHOT PART 3)
          "Manage every event efficiently."
          Left sticky categories + Right stacked black rectangular feature cards
          ==================================================================== */}
      <section className="section services-showcase-section" id="all-services">
        <div className="container services-showcase-container">

          {/* Left Column: Sticky Title & Category Tabs */}
          <aside className="services-showcase-sidebar">
            <div className="services-sidebar-sticky">
              <div className="services-sidebar-content-box">
                <h2 className="section-title services-showcase-title">
                  {sp.showcase.title}
                </h2>
                <p className="section-lead services-showcase-subtitle">
                  {sp.showcase.subtitle}
                </p>
              </div>
            </div>
          </aside>

          {/* Right Column: Stacked Horizontal Feature Cards (Matches screenshot) */}
          <main className="services-showcase-content">
            <div className="services-cards-stack">
              {filteredServices.map((service, idx) => {
                const Icon = service.icon;
                const isHovered = hoveredCard === service.id;
                const stepNum = `0${idx + 1}`;

                return (
                  <article
                    key={service.id}
                    id={service.id}
                    className={`card honk-feature-card ${isHovered ? 'honk-feature-card--hovered' : ''}`}
                    onMouseEnter={() => setHoveredCard(service.id)}
                    onMouseLeave={() => setHoveredCard(null)}
                  >
                    {/* Left half: Info & Action */}
                    <div className="honk-feature-card__info">
                      <div className="honk-feature-card__meta">
                        <Icon size={13} className="honk-feature-card__meta-icon" />
                        <span className="section-label honk-feature-card__tag">{service.tag}</span>
                      </div>

                      <h3 className="card-title honk-feature-card__title">
                        {service.title}
                      </h3>

                      <p className="card-desc honk-feature-card__desc">
                        {service.description}
                      </p>

                      <div className="honk-feature-card__action">
                        <button
                          type="button"
                          className="wm-btn-medium text-button honk-feature-card__btn"
                          onClick={() => navigate(link(`/get-help?service=${encodeURIComponent(service.title)}`))}
                        >
                          <span>{sp.showcase.requestBtnPrefix} {service.title}</span>
                          <ArrowRight size={14} className="honk-feature-card__btn-arrow" />
                        </button>
                      </div>
                    </div>

                    {/* Right half: Visual canvas with photo & telemetry chip */}
                    <div className="honk-feature-card__visual">
                      <div className="honk-feature-card__media-box">
                        <img
                          src={service.image}
                          alt={service.title}
                          className="honk-feature-card__img"
                          loading="lazy"
                        />

                        <div className="chip honk-feature-card__chip">
                          <Icon size={12} className="honk-feature-card__chip-icon" />
                          <span className="honk-feature-card__chip-val">{service.metric}</span>
                          <span className="text-supporting honk-feature-card__chip-lbl">{service.metricLabel}</span>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </main>
        </div>
      </section>
    </div>
  );
}

