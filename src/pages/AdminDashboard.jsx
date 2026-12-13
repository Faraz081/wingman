import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Wrench,
  TrendingUp,
  DollarSign,
  MapPin,
  Car,
  ShieldCheck,
  Search,
  Filter,
  ArrowUpRight,
  Sun,
  Moon,
  Clock,
  Radio,
  CheckCircle2,
  AlertCircle,
  FileText,
  Phone,
  Layers,
  Activity,
  Award,
  Globe,
  Truck,
  Disc,
  BatteryCharging,
  Fuel,
  Compass,
  Download,
  Bell,
  Sparkles,
  Zap,
  ChevronRight,
  ExternalLink,
  Shield,
  Clock4,
  Check,
  MoreVertical,
  RefreshCw,
  Eye,
  SlidersHorizontal
} from 'lucide-react';
import './AdminDashboard.css';
import logoImg from '../assets/Glossy-Chrome Blue-Winged- Emblem.png';
import { formatPKR } from '../utils/format';

// ── Geographic Distribution: Where Mechanics & Users Register From ──
const CITY_ANALYTICS = [
  {
    city: 'Lahore',
    mechanicsCount: 584,
    usersCount: 18200,
    sharePercent: 40.9,
    avgResponseTime: '9.8 mins',
    popularService: 'Tyre & Battery',
    growthRate: '+22% MoM',
    corridors: 'Ring Road, Gulberg, DHA, Mall Road'
  },
  {
    city: 'Karachi',
    mechanicsCount: 412,
    usersCount: 14850,
    sharePercent: 28.8,
    avgResponseTime: '12.4 mins',
    popularService: 'Radiator & Towing',
    growthRate: '+19% MoM',
    corridors: 'Shahrah-e-Faisal, Clifton, Korangi'
  },
  {
    city: 'Islamabad / Rawalpindi',
    mechanicsCount: 264,
    usersCount: 9420,
    sharePercent: 18.5,
    avgResponseTime: '10.2 mins',
    popularService: 'Battery & Mechanical',
    growthRate: '+26% MoM',
    corridors: 'Expressway, Blue Area, Kashmir Highway'
  },
  {
    city: 'Faisalabad',
    mechanicsCount: 92,
    usersCount: 3650,
    sharePercent: 6.4,
    avgResponseTime: '14.1 mins',
    popularService: 'Tyre & Towing',
    growthRate: '+14% MoM',
    corridors: 'Canal Road, D-Ground, Samundri Road'
  },
  {
    city: 'Multan & M-2 Corridors',
    mechanicsCount: 76,
    usersCount: 2800,
    sharePercent: 5.4,
    avgResponseTime: '15.6 mins',
    popularService: 'Highway Heavy Towing',
    growthRate: '+31% MoM',
    corridors: 'M-2 Salt Range, Bhera, Bosan Road'
  }
];

