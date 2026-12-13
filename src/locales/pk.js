// Pakistan (PK) Locale — Wingman
// Contains all current hard-coded homepage text extracted verbatim.

export const pk = {
  region: 'pk',
  currency: 'PKR',
  currencySymbol: 'Rs.',
  meta: {
    title: 'Wingman — 24/7 Emergency Roadside Assistance & Verified Dispatch',
    description: 'Wingman — The premier 24/7 on-demand roadside assistance and peer-to-peer mechanic dispatch network. Flat tire change, battery jumpstart, emergency fuel delivery, engine diagnostics & towing.',
    lang: 'en-PK',
  },
  nav: {
    brandTag: 'HELP IS ON THE WAY',
    links: [
      { label: 'Home', href: '/' },
      { label: 'Services', href: '/services', hasDropdown: true },
      { label: 'For Mechanics', href: '/mechanic' },
      { label: 'About Us', href: '/about' },
      { label: 'Contact Us', href: '/contact' },
    ],
    megaDiscoverTitle: "Discover Wingman's\nServices",
    megaRightLabel: 'SERVICES',
    megaServices: [
      {
        id: 'flat-tire',
        title: 'Tire Repair',
        subtitle: 'Highest-rated, prompt & efficient assistance',
        href: '/services#flat-tire',
        iconName: 'CircleDot',
      },
      {
        id: 'towing',
        title: 'Towing',
        subtitle: 'Flatbed hydraulic lift for cars, EVs & motorcycles',
        href: '/services#towing',
        iconName: 'Truck',
      },
      {
        id: 'dead-battery',
        title: 'Battery Jumpstart',
        subtitle: 'Rapid heavy-duty booster & alternator health scan',
        href: '/services#dead-battery',
        iconName: 'Zap',
      },
      {
        id: 'locked-out',
        title: 'Locked Out',
        subtitle: 'Zero-damage non-destructive vehicle entry & keys',
        href: '/services#locked-out',
        iconName: 'KeyRound',
      },
      {
        id: 'out-of-gas',
        title: 'Emergency Fuel',
        subtitle: 'Direct high-grade fuel brought straight to your GPS',
        href: '/services#out-of-gas',
        iconName: 'Fuel',
      },
      {
        id: 'engine-trouble',
        title: 'Engine Diagnostics',
        subtitle: 'OBD-II computer scan & roadside mechanical repair',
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
    subtext: 'Connect instantly with verified mechanics',
    getHelpBtn: 'Get Help Now',
    watchVideoBtn: 'Watch Video',
    badges: [
      { text: 'Verified Mechanics', icon: 'shield' },
      { text: '15-20 Min Arrival', icon: 'clock' },
      { text: 'Competitive Offers', icon: 'dollar' },
    ],
    images: [
      {
        id: 'roadside-assist',
        image: '/service-tow.jpg',
        fallbackImage: '/Sunset-Tow-Truck.png',
        alt: 'Wingman roadside tow truck assisting a driver at sunset',
      },
      {
        id: 'handshake-trust',
        image: '/images/hero/hero-oil-fluid-service.jpg',
        fallbackImage: '/oil-change.jpg',
        alt: 'Verified mechanic performing precision oil and fluid service',
      },
      {
        id: 'mechanic-engine',
        image: '/images/hero/hero-engine-diagnostics.jpg',
        fallbackImage: '/engine-re.jpg',
        alt: 'Certified mechanic inspecting and diagnosing vehicle engine',
      },
      {
        id: 'roadside-tire',
        image: '/images/hero/hero-tire-assist.jpg',
        fallbackImage: '/service-tyre.jpg',
        alt: 'Roadside technician replacing a flat tire on location',
      },
      {
        id: 'roadside-battery',
        image: '/images/hero/hero-battery-jumpstart.jpg',
        fallbackImage: '/bettry-start.jpg',
        alt: 'Technician jump-starting and testing a car battery',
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
        isFloat: false,
        unit: 'MIN',
        desc: 'Rapid GPS dispatch across all major city highways & ring roads.',
        status: 'FASTEST: 8 MIN (LAHORE)',
        iconName: 'Zap',
        image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?q=80&w=900&auto=format&fit=crop',
      },
      {
        id: 2,
        title: 'VERIFIED MECHANICS',
        metric: '100',
        targetNum: 100,
        isFloat: false,
        unit: '%',
        desc: 'CNIC, biometric identity & criminal background clearance.',
        status: 'NADRA & POLICE CLEARED',
        iconName: 'ShieldCheck',
        image: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?q=80&w=900&auto=format&fit=crop',
      },
      {
        id: 3,
        title: 'TRANSPARENT PRICING',
        metric: '100',
        targetNum: 100,
        isFloat: false,
        unit: '% UPFRONT',
        desc: 'See fixed quotes before you confirm. Zero surprise roadside charges.',
        status: 'NO HIDDEN CHARGES',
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
        desc: 'Trusted by over 50,000 stranded motorists across the world.',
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
            title: 'Tire Repair',
            shortDesc: 'Quick on-site puncture repair and tire replacement.',
            metric: '24/7',
            metricLabel: 'Roadside support',
            image: '/tire-change.jpg',
            iconName: 'CircleDot',
            priceTag: '',
          },
          {
            id: 'battery-jumpstart',
            tag: 'ROADSIDE ASSISTANCE',
            title: 'Battery Jumpstart',
            shortDesc: 'Instant power jumpstart to get you moving.',
            metric: '12V',
            metricLabel: 'Heavy-duty jump',
            image: '/bettry-start.jpg',
            iconName: 'Zap',
            priceTag: '',
          },
          {
            id: 'emergency-fuel',
            tag: 'ROADSIDE ASSISTANCE',
            title: 'Emergency Fuel',
            shortDesc: 'Direct fuel delivery straight to your vehicle.',
            metric: '5–10L',
            metricLabel: 'Direct GPS delivery',
            image: '/oil-change.jpg',
            iconName: 'Fuel',
            priceTag: '',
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
            image: '/engine-re.jpg',
            iconName: 'Gauge',
            priceTag: '',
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
            priceTag: '',
          },
          {
            id: 'winch-recovery',
            tag: 'RECOVERY & TOWING',
            title: 'Winch & Recovery',
            shortDesc: 'Heavy-duty vehicle recovery from mud, ditch, or sand.',
            metric: 'HEAVY',
            metricLabel: 'Winch capacity',
            image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?q=80&w=900&auto=format&fit=crop',
            iconName: 'ShieldAlert',
            priceTag: '',
          },
        ],
      },
    ],
  },
  workflow: {
    title: 'Back on the road in 4 simple steps',
    subtitle: 'Fast roadside repairs from verified mechanics, tracked right to your location.',
    steps: [
      {
        num: '01',
        phase: 'DISCOVERY',
        iconName: 'AlertCircle',
        title: 'Select your issue',
        tagline: 'Instant 2-tap diagnostic',
        description: 'Choose your vehicle problem — tyre puncture, dead battery, emergency towing, lockout, fuel refill or engine check in just two taps.',
        image: '/step-1-select-issue.jpg',
        features: ['Instant GPS pin', '2-tap request', 'All car models'],
      },
      {
        num: '02',
        phase: 'COMPETITION',
        iconName: 'Radio',
        title: 'Mechanics bid nearby',
        tagline: 'Direct, fair bidding',
        description: 'Verified mechanics within 5km receive your signal immediately and send live transparent price quotes with exact arrival ETAs.',
        image: '/step-2-mechanic-bid.jpg',
        features: ['Nearby radius', 'Upfront pricing', 'Live arrival ETA'],
      },
      {
        num: '03',
        phase: 'TRANSPARENCY',
        iconName: 'Navigation',
        title: 'Choose & track live',
        tagline: 'Real-time GPS routing',
        description: 'Compare bids by price, rating, and ETA. Select your preferred provider and track their service vehicle in real time on the live map.',
        image: '/step-3-track-live.jpg',
        features: ['Rating & reviews', 'Live GPS route', 'Direct chat / call'],
      },
      {
        num: '04',
        phase: 'RESOLUTION',
        iconName: 'Wallet',
        title: 'Pay the agreed price',
        tagline: 'Zero hidden surprises',
        description: 'Pay the exact locked bid via Cash, JazzCash, EasyPaisa, or Card only after your vehicle has been safely diagnosed and repaired.',
        image: '/step-4-pay-price.jpg',
        features: ['No hidden charges', 'Cash or digital', 'Safety guaranteed'],
      },
    ],
  },
  coverage: {
    eyebrow: 'NATIONWIDE COVERAGE NETWORK',
    title: 'Available in Key Cities',
    titleAccent: '',
    subtitle: 'Verified local mechanics on active standby across all major highways and city routes 24/7.',
    expandingText: 'Expanding to 10 more cities soon',
    cities: [
      {
        name: 'Lahore',
        status: 'LIVE NOW',
        image: '/city-lahore.jpg',
        areas: 'Covering Ring Road, DHA, Gulberg, Johar Town, Bahria Town, Mall Road & Motorway M-2 Toll',
        activeMechanics: '140+',
        mechanicsLabel: 'Active Mechanics',
        avgArrival: '16 min',
      },
      {
        name: 'Karachi',
        status: 'LIVE NOW',
        image: '/city-karachi.jpg',
        areas: 'Covering Clifton, DHA, Shahrah-e-Faisal, Gulshan, North Nazimabad & Korangi Industrial Area',
        activeMechanics: '210+',
        mechanicsLabel: 'Active Mechanics',
        avgArrival: '18 min',
      },
      {
        name: 'Islamabad & Pindi',
        status: 'LIVE NOW',
        image: '/city-islamabad.jpg',
        areas: 'Covering Blue Area, F/G/E Sectors, Expressway, Saddar, Bahria Phase 1–8 & Kashmir Highway',
        activeMechanics: '95+',
        mechanicsLabel: 'Active Mechanics',
        avgArrival: '20 min',
      },
    ],
    requestModal: {
      badge: 'EXPANSION RADAR',
      title: 'Request Coverage in Your City',
      subtitle: 'Help us decide where Wingman expands next. Tell us where you need fast roadside help and get notified the day we launch.',
      cityLabel: 'City, Region or Area',
      cityPlaceholder: 'e.g. Faisalabad, Multan, Sialkot, Peshawar...',
      emailLabel: 'Email Address',
      emailPlaceholder: 'you@example.com',
      emailHelp: 'We will only email you when certified mechanics go live in your area.',
      phoneLabel: 'Phone Number (Optional)',
      phonePlaceholder: '+92 300 1234567',
      roleLabel: 'I am a:',
      roles: {
        driver: 'Driver / Car Owner',
        mechanic: 'Mechanic / Technician',
        business: 'Fleet / Business',
      },
      notesLabel: 'Key highway or area (Optional)',
      notesPlaceholder: 'e.g. GT Road, Motorway M-3, Ring Road...',
      submitBtn: 'Notify Me When Launched',
      submittingBtn: 'Submitting Request...',
      skipBtn: 'Or submit city vote without email',
      successTitle: "You're on the priority list!",
      successDesc: "We've recorded your request for {city}. You will receive a launch notification as soon as Wingman coverage is activated.",
      successClose: 'Done',
    },
  },
  safety: {
    title: 'Your safety comes',
    titleAccent: 'first',
    subtitle: 'Every rescue is secured with verified responders and 24/7 emergency support.',
    pillars: [
      {
        id: 'cnic',
        badge: '100% VETTED',
        badgeClass: 'sft-pillar-badge--green',
        accent: '#FF731D',
        glow: 'rgba(255, 115, 29, 0.4)',
        title: 'NADRA CNIC & Police Character Clearance',
        desc: 'Verified and background-checked for your safety.',
      },
      {
        id: 'gps',
        badge: 'LIVE GPS',
        badgeClass: 'sft-pillar-badge--blue',
        accent: '#38BDF8',
        glow: 'rgba(56, 189, 248, 0.4)',
        title: '1-Tap WhatsApp Family Live Tracking',
        desc: 'Instant location sharing with your loved ones.',
      },
      {
        id: 'sos',
        badge: 'INSTANT DISPATCH',
        badgeClass: 'sft-pillar-badge--red',
        accent: '#ef4444',
        glow: 'rgba(239, 68, 68, 0.4)',
        title: 'Direct Highway Police & SOS Hotline',
        desc: 'Quick help when you need it most.',
      },
      {
        id: 'escrow',
        badge: 'ZERO RISK',
        badgeClass: 'sft-pillar-badge--purple',
        accent: '#a855f7',
        glow: 'rgba(168, 85, 247, 0.4)',
        title: 'Inspect First, Pay Only When Satisfied',
        desc: 'Your safety, verified before you pay.',
      },
    ],
    telemetry: {
      protocolVal: 'NADRA & Motorway 130 Linked',
      privacyVal: '256-Bit Encrypted Link',
      paymentVal: 'Locked Upfront · Zero Surprises',
    },
    toasts: {
      shareTitle: 'Live GPS Share Link Generated!',
      shareDesc: 'WhatsApp tracking link with mechanic plate LED-8291 ready to send.',
      sosTitle: 'Connecting Emergency SOS Protocol...',
      sosDesc: 'Broadcasting GPS coordinates to Motorway Police 130 & 24/7 Safety Desk.',
    },
  },
  download: {
    title: 'Get Wingman on your phone',
    subtitle: 'Download the free app now to access instant roadside dispatch whenever you need help on the road.',
    trust: 'Free download · No subscription · Pay only when you need rescue',
    appStoreText: 'App Store',
    googlePlayText: 'Google Play',
  },
  footer: {
    brandWordmark: 'WINGMAN',
    copyright: 'Wingman Technologies (Pvt) Ltd. All rights reserved.',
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
        { label: 'Partner as Mechanic', href: '/mechanic', badge: 'Earn with us' },
        { label: 'Customer & Mechanic Login', href: '/login' },
        { label: 'Register New Account', href: '/signup' },
        { label: 'Contact Help Center', href: '/contact' },
      ],
      support: [
        { label: 'support@wingman-llc.com', href: 'mailto:support@wingman-llc.com', isExternal: true },
        { label: 'Contact & Inquiry Form', href: '/contact' },
      ],
    },
    meta: {
      availabilityLabel: 'AVAILABILITY',
      availabilityValue: '24/7 / 365 Nationwide',
      etaLabel: 'RESPONSE TIME',
      etaValue: '15–20 Minutes Rapid Dispatch',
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
      subtitle: 'High-availability dispatch networks providing instant driver relief and telemetry monitoring across all expressways.',
      chip: 'Real-time GPS Radar',
      headline: 'Live Dispatch Radar & Smart Routing',
      body: 'Our system matches stranded motorists with nearby vetted towing fleets, tire specialists, and jumpstart vans within seconds.',
      stat1Num: '18 MIN',
      stat1Label: 'Avg. Response Time',
      stat2Num: '99.4%',
      stat2Label: 'Dispatch Reliability',
      overlayHead: 'DISPATCH TELEMETRY ACTIVE',
      overlayVal: 'LIVE FLEET: 450+ MECHANICS',
    },
    showcase: {
      title: 'Manage every breakdown efficiently.',
      subtitle: 'From emergency tire patching to heavy hydraulic flatbed towing, discover verified roadside solutions designed for maximum speed and driver safety.',
      categories: [
        { id: 'all', label: 'Specialized Vehicle Services' },
        { id: 'roadside', label: 'Accident Management' },
        { id: 'towing', label: 'Catastrophe Event Management' },
        { id: 'diagnostics', label: 'Vehicle Logistics Management' }
      ],
      requestBtnPrefix: 'Request',
      services: [
        {
          id: 'flat-tire',
          category: 'roadside',
          tag: 'ROADSIDE ASSISTANCE',
          title: 'Tire Repair',
          description: 'Quick on-site puncture repair and tire replacement.',
          image: '/tire-change.jpg',
          metric: '24/7',
          metricLabel: 'Roadside support',
        },
        {
          id: 'dead-battery',
          category: 'roadside',
          tag: 'ROADSIDE ASSISTANCE',
          title: 'Battery Jumpstart',
          description: 'Instant power jumpstart to get you moving.',
          image: '/bettry-start.jpg',
          metric: '12V',
          metricLabel: 'Heavy-duty jump',
        },
        {
          id: 'out-of-gas',
          category: 'roadside',
          tag: 'ROADSIDE ASSISTANCE',
          title: 'Emergency Fuel',
          description: 'Direct fuel delivery straight to your vehicle.',
          image: '/oil-change.jpg',
          metric: '5–10L',
          metricLabel: 'Direct GPS delivery',
        },
        {
          id: 'engine-trouble',
          category: 'diagnostics',
          tag: 'SPECIALIZED SERVICES',
          title: 'Engine Diagnostics',
          description: 'On-site computer scan to pinpoint vehicle faults.',
          image: '/engine-re.jpg',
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
          title: 'Winch & Recovery',
          description: 'Heavy-duty vehicle recovery from mud, ditch, or sand.',
          image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?q=80&w=900&auto=format&fit=crop',
          metric: 'HEAVY',
          metricLabel: 'Winch capacity',
        },
        {
          id: 'locked-out',
          category: 'roadside',
          tag: 'ROADSIDE ASSISTANCE',
          title: 'Locked Out',
          description: 'Zero-damage non-destructive vehicle entry, pneumatic wedge lock unlocking, and key extraction from vehicle cabins and trunks.',
          image: '/images/services/real-lockout.jpg',
          metric: 'ZERO',
          metricLabel: 'Frame Damage',
        },
        {
          id: 'more-services',
          category: 'diagnostics',
          tag: 'SPECIALIZED SERVICES',
          title: 'More Services',
          description: 'Custom mechanical triage, motorbike punctures, clutch wire snaps, brake binding release, and bespoke highway breakdowns.',
          image: '/images/services/more-services.jpg',
          metric: 'CUSTOM',
          metricLabel: 'On-Demand Repairs',
        }
      ]
    },
    testimonial: {
      avatarImg: '/avatar-mechanic.jpg',
      avatarFallback: 'WM',
      quote: 'Wingman delivered help within 15 minutes when our tire blew on the M-2 expressway. The transparent pricing and live GPS tracking completely removed the stress of a breakdown.',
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
          description: 'Select your vehicle issue and share your exact GPS location in seconds to alert nearby verified mechanics.',
          image: '/hero-highway.jpg',
          features: [
            {
              icon: 'smartphone',
              title: 'Instant GPS Lock',
              desc: 'High-precision pin auto-locates your stranded vehicle without typing manual street addresses.'
            },
            {
              icon: 'wrench',
              title: 'Custom Diagnostic Flow',
              desc: 'Choose your issue: dead battery, flat tyre, emergency tow, fuel refill, or engine breakdown.'
            },
            {
              icon: 'zap',
              title: 'Sub-30s Signal Blast',
              desc: 'Instant broadcast alerts all available service units within a verified 5km radius simultaneously.'
            }
          ]
        },
        {
          id: 'offers',
          navLabel: 'Receive Offers',
          title: 'Receive Offers',
          badges: ['Transparent Pricing', 'Verified Mechanics', 'No Middleman'],
          description: 'Compare upfront, fixed-price quotes and real arrival ETAs from nearby mechanics with zero hidden fees.',
          image: '/images/step_commission.jpg',
          features: [
            {
              icon: 'bell',
              title: 'Multiple Price Quotes',
              desc: 'Get 3 to 5 real-time bids within minutes so you always choose the fairest price available.'
            },
            {
              icon: 'scale',
              title: 'Provider Comparison',
              desc: 'Review mechanic ratings, past verified jobs, and locked pricing side-by-side.'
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
          description: 'Track your assigned mechanic in real time on the live map and connect directly via in-app call or chat.',
          image: '/images/services/services-hero.jpg',
          features: [
            {
              icon: 'map-pin',
              title: 'Live GPS Radar',
              desc: 'Watch your mechanic approach in real-time with continuous live ETA recalculation.'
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
          description: 'Pay the agreed price via card, digital wallet, or cash only after your vehicle is safely back on the road.',
          image: '/images/step_payment.jpg',
          features: [
            {
              icon: 'credit-card',
              title: 'Flexible Payment Methods',
              desc: 'Pay easily using Card, EasyPaisa, JazzCash, or Cash directly upon job completion.'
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
      lead: 'Every mechanic on Wingman goes through a rigorous vetting process.',
      features: [
        {
          icon: 'shield-check',
          title: 'Verified Mechanics',
          desc: 'Every mechanic is rigorously vetted.',
          badge: 'VETTED',
          accent: '#38bdf8',
          glow: 'rgba(56, 189, 248, 0.4)',
          image: '/professional-mechanic.jpg'
        },
        {
          icon: 'fingerprint',
          title: 'Identity Checks',
          desc: 'Strict biometric identity verification.',
          badge: 'SECURE',
          accent: '#818cf8',
          glow: 'rgba(129, 140, 248, 0.4)',
          image: '/step-1-select-issue.jpg'
        },
        {
          icon: 'file-badge',
          title: 'Police Certificate',
          desc: 'Background checked by local authorities.',
          badge: 'SAFE',
          accent: '#38bdf8',
          glow: 'rgba(56, 189, 248, 0.4)',
          image: '/images/step_commission.jpg'
        },
        {
          icon: 'award',
          title: 'Ratings & Reviews',
          desc: 'Community trusted and reviewed professionals.',
          badge: 'TOP RATED',
          accent: '#c084fc',
          glow: 'rgba(192, 132, 252, 0.4)',
          image: '/customer-1.jpg'
        },
        {
          icon: 'map-pin',
          title: 'Live Tracking',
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
          image: '/customer-2.jpg'
        }
      ]
    }
  },
  mechanicPage: {
    hero: {
      headlineLine1: 'Join Wingman',
      headlineLine2: 'Mechanics',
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
          desc: 'Collect cash or digital payment on-site with 100% labour yours.',
          metric: 'Cash or Digital On-Site',
          img: '/images/earnings-step-2.jpg',
          accent: '#FF5E00',
          glow: 'rgba(255, 94, 0, 0.35)'
        },
        {
          step: 'STEP 03',
          title: 'Transparent Split',
          desc: 'Clear digital invoice separates your labour with zero hidden charges.',
          metric: 'Zero Hidden Charges',
          img: '/images/earnings-step-3.jpg',
          accent: '#9333ea',
          glow: 'rgba(147, 51, 234, 0.35)'
        },
        {
          step: 'STEP 04',
          title: 'Provider Wallet Payouts',
          desc: 'Transfer earnings instantly to JazzCash, EasyPaisa, or bank 24/7.',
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
      desc: 'Are you a skilled auto mechanic, electrician, or recovery vehicle operator? Join the premier on-demand roadside network and connect directly with thousands of verified motorists in your area.',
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
          desc: 'Collect upfront via cash, JazzCash, EasyPaisa, or instant bank transfer.'
        }
      ],
      ctaBtn: 'REGISTER AS A MECHANIC',
      trustHint: 'Instant CNIC verification & zero registration fees',
    },
    requirements: {
      eyebrow: 'VERIFICATION CRITERIA',
      title: "What You'll Need",
      subtitle: 'To ensure driver trust and highway safety across Pakistan, have the following four basic documents ready:',
      items: [
        {
          title: 'CNIC',
          desc: 'Original valid Computerized National Identity Card for biometric NADRA verification.',
          icon: 'id-card',
          accent: '#0284c7',
          glow: 'rgba(2, 132, 199, 0.35)'
        },
        {
          title: 'Police Certificate',
          desc: 'Clean character certificate from your local Punjab/ICT Police Khidmat Markaz.',
          icon: 'shield-check',
          accent: '#059669',
          glow: 'rgba(5, 150, 105, 0.35)'
        },
        {
          title: 'Driver/Vehicle Info',
          desc: 'Valid driving license, motorbike/recovery vehicle registration, and active road tax token.',
          icon: 'car',
          accent: '#FF5E00',
          glow: 'rgba(255, 115, 29, 0.35)'
        },
        {
          title: 'Relevant Documents',
          desc: 'Workshop address or mobile service certificate, apprenticeship proof, and tool inventory list.',
          icon: 'file-check',
          accent: '#9333ea',
          glow: 'rgba(147, 51, 234, 0.35)'
        }
      ],
      banner: {
        text: 'Need assistance securing your Police Certificate or biometric verification? Our onboarders in Lahore, Kasur, and Islamabad assist you free of charge.',
        linkText: 'Contact Onboarding Desk'
      }
    },
    download: {
      eyebrow: 'JOIN OVER 1,200+ VERIFIED TECHNICIANS',
      title: 'Download the Mechanic App',
      subtitle: 'Get real-time job alerts right on your phone, quote custom pricing, and navigate straight to drivers in distress.',
      boxTitle: 'Ready to start accepting requests?',
      boxDesc: 'Install the Wingman Partner app for iOS or Android. Register with your mobile number, submit your CNIC, and our field team will verify your credentials within 2 hours.',
      featuresList: [
        'Works smoothly on low-bandwidth 3G/4G networks across Pakistan',
        'Lightweight APK (14 MB) compatible with basic Android smartphones',
        'Urdu voice alerts for incoming emergency dispatch requests'
      ],
      trustHint: 'Instant approval · Zero membership charges · Direct cash & digital wallet payouts'
    }
  },
  aboutPage: {
    hero: {
      badge: 'Who We Are',
      headlineLine1: 'Your Trusted',
      headlineLine3: 'Wingman',
      headline: 'Your Trusted Wingman',
      subheadline: 'Fast, transparent roadside assistance built to keep every driver moving with confidence.',
      subheadlineSecondary: 'Through real-time GPS dispatch, upfront bidding, and vetted professionals, we get you moving again safely—anytime, anywhere.',
      heroImage: '/images/about/about-team-hero.jpg',
      carouselImages: [
        '/images/about/about-team-hero.jpg'
      ],
    },
    ethos: {
      heading: 'Why We Built Wingman',
      description: 'We saw the frustration of stranded drivers and the lack of transparent, reliable roadside help. So we built Wingman to completely reimagine how motorists connect with verified mechanics.',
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
          desc: 'Wingman is a technology-powered marketplace connecting stranded drivers with verified local mechanics and tow operators in real time.',
        },
        {
          num: '02',
          label: 'OUR MISSION',
          title: 'Fast, Safe & Transparent Help',
          desc: 'We built Wingman to remove the stress, long delays, and unpredictable charges of breakdowns—so every driver gets reliable help anywhere.',
        },
        {
          num: '03',
          label: 'HOW WE ARE DIFFERENT',
          title: 'Upfront Quotes & Full Control',
          desc: 'Instead of slow call centers or middlemen, nearby mechanics send direct fixed quotes with clear ratings and arrival ETAs before you book.',
        },
        {
          num: '04',
          label: 'OUR PROMISE',
          title: 'Verified Pros & 24/7 Support',
          desc: 'Every mechanic on Wingman is CNIC and background verified, backed by live GPS tracking and a dedicated round-the-clock support desk.',
        },
      ],
    },
    story: {
      eyebrow: 'ORIGIN & PURPOSE',
      quote: '“We saw the frustration of broken-down drivers and the lack of transparent, reliable roadside help. So we built Wingman.”',
      attributionName: 'The Wingman Mission',
      attributionRole: 'Fast, Safe & Transparent 24/7 Roadside Assistance',
      subtext: 'A technology-powered marketplace that connects drivers with verified mechanics in real time.',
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
      diffDesc: 'Our marketplace empowers verified mechanics while giving drivers complete control over quotes and time to arrival. Everyone wins through fair market pricing and fast on-demand response.',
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
      subtitle: 'Serving major transit corridors and metropolitan hubs across Pakistan with rapid roadside dispatch.',
      list: [
        {
          name: 'Lahore',
          tag: 'LIVE NOW',
          desc: 'Rapid 24/7 mechanic dispatch across Ring Road, DHA, Gulberg, Johar Town & Motorway M-2.',
          img: '/images/cities/lahore.jpg',
        },
        {
          name: 'Karachi',
          tag: 'LIVE NOW',
          desc: 'Verified roadside pros covering Clifton, DHA, Shahrah-e-Faisal, Gulshan & major expressways.',
          img: '/images/cities/karachi.jpg',
        },
        {
          name: 'Islamabad',
          tag: 'LIVE NOW',
          desc: 'On-demand roadside rescue across Blue Area, F/G/E Sectors, Expressway & Bahria Town.',
          img: '/images/cities/islamabad.jpg',
        },
        {
          name: 'Faisalabad',
          tag: 'EXPANDING',
          desc: 'Growing network of vetted mobile mechanics and flatbed recovery trucks across key city routes.',
          img: '/images/cities/faisalabad.jpg',
        },
      ],
    },
    cta: {
      titleLead: "Let's Get",
      titleAccent: 'Started!',
      subtitle: 'Need roadside help right now or want to join our verified mechanic network?',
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
          tag: 'NADRA VETTED',
          metric: '100%',
          metricLabel: 'Background Checked',
          desc: 'Every roadside mechanic undergoes strict biometric screening and continuous performance verification for absolute peace of mind.',
          quote: 'Guaranteed identity verification and certified credentials before any rescue dispatch.',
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
          desc: 'Real-time telemetry, automated family GPS sharing via WhatsApp, and direct 130 Motorway Police emergency hotline coordination.',
          quote: 'Active live radar shielding keeping stranded drivers and their families safe on every road.',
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
          desc: 'Real-time dispatch system, dynamic mechanic bidding comparisons, live route tracking, and instant counter-offers.',
          accent: '#FF5E00',
          articlesCount: 19,
          avgResolution: 'Instant',
          topics: [
            'How Mechanic Reverse-Auction Bidding Works',
            'Evaluating Technician Ratings, Badges & Reviews',
            'Accepting a Bid & Securing Estimated Arrival Time',
            'Modifying Vehicle Breakdown Coordinates on the Fly'
          ],
          quickSolution: 'Mechanics compete with transparent bids within 60 seconds of emergency signal broadcast.'
        },
        {
          id: 'payments-pricing',
          icon: 'credit-card',
          tag: 'BILLING & SECURE ESCROW',
          title: 'Payments & Pricing',
          desc: 'Upfront fair-rate algorithm, encrypted escrow holds, digital wallet options, and automated GST invoices.',
          accent: '#34d399',
          articlesCount: 16,
          avgResolution: '5 mins',
          topics: [
            'How Escrow Holds Protect You Until Job Completion',
            'Supported Payment Methods: JazzCash, EasyPaisa, Cards & Cash',
            'Downloading Itemized Diagnostic & Labor Invoices',
            'Disputing Extra Charges or Unagreed Spare Parts'
          ],
          quickSolution: 'Funds remain safely locked in escrow until you approve the mechanic’s digital job completion slip.'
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
            'Mechanic Delayed Past ETA: Full Automated Reimbursement',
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
          desc: 'Police Khidmat Markaz cleared technicians, biometric NADRA checks, and 24/7 SOS live control room monitoring.',
          accent: '#38bdf8',
          articlesCount: 18,
          avgResolution: 'Immediate',
          topics: [
            'NADRA & Police Character Certificate Verification Standards',
            'Live Ride / Service Sharing with Loved Ones',
            'Wingman Rapid Response Emergency Control Room',
            'Workshop Tool Certification & Equipment Standards'
          ],
          quickSolution: '100% of technicians on Wingman undergo annual biometric screening and workshop physical audits.'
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
          quickSolution: 'All roadside repairs include a standard 7-day or 200 km workmanship peace-of-mind guarantee.'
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
          desc: 'Round-the-clock priority dispatcher hotline for highway breakdowns across all motorways and arterial bypasses.',
          accent: '#f87171',
          articlesCount: 8,
          avgResolution: 'Under 60s',
          topics: [
            'Priority Motorway (M-2, M-9, M-11) Emergency SOS Trigger',
            'What To Do While Awaiting Roadside Assistance on Highways',
            'Direct Line to Wingman Dispatch Central: +92 300 0000000',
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
          answer: 'When your vehicle breaks down, simply open Wingman, specify your location and needed service (towing, jump-start, flat tire, fuel, or lockout). Nearby certified service providers immediately bid in real time. You review driver ratings, prices, and arrival ETAs, pick your preferred mechanic, and track their route live to your exact spot.'
        },
        {
          question: 'How quickly will a mechanic arrive?',
          answer: 'Most of our providers arrive within 15 to 30 minutes, depending on your location and traffic conditions.'
        },
        {
          question: 'Can I choose my mechanic?',
          answer: 'Yes! Once you submit a request, you will receive bids from multiple mechanics. You can compare their prices, ratings, and estimated arrival times before making a decision.'
        },
        {
          question: 'How does bidding work?',
          answer: 'Service providers see your request and submit competitive bids. This ensures you get fair, transparent pricing without hidden fees.'
        },
        {
          question: 'How do I pay?',
          answer: 'All payments are processed securely through the Wingman app. You can pay using your credit card, debit card, or digital wallet.'
        },
        {
          question: 'Can someone else track my request?',
          answer: 'Yes, you can easily share your live tracking link with family or friends so they know help is on the way.'
        }
      ]
    },
    form: {
      image: '/images/contact_hero_new.jpg',
      locations: [
        {
          name: 'Lahore',
          address: '786 Wingman Tower,\nGulberg III 54000'
        },
        {
          name: 'Islamabad',
          address: 'Blue Area Plaza,\nF-8 Markaz 44000'
        },
        {
          name: 'Karachi',
          address: 'Clifton Block 5,\nSea View Road 75600'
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
      phonePlaceholder: '0300 1234567',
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

export default pk


