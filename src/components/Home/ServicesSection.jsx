import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CircleDot,
  Gauge,
  Truck,
  Fuel,
  Zap,
  ShieldAlert,
  KeyRound,
  ArrowRight
} from 'lucide-react'
import { useRegion } from '../../region/RegionContext'
import './ServicesSection.css'

const SERVICE_ICONS = {
  CircleDot,
  Gauge,
  Truck,
  Fuel,
  Zap,
  ShieldAlert,
  KeyRound,
}

export default function ServicesSection() {
  const navigate = useNavigate()
  const { t, link } = useRegion()
  const [hoveredCard, setHoveredCard] = useState(null)

  const handleMouseMove = (e) => {
    const card = e.currentTarget
    const rect = card.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    card.style.setProperty('--spotlight-x', `${x}px`)
    card.style.setProperty('--spotlight-y', `${y}px`)
  }

  const serviceGroups = t.services.groups

  return (
    <section id="services" className="honk-services-section">
      <div className="honk-services-container">

        {/* ── Master Section Heading (matching HONK screenshot typography) ── */}
        <div className="honk-services-master-header">
          <div className="honk-services-eyebrow">
            <span className="honk-services-eyebrow-bars" aria-hidden="true">
              <span className="honk-services-bar honk-services-bar--1" />
              <span className="honk-services-bar honk-services-bar--2" />
              <span className="honk-services-bar honk-services-bar--3" />
            </span>
            <span className="honk-services-eyebrow-text">Roadside assistance</span>
          </div>

          <h2 className="honk-services-master-title">
            Experience world-class<br />
            roadside assistance
          </h2>
        </div>

        {/* ── Symmetrical Service Groups ── */}
        <div className="honk-services-groups-wrapper">
          {serviceGroups.map((group) => (
            <div key={group.groupId} className="honk-service-group" id={group.groupId}>

              {/* Group Heading */}
              {(group.title || group.subtitle) && (
                <div className="honk-service-group__header">
                  {group.title && (
                    <h3 className="honk-service-group__title">
                      {group.title}
                    </h3>
                  )}

                  {group.subtitle && (
                    <p className="honk-service-group__subtitle">
                      {group.subtitle}
                    </p>
                  )}
                </div>
              )}

              {/* Card Grid */}
              <div className={`honk-services-grid honk-services-grid--${group.services.length}`}>
                {group.services.map((service) => {
                  const Icon = SERVICE_ICONS[service.iconName] || CircleDot
                  const isHovered = hoveredCard === service.id

                  return (
                    <div
                      key={service.id}
                      className={`honk-service-card ${isHovered ? 'honk-service-card--hovered' : ''}`}
                      onMouseEnter={() => setHoveredCard(service.id)}
                      onMouseLeave={() => setHoveredCard(null)}
                      onMouseMove={handleMouseMove}
                    >
                      {/* Dynamic Mouse Tracking Spotlight */}
                      <div className="honk-service-card__spotlight" />

                      {/* 1. Header Tag with Mini Icon */}
                      <div className="honk-service-card__header">
                        <Icon size={14} className="honk-service-card__header-icon" />
                        <span className="honk-service-card__tag">{service.tag}</span>
                      </div>

                      {/* 2. Embedded Media Display */}
                      <div className="honk-service-card__media-wrap">
                        <img
                          src={service.image}
                          alt={service.title}
                          onError={(e) => {
                            if (service.fallbackImage && e.currentTarget.src !== window.location.origin + service.fallbackImage) {
                              e.currentTarget.src = service.fallbackImage
                            }
                          }}
                          className="honk-service-card__img"
                          loading="lazy"
                        />
                        <div className="honk-service-card__img-gradient" />

                        {/* Telemetry Metric Chip */}
                        <div className="honk-service-card__chip">
                          <span className="honk-service-card__chip-val">{service.metric}</span>
                          <span className="honk-service-card__chip-sep">/</span>
                          <span className="honk-service-card__chip-lbl">{service.metricLabel}</span>
                        </div>
                      </div>

                      {/* 3. Title & Descriptive Body */}
                      <div className="honk-service-card__body">
                        <h4 className="honk-service-card__title">
                          {service.title}
                        </h4>

                        <p className="honk-service-card__desc">
                          {service.shortDesc}
                        </p>

                        {/* Action Button */}
                        <div className="honk-service-card__action">
                          <button
                            type="button"
                            className="honk-service-card__btn"
                            onClick={() => navigate(link(`/get-help?service=${encodeURIComponent(service.title)}`))}
                          >
                            <span>Book {service.title}</span>
                            <ArrowRight size={15} className="honk-service-card__btn-arrow" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

            </div>
          ))}
        </div>

        {/* ── View All Services Footer Action ── */}
        <div className="honk-services-footer">
          <button
            type="button"
            className="honk-services-view-all-btn"
            onClick={() => {
              navigate(link('/services'))
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          >
            <span>{t.services?.viewAllBtn || 'View All Services'}</span>
            <ArrowRight size={18} className="honk-services-view-all-btn__arrow" />
          </button>
        </div>

      </div>
    </section>
  )
}