// ── Database: Registered Mechanics Across Pakistan ──
const REGISTERED_MECHANICS = [
  {
    id: 'MEC-1094',
    name: 'Muhammad Tariq',
    workshop: 'Tariq AutoCare & Mobile Workshop',
    phone: '+92 300 4589211',
    city: 'Lahore',
    registeredArea: 'Gulberg III & Jail Road',
    registeredDate: 'Oct 22, 2026',
    vehicleType: 'Suzuki Bolan Mobile Workshop',
    cnic: '35202-8910244-1',
    status: 'active',
    statusLabel: 'Approved & Active',
    rating: 4.9,
    jobsCompleted: 184,
    lifetimeEarnings: 428000
  },
  {
    id: 'MEC-1093',
    name: 'Rana Asif Ali',
    workshop: 'Rana Highway Express Towing',
    phone: '+92 321 8892301',
    city: 'Islamabad / Rawalpindi',
    registeredArea: 'I-8 Industrial Area & Expressway',
    registeredDate: 'Oct 20, 2026',
    vehicleType: 'Isuzu NPR Hydraulic Flatbed Tow',
    cnic: '37405-1920491-3',
    status: 'active',
    statusLabel: 'Approved & Active',
    rating: 4.9,
    jobsCompleted: 216,
    lifetimeEarnings: 890500
  },
  {
    id: 'MEC-1092',
    name: 'Kamran Siddiqui',
    workshop: 'Sindh Volt Battery & Inverter Rescue',
    phone: '+92 345 2891102',
    city: 'Karachi',
    registeredArea: 'DHA Phase 6 & Clifton',
    registeredDate: 'Oct 19, 2026',
    vehicleType: 'Toyota HiAce Battery Van',
    cnic: '42101-5829104-7',
    status: 'active',
    statusLabel: 'Approved & Active',
    rating: 4.8,
    jobsCompleted: 142,
    lifetimeEarnings: 315400
  },
  {
    id: 'MEC-1091',
    name: 'Bilal Ahmad',
    workshop: 'Bilal Motors Quick Assistance',
    phone: '+92 301 4489100',
    city: 'Lahore',
    registeredArea: 'DHA Phase 5 & Ring Road',
    registeredDate: 'Oct 18, 2026',
    vehicleType: 'Honda CD70 Fast Response Kit',
    cnic: '35201-4491021-9',
    status: 'active',
    statusLabel: 'Approved & Active',
    rating: 4.7,
    jobsCompleted: 98,
    lifetimeEarnings: 186000
  },
  {
    id: 'MEC-1090',
    name: 'Zahid Mehmood Abbasi',
    workshop: 'Salt Range Heavy Recovery Service',
    phone: '+92 334 1129988',
    city: 'Multan & M-2 Corridors',
    registeredArea: 'M-2 Kallar Kahar Interchange',
    registeredDate: 'Oct 16, 2026',
    vehicleType: 'Hino 500 Heavy Recovery Crane',
    cnic: '38302-9901422-5',
    status: 'active',
    statusLabel: 'Approved & Active',
    rating: 5.0,
    jobsCompleted: 310,
    lifetimeEarnings: 1420000
  },
  {
    id: 'MEC-1089',
    name: 'Noman Yousaf',
    workshop: 'Lyallpur Auto Diagnostics',
    phone: '+92 313 7788912',
    city: 'Faisalabad',
    registeredArea: 'Canal Road & Peoples Colony',
    registeredDate: 'Oct 14, 2026',
    vehicleType: 'Suzuki Carry Mobile Workshop',
    cnic: '33100-3329108-1',
    status: 'pending',
    statusLabel: 'Pending NADRA Biometrics',
    rating: 4.6,
    jobsCompleted: 34,
    lifetimeEarnings: 74500
  }
];

// ── Database: App Users & Motorists Registered on Wingman ──
const REGISTERED_USERS = [
  {
    id: 'USR-8910',
    name: 'Dr. Ayesha Malik',
    phone: '+92 333 5120499',
    email: 'ayesha.malik@hospital.org.pk',
    city: 'Islamabad / Rawalpindi',
    area: 'F-8/3, Islamabad',
    registeredDate: 'Oct 23, 2026',
    vehiclesCount: 2,
    vehiclesList: 'Honda Civic Oriel (2023), Suzuki Alto VXL',
    rescuesRequested: 3,
    totalSpent: 11400,
    status: 'Active VIP Member'
  },
  {
    id: 'USR-8909',
    name: 'Zubair Chaudhry',
    phone: '+92 300 4589211',
    email: 'zubair.c@enterprises.pk',
    city: 'Lahore',
    area: 'DHA Phase 5, Lahore',
    registeredDate: 'Oct 22, 2026',
    vehiclesCount: 3,
    vehiclesList: 'Toyota Corolla Altis Grande, Fortuner 2.8',
    rescuesRequested: 5,
    totalSpent: 26800,
    status: 'Frequent Commuter'
  },
  {
    id: 'USR-8908',
    name: 'Syed Farhan Ali',
    phone: '+92 345 2891102',
    email: 'farhan.ali@techventures.com',
    city: 'Karachi',
    area: 'Clifton Block 4, Karachi',
    registeredDate: 'Oct 21, 2026',
    vehiclesCount: 1,
    vehiclesList: 'Kia Sportage AWD (2022)',
    rescuesRequested: 2,
    totalSpent: 8900,
    status: 'Active Driver'
  },
  {
    id: 'USR-8907',
    name: 'Hamza Nisar',
    phone: '+92 301 6720491',
    email: 'hamza.nisar@gmail.com',
    city: 'Islamabad / Rawalpindi',
    area: 'Bahria Town Phase 7, Rawalpindi',
    registeredDate: 'Oct 19, 2026',
    vehiclesCount: 2,
    vehiclesList: 'Suzuki Swift GLX, Toyota Yaris Ativ',
    rescuesRequested: 4,
    totalSpent: 18200,
    status: 'Motorway Commuter'
  },
  {
    id: 'USR-8906',
    name: 'Bilal Qureshi',
    phone: '+92 322 4110992',
    email: 'bilal.q@logistics.pk',
    city: 'Lahore',
    area: 'Johar Town, Lahore',
    registeredDate: 'Oct 17, 2026',
    vehiclesCount: 1,
    vehiclesList: 'Hyundai Tucson FWD',
    rescuesRequested: 1,
    totalSpent: 3500,
    status: 'Active Driver'
  },
  {
    id: 'USR-8905',
    name: 'Khurram Shehzad',
    phone: '+92 312 9901844',
    email: 'khurram.textiles@fsd.com',
    city: 'Faisalabad',
    area: 'Civil Lines, Faisalabad',
    registeredDate: 'Oct 15, 2026',
    vehiclesCount: 2,
    vehiclesList: 'Honda City Aspire, Suzuki Cultus VXL',
    rescuesRequested: 3,
    totalSpent: 10200,
    status: 'Active Driver'
  }
];

