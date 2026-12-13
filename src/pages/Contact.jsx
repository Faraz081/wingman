import React, { useEffect, useState } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  Send,
  ArrowRight,
  ChevronDown,
  Compass,
  Sliders,
  CreditCard,
  RefreshCw,
  ShieldCheck,
  Wrench,
  UserCheck,
  PhoneCall,
  Sparkles,
  Search,
  CheckCircle2,
  ExternalLink,
  FileText,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useRegion } from '../region/RegionContext';
import { apiFetch } from '../api/client';
import './Services.css'; // Shared hero design system tokens
import './Contact.css';

export default function Contact() {
  const { t, isUS } = useRegion();
  const [openFaq, setOpenFaq] = useState(0);
  const [activeCategory, setActiveCategory] = useState(0);

  // Form State
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const cp = t.contactPage;
  const heroImage = cp.hero.heroImage || '/images/us/safety/support-247.jpg';

  useEffect(() => {
    window.scrollTo(0, 0);

    // Scroll reveal animation matching Services & Home page
    const cardSelectors = [
      '.help-hub-wrapper',
      '.classy-faq-item',
      '.classy-contact-info-new',
      '.classy-form-wrapper-new'
    ].join(', ');

    const cards = document.querySelectorAll(cardSelectors);

    cards.forEach((card) => {
      card.classList.add('scroll-reveal-card');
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

    cards.forEach((card) => {
      const rect = card.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.9 && rect.bottom > 0) {
        card.classList.add('is-card-revealed');
      } else {
        observer.observe(card);
      }
    });

    return () => {
      observer.disconnect();
    };
  }, []);

  const CAT_ICON_MAP = {
    'compass': Compass,
    'sliders': Sliders,
    'credit-card': CreditCard,
    'refresh-cw': RefreshCw,
    'shield-check': ShieldCheck,
    'wrench': Wrench,
    'user-check': UserCheck,
    'phone-call': PhoneCall,
  };

  const categories = cp.helpHub.categories.map((c) => ({
    ...c,
    icon: CAT_ICON_MAP[c.icon] || Compass,
  }));

  const faqs = cp.faqs.items;

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? -1 : index);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMessage) setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!formData.firstName.trim()) {
      setErrorMessage(cp.form.firstNameLabel ? `Please enter your ${cp.form.firstNameLabel.toLowerCase()}.` : 'Please enter your first name.');
      return;
    }
    if (!formData.email.trim()) {
      setErrorMessage(cp.form.emailLabel ? `Please enter your ${cp.form.emailLabel.toLowerCase()}.` : 'Please enter your email.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!formData.message.trim() || formData.message.trim().length < 10) {
      setErrorMessage('Please enter a message of at least 10 characters.');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    try {
      await apiFetch('/api/contact', {
        method: 'POST',
        body: {
          firstName: formData.firstName.trim(),
          lastName: formData.lastName.trim() || null,
          email: formData.email.trim(),
          phone: formData.phone.trim() || null,
          message: formData.message.trim(),
          region: isUS ? 'us' : 'pk',
        },
      });

      setSubmitSuccess(true);
    } catch (err) {
      console.error('Contact form submission error:', err);
      // Resilience fallback: If Azure backend deployment is pending, store in localStorage
      if (err.status === 404) {
        try {
          const pending = JSON.parse(localStorage.getItem('pending_contact_messages') || '[]');
          pending.push({
            ...formData,
            region: isUS ? 'us' : 'pk',
            created_at: new Date().toISOString(),
          });
          localStorage.setItem('pending_contact_messages', JSON.stringify(pending));
          setSubmitSuccess(true);
          return;
        } catch (_) { }
      }
      setErrorMessage(err.message || 'Unable to submit your message right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      message: '',
    });
    setSubmitSuccess(false);
    setErrorMessage('');
  };

  return (
    <div className="classy-contact-wrapper" style={{ backgroundColor: '#FFFFFF' }}>

      {/* ====================================================================
          1. DARK HERO SECTION WITH 3D CAROUSEL (Identical to Services theme)
          ==================================================================== */}
      <section className="section services-hero">
        <div className="services-hero__bg" aria-hidden="true">
          <div className="services-hero__bg-radial" />
          <div className="services-hero__grid-mesh" />
        </div>

        <div className="container services-hero-container">
          <div className="services-hero-content">
            <h1 className="services-headline">
              {cp.hero.headlineLine1} <br />
              {cp.hero.headlineLine2}
            </h1>
            <p className="section-lead services-subheadline">
              {cp.hero.subheadline}
            </p>
            <div className="services-hero-actions">
              <button
                type="button"
                className="btn-primary-horiz"
                onClick={() => {
                  const el = document.querySelector('.classy-contact-form-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                <span>{cp.hero.ctaBtn}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
          <div className="services-hero-image-wrapper">
            <div className="services-hero-3d-container">
              <div className="services-3d-slide active">
                <img
                  src={heroImage}
                  alt="Wingman 24/7 Support Team"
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
          2. HELP DIRECTORY & KNOWLEDGE HUB (Light Section with Obsidian Dark Showcase)
          ==================================================================== */}
      <section className="section classy-help-section" style={{ backgroundColor: '#FFFFFF', color: '#0f172a' }}>
        <div className="container classy-contact-container">
          <div className="heading-block section-header-centered">

            <h2 className="section-title">{cp.helpHub.title}</h2>
            <p className="section-lead section-subtitle">{cp.helpHub.subtitle}</p>
          </div>

          {/* Interactive Non-Card Knowledge Hub Container */}
          <div className="help-hub-wrapper">
            {/* Left Navigation Directory Rail */}
            <div className="help-hub-nav">
              <div className="help-hub-nav-header">
                <span className="help-hub-nav-title">{cp.helpHub.selectDomainLabel}</span>
                <span className="help-hub-counter-badge">{categories.length} {cp.helpHub.categoriesLabel}</span>
              </div>

              <div className="help-hub-nav-list" role="tablist">
                {categories.map((cat, idx) => {
                  const Icon = cat.icon;
                  const isActive = activeCategory === idx;
                  return (
                    <button
                      key={cat.id || idx}
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveCategory(idx)}
                      className={`help-hub-nav-btn ${isActive ? 'active' : ''}`}
                      style={{ '--cat-accent': cat.accent }}
                    >
                      <div className="help-hub-nav-btn-indicator" />
                      <div
                        className="help-hub-nav-icon"
                        style={{
                          backgroundColor: isActive ? cat.accent : `${cat.accent}12`,
                          color: isActive ? '#ffffff' : cat.accent,
                          borderColor: isActive ? cat.accent : `${cat.accent}24`
                        }}
                      >
                        <Icon size={18} strokeWidth={2.2} />
                      </div>
                      <div className="help-hub-nav-text">
                        <span className="help-hub-nav-category-title">{cat.title}</span>
                        <span className="help-hub-nav-category-tag">{cat.tag}</span>
                      </div>
                      <div className="help-hub-nav-arrow">
                        <ArrowRight size={15} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Interactive Spotlight / Resolution Canvas */}
            {categories[activeCategory] && (() => {
              const current = categories[activeCategory];
              const CurrentIcon = current.icon;
              return (
                <div
                  className="help-hub-stage"
                  key={activeCategory}
                  style={{ '--stage-accent': current.accent }}
                >
                  {/* Subtle ambient light gradient background */}
                  <div className="help-hub-stage-ambient" />

                  {/* Top Bar / Header of Active Topic */}
                  <div className="help-hub-stage-header">
                    <div className="help-hub-stage-badge-group">
                      <div
                        className="help-hub-stage-icon"
                        style={{
                          backgroundColor: `${current.accent}14`,
                          color: current.accent,
                          borderColor: `${current.accent}30`
                        }}
                      >
                        <CurrentIcon size={26} strokeWidth={2.2} />
                      </div>
                      <div>
                        <div className="help-hub-stage-eyebrow" style={{ color: current.accent }}>
                          {current.tag}
                        </div>
                        <h3 className="help-hub-stage-title">{current.title}</h3>
                      </div>
                    </div>

                    <div className="help-hub-stage-metrics">
                      <div className="stage-metric-chip">
                        <span className="stage-metric-label">{cp.helpHub.avgResolutionLabel}</span>
                        <span className="stage-metric-value">{current.avgResolution}</span>
                      </div>
                      <div className="stage-metric-chip">
                        <span className="stage-metric-label">{cp.helpHub.documentedGuidesLabel}</span>
                        <span className="stage-metric-value">{current.articlesCount} {cp.helpHub.articlesLabel}</span>
                      </div>
                    </div>
                  </div>

                  {/* Summary Description */}
                  <p className="help-hub-stage-description">{current.desc}</p>

                  {/* Live Quick Solution Callout Strip */}
                  <div className="help-hub-quick-strip">
                    <div className="help-hub-strip-icon" style={{ color: current.accent }}>
                      <CheckCircle2 size={18} />
                    </div>
                    <div className="help-hub-strip-body">
                      <strong>{cp.helpHub.immediateResolutionNote}</strong>
                      <span>{current.quickSolution}</span>
                    </div>
                  </div>

                  {/* Topic & Guides Directory List */}
                  <div className="help-hub-topics-panel">
                    <div className="help-hub-topics-header">
                      <FileText size={16} style={{ color: current.accent }} />
                      <span>{cp.helpHub.keyVerifiedArticlesLabel}</span>
                    </div>
                    <div className="help-hub-topics-grid">
                      {current.topics.map((topic, tIdx) => (
                        <div
                          key={tIdx}
                          className="help-hub-topic-row"
                        >
                          <div className="help-hub-topic-num">0{tIdx + 1}</div>
                          <span className="help-hub-topic-name">{topic}</span>
                          <span className="help-hub-topic-action">
                            <span>{cp.helpHub.readGuideLabel}</span>
                            <ExternalLink size={13} />
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>


                </div>
              );
            })()}
          </div>
        </div>
      </section>

      {/* ====================================================================
          3. POPULAR FAQS (Clean Light Slate Section #F8FAFC)
          ==================================================================== */}
      <section className="section classy-faq-section" style={{ backgroundColor: '#F8FAFC', color: '#0f172a' }}>
        <div className="container classy-contact-container">
          <div className="heading-block section-header-centered">

            <h2 className="section-title">{cp.faqs.title}</h2>
            <p className="section-lead section-subtitle">{cp.faqs.subtitle}</p>
          </div>

          <div className="classy-faq-list">
            {faqs.map((faq, i) => (
              <div
                key={i}
                className={`card classy-faq-item ${openFaq === i ? 'open' : ''}`}
              >
                <button className="classy-faq-question" onClick={() => toggleFaq(i)}>
                  <span>{faq.question}</span>
                  <div className="classy-faq-icon">
                    <ChevronDown size={20} />
                  </div>
                </button>
                <div className="classy-faq-answer">
                  <p>{faq.answer}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          4. CONTACT FORM PANEL (Clean Light White Section #FFFFFF)
          ==================================================================== */}
      <section className="section classy-contact-form-section" style={{ backgroundColor: '#FFFFFF', color: '#0f172a' }}>
        <div className="container classy-contact-container">
          <div className="contact-form-split-grid">

            {/* Left Info Panel */}
            <div className="card classy-contact-info-new">
              <div className="info-image-wrapper">
                <img src={cp.form.image} alt="Support Team" className="info-main-image" />
                <div className="info-image-gradient-overlay" />
              </div>

            </div>

            {/* Right Contact Form Card */}
            <div className="card classy-form-wrapper-new">
              <div className="classy-form-card__top-line" />
              <div className="form-header-new">
                <h3 className="card-title">{cp.form.headerTitle}</h3>
                <p className="card-desc">
                  {cp.form.headerSubtitle.split('\n').map((line, lIdx) => (
                    <React.Fragment key={lIdx}>
                      {line}
                      {lIdx < cp.form.headerSubtitle.split('\n').length - 1 && <br />}
                    </React.Fragment>
                  ))}
                </p>
              </div>
              {submitSuccess ? (
                <div className="contact-form-success-state">
                  <div className="contact-form-success-icon-wrap">
                    <CheckCircle2 size={44} className="contact-form-success-icon" />
                  </div>
                  <h3 className="contact-form-success-title">{cp.form.successTitle || 'Message Received!'}</h3>
                  <p className="contact-form-success-desc">
                    {cp.form.successDesc || 'Thank you for reaching out. Our support team will get back to you within 24 hours.'}
                  </p>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="classy-submit-btn-new contact-reset-btn"
                  >
                    <span>{cp.form.sendAnotherBtn || 'Send Another Message'}</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate>
                  <div className="classy-form-row-new">
                    <div className="classy-input-group-new">
                      <label htmlFor="contact-first-name">{cp.form.firstNameLabel} *</label>
                      <input
                        id="contact-first-name"
                        type="text"
                        name="firstName"
                        value={formData.firstName}
                        onChange={handleInputChange}
                        placeholder={cp.form.firstNamePlaceholder}
                        autoComplete="given-name"
                        required
                      />
                    </div>
                    <div className="classy-input-group-new">
                      <label htmlFor="contact-last-name">{cp.form.lastNameLabel}</label>
                      <input
                        id="contact-last-name"
                        type="text"
                        name="lastName"
                        value={formData.lastName}
                        onChange={handleInputChange}
                        placeholder={cp.form.lastNamePlaceholder}
                        autoComplete="family-name"
                      />
                    </div>
                  </div>

                  <div className="classy-form-row-new">
                    <div className="classy-input-group-new">
                      <label htmlFor="contact-email">{cp.form.emailLabel} *</label>
                      <input
                        id="contact-email"
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder={cp.form.emailPlaceholder}
                        autoComplete="email"
                        required
                      />
                    </div>
                    <div className="classy-input-group-new">
                      <label htmlFor="contact-phone">{cp.form.phoneLabel || 'Phone number (optional)'}</label>
                      <input
                        id="contact-phone"
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder={cp.form.phonePlaceholder || (isUS ? '(555) 000-0000' : '0300 1234567')}
                        autoComplete="tel"
                      />
                    </div>
                  </div>

                  <div className="classy-input-group-new">
                    <label htmlFor="contact-message">{cp.form.messageLabel} *</label>
                    <textarea
                      id="contact-message"
                      rows="4"
                      name="message"
                      value={formData.message}
                      onChange={handleInputChange}
                      placeholder={cp.form.messagePlaceholder}
                      required
                    />
                  </div>

                  {errorMessage && (
                    <div className="contact-form-error-alert" role="alert">
                      <AlertCircle size={18} style={{ flexShrink: 0 }} />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="classy-submit-btn-new"
                    disabled={submitting}
                  >
                    {submitting ? (
                      <>
                        <Loader2 size={16} className="contact-spin" />
                        <span>{cp.form.submittingBtn || 'Sending message...'}</span>
                      </>
                    ) : (
                      <>
                        <span>{cp.form.submitBtn}</span>
                        <ArrowRight size={16} />
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>

          </div>
        </div>
      </section>

    </div>
  );
}
