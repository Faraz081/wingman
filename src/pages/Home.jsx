import { useEffect } from 'react'
import Hero from '../components/Home/Hero'
import TrustAndSpeed from '../components/Home/TrustAndSpeed'
import ServicesSection from '../components/Home/ServicesSection'
import HowItWorks from '../components/Home/HowItWorks'
import SafetySection from '../components/Home/SafetySection'
import CityCoverage from '../components/Home/CityCoverage'
import AppDownload from '../components/Home/AppDownload'

export default function Home() {
  useEffect(() => {
    // Select all cards across every section for individual staggered reveals
    const cardSelectors = [
      '.honk-solutions-card',
      '.honk-service-card',
      '.hiw-stage-info-card',
      '.hiw-stage-visual-card',
      '.hiw-preview-card',
      '.ctv-light-card',
      '.ctv-light-notify-bar',
      '.sft-protocol-row',
      '.sft-shield-card',
      '.sft-light-footer',
      '.apd-dark-inner'
    ].join(', ')

    const cards = document.querySelectorAll(cardSelectors)

    cards.forEach((card, index) => {
      card.classList.add('scroll-reveal-card')
      // Assign subtle stagger delay index based on sibling position
      const siblingIndex = card.parentElement ? Array.from(card.parentElement.children).indexOf(card) : 0
      card.style.setProperty('--card-reveal-delay', `${Math.min(siblingIndex * 0.08, 0.4)}s`)
    })

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-card-revealed')
            observer.unobserve(entry.target)
          }
        })
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px',
      }
    )

    cards.forEach((card) => {
      const rect = card.getBoundingClientRect()
      // If already in top viewport, reveal immediately
      if (rect.top < window.innerHeight * 0.9 && rect.bottom > 0) {
        card.classList.add('is-card-revealed')
      } else {
        observer.observe(card)
      }
    })

    return () => observer.disconnect()
  }, [])

  return (
    <main id="main-content">
      <Hero />
      <TrustAndSpeed />
      <ServicesSection />
      <HowItWorks />
      <CityCoverage />
      <SafetySection />
      <AppDownload />
    </main>
  )
}
