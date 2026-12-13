import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  Star,
  Wrench,
  IdCard,
  Check,
  X,
  Plus
} from 'lucide-react'
import logoImg from '../assets/Glossy-Chrome Blue-Winged- Emblem.png'
import './Login.css'
import { API_URL } from '../config'
import GoogleLoginButton from '../components/shared/GoogleLoginButton'
import { useRegion } from '../region/RegionContext'

const COMMON_TOOLS = [
  'Hydraulic Jack',
  'Lug Wrench & Wheel Brace',
  'Jump Starter & Booster Cables',
  'Tire Pressure Gauge & Inflator',
  'OBD2 Diagnostic Scanner',
  'Standard & Metric Socket Set',
  'Multimeter & Electrical Tester',
  'Tow Strap & Shackles',
  'Fuel Transfer Pump',
  'Impact Wrench'
]

export default function Signup() {
  const { isUS, link } = useRegion()
  const [searchParams] = useSearchParams()
  const initialRole = searchParams.get('role') === 'mechanic' ? 'mechanic' : 'customer'
  const [role, setRole] = useState(initialRole) // 'customer' | 'mechanic'
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Mechanic specific fields
  const [selectedTools, setSelectedTools] = useState([
    'Hydraulic Jack',
    'Lug Wrench & Wheel Brace',
    'Jump Starter & Booster Cables'
  ])
  const [customToolInput, setCustomToolInput] = useState('')

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const toggleTool = (tool) => {
    setSelectedTools((prev) =>
      prev.includes(tool) ? prev.filter((t) => t !== tool) : [...prev, tool]
    )
  }

  const handleAddCustomTool = (e) => {
    e.preventDefault()
    const trimmed = customToolInput.trim()
    if (trimmed && !selectedTools.includes(trimmed)) {
      setSelectedTools((prev) => [...prev, trimmed])
      setCustomToolInput('')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (role === 'mechanic' && selectedTools.length === 0) {
      setError('Please select at least one tool you carry for roadside assistance')
      return
    }

    setLoading(true)
    try {
      const fullName = `${firstName.trim()} ${lastName.trim()}`.trim()

      const payload = {
        fullName,
        email,
        password,
        role,
        ...(role === 'mechanic' && { tools: selectedTools }),
        ...(role === 'mechanic' && { country: isUS ? 'US' : 'PK' }), // set once; decides the verification documents
        // Documents are uploaded later, from the mechanic dashboard
      }

      const res = await fetch(`${API_URL}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.message || 'Signup failed')

      const userRole = data.user.role || 'customer'
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      localStorage.setItem('isLoggedIn', 'true')
      localStorage.setItem('userRole', userRole)

      navigate(link(userRole === 'mechanic' ? '/mechanic-dashboard' : '/dashboard'))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-content-wrapper new-layout">

        {/* Left Side: Signup Form */}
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
              {role === 'mechanic' ? 'Join as a Mechanic Partner' : 'Create an account'}
            </h2>
            <p className="login-card-subtitle">
              {role === 'mechanic'
                ? 'Register your workshop or mobile service to earn by helping stranded drivers.'
                : 'Join us to get professional roadside assistance, whenever you need us.'}
            </p>

            {/* Role Switcher Tabs */}
            <div className="role-selector-container">
              <label className="role-selector-label">I want to sign up as:</label>
              <div className="role-selector-tabs">
                <button
                  type="button"
                  className={`role-tab-btn ${role === 'customer' ? 'active' : ''}`}
                  onClick={() => { setRole('customer'); setError(''); }}
                >
                  <User size={18} />
                  <span>Customer / Driver</span>
                </button>
                <button
                  type="button"
                  className={`role-tab-btn ${role === 'mechanic' ? 'active' : ''}`}
                  onClick={() => { setRole('mechanic'); setError(''); }}
                >
                  <Wrench size={18} />
                  <span>Mechanic / Partner</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="login-form">

              {/* Basic Info: First & Last Name */}
              <div className="login-form-row">
                <div className="login-input-wrapper">
                  <User className="input-icon-left" size={18} />
                  <input
                    type="text"
                    className="with-icon-left"
                    placeholder="First Name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                  />
                </div>
                <div className="login-input-wrapper">
                  <User className="input-icon-left" size={18} />
                  <input
                    type="text"
                    className="with-icon-left"
                    placeholder="Last Name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Email */}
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

              {/* Password */}
              <div className="login-input-wrapper">
                <Lock className="input-icon-left" size={18} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="with-icon-left with-icon-right"
                  placeholder="Password (min. 8 characters)"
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

              {/* Extra Verification Fields for Mechanic */}
              {role === 'mechanic' && (
                <div className="mechanic-extra-section">
                  <div className="mechanic-section-header">
                    <h4 className="mechanic-section-title">
                      Mechanic Verification & Equipment
                    </h4>
                  </div>

                  {/* Documents are uploaded after signup, from the mechanic dashboard */}
                  <div className="upload-field-card">
                    <span className="upload-field-label">
                      <IdCard size={15} />
                      Verification documents
                    </span>
                    <p className="upload-dropzone-text">
                      {isUS
                        ? "After creating your account, you'll upload your ID documents from your dashboard."
                        : "After creating your account, you'll upload your CNIC (front and back) and character certificate from your dashboard."}
                    </p>
                  </div>

                  {/* Tools Checklist */}
                  <div className="tools-selector-section">
                    <div className="tools-selector-label">
                      <span>
                        <Wrench size={14} style={{ display: 'inline', marginRight: 6, verticalAlign: 'middle' }} />
                        Tools & Equipment you carry <span className="upload-field-required">*</span>
                      </span>
                      <span className="tools-selector-helper">({selectedTools.length} selected)</span>
                    </div>

                    <div className="tools-chip-grid">
                      {COMMON_TOOLS.map((tool) => {
                        const isSelected = selectedTools.includes(tool)
                        return (
                          <button
                            key={tool}
                            type="button"
                            className={`tool-chip ${isSelected ? 'selected' : ''}`}
                            onClick={() => toggleTool(tool)}
                          >
                            {isSelected ? <Check size={14} /> : <Plus size={14} />}
                            <span>{tool}</span>
                          </button>
                        )
                      })}
                      {/* Render any additional custom tools added by user */}
                      {selectedTools.filter(t => !COMMON_TOOLS.includes(t)).map((customTool) => (
                        <button
                          key={customTool}
                          type="button"
                          className="tool-chip selected"
                          onClick={() => toggleTool(customTool)}
                        >
                          <Check size={14} />
                          <span>{customTool}</span>
                          <X size={12} style={{ marginLeft: 4 }} />
                        </button>
                      ))}
                    </div>

                    {/* Add custom tool input */}
                    <div className="tools-custom-input-wrapper">
                      <div className="login-input-wrapper">
                        <Wrench className="input-icon-left" size={16} />
                        <input
                          type="text"
                          className="with-icon-left"
                          placeholder="Other tool (e.g. Battery Tester, Spark plug tool)..."
                          value={customToolInput}
                          onChange={(e) => setCustomToolInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              handleAddCustomTool(e)
                            }
                          }}
                        />
                        {customToolInput.trim() && (
                          <button
                            type="button"
                            onClick={handleAddCustomTool}
                            className="input-icon-right"
                            style={{ background: 'none', border: 'none', color: '#FF5E00', fontWeight: 600, fontSize: 13 }}
                          >
                            Add
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {error && <p className="login-error">{error}</p>}

              <button type="submit" className="login-submit-btn" disabled={loading}>
                {loading
                  ? 'Creating account...'
                  : (role === 'mechanic' ? 'Register as Mechanic Partner' : 'Create account')}
              </button>
              {role === 'customer' && <GoogleLoginButton label="Sign up with Google" />}
              <div className="login-register-text">
                Already have an account? <Link to={link('/login')}>Login</Link>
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