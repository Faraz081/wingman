import { useState, useEffect, useRef } from 'react';
import { Zap, ShieldCheck, BadgeDollarSign, Star, ArrowUpRight } from 'lucide-react';
import { useRegion } from '../../region/RegionContext';
import './TrustAndSpeed.css';

const STAT_ICONS = {
  Zap,
  ShieldCheck,
  BadgeDollarSign,
  Star,
};

function SmoothCounter({ target, isFloat, hasStarted }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (!hasStarted) return;

    let startTime = null;
    const duration = 1800; // ms

    const step = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      // Ease out cubic
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      const current = easedProgress * target;

      setDisplayValue(isFloat ? parseFloat(current.toFixed(1)) : Math.floor(current));

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        setDisplayValue(target);
      }
    };

    const frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [hasStarted, target, isFloat]);

  return <span>{isFloat ? displayValue.toFixed(1) : displayValue}</span>;
}

export default function TrustAndSpeed() {
  const { t } = useRegion();
  const [hoveredCard, setHoveredCard] = useState(null);
  const [countersStarted, setCountersStarted] = useState(false);
  const sectionRef = useRef(null);

  // Trigger counters when section scrolls into viewport
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setCountersStarted(true);
        }
      },
      { threshold: 0.25 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  // Handle local mouse move for interactive spotlight
  const handleMouseMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    card.style.setProperty('--spotlight-x', `${x}px`);
    card.style.setProperty('--spotlight-y', `${y}px`);
  };

  const statCards = t.stats.cards;

  return (
    <section className="honk-solutions-section" id="reliability" ref={sectionRef}>
      <div className="honk-solutions-container">

        {/* Section Headline matching HONK reference */}
        <div className="honk-solutions-header">
          <h2 className="honk-solutions-title">
            {t.stats.title}
          </h2>
          <p className="honk-solutions-subtitle">
            {t.stats.subtitle}
          </p>
        </div>

        {/* 4 Staggered Asymmetric Pillar Cards matching reference screenshot */}
        <div className="honk-solutions-grid">
          {statCards.map((card, index) => {
            const Icon = STAT_ICONS[card.iconName] || Zap;
            const isHovered = hoveredCard === card.id;

            return (
              <div
                key={card.id}
                className={`honk-solutions-card honk-solutions-card--step-${index + 1} ${isHovered ? 'honk-solutions-card--hovered' : ''}`}
                onMouseEnter={() => setHoveredCard(card.id)}
                onMouseLeave={() => setHoveredCard(null)}
                onMouseMove={handleMouseMove}
              >
                {/* Interactive Dynamic Mouse Spotlight */}
                <div className="honk-solutions-card__spotlight" />

                {/* Background Image Layer */}
                <div className="honk-solutions-card__img-wrap">
                  <img
                    src={card.image}
                    alt={card.title}
                    className="honk-solutions-card__img"
                    loading="lazy"
                  />
                  {/* Subtle dark ambient gradient overlay for readability */}
                  <div className="honk-solutions-card__overlay" />
                </div>

                {/* Top Status Tag */}
                <div className="honk-solutions-card__top">

                </div>

                {/* Bottom Content Area */}
                <div className="honk-solutions-card__bottom">
                  {/* Metric Display with Smooth Counting */}
                  <div className="honk-solutions-card__metric-row">
                    <span className="honk-solutions-card__metric">
                      <SmoothCounter
                        target={card.targetNum}
                        isFloat={card.isFloat}
                        hasStarted={countersStarted}
                      />
                    </span>
                    {card.unit && <span className="honk-solutions-card__unit">{card.unit}</span>}
                  </div>

                  {/* Title / Label */}
                  <h3 className="honk-solutions-card__title">
                    {card.title}
                  </h3>

                  {/* Detailed Description */}
                  <p className="honk-solutions-card__desc">
                    {card.desc}
                  </p>

                  {/* Hover indicator link */}
                  <div className="honk-solutions-card__arrow">
                    <Icon size={16} className="honk-solutions-card__icon" />
                    {/* <ArrowUpRight size={16} className="honk-solutions-card__arrow-icon" /> */}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
