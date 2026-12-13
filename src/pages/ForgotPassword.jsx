import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Mail } from 'lucide-react'
import logoImg from '../assets/Glossy-Chrome Blue-Winged- Emblem.png'
import { API_URL } from '../config'
import './Login.css'
import { useRegion } from '../region/RegionContext'

export default function ForgotPassword() {
  const { link } = useRegion()
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch(`${API_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.message || 'Something went wrong')
      setMessage(data.message)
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

            <h2 className="login-card-title">Forgot Password?</h2>
            <p className="login-card-subtitle">
              Enter your email and we'll send you a link to reset your password.
            </p>

            {message ? (
              <div className="login-form">
                <p className="login-success">
                  {message} Check your inbox (and spam folder).
                </p>
                <div className="login-register-text">
                  Back to <Link to={link('/login')}>Login</Link>
                </div>
              </div>
            ) : (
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

                {error && <p className="login-error">{error}</p>}

                <button type="submit" className="login-submit-btn" disabled={loading}>
                  {loading ? 'Sending...' : 'Send Reset Link'}
                </button>

                <div className="login-register-text">
                  Remember your password? <Link to={link('/login')}>Login</Link>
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