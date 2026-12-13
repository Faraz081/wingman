import { useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { RegionProvider } from './region/RegionContext'
import Navbar from './components/shared/Navbar'
import Footer from './components/shared/Footer'
import SmoothScroll from './components/shared/SmoothScroll'
import CookieConsent from './components/shared/CookieConsent'
import Home from './pages/Home'
import Login from './pages/Login'
import Signup from './pages/Signup'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import Services from './pages/Services'
import Mechanic from './pages/Mechanic'
import About from './pages/About'
import Contact from './pages/Contact'
import GetHelp from './pages/GetHelp'
import Dashboard from './pages/Dashboard'
import MechanicDashboard from './pages/MechanicDashboard'
import AdminDashboard from './pages/AdminDashboard'
import AdminMechanics from './pages/admin/AdminMechanics'
import AdminMechanicDetail from './pages/admin/AdminMechanicDetail'
import AdminOnly from './components/admin/AdminOnly'
import VoiceAssistantWidget from './components/voice-assistant/VoiceAssistantWidget'
import './App.css'

// Pages that show without the Navbar and Footer
const pagesWithoutNav = [
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/get-help',
  '/dashboard',
  '/mechanic-dashboard',
  '/admin',
]

// Pages where the Voice Assistant Widget should not appear
const pagesWithoutVoiceAssistant = [
  '/login',
  '/signup',
  '/admin',
]

// /admin and every page under it (e.g. /admin/mechanics/12) — exact lists can't match dynamic paths
const isAdminPath = (path) => path === '/admin' || path.startsWith('/admin/')

// For Pakistan build: redirect any legacy /us deep links to the US production domain preserving full path
const isPK = (import.meta.env.VITE_REGION || 'pk').toLowerCase() !== 'us'

function USRedirect() {
  const location = useLocation()
  useEffect(() => {
    const targetPath = location.pathname.replace(/^\/us(?=\/|$)/, '') || '/'
    const destination = `https://www.gowingman.org${targetPath}${location.search}${location.hash}`
    window.location.replace(destination)
  }, [location])

  return null
}

function AppContent() {
  const location = useLocation()
  const hideNavAndFooter = pagesWithoutNav.includes(location.pathname) || isAdminPath(location.pathname)
  const hideVoiceAssistant = pagesWithoutVoiceAssistant.includes(location.pathname) || isAdminPath(location.pathname)

  return (
    <div className="app-container">
      <SmoothScroll />
      {!hideNavAndFooter && <Navbar />}
      <Routes>
        {/* Core application routes (served at / on both PK and US builds) */}
        <Route path="/" element={<Home />} />
        <Route path="/services" element={<Services />} />
        <Route path="/mechanic" element={<Mechanic />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/get-help" element={<GetHelp />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/mechanic-dashboard" element={<MechanicDashboard />} />
        <Route path="/admin" element={<AdminOnly><AdminDashboard /></AdminOnly>} />
        <Route path="/admin/mechanics" element={<AdminOnly><AdminMechanics /></AdminOnly>} />
        <Route path="/admin/mechanics/:id" element={<AdminOnly><AdminMechanicDetail /></AdminOnly>} />

        {/* PK build only: catch-all /us routes redirecting to gowingman.org */}
        {isPK && <Route path="/us" element={<USRedirect />} />}
        {isPK && <Route path="/us/*" element={<USRedirect />} />}
      </Routes>
      {!hideNavAndFooter && <Footer />}
      {!hideVoiceAssistant && <VoiceAssistantWidget />}
      <CookieConsent />
    </div>
  )
}

function App() {
  return (
    <RegionProvider>
      <AppContent />
    </RegionProvider>
  )
}

export default App
