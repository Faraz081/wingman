import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Lock, Eye, EyeOff } from 'lucide-react'
import logoImg from '../assets/Glossy-Chrome Blue-Winged- Emblem.png'
import { API_URL } from '../config'
import './Login.css'
import { useRegion } from '../region/RegionContext'

export default function ResetPassword() {
  const { link } = useRegion()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const navigate = useNavigate()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(token ? '' : 'Invalid reset link. Please request a new one.')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }
    setLoading(true)
    try {
      const res = await fetch(`${API_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.message || 'Reset failed')
      setMessage(data.message)
      setTimeout(() => navigate(link('/login')), 2500)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-content-wrapper new-layout">

        {/* Left Side: Form */}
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

            <h2 className="login-card-title">Set New Password</h2>
            <p className="login-card-subtitle">
              Choose a strong password of at least 8 characters.
            </p>

            {message ? (
              <div className="login-form">
                <p className="login-success">{message} Redirecting to login...</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="login-form">
                <div className="login-input-wrapper">
                  <Lock className="input-icon-left" size={18} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="with-icon-left with-icon-right"
                    placeholder="New Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={!token}
                  />
                  {showPassword ? (
                    <EyeOff className="input-icon-right password-toggle" size={18} onClick={() => setShowPassword(false)} />
                  ) : (
                    <Eye className="input-icon-right password-toggle" size={18} onClick={() => setShowPassword(true)} />
                  )}
                </div>

                <div className="login-input-wrapper">
                  <Lock className="input-icon-left" size={18} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="with-icon-left"
                    placeholder="Confirm New Password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    disabled={!token}
                  />
                </div>

                {error && <p className="login-error">{error}</p>}

                <button type="submit" className="login-submit-btn" disabled={loading || !token}>
                  {loading ? 'Updating...' : 'Update Password'}
                </button>

                <div className="login-register-text">
                  Link expired? <Link to={link('/forgot-password')}>Request a new one</Link>
                </div>


              </form>
            )}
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