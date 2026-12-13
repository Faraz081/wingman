import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileEdit, Bell, Scale, UserCheck, MapPin, CreditCard,
  ShieldCheck, Fingerprint, Award, HeadphonesIcon, FileBadge, ArrowRight,
  ArrowUpRight, ChevronLeft, ChevronRight, CheckCircle2, Sparkles, Shield,
  Smartphone, Wrench, Clock, Zap, Search, Eye, RefreshCw, Check
} from 'lucide-react';
import { useRegion } from '../region/RegionContext';
import './HowItWorks.css';
import './Services.css'; // Import Services CSS to reuse the hero styles
import '../components/Home/SafetySection.css'; // Premium card styles

export default function HowItWorks() {
  const navigate = useNavigate();
  const { t, link } = useRegion();
  const [currentHeroImage, setCurrentHeroImage] = useState(0);

  const hiw = t.howItWorksPage;
  const heroCarouselImages = hiw.hero.carouselImages;

  const ICON_MAP = {
    smartphone: Smartphone,
    wrench: Wrench,
    zap: Zap,
    bell: Bell,
    scale: Scale,
    clock: Clock,
    'map-pin': MapPin,
    headphones: HeadphonesIcon,
    'shield-check': ShieldCheck,
    'credit-card': CreditCard,
    'check-circle': CheckCircle2,
    award: Award,
    fingerprint: Fingerprint,
    'file-badge': FileBadge,
  };

  const safetyFeatures = hiw.safetySection.features.map((feat) => ({
    ...feat,
    icon: ICON_MAP[feat.icon] || ShieldCheck,
  }));

  useEffect(() => {
    window.scrollTo(0, 0);

    const interval = setInterval(() => {
      setCurrentHeroImage((prev) => (prev + 1) % heroCarouselImages.length);
    }, 2500);

    // Staggered scroll reveal animation for cards
    const cards = document.querySelectorAll('.hiw-shield-card, .bento-header');
    cards.forEach((card) => {
      card.classList.add('scroll-reveal-card');
      const siblingIndex = card.parentElement ? Array.from(card.parentElement.children).indexOf(card) : 0;
      card.style.setProperty('--card-reveal-delay', `${Math.min(siblingIndex * 0.08, 0.45)}s`);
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

    return () => {
      clearInterval(interval);
      observer.disconnect();
    };
  }, [heroCarouselImages.length]);

  const handleCardMouseMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    card.style.setProperty('--spotlight-x', `${x}px`);
    card.style.setProperty('--spotlight-y', `${y}px`);
  };

  return (
    <div className="hiw-modern-wrapper">
      {/* ── Services-Style Hero ── */}
      <section className="services-hero">
        <div className="services-hero__bg" aria-hidden="true">
          <div className="services-hero__bg-radial" />
          <div className="services-hero__grid-mesh" />
        </div>

        <div className="services-hero-container">
          <div className="services-hero-content">
            <div className="services-badge-pill">{hiw.hero.badge}</div>
            <h1 className="services-headline">
              {hiw.hero.headlineLine1} <br /> {hiw.hero.headlineLine2}
            </h1>
            <p className="services-subheadline">
              {hiw.hero.subheadline}
            </p>
            <div className="services-hero-actions">
              <button className="btn-primary-horiz" onClick={() => navigate(link('/get-help'))}>
                {hiw.hero.ctaBtn}
              </button>
            </div>
          </div>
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
                    <img src={src} alt="How Wingman Works" className="services-hero-img" />
                    <div className="hero-img-glow"></div>
                  </div>
                );
              })}
            </div>

            {/* Carousel Navigation Dots */}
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

      {/* ── Standardized Safety & Verification Section ── */}
      <section className="section hiw-bento-section">
        <div className="container bento-container hiw-safety-container">
          <div className="heading-block bento-header hiw-safety-header">
            <span className="section-label hiw-safety-eyebrow">
              <span className="hiw-safety-eyebrow-dot" />
              {hiw.safetySection.eyebrow}
            </span>
            <h2 className="section-title">{hiw.safetySection.title}</h2>
            <p className="section-lead">{hiw.safetySection.lead}</p>
          </div>

          {/* Bespoke Safety Glass Matrix Grid */}
          <div className="hiw-safety-matrix-grid">
            {safetyFeatures.map((feat, idx) => {
              const Icon = feat.icon;

              return (
                <div
                  key={idx}
                  className="hiw-shield-card"
                  style={{
                    '--shield-accent': feat.accent,
                    '--shield-glow': feat.glow
                  }}
                  onMouseMove={handleCardMouseMove}
                >
                  {/* Subtle interactive spotlight */}
                  <div className="hiw-shield-card__spotlight" />

                  {/* Top Photographic Viewport with integrated badge */}
                  <div className="hiw-shield-card__visual">
                    <img
                      src={feat.image}
                      alt={feat.title}
                      className="hiw-shield-card__img"
                      loading="lazy"
                    />
                    <div className="hiw-shield-card__visual-scrim" />

                    {/* Integrated Pill Badge */}
                    <div className="chip hiw-shield-card__badge-pill">
                      <span
                        className="hiw-shield-card__badge-dot"
                        style={{ backgroundColor: feat.accent, boxShadow: `0 0 8px ${feat.accent}` }}
                      />
                      <span>{feat.badge}</span>
                    </div>

                  </div>

                  {/* Body Content */}
                  <div className="hiw-shield-card__body">
                    <div className="hiw-shield-card__header-row">
                      <div
                        className="hiw-shield-card__icon-box"
                        style={{
                          color: feat.accent,
                          backgroundColor: `${feat.accent}14`,
                          borderColor: `${feat.accent}35`
                        }}
                      >
                        <Icon size={20} strokeWidth={2.3} />
                      </div>
                      <h3 className="card-title hiw-shield-card__title">{feat.title}</h3>
                    </div>

                    <p className="card-desc hiw-shield-card__desc">{feat.desc}</p>

                    <div className="hiw-shield-card__footer">
                      <div className="hiw-shield-card__verified-mark">
                        <CheckCircle2 size={14} className="hiw-shield-card__check-icon" style={{ color: feat.accent }} />
                        <span>Verified Standard</span>
                      </div>
                      <div className="hiw-shield-card__action-arrow">
                        <ArrowUpRight size={16} />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

    </div>
  );
}
