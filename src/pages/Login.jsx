import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, Mail, Lock, Star, User, Wrench } from 'lucide-react'
import logoImg from '../assets/Glossy-Chrome Blue-Winged- Emblem.png'
import './Login.css'
import { API_URL } from '../config'
import GoogleLoginButton from '../components/shared/GoogleLoginButton'
import { useRegion } from '../region/RegionContext'
import { safeNextPath } from '../utils/safeNext'

export default function Login() {
  const { isUS, link } = useRegion()
  const [role, setRole] = useState(() => localStorage.getItem('userRole') || 'customer')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const nextPath = safeNextPath(searchParams.get('next')) // '' unless it's a page on our site

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.message || 'Login failed')

      const userRole = data.user.role || 'customer'
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      localStorage.setItem('isLoggedIn', 'true')
      const targetRole = data.user?.role || role
      localStorage.setItem('userRole', targetRole)

      // Back to the page that sent them here (if safe); a wrong role is redirected by that page
      navigate(nextPath || link(targetRole === 'mechanic' ? '/mechanic-dashboard' : '/dashboard'))
    } catch (err) {
      setError(err.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-content-wrapper new-layout">

        {/* Left Side: Login Form */}
        <div className="login-form-side">
          <div className="login-form-container">
            {/* Top Navigation: Logo & Back to Website */}
            <div className="login-top-bar">
              <Link to={link('/')} className="login-brand-logo-small" aria-label="Wingman Home">
                <div className="login-brand-mark">
                  <img src={logoImg} alt="Wingman Logo" className="login-brand-img" />
                </div>
              </Link>
              <Link to={link('/')} className="login-back-btn" aria-label="Back to website">
                <ArrowLeft size={16} />
                <span>Back to website</span>
              </Link>
            </div>

            <h2 className="login-card-title">
              {role === 'mechanic' ? 'Login' : 'Login'}
            </h2>
            <p className="login-card-subtitle">
              {role === 'mechanic'
                ? 'Sign in to access your roadside job dispatches, radar alerts, and wallet.'
                : 'Enter your email and password to access your customer account.'}
            </p>

            {/* Role Switcher Tabs */}
            <div className="role-selector-container">
              <label className="role-selector-label">Login as:</label>
              <div className="role-selector-tabs">
                <button
                  type="button"
                  className={`role-tab-btn ${role === 'customer' ? 'active' : ''}`}
                  onClick={() => setRole('customer')}
                >
                  <User size={18} />
                  <span>Customer</span>
                </button>
                <button
                  type="button"
                  className={`role-tab-btn ${role === 'mechanic' ? 'active' : ''}`}
                  onClick={() => setRole('mechanic')}
                >
                  <Wrench size={18} />
                  <span>Mechanic</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="login-form">

              <div className="login-input-wrapper">
                <Mail className="input-icon-left" size={18} />
                <input
                  type="email"
                  className="with-icon-left"
                  placeholder="example@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="login-input-wrapper">
                <Lock className="input-icon-left" size={18} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="with-icon-left with-icon-right"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                {showPassword ? (
                  <EyeOff className="input-icon-right password-toggle" size={18} onClick={() => setShowPassword(false)} />
                ) : (
                  <Eye className="input-icon-right password-toggle" size={18} onClick={() => setShowPassword(true)} />
                )}
              </div>

              <div className="login-options-right">
                <Link to={link('/forgot-password')} className="forgot-password">Forgot your password?</Link>
              </div>

              {error && <p className="login-error">{error}</p>}

              <button type="submit" className="login-submit-btn" disabled={loading}>
                {loading ? 'Logging in...' : 'Login'}
              </button>
              <GoogleLoginButton />
              <div className="login-register-text">
                Don't have an account? <Link to={link('/signup')}>Sign Up</Link>
              </div>





            </form>
          </div>
        </div>

        {/* Right Side: Brand Image Card */}
        <div className="login-brand-side">
          <img
            src="/images/auth-showcase.jpg"
            alt="Wingman 24/7 roadside assistance"
            className="login-brand-video"
            loading="eager"
            decoding="async"
          />
        </div>

      </div>
    </div>
  )
}