// ── Weekly Signups Data for Growth Chart ──
const SIGNUP_GROWTH_WEEKS = [
  { week: 'Week 1', mechanics: 42, users: 1120 },
  { week: 'Week 2', mechanics: 68, users: 1840 },
  { week: 'Week 3', mechanics: 95, users: 2650 },
  { week: 'Week 4', mechanics: 142, users: 3980 },
  { week: 'Week 5', mechanics: 186, users: 5120 }
];

export default function AdminDashboard() {
  // ── Theme State (Dual-Mode: Dark Command vs Clean Light SaaS) ──
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('wingman_admin_theme') || 'dark';
  });

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('wingman_admin_theme', nextTheme);
  };

  // ── Navigation Tabs ──
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'mechanics' | 'users' | 'growth'

  // ── Filters & Search ──
  const [selectedCity, setSelectedCity] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // ── Totals for Owner ──
  const totalMechanics = CITY_ANALYTICS.reduce((sum, c) => sum + c.mechanicsCount, 0);
  const totalUsers = CITY_ANALYTICS.reduce((sum, c) => sum + c.usersCount, 0);
  const totalPlatformGMV = 50000;
  const ownerNetCut = totalPlatformGMV * 0.15; // 15% Platform Take Rate

  // ── Filtered Mechanics ──
  const filteredMechanics = REGISTERED_MECHANICS.filter((m) => {
    const matchesCity = selectedCity === 'All' || m.city.includes(selectedCity);
    const matchesQuery =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.workshop.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.registeredArea.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.cnic.includes(searchQuery);
    return matchesCity && matchesQuery;
  });

  // ── Filtered Users ──
  const filteredUsers = REGISTERED_USERS.filter((u) => {
    const matchesCity = selectedCity === 'All' || u.city.includes(selectedCity);
    const matchesQuery =
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.area.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.vehiclesList.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCity && matchesQuery;
  });

  return (
    <div className={`admin-dashboard-root theme-${theme}`}>
      {/* ====================================================================
          1. FIXED OWNER SIDEBAR
          ==================================================================== */}
      <aside className="admin-sidebar">
        <div className="admin-sidebar-header">
          <Link to="/" className="admin-logo-box" aria-label="Wingman Admin">
            <div className="admin-logo-mark">
              <img src={logoImg} alt="Wingman" className="admin-logo-img" />
            </div>
            <div className="admin-logo-text">
              <span className="admin-logo-name">
                <span className="admin-logo-wing">WING</span>
                <span className="admin-logo-man">MAN</span>
              </span>
              <span className="admin-logo-tag">HELP IS ON THE WAY</span>
            </div>
          </Link>
        </div>

        <nav className="admin-nav-list">
          <button
            className={`admin-nav-item ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <Activity size={19} />
            <span>Executive Overview</span>
          </button>

          <button
            className={`admin-nav-item ${activeTab === 'mechanics' ? 'active' : ''}`}
            onClick={() => setActiveTab('mechanics')}
          >
            <Wrench size={19} />
            <span>Where Mechanics Register</span>
          </button>

          <button
            className={`admin-nav-item ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <Users size={19} />
            <span>App Users & Drivers</span>

          </button>

          <button
            className={`admin-nav-item ${activeTab === 'growth' ? 'active' : ''}`}
            onClick={() => setActiveTab('growth')}
          >
            <TrendingUp size={19} />
            <span>Registration Growth</span>
          </button>
        </nav>

        <div className="admin-sidebar-footer">
          <div className="admin-live-pulse-badge">
            <span className="admin-pulse-dot" />
            <span>{totalUsers.toLocaleString()} APP DRIVERS ACTIVE</span>
          </div>

          <Link
            to="/"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              color: '#94a3b8',
              fontSize: '12px',
              fontWeight: '700',
              textDecoration: 'none',
              padding: '8px 12px',
              borderRadius: '8px',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.07)'
            }}
          >
            <ArrowUpRight size={14} />
            <span>Return to Public Website</span>
          </Link>
        </div>
      </aside>

      {/* ====================================================================
          2. MAIN EXECUTIVE CONTENT
          ==================================================================== */}
      <div className="admin-main-wrap">
        {/* Top Executive Header */}
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <div className="admin-search-box">
              <Search size={16} color="var(--admin-text-dim)" />
              <input
                type="text"
                placeholder="Search mechanics, drivers, cities, CNIC, car..."
                className="admin-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>


          </div>

          <div className="admin-topbar-right">
            {/* Live Operational Health Status */}


            {/* Quick Export / Download Report */}
            <button
              onClick={() => alert('Exporting Pakistan Roadside Telemetry & Financial Ledger (CSV/PDF)...')}
              className="admin-action-btn secondary"
              title="Export Executive Financial Ledger"
            >
              <Download size={14} />
              <span>Export Report</span>
            </button>

            {/* Theme Toggle (Dark Command / Clean Light SaaS) */}
            <button
              onClick={toggleTheme}
              className="admin-theme-toggle"
              title="Toggle Dark Luxury / Clean Light SaaS"
            >
              {theme === 'dark' ? (
                <>
                  <Sun size={15} color="#FF5E00" />
                  <span>Light SaaS</span>
                </>
              ) : (
                <>
                  <Moon size={15} color="#0284c7" />
                  <span>Dark Ops</span>
                </>
              )}
            </button>

            {/* Owner Chip */}
            <div className="admin-user-menu">
              <div className="admin-avatar-chip">OW</div>
              <div className="admin-user-info-text">
                <span className="admin-user-name">Platform Owner</span>
                <span className="admin-user-role">Founder Executive</span>
              </div>
            </div>
          </div>
        </header>

        {/* Global Executive Stats Ribbon */}
        <div
          style={{
            padding: '10px 28px',
            backgroundColor: 'rgba(0, 240, 255, 0.06)',
            borderBottom: '1px solid var(--admin-border)',
            fontSize: '12px',
            fontWeight: '700',
            color: 'var(--admin-accent-cyan)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <span>
            ● 5 MAJOR PROVINCIAL HUBS ONLINE: Lahore, Karachi, Islamabad/Rawalpindi, Faisalabad & M-2 Motorway Corridors
          </span>
          <span style={{ color: 'var(--admin-text-muted)' }}>
            Active Mechanics: <strong style={{ color: 'var(--admin-text-main)' }}>{totalMechanics}</strong> | App Users:{' '}
            <strong style={{ color: 'var(--admin-text-main)' }}>{totalUsers.toLocaleString()}</strong>
          </span>
        </div>

        {/* Main Content Area */}
        <main className="admin-content-body">
          {/* Top 4 Business Owner KPI Cards */}
          <div className="admin-stats-grid">
            <div className="admin-stat-card card-glow-cyan">
              <div className="admin-stat-top">
                <div
                  className="admin-stat-icon-wrap icon-cyan"
                >
                  <Wrench size={20} />
                </div>

              </div>
              <div className="admin-stat-value">{totalMechanics.toLocaleString()}</div>
              <div className="admin-stat-label">Total Verified Mechanics</div>
              <div className="admin-stat-sub">Across 5 Primary Pakistani Hubs & Corridors</div>
              <div className="admin-card-sparkline">
                <div className="sparkline-bar" style={{ height: '40%' }} />
                <div className="sparkline-bar" style={{ height: '55%' }} />
                <div className="sparkline-bar" style={{ height: '50%' }} />
                <div className="sparkline-bar" style={{ height: '70%' }} />
                <div className="sparkline-bar" style={{ height: '65%' }} />
                <div className="sparkline-bar" style={{ height: '85%' }} />
                <div className="sparkline-bar" style={{ height: '100%' }} />
              </div>
            </div>

            <div className="admin-stat-card card-glow-green">
              <div className="admin-stat-top">
                <div
                  className="admin-stat-icon-wrap icon-green"
                >
                  <Users size={20} />
                </div>

              </div>
              <div className="admin-stat-value">{totalUsers.toLocaleString()}</div>
              <div className="admin-stat-label">Registered Drivers & Motorists</div>
              <div className="admin-stat-sub">98.4% Retention & Satisfaction Rate</div>
              <div className="admin-card-sparkline">
                <div className="sparkline-bar bar-green" style={{ height: '35%' }} />
                <div className="sparkline-bar bar-green" style={{ height: '45%' }} />
                <div className="sparkline-bar bar-green" style={{ height: '60%' }} />
                <div className="sparkline-bar bar-green" style={{ height: '55%' }} />
                <div className="sparkline-bar bar-green" style={{ height: '80%' }} />
                <div className="sparkline-bar bar-green" style={{ height: '90%' }} />
                <div className="sparkline-bar bar-green" style={{ height: '100%' }} />
              </div>
            </div>

            <div className="admin-stat-card card-glow-orange">
              <div className="admin-stat-top">
                <div
                  className="admin-stat-icon-wrap icon-orange"
                >
                  <DollarSign size={20} />
                </div>

              </div>
              <div className="admin-stat-value">{formatPKR(totalPlatformGMV)}</div>
              <div className="admin-stat-label">Total Roadside Service Volume</div>
              <div className="admin-stat-sub">Emergency towing, battery & mechanical</div>
              <div className="admin-card-sparkline">
                <div className="sparkline-bar bar-orange" style={{ height: '30%' }} />
                <div className="sparkline-bar bar-orange" style={{ height: '45%' }} />
                <div className="sparkline-bar bar-orange" style={{ height: '50%' }} />
                <div className="sparkline-bar bar-orange" style={{ height: '65%' }} />
                <div className="sparkline-bar bar-orange" style={{ height: '80%' }} />
                <div className="sparkline-bar bar-orange" style={{ height: '92%' }} />
                <div className="sparkline-bar bar-orange" style={{ height: '100%' }} />
              </div>
            </div>

            <div className="admin-stat-card card-glow-purple">
              <div className="admin-stat-top">
                <div
                  className="admin-stat-icon-wrap icon-purple"
                >
                  <Award size={20} />
                </div>

              </div>
              <div className="admin-stat-value">{formatPKR(ownerNetCut)}</div>
              <div className="admin-stat-label">Platform Owner Net Profit</div>
              <div className="admin-stat-sub">Direct Escrow Commission Collected</div>
              <div className="admin-card-sparkline">
                <div className="sparkline-bar bar-purple" style={{ height: '40%' }} />
                <div className="sparkline-bar bar-purple" style={{ height: '50%' }} />
                <div className="sparkline-bar bar-purple" style={{ height: '62%' }} />
                <div className="sparkline-bar bar-purple" style={{ height: '58%' }} />
                <div className="sparkline-bar bar-purple" style={{ height: '75%' }} />
                <div className="sparkline-bar bar-purple" style={{ height: '88%' }} />
                <div className="sparkline-bar bar-purple" style={{ height: '100%' }} />
              </div>
            </div>
          </div>

          {/* TAB 1: EXECUTIVE OVERVIEW & GEOGRAPHIC CITY BREAKDOWN */}
          {activeTab === 'overview' && (
            <>
              {/* Section Header: Where Mechanics Register From & How Many Users Use App */}
              <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <h2 style={{ fontSize: '1.35rem', fontWeight: '800', color: 'var(--admin-text-main)' }}>
                    Where Mechanics Register From & App Adoption By City
                  </h2>
                  <p style={{ fontSize: '0.9rem', color: 'var(--admin-text-muted)', marginTop: '4px' }}>
                    Live geographic breakdown of mechanic workshops and registered drivers across Pakistan.
                  </p>
                </div>

                {/* City Filter Buttons */}
                <div className="admin-city-filter-bar">
                  {['All', 'Lahore', 'Karachi', 'Islamabad', 'Faisalabad', 'Multan'].map((c) => (
                    <button
                      key={c}
                      className={`admin-city-pill ${selectedCity === c ? 'active' : ''}`}
                      onClick={() => setSelectedCity(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              {/* City Breakdown Cards Grid */}
              <div className="admin-city-breakdown-grid">
                {CITY_ANALYTICS.map((cityData) => (
                  <div key={cityData.city} className="admin-city-card">
                    <div className="admin-city-card-header">
                      <div className="admin-city-card-name">
                        <MapPin size={18} color="var(--admin-accent-cyan)" />
                        <span>{cityData.city}</span>
                      </div>
                      <span className="admin-city-share-badge">{cityData.sharePercent}% Share</span>
                    </div>

                    <div className="admin-city-metrics-row">
                      <div className="admin-city-submetric">
                        <div className="admin-city-submetric-num" style={{ color: 'var(--admin-accent-cyan)' }}>
                          {cityData.mechanicsCount}
                        </div>
                        <div className="admin-city-submetric-lbl">Mechanics Registered</div>
                      </div>
                      <div className="admin-city-submetric">
                        <div className="admin-city-submetric-num" style={{ color: '#10B981' }}>
                          {cityData.usersCount.toLocaleString()}
                        </div>
                        <div className="admin-city-submetric-lbl">App Users / Drivers</div>
                      </div>
                    </div>

                    <div style={{ marginBottom: '10px' }}>

                    </div>

                    <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)', borderTop: '1px solid var(--admin-border-subtle)', paddingTop: '10px' }}>
                      Key Hubs: <strong style={{ color: 'var(--admin-text-muted)' }}>{cityData.corridors}</strong>
                    </div>
                  </div>
                ))}
              </div>

              {/* Recent Registrations Quick Table Split */}
              <div className="growth-analytics-split">
                {/* Recent Mechanics Registered */}
                <div className="growth-card">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Wrench size={18} color="var(--admin-accent-cyan)" />
                      <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: 'var(--admin-text-main)' }}>
                        Recent Mechanics Registered
                      </h3>
                    </div>
                    <button
                      onClick={() => setActiveTab('mechanics')}
                      style={{ background: 'transparent', border: 'none', color: 'var(--admin-accent-cyan)', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}
                    >
                      View All {totalMechanics} →
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {REGISTERED_MECHANICS.slice(0, 4).map((m) => (
                      <div
                        key={m.id}
                        className="recent-reg-item"
                      >
                        <div className="avatar-cell-box">
                          <div className="avatar-badge-circle">{m.name.slice(0, 2).toUpperCase()}</div>
                          <div>
                            <div style={{ fontWeight: '700', fontSize: '13px', color: 'var(--admin-text-main)' }}>{m.name}</div>
                            <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)' }}>
                              {m.workshop} • <strong style={{ color: 'var(--admin-accent-cyan)' }}>{m.city}</strong>
                            </div>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span className="tag-pill-sm tag-approved">{m.statusLabel}</span>
                          <div style={{ fontSize: '10.5px', color: 'var(--admin-text-dim)', marginTop: '3px' }}>{m.registeredDate}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent App Drivers Signed Up */}
                <div className="growth-card">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Users size={18} color="#10B981" />
                      <h3 style={{ fontSize: '1.05rem', fontWeight: '800', color: 'var(--admin-text-main)' }}>
                        Recent App Users Signed Up
                      </h3>
                    </div>
                    <button
                      onClick={() => setActiveTab('users')}
                      style={{ background: 'transparent', border: 'none', color: '#10B981', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}
                    >
                      View All {totalUsers.toLocaleString()} →
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {REGISTERED_USERS.slice(0, 4).map((u) => (
                      <div
                        key={u.id}
                        className="recent-reg-item"
                      >
                        <div className="avatar-cell-box">
                          <div className="avatar-badge-circle" style={{ background: 'linear-gradient(135deg, #10B981, #059669)' }}>
                            {u.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: '700', fontSize: '13px', color: 'var(--admin-text-main)' }}>{u.name}</div>
                            <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)' }}>
                              {u.area} • <strong style={{ color: '#10B981' }}>{u.city}</strong>
                            </div>
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span className="tag-pill-sm tag-active-user">{u.status}</span>
                          <div style={{ fontSize: '10.5px', color: 'var(--admin-text-dim)', marginTop: '3px' }}>{u.registeredDate}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: REGISTERED MECHANICS DIRECTORY ("Where mechanics register from") */}
          {activeTab === 'mechanics' && (
            <div className="admin-table-wrap">
              <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--admin-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--admin-text-main)' }}>
                    Registered Mechanics Directory ({filteredMechanics.length} Providers)
                  </h2>
                  <p style={{ fontSize: '0.88rem', color: 'var(--admin-text-muted)', marginTop: '4px' }}>
                    View where mechanics register from across Pakistani cities, their workshop locations, and vehicles.
                  </p>
                </div>

                {/* City Filter */}
                <div className="admin-city-filter-bar">
                  {['All', 'Lahore', 'Karachi', 'Islamabad', 'Faisalabad', 'Multan'].map((c) => (
                    <button
                      key={c}
                      className={`admin-city-pill ${selectedCity === c ? 'active' : ''}`}
                      onClick={() => setSelectedCity(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>Mechanic & Workshop</th>
                    <th>City & Hub Area</th>
                    <th>Fleet / Vehicle</th>
                    <th>CNIC Verification</th>
                    <th>Registered</th>
                    <th>Jobs Done</th>
                    <th>Gross Volume</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMechanics.map((mec) => (
                    <tr key={mec.id}>
                      <td>
                        <div className="avatar-cell-box">
                          <div className="avatar-badge-circle">{mec.name.slice(0, 2).toUpperCase()}</div>
                          <div>
                            <div style={{ fontWeight: '700' }}>{mec.name}</div>
                            <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)' }}>
                              {mec.workshop} • {mec.phone}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: '700', color: 'var(--admin-accent-cyan)' }}>{mec.city}</div>
                        <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)' }}>{mec.registeredArea}</div>
                      </td>
                      <td>
                        <div style={{ fontSize: '12.5px', fontWeight: '600' }}>{mec.vehicleType}</div>
                      </td>
                      <td>
                        <span style={{ color: '#10B981', fontWeight: '700', fontSize: '12px' }}>✓ Verified</span>
                        <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)' }}>{mec.cnic}</div>
                      </td>
                      <td style={{ color: 'var(--admin-text-dim)', fontSize: '12px' }}>{mec.registeredDate}</td>
                      <td style={{ fontWeight: '800' }}>{mec.jobsCompleted}</td>
                      <td style={{ fontWeight: '800', color: '#10B981' }}>{formatPKR(mec.lifetimeEarnings)}</td>
                      <td>
                        <span className={`tag-pill-sm ${mec.status === 'active' ? 'tag-approved' : 'tag-pending'}`}>
                          {mec.statusLabel}
                        </span>
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: APP USERS & MOTORISTS DIRECTORY ("How many users use app") */}
          {activeTab === 'users' && (
            <div className="admin-table-wrap">
              <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--admin-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--admin-text-main)' }}>
                    Registered App Users & Motorists ({filteredUsers.length} Drivers)
                  </h2>
                  <p style={{ fontSize: '0.88rem', color: 'var(--admin-text-muted)', marginTop: '4px' }}>
                    Monitor user adoption, vehicles registered in their garage, and emergency assistance requests.
                  </p>
                </div>

                {/* City Filter */}
                <div className="admin-city-filter-bar">
                  {['All', 'Lahore', 'Karachi', 'Islamabad', 'Faisalabad', 'Multan'].map((c) => (
                    <button
                      key={c}
                      className={`admin-city-pill ${selectedCity === c ? 'active' : ''}`}
                      onClick={() => setSelectedCity(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>Driver Name & Contact</th>
                    <th>City & Area</th>
                    <th>Cars in Garage</th>
                    <th>Date Joined</th>
                    <th>Rescues Called</th>
                    <th>Total Spent</th>
                    <th>User Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <div className="avatar-cell-box">
                          <div className="avatar-badge-circle" style={{ background: 'linear-gradient(135deg, #10B981, #059669)' }}>
                            {u.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: '700' }}>{u.name}</div>
                            <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)' }}>
                              {u.phone} • {u.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: '700', color: '#10B981' }}>{u.city}</div>
                        <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)' }}>{u.area}</div>
                      </td>
                      <td>
                        <div style={{ fontSize: '12.5px', fontWeight: '600' }}>{u.vehiclesList}</div>
                        <div style={{ fontSize: '11px', color: 'var(--admin-text-dim)' }}>{u.vehiclesCount} Cars Added</div>
                      </td>
                      <td style={{ color: 'var(--admin-text-dim)', fontSize: '12px' }}>{u.registeredDate}</td>
                      <td style={{ fontWeight: '800' }}>{u.rescuesRequested} Rescues</td>
                      <td style={{ fontWeight: '800', color: '#10B981' }}>{formatPKR(u.totalSpent)}</td>
                      <td>
                        <span className="tag-pill-sm tag-active-user">{u.status}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                          <a
                            href={`tel:${u.phone}`}
                            className="table-icon-btn"
                            title={`Call ${u.name}`}
                          >
                            <Phone size={13} />
                          </a>
                          <button
                            onClick={() => alert(`Driver Profile Dossier:\nName: ${u.name}\nPhone: ${u.phone}\nEmail: ${u.email}\nCity: ${u.city}\nRegistered Vehicles: ${u.vehiclesList}\nRescues: ${u.rescuesRequested}\nTotal Spend: ${formatPKR(u.totalSpent)}`)}
                            className="table-icon-btn"
                            title="Inspect Garage Dossier"
                          >
                            <Eye size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 4: REGISTRATION GROWTH & ADOPTION ANALYTICS */}
          {activeTab === 'growth' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
              <div className="growth-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--admin-text-main)' }}>
                      Platform Registration Velocity & Driver Adoption (5-Week Ramp)
                    </h2>
                    <p style={{ fontSize: '0.88rem', color: 'var(--admin-text-muted)', marginTop: '4px' }}>
                      Weekly compounding comparison of mechanic onboardings vs motorist downloads across Pakistan.
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <div className="metric-chip-stat">
                      <span className="lbl">5-Wk Avg Driver Growth</span>
                      <span className="val" style={{ color: '#10B981' }}>+356%</span>
                    </div>
                    <div className="metric-chip-stat">
                      <span className="lbl">5-Wk Mechanic Ramp</span>
                      <span className="val" style={{ color: 'var(--admin-accent-cyan)' }}>+342%</span>
                    </div>
                  </div>
                </div>

                {/* Bar Chart Representation */}
                <div className="growth-bars-container">
                  {SIGNUP_GROWTH_WEEKS.map((w) => (
                    <div key={w.week} className="growth-bar-column">
                      <div className="bar-group-flex">
                        {/* Driver App Users Stick */}
                        <div
                          className="growth-bar-stick bar-stick-users"
                          style={{ height: `${(w.users / 5500) * 100}%` }}
                        >
                          <span className="growth-bar-value" style={{ color: '#10B981' }}>
                            +{w.users.toLocaleString()}
                          </span>
                        </div>

                        {/* Mechanics Stick */}
                        <div
                          className="growth-bar-stick bar-stick-mechanics"
                          style={{ height: `${(w.mechanics / 220) * 100}%` }}
                        >
                          <span className="growth-bar-value" style={{ color: 'var(--admin-accent-cyan)' }}>
                            +{w.mechanics}
                          </span>
                        </div>
                      </div>
                      <span className="growth-bar-label">{w.week}</span>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: '28px', justifyContent: 'center', fontSize: '12px', fontWeight: '700', marginTop: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '12px', height: '12px', borderRadius: '4px', background: 'linear-gradient(135deg, #10B981, #059669)', boxShadow: '0 0 10px rgba(16, 185, 129, 0.4)' }} />
                    <span style={{ color: 'var(--admin-text-main)' }}>New App Motorists (+14,710 total)</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '12px', height: '12px', borderRadius: '4px', background: 'linear-gradient(135deg, var(--admin-accent-cyan), var(--admin-accent-blue))', boxShadow: '0 0 10px rgba(0, 240, 255, 0.4)' }} />
                    <span style={{ color: 'var(--admin-text-main)' }}>New Verified Mechanics (+533 total)</span>
                  </div>
                </div>
              </div>

              {/* 3 Strategic Growth Levers Cards */}
              <div className="admin-growth-trio-grid">
                <div className="growth-trio-card">
                  <div className="trio-icon-header">
                    <ShieldCheck size={20} color="#10B981" />
                    <span className="trio-badge badge-green">99.2% NADRA Pass</span>
                  </div>
                  <h4>Biometric KYC Verification</h4>
                  <p>Over 1,420 mechanic background checks validated through CNIC and police record automation.</p>
                  <div className="trio-stat-footer">Avg approval: <strong>4.2 hours</strong></div>
                </div>

                <div className="growth-trio-card">
                  <div className="trio-icon-header">
                    <Radio size={20} color="var(--admin-accent-cyan)" />
                    <span className="trio-badge badge-cyan">Sub-10m SLA</span>
                  </div>
                  <h4>Motorway Corridors Coverage</h4>
                  <p>M-2, M-3, and Ring Road strategic staging areas reduce roadside waiting by 64%.</p>
                  <div className="trio-stat-footer">Active dispatch beacons: <strong>48 Units</strong></div>
                </div>

                <div className="growth-trio-card">
                  <div className="trio-icon-header">
                    <Zap size={20} color="#FF5E00" />
                    <span className="trio-badge badge-orange">8.4x CAC Payback</span>
                  </div>
                  <h4>Organic Referral Velocity</h4>
                  <p>38% of new app registrations originate from mechanic workshop QR banners and word-of-mouth.</p>
                  <div className="trio-stat-footer">Viral k-factor: <strong>1.42</strong></div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
