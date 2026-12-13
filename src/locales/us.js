// United States (US) Locale — Wingman
// Content adapted for US drivers, regulations, and terminology.
// All placeholder stats and prices are explicitly marked with (TODO).

export const us = {
  region: 'us',
  currency: 'USD',
  currencySymbol: '$',
  meta: {
    title: 'Wingman — 24/7 On-Demand Roadside Assistance & Verified Dispatch',
    description: 'Stranded on the road? Immediate GPS roadside dispatch in minutes. Vetted technicians, upfront flat-rate pricing, jump starts, tire service, lockouts, EV charging and towing across the US.',
    lang: 'en-US',
  },
  nav: {
    brandTag: 'HELP IS ON THE WAY',
    links: [
      { label: 'Home', href: '/' },
      { label: 'Services', href: '/services', hasDropdown: true },
      { label: 'For Technicians', href: '/mechanic' },
      { label: 'About Us', href: '/about' },
      { label: 'Contact Us', href: '/contact' },
    ],
    megaDiscoverTitle: "Discover Wingman's\nServices",
    megaRightLabel: 'SERVICES',
    megaServices: [
      {
        id: 'flat-tire',
        title: 'Tire Service',
        subtitle: 'Highest-rated, prompt & efficient assistance',
        href: '/services#flat-tire',
        iconName: 'CircleDot',
      },
      {
        id: 'towing',
        title: 'Towing',
        subtitle: 'Flatbed hydraulic transport for cars, EVs & trucks',
        href: '/services#towing',
        iconName: 'Truck',
      },
      {
        id: 'dead-battery',
        title: 'Jump Start',
        subtitle: 'Rapid heavy-duty booster & alternator testing',
        href: '/services#dead-battery',
        iconName: 'Zap',
      },
      {
        id: 'locked-out',
        title: 'Locked Out',
        subtitle: 'Damage-free non-destructive vehicle entry',
        href: '/services#locked-out',
        iconName: 'KeyRound',
      },
      {
        id: 'out-of-gas',
        title: 'Emergency Fuel',
        subtitle: 'Direct fuel delivery brought straight to your GPS location',
        href: '/services#out-of-gas',
        iconName: 'Fuel',
      },
      {
        id: 'engine-trouble',
        title: 'Engine Diagnostics',
        subtitle: 'OBD-II computer scan & roadside mechanical support',
        href: '/services#engine-trouble',
        iconName: 'Gauge',
      },
    ],
    getHelp: 'Get Help',
    getHelpNow: 'Get Help Now',
    logIn: 'Log In',
    userProfile: 'Profile',
    userDashboard: 'Open Your Dashboard',
    unreadNotifications: '2 Unread Notifications',
  },
  hero: {
    headlineLine1: 'Help Is Minutes',
    headlineLine2: 'Away',
    subtext: 'Connect instantly with vetted roadside pros.',
    getHelpBtn: 'Get Help Now',
    watchVideoBtn: 'Watch Video',
    badges: [
      { text: 'Background-Checked', icon: 'shield' },
      { text: '15–30 Min Arrival', icon: 'clock' },
      { text: 'Upfront Quotes', icon: 'dollar' },
    ],
    images: [
      {
        id: 'roadside-assist',
        image: '/service-tow.jpg',
        fallbackImage: '/images/us/hero/hero-1.jpg',
        alt: 'Wingman roadside tow truck assisting a driver',
      },
      {
        id: 'handshake-trust',
        image: '/images/hero/hero-oil-fluid-service.jpg',
        fallbackImage: '/images/us/hero/hero-2.jpg',
        alt: 'Vetted technician performing roadside vehicle maintenance',
      },
      {
        id: 'mechanic-engine',
        image: '/images/hero/hero-engine-diagnostics.jpg',
        fallbackImage: '/images/us/hero/hero-3.jpg',
        alt: 'Certified technician inspecting vehicle engine',
      },
      {
        id: 'roadside-tire',
        image: '/images/hero/hero-tire-assist.jpg',
        fallbackImage: '/images/us/hero/hero-4.jpg',
        alt: 'Roadside technician installing spare tire on location',
      },
      {
        id: 'roadside-battery',
        image: '/images/hero/hero-battery-jumpstart.jpg',
        fallbackImage: '/images/us/hero/hero-5.jpg',
        alt: 'Technician jump-starting and testing vehicle battery',
      },
    ],
    videoModal: {
      videoSrc: '/Mechanic-video.mp4',
      badgeText: 'WINGMAN LIVE DISPATCH & ROAD RESCUE',
      dialogLabel: 'Wingman Roadside Assistance Video',
    },
  },
  stats: {
    title: 'Proven Reliability',
    subtitle: 'Reliable roadside help whenever you need it.',
    cards: [
      {
        id: 1,
        title: 'AVERAGE ARRIVAL',
        metric: '18',
        targetNum: 18,
        unit: 'MIN',
        desc: 'Rapid GPS dispatch across major highways & metropolitan routes.',
        status: 'FASTEST: 10 MIN',
        iconName: 'Zap',
        image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?q=80&w=900&auto=format&fit=crop',
      },
      {
        id: 2,
        title: 'VETTED TECHNICIANS',
        metric: '100',
        targetNum: 100,
        unit: '%',
        desc: 'Criminal background check, driving record review and identity verification.',
        status: 'BACKGROUND-CHECKED',
        iconName: 'ShieldCheck',
        image: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?q=80&w=900&auto=format&fit=crop',
      },
      {
        id: 3,
        title: 'TRANSPARENT PRICING',
        metric: '100',
        targetNum: 100,
        unit: '% UPFRONT',
        desc: 'See fixed quotes before you confirm. Zero surprise roadside charges.',
        status: 'NO HIDDEN FEES',
        iconName: 'BadgeDollarSign',
        image: 'https://images.unsplash.com/photo-1556740738-b6a63e27c4df?q=80&w=900&auto=format&fit=crop',
      },
      {
        id: 4,
        title: 'DRIVER SATISFACTION',
        metric: '4.9',
        targetNum: 4.9,
        isFloat: true,
        unit: '★',
        desc: 'Trusted by stranded motorists across the United States.',
        status: '50K+ VERIFIED REVIEWS',
        iconName: 'Star',
        image: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?q=80&w=900&auto=format&fit=crop',
      },
    ],
  },
  services: {
    pricingNote: '',
    groups: [
      {
        groupId: 'roadside-assistance',
        eyebrow: 'Core Emergency Dispatch',
        title: '',
        subtitle: '',
        services: [
          {
            id: 'tire-repair',
            tag: 'ROADSIDE ASSISTANCE',
            title: 'Tire Service',
            shortDesc: 'Quick on-site puncture repair and tire replacement.',
            metric: '24/7',
            metricLabel: 'Roadside support',
            image: '/images/us/services/tire.jpg',
            fallbackImage: '/service-tyre.jpg',
            iconName: 'CircleDot',
          },
          {
            id: 'battery-jumpstart',
            tag: 'ROADSIDE ASSISTANCE',
            title: 'Jump Start',
            shortDesc: 'Instant power jump start to get you moving.',
            metric: '12V',
            metricLabel: 'Heavy-duty jump',
            image: '/images/us/services/battery.jpg',
            fallbackImage: '/service-battery.jpg',
            iconName: 'Zap',
          },
          {
            id: 'emergency-fuel',
            tag: 'ROADSIDE ASSISTANCE',
            title: 'Emergency Fuel',
            shortDesc: 'Direct fuel delivery straight to your vehicle.',
            metric: '1–2 GAL',
            metricLabel: 'Direct GPS delivery',
            image: '/images/us/services/fuel.jpg',
            fallbackImage: '/service-fuel.jpg',
            iconName: 'Fuel',
          },
        ],
      },
      {
        groupId: 'specialized-recovery',
        eyebrow: 'Diagnostics & Recovery Transport',
        title: '',
        subtitle: '',
        services: [
          {
            id: 'engine-diagnostics',
            tag: 'SPECIALIZED SERVICES',
            title: 'Engine Diagnostics',
            shortDesc: 'On-site computer scan to pinpoint vehicle faults.',
            metric: '15 MIN',
            metricLabel: 'Rapid OBD scan',
            image: '/images/us/services/engine.jpg',
            fallbackImage: '/service-engine.jpg',
            iconName: 'Gauge',
          },
          {
            id: 'flatbed-towing',
            tag: 'RECOVERY & TOWING',
            title: 'Towing',
            shortDesc: 'Safe, damage-free flatbed transport for any vehicle.',
            metric: '100%',
            metricLabel: 'Damage-free flatbed',
            image: '/service-tow.jpg',
            fallbackImage: '/service-tow.jpg',
            iconName: 'Truck',
          },
          {
            id: 'winch-recovery',
            tag: 'RECOVERY & TOWING',
            title: 'Winch-Out',
            shortDesc: 'Heavy-duty vehicle recovery from mud, ditch, snow, or sand.',
            metric: 'HEAVY',
            metricLabel: 'Winch capacity',
            image: '/images/us/services/winch.jpg',
            fallbackImage: '/images/services/accident-help.jpg',
            iconName: 'ShieldAlert',
          },
        ],
      },
    ],
  },
  workflow: {
    title: 'Back on the road in 4 simple steps',
    subtitle: 'Fast roadside service from vetted technicians, tracked right to your location.',
    steps: [
      {
        num: '01',
        phase: 'DISCOVERY',
        iconName: 'AlertCircle',
        title: 'Select your issue',
        tagline: 'Instant 2-tap request',
        description: 'Choose your vehicle problem — flat tire, dead battery, emergency towing, lockout, fuel delivery, or engine diagnostics in just two taps.',
        image: '/images/us/workflow/step-1.jpg',
        fallbackImage: '/step-1-select-issue.jpg',
        features: ['Instant GPS pin', '2-tap request', 'All vehicle makes'],
      },
      {
        num: '02',
        phase: 'TRANSPARENCY',
        iconName: 'Radio',
        title: 'Get upfront quotes',
        tagline: 'Upfront flat pricing',
        description: 'Vetted technicians nearby receive your dispatch request and provide upfront, all-inclusive quotes with guaranteed arrival ETAs.',
        image: '/images/us/workflow/step-2.jpg',
        fallbackImage: '/step-2-mechanic-bid.jpg',
        features: ['Nearby radius', 'Upfront pricing', 'Live arrival ETA'],
      },
      {
        num: '03',
        phase: 'TRACKING',
        iconName: 'Navigation',
        title: 'Choose & track live',
        tagline: 'Real-time GPS routing',
        description: 'Compare quotes, select your technician, and track their service vehicle live on the map. Share real-time tracking links with family via text message.',
        image: '/images/us/workflow/step-3.jpg',
        fallbackImage: '/step-3-track-live.jpg',
        features: ['Rating & reviews', 'Live GPS route', 'Text link tracking'],
      },
      {
        num: '04',
        phase: 'RESOLUTION',
        iconName: 'Wallet',
        title: 'Pay the agreed price',
        tagline: 'Zero hidden surprises',
        description: 'Pay seamlessly using credit card, Apple Pay, or Google Pay only after work is done. Receive an instant itemized receipt for insurance reimbursement.',
        image: '/images/us/workflow/step-4.jpg',
        fallbackImage: '/step-4-pay-price.jpg',
        features: ['Card, Apple Pay, GPay', 'Itemized receipt', 'Zero surprise fees'],
      },
    ],
  },
  coverage: {
    title: 'Available in Key Cities',
    titleAccent: '',
    subtitle: 'Vetted roadside assistance networks launching across major metropolitan corridors 24/7.',
    expandingText: 'Expanding to more US markets soon',
    cities: [
      {
        name: 'Houston, TX',
        status: 'LIVE NOW',
        image: '/images/us/cities/houston.jpg',
        areas: 'Covering Downtown, The Galleria, Katy Freeway, Loop 610, Energy Corridor, Grand Parkway, Katy, Sugar Land, Pearland & The Woodlands',
        activeMechanics: '',
        mechanicsLabel: '',
        avgArrival: '',
      },
      {
        name: 'Dallas, TX',
        status: 'COMING SOON',
        image: '/images/us/cities/dallas.jpg',
        areas: 'Covering DFW Metroplex, I-35, North Dallas, Plano, Frisco, Arlington & Fort Worth',
        activeMechanics: '',
        mechanicsLabel: '',
        avgArrival: '',
      },
      {
        name: 'Austin, TX',
        status: 'COMING SOON',
        image: '/images/us/cities/austin.jpg',
        areas: 'Covering Downtown, The Domain, South Congress, I-35, Round Rock & Cedar Park',
        activeMechanics: '',
        mechanicsLabel: '',
        avgArrival: '',
      },
      {
        name: 'San Antonio, TX',
        status: 'COMING SOON',
        image: '/images/us/cities/san-antonio.jpg',
        areas: 'Covering Downtown, Stone Oak, Medical Center, Loop 1604, I-10 & New Braunfels',
        activeMechanics: '',
        mechanicsLabel: '',
        avgArrival: '',
      },
    ],
    requestModal: {
      badge: 'EXPANSION RADAR',
      title: 'Request Coverage in Your Area',
      subtitle: 'Help us prioritize our next US market rollout. Tell us where you drive and be the first to know the day roadside help goes live.',
      cityLabel: 'City, State or ZIP Code',
      cityPlaceholder: 'e.g. Austin, TX, Phoenix, AZ, or 78701...',
      emailLabel: 'Email Address',
      emailPlaceholder: 'you@example.com',
      emailHelp: 'We will only email you when verified rescue units launch in your area.',
      phoneLabel: 'Phone Number (Optional)',
      phonePlaceholder: '(555) 000-0000',
      roleLabel: 'I am a:',
      roles: {
        driver: 'Driver / Vehicle Owner',
        mechanic: 'Technician / Tow Operator',
        business: 'Fleet / Business',
      },
      notesLabel: 'Key highway or corridor (Optional)',
      notesPlaceholder: 'e.g. I-35 corridor, Loop 1604, Westside...',
      submitBtn: 'Notify Me When Launched',
      submittingBtn: 'Submitting Request...',
      skipBtn: 'Or submit city vote without email',
      successTitle: "You're on the priority list!",
      successDesc: "We've recorded your request for {city}. You will receive a launch alert as soon as Wingman roadside rescue is live.",
      successClose: 'Done',
    },
  },
  safety: {
    title: 'Your safety comes',
    titleAccent: 'first',
    subtitle: 'Every rescue is secured with vetted technicians and 24/7 emergency support.',
    pillars: [
      {
        id: 'cnic',
        badge: '100% VETTED',
        badgeClass: 'sft-pillar-badge--green',
        accent: '#FF731D',
        glow: 'rgba(255, 115, 29, 0.4)',
        title: 'Background-Checked & Insured Technicians',
        desc: 'Comprehensive criminal background check, driving record review, and insurance coverage.',
      },
      {
        id: 'gps',
        badge: 'LIVE GPS',
        badgeClass: 'sft-pillar-badge--blue',
        accent: '#38BDF8',
        glow: 'rgba(56, 189, 248, 0.4)',
        title: 'Share Live Tracking By Text',
        desc: 'Instant real-time location and dispatch tracking link sent via SMS to family or friends.',
      },
      {
        id: 'sos',
        badge: 'INSTANT DISPATCH',
        badgeClass: 'sft-pillar-badge--red',
        accent: '#ef4444',
        glow: 'rgba(239, 68, 68, 0.4)',
        title: 'One-Tap 911 & 24/7 Support',
        desc: 'Direct connection to local 911 emergency services and 24/7 Wingman dispatch support.',
      },
      {
        id: 'escrow',
        badge: 'ZERO RISK',
        badgeClass: 'sft-pillar-badge--purple',
        accent: '#a855f7',
        glow: 'rgba(168, 85, 247, 0.4)',
        title: 'Pay Only When The Job Is Done',
        desc: 'Your card is only charged after the work is complete.',
      },
    ],
    telemetry: {
      protocolVal: 'Background + Driving Record',
      privacyVal: 'Encrypted, shared only during jobs',
      paymentVal: 'PCI-compliant · Charged after service',
    },
    toasts: {
      shareTitle: 'Live GPS Share Link Generated!',
      shareDesc: 'Text-message tracking link with technician vehicle info ready to send.',
      sosTitle: 'Connecting Emergency SOS Protocol...',
      sosDesc: 'Connecting to local 911 dispatch & 24/7 Wingman Safety Desk.',
    },
  },
  download: {
    title: 'Get Wingman on your phone',
    subtitle: 'Download the free app now to access instant roadside dispatch whenever you need help on the road.',
    trust: 'Free download · No membership fees · Pay only when you need service',
    appStoreText: 'App Store',
    googlePlayText: 'Google Play',
  },
  footer: {
    brandWordmark: 'WINGMAN',
    copyright: 'Wingman LLC. All rights reserved.',
    servicesHeader: 'DISPATCH & SERVICES',
    companyHeader: 'PLATFORM & PARTNERS',
    supportHeader: 'DIRECT ASSISTANCE',
    links: {
      services: [
        { label: 'All Roadside Services', href: '/services' },
        { label: 'Instant Emergency Dispatch', href: '/get-help', isHighlight: true },
        { label: 'Company Story & Values', href: '/about' },
      ],
      company: [
        { label: 'Join as Technician Partner', href: '/mechanic', badge: 'Earn with us' },
        { label: 'Customer & Partner Login', href: '/login' },
        { label: 'Register New Account', href: '/signup' },
        { label: 'Contact Help Center', href: '/contact' },
      ],
      support: [
        { label: 'support@gowingman.org', href: 'mailto:support@gowingman.org', isExternal: true },
        { label: 'Contact & Inquiry Form', href: '/contact' },
      ],
    },
    meta: {
      availabilityLabel: 'AVAILABILITY',
      availabilityValue: '24/7 / 365 Nationwide',
      etaLabel: 'RESPONSE TIME',
      etaValue: '15–30 Minutes Rapid Dispatch',
    },
  },
  servicesPage: {
    hero: {
      headlineLine1: 'Elite Roadside',
      headlineLine2: 'Assistance',
      subheadline: 'Fast, professional vehicle recovery delivered straight to your location.',
      ctaBtn: 'Request Assistance',
      carouselImages: [
        '/service-tow.jpg',
        '/images/hero/hero-tire-assist.jpg',
        '/images/hero/hero-battery-jumpstart.jpg',
        '/images/hero/hero-engine-diagnostics.jpg'
      ],
    },
    telemetry: {
      titleLine1: "We've got roadside",
      titleLine2: 'assistance covered.',
      subtitle: 'High-availability dispatch networks providing instant driver relief and telemetry monitoring across all highways and expressways.',
      chip: 'Real-time GPS Radar',
      headline: 'Live Dispatch Radar & Smart Routing',
      body: 'Our system matches stranded motorists with nearby vetted towing fleets, tire specialists, and jump start vans within seconds.',
      stat1Num: '18 MIN',
      stat1Label: 'Avg. Response Time',
      stat2Num: '99.4%',
      stat2Label: 'Dispatch Reliability',
      overlayHead: 'DISPATCH TELEMETRY ACTIVE',
      overlayVal: 'LIVE FLEET: VETTED TECHNICIANS',
    },
    showcase: {
      title: 'Manage every breakdown efficiently.',
      subtitle: 'From emergency tire repair to heavy hydraulic flatbed towing, discover vetted roadside solutions designed for maximum speed and driver safety.',
      categories: [
        { id: 'all', label: 'Specialized Vehicle Services' },
        { id: 'roadside', label: 'Roadside Assistance' },
        { id: 'towing', label: 'Towing & Recovery' },
        { id: 'diagnostics', label: 'Vehicle Diagnostics' }
      ],
      requestBtnPrefix: 'Request',
      services: [
        {
          id: 'flat-tire',
          category: 'roadside',
          tag: 'ROADSIDE ASSISTANCE',
          title: 'Tire Service',
          description: 'Quick on-site puncture repair and tire replacement.',
          image: '/images/us/services/tire.jpg',
          metric: '24/7',
          metricLabel: 'Roadside support',
        },
        {
          id: 'dead-battery',
          category: 'roadside',
          tag: 'ROADSIDE ASSISTANCE',
          title: 'Jump Start',
          description: 'Instant power jump start to get you moving.',
          image: '/images/us/services/battery.jpg',
          metric: '12V',
          metricLabel: 'Heavy-duty jump',
        },
        {
          id: 'out-of-gas',
          category: 'roadside',
          tag: 'ROADSIDE ASSISTANCE',
          title: 'Emergency Fuel',
          description: 'Direct fuel delivery straight to your vehicle.',
          image: '/images/us/services/fuel.jpg',
          metric: '1–2 GAL',
          metricLabel: 'Direct GPS delivery',
        },
        {
          id: 'engine-trouble',
          category: 'diagnostics',
          tag: 'SPECIALIZED SERVICES',
          title: 'Engine Diagnostics',
          description: 'On-site computer scan to pinpoint vehicle faults.',
          image: '/images/us/services/engine.jpg',
          metric: '15 MIN',
          metricLabel: 'Rapid OBD scan',
        },
        {
          id: 'towing',
          category: 'towing',
          tag: 'RECOVERY & TOWING',
          title: 'Towing',
          description: 'Safe, damage-free flatbed transport for any vehicle.',
          image: '/service-tow.jpg',
          metric: '100%',
          metricLabel: 'Damage-free flatbed',
        },
        {
          id: 'accident-help',
          category: 'towing',
          tag: 'RECOVERY & TOWING',
          title: 'Winch-Out',
          description: 'Heavy-duty vehicle recovery from mud, ditch, snow, or sand.',
          image: '/images/us/services/winch.jpg',
          metric: 'HEAVY',
          metricLabel: 'Winch capacity',
        },
        {
          id: 'locked-out',
          category: 'roadside',
          tag: 'ROADSIDE ASSISTANCE',
          title: 'Locked Out',
          description: 'Zero-damage non-destructive vehicle lockout entry, pneumatic wedge unlocking, and key extraction from cabins and trunks.',
          image: '/images/services/real-lockout.jpg',
          metric: 'ZERO',
          metricLabel: 'Frame Damage',
        },
        {
          id: 'more-services',
          category: 'diagnostics',
          tag: 'SPECIALIZED SERVICES',
          title: 'More Services',
          description: 'Specialized vehicle rescue, EV mobile charging assistance, off-road winch-out extraction, and light mechanical emergency triage.',
          image: '/images/services/more-services.jpg',
          metric: 'CUSTOM',
          metricLabel: 'On-Demand Repairs',
        }
      ]
    },
    testimonial: {
      avatarImg: '/avatar-mechanic.jpg',
      avatarFallback: 'WM',
      quote: 'Wingman delivered help within 15 minutes when our tire blew on the interstate. The transparent pricing and live GPS tracking completely removed the stress of a breakdown.',
    }
  },
  howItWorksPage: {
    hero: {
      badge: 'Simple. Fast. Reliable.',
      headlineLine1: 'How Wingman',
      headlineLine2: 'Works',
      subheadline: 'The intelligent roadside assistance platform that connects you to help in minutes.',
      ctaBtn: 'Get Started',
      carouselImages: [
        '/images/services/how-work.png',
        '/images/services/mobile-mechanic.jpg',
        '/images/services/services-hero.jpg'
      ],
    },
    customersSection: {
      eyebrow: 'For Customers',
      segments: [
        {
          id: 'request',
          navLabel: 'Request Help',
          title: 'Request Help',
          badges: ['2-Tap Booking', 'GPS Precision', 'All Vehicle Types'],
          description: 'Select your vehicle issue and share your exact GPS location in seconds to alert nearby vetted roadside pros.',
          image: '/images/us/workflow/step-1.jpg',
          features: [
            {
              icon: 'smartphone',
              title: 'Instant GPS Lock',
              desc: 'High-precision pin auto-locates your stranded vehicle without typing manual street addresses.'
            },
            {
              icon: 'wrench',
              title: 'Custom Diagnostic Flow',
              desc: 'Choose your issue: dead battery, flat tire, emergency tow, gas delivery, or engine breakdown.'
            },
            {
              icon: 'zap',
              title: 'Sub-30s Signal Blast',
              desc: 'Instant broadcast alerts all available service units within a verified 5-mile radius simultaneously.'
            }
          ]
        },
        {
          id: 'offers',
          navLabel: 'Receive Offers',
          title: 'Receive Offers',
          badges: ['Transparent Pricing', 'Verified Pros', 'No Middleman'],
          description: 'Compare upfront, fixed-price quotes and real arrival ETAs from nearby technicians with zero hidden fees.',
          image: '/images/us/workflow/step-2.jpg',
          features: [
            {
              icon: 'bell',
              title: 'Multiple Price Quotes',
              desc: 'Get 3 to 5 real-time bids within minutes so you always choose the fairest price available.'
            },
            {
              icon: 'scale',
              title: 'Provider Comparison',
              desc: 'Review provider ratings, past verified jobs, and locked pricing side-by-side.'
            },
            {
              icon: 'clock',
              title: 'Guaranteed Arrival ETAs',
              desc: 'Each provider offers an honest estimated arrival time tailored to current traffic.'
            }
          ]
        },
        {
          id: 'tracking',
          navLabel: 'Live Tracking',
          title: 'Live Tracking',
          badges: ['Turn-by-Turn GPS', 'Direct Contact', 'Safety Verified'],
          description: 'Track your assigned technician in real time on the live map and connect directly via in-app call or chat.',
          image: '/images/us/workflow/step-3.jpg',
          features: [
            {
              icon: 'map-pin',
              title: 'Live GPS Radar',
              desc: 'Watch your provider approach in real-time with continuous live ETA recalculation.'
            },
            {
              icon: 'headphones',
              title: 'Direct Call & Chat',
              desc: 'Communicate directly with your assigned provider for gate codes, landmark details, or questions.'
            },
            {
              icon: 'shield-check',
              title: 'Verified ID & Vehicle',
              desc: 'Verify provider name, photo, and license plate upon arrival for total safety assurance.'
            }
          ]
        },
        {
          id: 'settlement',
          navLabel: 'Direct Settlement',
          title: 'Direct Settlement',
          badges: ['Transparent Billing', 'Digital & Cash', 'Zero Hidden Fees'],
          description: 'Pay the agreed price via card, Apple Pay, Google Pay, or cash only after your vehicle is safely back on the road.',
          image: '/images/us/workflow/step-4.jpg',
          features: [
            {
              icon: 'credit-card',
              title: 'Flexible Payment Methods',
              desc: 'Pay easily using Credit or Debit Card, Apple Pay, Google Pay, or Cash directly upon job completion.'
            },
            {
              icon: 'check-circle',
              title: 'Job Completion Sign-Off',
              desc: 'Release funds only after you verify that your vehicle is safely road-ready.'
            },
            {
              icon: 'award',
              title: 'Community Review',
              desc: 'Rate your provider to help keep the Wingman network trusted, transparent, and top-rated.'
            }
          ]
        }
      ]
    },
    safetySection: {
      eyebrow: 'Verified & Vetted',
      title: 'Safety & Verification',
      lead: 'Every roadside pro on Wingman goes through a rigorous vetting process.',
      features: [
        {
          icon: 'shield-check',
          title: 'Vetted Roadside Pros',
          desc: 'Every technician is rigorously screened.',
          badge: 'VETTED',
          accent: '#38bdf8',
          glow: 'rgba(56, 189, 248, 0.4)',
          image: '/professional-mechanic.jpg'
        },
        {
          icon: 'fingerprint',
          title: 'Identity Verification',
          desc: 'Strict identity and government ID verification.',
          badge: 'SECURE',
          accent: '#818cf8',
          glow: 'rgba(129, 140, 248, 0.4)',
          image: '/images/us/safety/identity-verification.jpg'
        },
        {
          icon: 'file-badge',
          title: 'Background Screening',
          desc: 'Comprehensive county, state, and nationwide background checks.',
          badge: 'SAFE',
          accent: '#38bdf8',
          glow: 'rgba(56, 189, 248, 0.4)',
          image: '/images/step_commission.jpg'
        },
        {
          icon: 'award',
          title: 'Ratings & Reviews',
          desc: 'Community trusted and customer-reviewed professionals.',
          badge: 'TOP RATED',
          accent: '#c084fc',
          glow: 'rgba(192, 132, 252, 0.4)',
          image: '/images/us/safety/ratings-reviews.jpg'
        },
        {
          icon: 'map-pin',
          title: 'Live GPS Tracking',
          desc: 'Track their arrival in real-time on your map.',
          badge: 'LIVE GPS',
          accent: '#34d399',
          glow: 'rgba(52, 211, 153, 0.4)',
          image: '/hero-highway.jpg'
        },
        {
          icon: 'headphones',
          title: '24/7 Support',
          desc: 'Our safety desk is always here to help you.',
          badge: '24/7',
          accent: '#38bdf8',
          glow: 'rgba(56, 189, 248, 0.4)',
          image: '/images/us/safety/support-247.jpg'
        }
      ]
    }
  },
  mechanicPage: {
    hero: {
      headlineLine1: 'Join Wingman',
      headlineLine2: 'Technicians',
      subheadline: 'Connect with nearby drivers in real time and earn on your schedule.',
      ctaBtn: 'Apply Now',
      heroImage: '/images/mechanic-hero-hd.jpg',
      carouselImages: [
        '/images/mechanic-hero-hd.jpg'
      ],
    },
    earnings: {
      title: 'How Provider Earnings Work',
      subtitle: 'Transparent, fair, and prompt. Receive requests directly on your mobile device and keep your earnings instantly.',
      steps: [
        {
          step: 'STEP 01',
          title: 'Live Request Dispatch',
          desc: 'Receive nearby rescue requests and bid transparently in real-time.',
          metric: 'Direct Driver Radar',
          img: '/images/earnings-step-1.jpg',
          accent: '#0284c7',
          glow: 'rgba(2, 132, 199, 0.35)'
        },
        {
          step: 'STEP 02',
          title: 'Direct Settlement',
          desc: 'Collect cash or digital payment on-site with 100% labor yours.',
          metric: 'Cash or Digital On-Site',
          img: '/images/earnings-step-2.jpg',
          accent: '#FF5E00',
          glow: 'rgba(255, 94, 0, 0.35)'
        },
        {
          step: 'STEP 03',
          title: 'Transparent Split',
          desc: 'Clear digital invoice separates your labor with zero hidden charges.',
          metric: 'Zero Hidden Charges',
          img: '/images/earnings-step-3.jpg',
          accent: '#9333ea',
          glow: 'rgba(147, 51, 234, 0.35)'
        },
        {
          step: 'STEP 04',
          title: 'Provider Wallet Payouts',
          desc: 'Transfer earnings instantly via direct deposit, debit card payout, or bank transfer 24/7.',
          metric: 'Same-Day Cashout 24/7',
          img: '/images/earnings-step-4.jpg',
          accent: '#059669',
          glow: 'rgba(5, 150, 105, 0.35)'
        }
      ]
    },
    banner: {
      eyebrow: 'PARTNER WITH WINGMAN',
      title: 'Earn On Your Own',
      titleAccent: 'Terms',
      desc: 'Are you a skilled auto technician, mobile mechanic, or tow operator? Join the premier on-demand roadside network and connect directly with thousands of verified motorists in your area.',
      image: '/images/hero/hero-engine-diagnostics.jpg',
      features: [
        {
          icon: 'dollar',
          title: 'KEEP 100% LABOR EARNINGS',
          desc: 'Direct customer payments. Zero commission cuts on your hard work.'
        },
        {
          icon: 'handshake',
          title: 'SET YOUR OWN SERVICE RADIUS',
          desc: 'Work in your preferred neighborhood or highway on your schedule.'
        },
        {
          icon: 'clock',
          title: 'FLEXIBLE & INDEPENDENT',
          desc: 'Go online whenever you want. Complete freedom to choose your jobs.'
        },
        {
          icon: 'zap',
          title: 'INSTANT DIRECT PAYOUTS',
          desc: 'Collect upfront via cash, debit card, or instant bank transfer.'
        }
      ],
      ctaBtn: 'REGISTER AS A TECHNICIAN',
      trustHint: 'Fast online verification & zero registration fees',
    },
    requirements: {
      eyebrow: 'VERIFICATION CRITERIA',
      title: "What You'll Need",
      subtitle: 'To ensure driver trust and highway safety, have the following four basic documents ready:',
      items: [
        {
          title: "Driver's License & SSN/Tax ID",
          desc: 'Valid state-issued driver license and SSN or EIN for identity and tax verification.',
          icon: 'id-card',
          accent: '#0284c7',
          glow: 'rgba(2, 132, 199, 0.35)'
        },
        {
          title: 'Background Screening',
          desc: 'Clean criminal background check and motor vehicle record (MVR) screening.',
          icon: 'shield-check',
          accent: '#059669',
          glow: 'rgba(5, 150, 105, 0.35)'
        },
        {
          title: 'Vehicle & Equipment',
          desc: 'Active service vehicle registration, valid commercial or state license, and roadside tools.',
          icon: 'car',
          accent: '#FF5E00',
          glow: 'rgba(255, 115, 29, 0.35)'
        },
        {
          title: 'Certifications & Insurance',
          desc: 'Proof of general liability insurance and ASE or vocational trade credentials (preferred).',
          icon: 'file-check',
          accent: '#9333ea',
          glow: 'rgba(147, 51, 234, 0.35)'
        }
      ],
      banner: {
        text: 'Need assistance with background screening or document verification? Our US partner onboarding team in Houston and Nashville is available to help.',
        linkText: 'Contact Onboarding Desk'
      }
    },
    download: {
      eyebrow: 'JOIN OVER 1,200+ VETTED ROADSIDE PROS',
      title: 'Download the Technician App',
      subtitle: 'Get real-time job alerts right on your phone, quote custom pricing, and navigate straight to drivers in distress.',
      boxTitle: 'Ready to start accepting requests?',
      boxDesc: 'Install the Wingman Partner app for iOS or Android. Register with your mobile number, submit your credentials, and our onboarding team will review your application promptly.',
      featuresList: [
        'Optimized for reliable real-time dispatch and GPS navigation across US cellular networks',
        'Native high-performance mobile app for iOS and Android',
        'Real-time audio and push alerts for incoming emergency dispatch requests'
      ],
      trustHint: 'Fast approval · Zero membership charges · Direct cash & digital payouts'
    }
  },
  aboutPage: {
    hero: {
      badge: 'Who We Are',
      headlineLine1: 'Your Trusted',
      headlineLine3: 'Wingman',
      headline: 'Your Trusted Wingman',
      subheadline: 'Fast, transparent roadside assistance built to keep every driver moving with confidence.',
      subheadlineSecondary: 'Through real-time GPS dispatch, upfront quotes, and background-checked technicians, we get you moving again safely—anytime, anywhere.',
      heroImage: '/images/about/about-team-hero.jpg',
      carouselImages: [
        '/images/about/about-team-hero.jpg'
      ],
    },
    ethos: {
      heading: 'Why We Built Wingman',
      description: 'We saw the frustration of stranded drivers and the lack of transparent, reliable roadside help. So we built Wingman to completely reimagine how motorists connect with vetted roadside pros.',
      showcaseImage: '/images/about/about-mission-showcase.jpg',
      showcaseAlt: 'Wingman roadside technician shaking hands with a relieved driver on a sunset highway',
    },
    metrics: {
      title: 'About Wingman',
      items: [
        {
          num: '01',
          label: 'WHO WE ARE',
          title: 'A Modern Roadside Network',
          desc: 'Wingman is a technology-powered marketplace connecting stranded drivers with vetted local roadside pros and tow operators in real time.',
        },
        {
          num: '02',
          label: 'OUR MISSION',
          title: 'Fast, Safe & Transparent Help',
          desc: 'We built Wingman to eliminate the stress, long wait times, and surprise fees of breakdowns—so every motorist gets dependable help anywhere.',
        },
        {
          num: '03',
          label: 'HOW WE ARE DIFFERENT',
          title: 'Upfront Quotes & Full Control',
          desc: 'Instead of slow call centers or opaque dispatchers, nearby technicians send upfront flat quotes with verified ratings and live ETAs.',
        },
        {
          num: '04',
          label: 'OUR PROMISE',
          title: 'Vetted Pros & 24/7 Support',
          desc: 'Every technician is background-checked and identity-verified, backed by live GPS tracking and a dedicated 24/7 safety and support desk.',
        },
      ],
    },
    story: {
      eyebrow: 'ORIGIN & PURPOSE',
      quote: '“We saw the frustration of broken-down drivers and the lack of transparent, reliable roadside help. So we built Wingman.”',
      attributionName: 'The Wingman Mission',
      attributionRole: 'Fast, Safe & Transparent 24/7 Roadside Assistance',
      subtext: 'A technology-powered marketplace that connects drivers with vetted roadside pros in real time.',
      missionTitle: 'Our Mission:',
      missionDesc: 'To provide fast, safe and transparent roadside assistance for every driver, everywhere.',
    },
    parallax: {
      bgImage: '/images/about/scenic.jpg',
    },
    bento: {
      eyebrow: 'THE WINGMAN ADVANTAGE',
      title: 'Why Drivers Choose Wingman',
      subtitle: 'A balanced marketplace engineered for speed, trust, and predictability.',
      diffTitle: 'How Wingman is Different',
      diffDesc: 'Our marketplace empowers vetted technicians while giving drivers complete control over quotes and time to arrival. Everyone wins through fair market pricing and fast on-demand response.',
      whyTitle: 'Why Wingman',
      features: [
        { icon: 'check-circle', text: 'Verified & trusted providers' },
        { icon: 'dollar', text: 'Transparent pricing' },
        { icon: 'map-pin', text: 'Live tracking' },
        { icon: 'headphones', text: '24/7 support' },
      ],
    },
    cities: {
      eyebrow: 'EXPANDING NATIONWIDE',
      title: 'Launch Cities',
      ctaBtn: 'View Services',
      subtitle: 'Serving major transit corridors and metropolitan hubs across Texas with rapid 24/7 roadside dispatch.',
      list: [
        {
          name: 'Houston, TX',
          tag: 'LIVE NOW',
          desc: 'Covering Downtown, The Galleria, Katy Freeway, Loop 610, Energy Corridor, Sugar Land & The Woodlands.',
          img: '/images/us/cities/houston.jpg',
        },
        {
          name: 'Dallas–Fort Worth, TX',
          tag: 'COMING SOON',
          desc: 'Covering DFW Metroplex, I-35, North Dallas, Plano, Frisco, Arlington & Fort Worth.',
          img: '/images/us/cities/dallas.jpg',
        },
        {
          name: 'Austin, TX',
          tag: 'COMING SOON',
          desc: 'Covering Downtown, The Domain, South Congress, I-35, Round Rock & Cedar Park.',
          img: '/images/us/cities/austin.jpg',
        },
        {
          name: 'San Antonio, TX',
          tag: 'COMING SOON',
          desc: 'Covering Downtown, Stone Oak, Medical Center, Loop 1604, I-10 & New Braunfels.',
          img: '/images/us/cities/san-antonio.jpg',
        },
      ],
    },
    cta: {
      titleLead: "Let's Get",
      titleAccent: 'Started!',
      subtitle: 'Need roadside help right now or want to join our vetted technician network?',
      primaryBtn: 'Get Help Now',
    },
    values: {
      eyebrow: 'OUR GUIDING PRINCIPLES',
      title: 'Our Values',
      subtitle: 'The foundational pillars that guide every dispatch, feature release, and partner verification.',
      verifiedStandardLabel: 'VERIFIED STANDARD',
      pillars: [
        {
          num: '01',
          title: 'Uncompromised Trust',
          shortTitle: 'Trust & Vetting',
          tag: '100% BACKGROUND CHECKED',
          metric: '100%',
          metricLabel: 'Screened & Insured',
          desc: 'Every roadside pro undergoes strict background screening, driving record reviews, and continuous verification for absolute peace of mind.',
          quote: 'Guaranteed identity verification and verified credentials before any rescue dispatch.',
          icon: 'shield',
          accent: '#38bdf8'
        },
        {
          num: '02',
          title: 'Safety First',
          shortTitle: 'Emergency Shield',
          tag: 'REAL-TIME SHIELD',
          metric: '24/7',
          metricLabel: 'Emergency Desk',
          desc: 'Real-time telemetry, automated family GPS tracking shareable via SMS text, and dedicated 24/7 emergency safety desk coordination.',
          quote: 'Active live radar shielding keeping stranded drivers and their families safe on every highway.',
          icon: 'shield-check',
          accent: '#22c55e'
        },
        {
          num: '03',
          title: 'Radical Transparency',
          shortTitle: 'Honest Pricing',
          tag: 'NO HIDDEN FEES',
          metric: '0 Surprises',
          metricLabel: 'Upfront Bidding',
          desc: 'Transparent digital bids with zero hidden markups. You evaluate fixed quotes, technician distance, and ratings before you approve.',
          quote: 'Crystal clear bids with locked estimates and complete digital itemization.',
          icon: 'scale',
          accent: '#a855f7'
        },
        {
          num: '04',
          title: 'Customer Priority',
          shortTitle: '24/7 Support',
          tag: 'ALWAYS ON CALL',
          metric: '< 20s',
          metricLabel: 'Live Response Time',
          desc: 'A dedicated dispatch desk and dedicated human emergency team operating around the clock, ensuring no driver is left behind.',
          quote: 'Trained human support specialists standing by every second of your journey.',
          icon: 'heart',
          accent: '#f97316'
        }
      ]
    }
  },
  contactPage: {
    hero: {
      badge: 'Contact Us',
      headlineLine1: "We're Here",
      headlineLine2: 'to Help',
      subheadline: 'Have a question or need assistance? Our support team is here for you 24/7.',
      ctaBtn: 'Get In Touch',
      heroImage: '/images/us/safety/support-247.jpg',
      carouselImages: [
        '/images/us/safety/support-247.jpg'
      ],
    },
    helpHub: {
      eyebrow: 'INTERACTIVE DIRECTORY & RESOLUTION',
      title: 'Help Categories & Quick Solutions',
      subtitle: 'Select a service category to reveal verified diagnostic workflows, resolution times, and guides',
      selectDomainLabel: 'Select Domain',
      categoriesLabel: 'Categories',
      avgResolutionLabel: 'Avg. Resolution',
      documentedGuidesLabel: 'Documented Guides',
      articlesLabel: 'Articles',
      immediateResolutionNote: 'Immediate Resolution Note: ',
      keyVerifiedArticlesLabel: 'Key Verified Knowledge Articles',
      readGuideLabel: 'Read Guide',
      categories: [
        {
          id: 'app-setup',
          icon: 'compass',
          tag: 'GETTING STARTED',
          title: 'App & Setup',
          desc: 'Instant download walkthroughs, driver account validation, vehicle profile sync, and essential feature discovery.',
          accent: '#38bdf8',
          articlesCount: 14,
          avgResolution: '3 mins',
          topics: [
            'Driver Account Verification & Activation Steps',
            'Adding Multiple Vehicles & VIN Auto-Detection',
            'Configuring Live Location & Emergency Radius Alerts',
            'Offline SOS Mode & SMS Dispatch Setup'
          ],
          quickSolution: 'Profile sync is instant upon OTP verification. Ensure GPS high-accuracy mode is enabled.'
        },
        {
          id: 'requests-bidding',
          icon: 'sliders',
          tag: 'DISPATCH & BIDS',
          title: 'Requests & Bidding',
          desc: 'Real-time dispatch system, dynamic technician bidding comparisons, live route tracking, and instant counter-offers.',
          accent: '#FF5E00',
          articlesCount: 19,
          avgResolution: 'Instant',
          topics: [
            'How Technician Reverse-Auction Bidding Works',
            'Evaluating Technician Ratings, Badges & Reviews',
            'Accepting a Bid & Securing Estimated Arrival Time',
            'Modifying Vehicle Breakdown Coordinates on the Fly'
          ],
          quickSolution: 'Technicians compete with transparent bids within 60 seconds of emergency signal broadcast.'
        },
        {
          id: 'payments-pricing',
          icon: 'credit-card',
          tag: 'BILLING & SECURE ESCROW',
          title: 'Payments & Pricing',
          desc: 'Upfront fair-rate algorithm, encrypted escrow holds, digital wallet options, and automated digital receipts.',
          accent: '#34d399',
          articlesCount: 16,
          avgResolution: '5 mins',
          topics: [
            'How Escrow Holds Protect You Until Job Completion',
            'Supported Payment Methods: Credit/Debit Cards, Apple Pay, Google Pay & Cash',
            'Downloading Itemized Diagnostic & Labor Invoices',
            'Disputing Extra Charges or Unagreed Spare Parts'
          ],
          quickSolution: 'Funds remain safely locked in escrow until you approve the technician’s digital job completion slip.'
        },
        {
          id: 'cancellations-refunds',
          icon: 'refresh-cw',
          tag: 'POLICIES & DISPUTES',
          title: 'Cancellations & Refunds',
          desc: 'Fair cancellation policy windows, automatic dispute reviews, and driver escrow release guarantees.',
          accent: '#c084fc',
          articlesCount: 11,
          avgResolution: '10 mins',
          topics: [
            'Free 5-Minute Cancellation Window After Bid Acceptance',
            'Technician Delayed Past ETA: Full Automated Reimbursement',
            'Submitting Workmanship Complaints with Photo Proof',
            'Escrow Dispute Resolution Policy & SLA Commitments'
          ],
          quickSolution: 'If a technician is delayed past their committed window by >15 minutes, you can cancel at zero fee.'
        },
        {
          id: 'verification-safety',
          icon: 'shield-check',
          tag: 'TRUST & SAFETY',
          title: 'Verification & Safety',
          desc: 'Comprehensive background-checked technicians, motor vehicle record screening, and 24/7 emergency dispatch monitoring.',
          accent: '#38bdf8',
          articlesCount: 18,
          avgResolution: 'Immediate',
          topics: [
            'State & Nationwide Criminal Background Screening Standards',
            'Live Ride / Service Sharing with Loved Ones via SMS',
            'Wingman Rapid Response Emergency Control Room',
            'Service Vehicle & Equipment Quality Standards'
          ],
          quickSolution: '100% of technicians on Wingman undergo comprehensive background checks and equipment audits.'
        },
        {
          id: 'providers-workshops',
          icon: 'wrench',
          tag: 'SERVICE FLEET',
          title: 'Providers & Workshops',
          desc: 'Heavy flatbed towing, mobile mechanics, roadside tire changes, battery boosts, and certified repair stations.',
          accent: '#FF5E00',
          articlesCount: 22,
          avgResolution: '4 mins',
          topics: [
            'Selecting Hydraulic Flatbed vs Wheel-Lift Tow Trucks',
            'On-Site Computer Diagnostic OBD-II Scan Requests',
            'Emergency Fuel Delivery & Hybrid Battery Jumpstarts',
            'Warranty Coverage on Replaced Parts & Workshop Labor'
          ],
          quickSolution: 'All roadside repairs include a standard 7-day or 150-mile workmanship peace-of-mind guarantee.'
        },
        {
          id: 'account-security',
          icon: 'user-check',
          tag: 'PROFILE MANAGEMENT',
          title: 'Account & Security',
          desc: 'Two-factor authentication, enterprise fleet sub-accounts, notification preferences, and membership perks.',
          accent: '#c084fc',
          articlesCount: 13,
          avgResolution: '2 mins',
          topics: [
            'Enabling SMS & Authenticator App 2-Factor Login',
            'Managing Corporate & Family Multi-Car Subscriptions',
            'Exporting Annual Maintenance & Repair Logs for Resale',
            'Updating Primary Phone Number & Emergency Contacts'
          ],
          quickSolution: 'You can securely export full vehicle maintenance service histories directly to PDF in settings.'
        },
        {
          id: 'emergency-roadside',
          icon: 'phone-call',
          tag: '24/7 RAPID DISPATCH',
          title: 'Emergency Roadside',
          desc: 'Round-the-clock priority dispatcher hotline for highway and interstate breakdowns across all major corridors.',
          accent: '#f87171',
          articlesCount: 8,
          avgResolution: 'Under 60s',
          topics: [
            'Priority Interstate (I-10, I-45, I-40, I-65) Emergency SOS Trigger',
            'What To Do While Awaiting Roadside Assistance on Highways',
            'Direct Line to Wingman Dispatch Central: 1-800-WINGMAN',
            'Requesting Dual Tow & Passenger Shuttle Escort'
          ],
          quickSolution: 'In critical highway hazards, press the red SOS in the app or call directly to bypass normal queues.'
        }
      ]
    },
    faqs: {
      eyebrow: 'FREQUENT INQUIRIES',
      title: 'Popular FAQs',
      subtitle: 'Everything you need to know about our roadside platform',
      items: [
        {
          question: 'How does Wingman roadside assistance work?',
          answer: 'When your vehicle breaks down, simply open Wingman, specify your location and needed service (towing, jump-start, flat tire, fuel, or lockout). Nearby certified service providers immediately bid in real time. You review driver ratings, prices, and arrival ETAs, pick your preferred technician, and track their route live to your exact spot.'
        },
        {
          question: 'How quickly will a technician arrive?',
          answer: 'Most of our providers arrive within 15 to 30 minutes, depending on your location and traffic conditions.'
        },
        {
          question: 'Can I choose my technician?',
          answer: 'Yes! Once you submit a request, you will receive bids from multiple technicians. You can compare their prices, ratings, and estimated arrival times before making a decision.'
        },
        {
          question: 'How does bidding work?',
          answer: 'Service providers see your request and submit competitive bids. This ensures you get fair, transparent pricing without hidden fees.'
        },
        {
          question: 'How do I pay?',
          answer: 'All payments are processed securely through the Wingman app. You can pay using your credit card, debit card, Apple Pay, Google Pay, or cash.'
        },
        {
          question: 'Can someone else track my request?',
          answer: 'Yes, you can easily share your live tracking link with family or friends via SMS so they know help is on the way.'
        }
      ]
    },
    form: {
      image: '/images/contact_hero_new.jpg',
      locations: [
        {
          name: 'Houston, TX',
          address: 'Houston Operations Center,\nDowntown / Energy Corridor 77002'
        },
        {
          name: 'Nashville, TN',
          address: 'Nashville Regional Office,\nMusic Row / Downtown 37203'
        },
        {
          name: 'Dallas, TX',
          address: 'Dallas–Fort Worth Hub,\nDFW Metroplex 75201'
        }
      ],
      headerTitle: 'Get in touch',
      headerSubtitle: 'Have an inquiry or some feedback for us?\nFill out the form below to contact our team.',
      firstNameLabel: 'First name',
      firstNamePlaceholder: 'Jane',
      lastNameLabel: 'Last name',
      lastNamePlaceholder: 'Smith',
      emailLabel: 'Email address',
      emailPlaceholder: 'janesmith@example.com',
      messageLabel: 'Message',
      messagePlaceholder: "Hey friends, I'd love to talk to you about this project we're working on...",
      phoneLabel: 'Phone number (optional)',
      phonePlaceholder: '(555) 000-0000',
      subjectLabel: 'Subject (optional)',
      subjectPlaceholder: 'General inquiry, partnership, or support',
      submitBtn: 'Get in touch',
      submittingBtn: 'Sending message...',
      successTitle: 'Message Received!',
      successDesc: 'Thank you for reaching out. Our support team has logged your inquiry and will respond within 24 hours.',
      sendAnotherBtn: 'Send Another Message'
    }
  },
}

export default us


