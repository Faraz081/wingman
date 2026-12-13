import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  CreditCard,
  Receipt,
  Wallet,
  IdCard,
  ShieldCheck,
  Car,
  FileCheck,
  Info,
  Check,
  Sparkles
} from 'lucide-react';
import { useRegion } from '../region/RegionContext';
import './Services.css'; // Reuse premium hero styles
import './Mechanic.css'; // Specific mechanic theme & light section styling
import MechanicBanner from '../components/Home/MechanicBanner';
import AppDownload from '../components/Home/AppDownload';

export default function Mechanic() {
  const { t, link } = useRegion();

  const mp = t.mechanicPage;
  const heroImage = mp.hero.heroImage || '/images/mechanic-hero-hd.jpg';

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Scroll reveal animation matching Services & Home page
  useEffect(() => {
    const cardSelectors = [
      '.earnings-card',
      '.req-card',
      '.mb-light-feature-card',
      '.mb-light-stage-wrapper',
      '.apd-dark-inner'
    ].join(', ');

    const cards = document.querySelectorAll(cardSelectors);

    cards.forEach((card) => {
      card.classList.add('scroll-reveal-card');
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
      if (rect.top < window.innerHeight * 0.9 && rect.bottom > 0) {
        card.classList.add('is-card-revealed');
      } else {
        observer.observe(card);
      }
    });

    return () => observer.disconnect();
  }, []);

  const earningsSteps = mp.earnings.steps;

  const REQ_ICON_MAP = {
    'id-card': IdCard,
    'shield-check': ShieldCheck,
    'car': Car,
    'file-check': FileCheck,
  };

  const requirements = mp.requirements.items.map((r) => ({
    ...r,
    icon: REQ_ICON_MAP[r.icon] || IdCard,
  }));

  return (
    <div className="mechanic-page">
      {/* ====================================================================
          1. DARK HERO SECTION WITH 3D CAROUSEL (Identical to Services theme)
          ==================================================================== */}
      <section className="section services-hero mechanic-page-hero">
        <div className="services-hero__bg" aria-hidden="true">
          <div className="services-hero__bg-radial" />
          <div className="services-hero__grid-mesh" />
        </div>

        <div className="container services-hero-container">
          <div className="services-hero-content">
            <h1 className="services-headline mechanic-hero-headline">
              {mp.hero.headlineLine1} <br /> {mp.hero.headlineLine2}
            </h1>
            <p className="section-lead services-subheadline">
              {mp.hero.subheadline}
            </p>
            <div className="services-hero-actions">
              <button
                type="button"
                className="wm-btn-large btn-primary-horiz"
                onClick={() => {
                  const el = document.getElementById('download');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                <span>{mp.hero.ctaBtn}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>

          <div className="services-hero-image-wrapper">
            <div className="services-hero-3d-container">
              <div className="services-3d-slide active">
                <img
                  src={heroImage}
                  alt={`${mp.hero.headlineLine1} ${mp.hero.headlineLine2}`}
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
          2. HOW PROVIDER EARNINGS WORK (Light Luxury Section)
          ==================================================================== */}
      <section className="section mechanic-earnings-section">
        <div className="container mechanic-container">
          <div className="heading-block mechanic-section-header">

            <h2 className="section-title mechanic-section-title">
              {mp.earnings.title}
            </h2>
            <p className="section-lead mechanic-section-subtitle">
              {mp.earnings.subtitle}
            </p>
          </div>

          <div className="mechanic-earnings-grid">
            {earningsSteps.map((step, index) => {
              return (
                <div key={index} className="card earnings-card premium-hover">
                  <div
                    className="earnings-card-glow"
                    style={{ background: `radial-gradient(circle at top right, ${step.glow}, transparent 70%)` }}
                  />

                  {/* 16:9 Photographic Image */}
                  <div className="earnings-img-wrapper">
                    <img
                      src={step.img}
                      alt={step.title}
                      className="earnings-step-img"
                      loading="lazy"
                    />
                    <div className="earnings-img-overlay" />
                  </div>

                  <h3 className="card-title earnings-card-title">{step.title}</h3>
                  <p className="card-desc earnings-card-desc">{step.desc}</p>

                  <div className="chip earnings-card-metric">
                    <span
                      style={{
                        width: '6px',
                        height: '6px',
                        borderRadius: '50%',
                        backgroundColor: step.accent,
                        boxShadow: `0 0 8px ${step.accent}`
                      }}
                    />
                    <span>{step.metric}</span>
                  </div>

                  {index < earningsSteps.length - 1 && (
                    <div className="earnings-connector" aria-hidden="true">
                      <div className="earnings-connector-circle">
                        <ArrowRight size={18} />
                      </div>
                    </div>
                  )}

                  <div
                    className="earnings-card-border-fx"
                    style={{ background: `linear-gradient(90deg, transparent, ${step.accent}, transparent)` }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ====================================================================
          3. MECHANIC PARTNER BANNER ("EARN ON YOUR OWN TERMS")
          ==================================================================== */}
      <MechanicBanner />

      {/* ====================================================================
          4. WHAT YOU'LL NEED (Requirements Section)
          ==================================================================== */}
      <section className="section mechanic-requirements-section">
        <div className="container mechanic-container">
          <div className="heading-block mechanic-section-header">

            <h2 className="section-title mechanic-section-title">
              {mp.requirements.title}
            </h2>
            <p className="section-lead mechanic-section-subtitle">
              {mp.requirements.subtitle}
            </p>
          </div>

          <div className="mechanic-req-grid">
            {requirements.map((req, idx) => (
              <div key={idx} className="card req-card premium-hover">
                <div
                  className="req-card-glow"
                  style={{ background: `radial-gradient(circle at top right, ${req.glow}, transparent 70%)` }}
                />

                <div
                  className="req-icon-wrapper"
                  style={{
                    color: req.accent,
                    backgroundColor: `${req.accent}14`,
                    borderColor: `${req.accent}30`
                  }}
                >
                  <req.icon size={28} strokeWidth={2.2} />
                </div>

                <h3 className="card-title req-card-title">{req.title}</h3>
                <p className="card-desc req-card-desc">{req.desc}</p>

                <div
                  className="req-card-border-fx"
                  style={{ background: `linear-gradient(90deg, transparent, ${req.accent}, transparent)` }}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          5. GET WINGMAN ON YOUR PHONE (Same AppDownload Component as Home Page)
          ==================================================================== */}
      <AppDownload />
    </div>
  );
}
