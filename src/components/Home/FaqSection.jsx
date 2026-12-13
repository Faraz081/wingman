import { useState } from 'react'
import { ChevronDown, MessageCircle, ArrowRight } from 'lucide-react'

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState(0)

  const faqs = [
    {
      q: 'How does the mechanic bidding system work?',
      a: 'When you request help, verified mechanics near your location receive an instant alert. They inspect your vehicle problem and send you their price quote and ETA. You can review their profile, customer rating, and distance before choosing the offer that suits you best.'
    },
    {
      q: 'How fast will help arrive at my location?',
      a: 'Our average arrival time in core urban zones (Lahore, Karachi, Islamabad/Rawalpindi) is 15 to 22 minutes. You can track the mechanic\'s real-time GPS movement on the map from the second you accept their bid.'
    },
    {
      q: 'How do I pay, and are there hidden charges?',
      a: 'You pay the exact price you agreed upon with the mechanic — no surprise platform fees or surge charges. Payments can be settled directly in Cash, JazzCash, EasyPaisa, or via Debit/Credit Card upon job completion.'
    },
    {
      q: 'What if the mechanic cannot fix the issue on the spot?',
      a: 'If the issue requires workshop-grade equipment or engine dismantling, the mechanic will arrange a flatbed tow truck to transport your vehicle to the nearest trusted workshop or your preferred garage at a pre-negotiated flat rate.'
    },
    {
      q: 'Are the mechanics verified and trustworthy?',
      a: 'Yes. Every mechanic on Wingman must submit their Nadra CNIC, physical workshop address, trade references, and undergo a criminal background check. They also maintain public ratings and reviews from verified drivers.'
    },
    {
      q: 'Is Wingman available on highways and motorways?',
      a: 'Yes, our coverage includes major motorway interchanges (M-2, M-3, M-9, M-11) and national highways connecting major hubs. For restricted sections, we also provide direct 1-tap relay to Motorway Police (130).'
    }
  ]

  const toggleFaq = (index) => {
    setOpenIndex(openIndex === index ? -1 : index)
  }

  return (
    <section id="faq" className="faq-section">
      <div className="container">
        {/* Section Header */}
        <div className="section-header-centered">
          <div className="section-tag">GOT QUESTIONS?</div>
          <h2 className="section-title">Frequently Asked Questions</h2>
          <p className="section-subtitle">
            Everything you need to know about Wingman roadside assistance and mechanic bidding.
          </p>
        </div>

        {/* FAQ Accordion List */}
        <div className="faq-list">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx
            return (
              <div 
                key={idx} 
                className={`faq-item ${isOpen ? 'open' : ''}`}
              >
                <button
                  type="button"
                  className="faq-question-btn"
                  onClick={() => toggleFaq(idx)}
                  aria-expanded={isOpen}
                  id={`faq-btn-${idx}`}
                  aria-controls={`faq-panel-${idx}`}
                >
                  <span className="faq-question-text">{faq.q}</span>
                  <div className={`faq-chevron-wrap ${isOpen ? 'rotated' : ''}`}>
                    <ChevronDown size={18} />
                  </div>
                </button>
                <div 
                  id={`faq-panel-${idx}`}
                  role="region"
                  aria-labelledby={`faq-btn-${idx}`}
                  className={`faq-answer-panel ${isOpen ? 'visible' : 'collapsed'}`}
                >
                  <p className="faq-answer-text">{faq.a}</p>
                </div>
              </div>
            )
          })}
        </div>

        {/* Bottom Support Link */}
        <div className="faq-support-bar">
          <div className="support-badge-text">
            <MessageCircle size={16} className="text-orange" />
            <span>Have another question?</span>
          </div>
          <a href="#support-chat" className="support-chat-link">
            <span>Chat with our 24/7 support team</span>
            <ArrowRight size={15} />
          </a>
        </div>
      </div>
    </section>
  )
}
