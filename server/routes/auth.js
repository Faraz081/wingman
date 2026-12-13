import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import pool from '../db.js'
import requireAuth from '../middleware/requireAuth.js'
import crypto from 'crypto'
import { sendResetEmail } from '../mailer.js'
import { isAllowedOrigin } from '../app.js'
import { COUNTRIES, DEFAULT_COUNTRY } from '../config/documents.js'
const router = Router()

const makeToken = (user) =>
  jwt.sign(
    { id: user.id, email: user.email, role: user.role || 'customer' },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  )

const SIGNUP_ROLES = ['customer', 'mechanic'] // 'admin' can never be chosen at signup
const MAX_TOOLS = 30

// Cleans the mechanic's tools list: trims, removes empties/duplicates, checks limits
function cleanTools(raw) {
  if (!Array.isArray(raw)) {
    return { error: 'Please select at least one tool you carry' }
  }
  const tools = [
    ...new Set(
      raw
        .filter((t) => typeof t === 'string')
        .map((t) => t.trim())
        .filter(Boolean)
    ),
  ]
  if (tools.length === 0) return { error: 'Please select at least one tool you carry' }
  if (tools.length > MAX_TOOLS) return { error: `You can list up to ${MAX_TOOLS} tools` }
  if (tools.some((t) => t.length > 60)) return { error: 'Each tool name must be 60 characters or less' }
  return { tools }
}

// Mechanic's country: set ONCE here (the website sends its own region).
// Missing → DEFAULT_COUNTRY. Any case accepted, stored uppercase.
// Only countries that have a document list (see config/documents.js).
function cleanCountry(raw) {
  if (raw === undefined || raw === null) return { country: DEFAULT_COUNTRY }
  if (typeof raw !== 'string') return { error: 'Unsupported country' }
  const country = raw.trim().toUpperCase()
  if (!COUNTRIES.includes(country)) return { error: 'Unsupported country' }
  return { country }
}

// Extra info for mechanics (shown on their dashboard)
async function getMechanicInfo(userId) {
  const result = await pool.query(
    'SELECT verification_status, is_available, tools FROM mechanics WHERE user_id = $1',
    [userId]
  )
  return result.rows[0] || null
}

// POST /api/auth/signup
router.post('/signup', async (req, res) => {
  const { fullName, email, password } = req.body
  const role = req.body.role ?? 'customer'

  if (!fullName?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ message: 'All fields are required' })
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' })
  }
  if (!SIGNUP_ROLES.includes(role)) {
    return res.status(400).json({ message: 'Invalid account type' })
  }

  let tools = []
  let country = DEFAULT_COUNTRY
  if (role === 'mechanic') {
    const cleaned = cleanTools(req.body.tools)
    if (cleaned.error) return res.status(400).json({ message: cleaned.error })
    tools = cleaned.tools
    const c = cleanCountry(req.body.country)
    if (c.error) return res.status(400).json({ message: c.error })
    country = c.country
  }

  const passwordHash = await bcrypt.hash(password, 10)

  // User + mechanic profile are created together, or not at all
  const client = await pool.pool.connect()
  try {
    await client.query('BEGIN')

    const userResult = await client.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, full_name, email, role, avatar_url, created_at`,
      [fullName.trim(), email.trim().toLowerCase(), passwordHash, role]
    )
    const user = userResult.rows[0]

    if (role === 'mechanic') {
      const mechanicResult = await client.query(
        `INSERT INTO mechanics (user_id, tools, country)
         VALUES ($1, $2, $3)
         RETURNING verification_status, is_available`,
        [user.id, tools, country]
      )
      user.mechanic = mechanicResult.rows[0]
    }

    await client.query('COMMIT')
    res.status(201).json({ token: makeToken(user), user })
  } catch (err) {
    await client.query('ROLLBACK').catch(() => { })
    if (err.code === '23505') {
      return res.status(409).json({ message: 'An account with this email already exists' })
    }
    console.error('Signup error:', err)
    res.status(500).json({ message: 'Server error' })
  } finally {
    client.release()
  }
})

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email?.trim() || !password) {
      return res.status(400).json({ message: 'Email and password are required' })
    }

    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email.trim().toLowerCase()]
    )
    const user = result.rows[0]

    // Same message for both cases so attackers can't tell which emails exist
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }
    if (!user.password_hash) {
      return res.status(401).json({
        message: 'This account uses Google sign-in. Please use "Continue with Google".',
      })
    }
    if (!(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }

    const { password_hash: _passwordHash, ...safeUser } = user
    if (safeUser.role === 'mechanic') {
      safeUser.mechanic = await getMechanicInfo(user.id)
    }
    res.json({ token: makeToken(user), user: safeUser })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Server error' })
  }
})


// GET /api/auth/me  (returns the logged-in user)
router.get('/me', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, full_name, email, avatar_url, role, created_at FROM users WHERE id = $1',
      [req.user.id]
    )
    const user = result.rows[0]
    if (!user) return res.status(404).json({ message: 'User not found' })
    if (user.role === 'mechanic') {
      user.mechanic = await getMechanicInfo(user.id)
    }
    res.json({ user })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Server error' })
  }
})


// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  const genericMessage = 'If an account exists for this email, a reset link has been sent.'
  try {
    const { email } = req.body
    if (!email?.trim()) {
      return res.status(400).json({ message: 'Email is required' })
    }

    const result = await pool.query(
      'SELECT id, full_name, email FROM users WHERE email = $1',
      [email.trim().toLowerCase()]
    )
    const user = result.rows[0]

    // Don't reveal whether the email exists
    if (!user) return res.json({ message: genericMessage })

    // Random token goes in the email; only its hash is stored in the DB
    const token = crypto.randomBytes(32).toString('hex')
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex')

    // Cancel any older unused links for this user
    await pool.query(
      'UPDATE password_resets SET used = TRUE WHERE user_id = $1 AND used = FALSE',
      [user.id]
    )
    await pool.query(
      `INSERT INTO password_resets (user_id, token_hash, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '30 minutes')`,
      [user.id, tokenHash]
    )

    // Determine client base URL from request Origin/Referer if allowed, fallback to CLIENT_URL
    const reqOrigin = req.get('origin') || req.get('referer')
    let baseUrl = (process.env.CLIENT_URL || 'https://www.wingman-llc.com').replace(/\/$/, '')
    if (reqOrigin) {
      try {
        const parsed = new URL(reqOrigin).origin
        if (isAllowedOrigin(parsed)) {
          baseUrl = parsed
        }
      } catch {
        // use fallback baseUrl
      }
    }

    const link = `${baseUrl}/reset-password?token=${token}`
    await sendResetEmail(user.email, user.full_name, link)

    res.json({ message: genericMessage })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Could not send reset email. Try again later.' })
  }
})

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body
    if (!token || !password) {
      return res.status(400).json({ message: 'Token and new password are required' })
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' })
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex')
    const result = await pool.query(
      `SELECT * FROM password_resets
       WHERE token_hash = $1 AND used = FALSE AND expires_at > NOW()`,
      [tokenHash]
    )
    const reset = result.rows[0]
    if (!reset) {
      return res.status(400).json({ message: 'This reset link is invalid or has expired' })
    }

    const passwordHash = await bcrypt.hash(password, 10)
    await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, reset.user_id])
    await pool.query('UPDATE password_resets SET used = TRUE WHERE id = $1', [reset.id])

    res.json({ message: 'Password updated successfully. You can now log in.' })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Server error' })
  }
})

// POST /api/auth/google
router.post('/google', async (req, res) => {
  try {
    const { accessToken } = req.body
    if (!accessToken) {
      return res.status(400).json({ message: 'Missing Google token' })
    }

    // 1. Make sure the token was issued for OUR app (not another website)
    const infoRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`
    )
    const info = await infoRes.json()
    if (!infoRes.ok || info.aud !== process.env.GOOGLE_CLIENT_ID) {
      return res.status(401).json({ message: 'Google sign-in failed' })
    }

    // 2. Get the user's name, email and photo from Google
    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    const profile = await profileRes.json()
    if (!profileRes.ok || !profile.email_verified) {
      return res.status(401).json({ message: 'Google account email is not verified' })
    }

    const email = profile.email.toLowerCase()

    // 3. Find the user by Google ID or email
    let result = await pool.query(
      'SELECT * FROM users WHERE google_id = $1 OR email = $2',
      [profile.sub, email]
    )
    let user = result.rows[0]

    if (!user) {
      // New user → create account
      result = await pool.query(
        `INSERT INTO users (full_name, email, google_id, avatar_url)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [profile.name || email.split('@')[0], email, profile.sub, profile.picture]
      )
      user = result.rows[0]
    } else if (!user.google_id) {
      // Existing email/password account → link Google to it
      result = await pool.query(
        `UPDATE users SET google_id = $1, avatar_url = COALESCE(avatar_url, $2)
         WHERE id = $3 RETURNING *`,
        [profile.sub, profile.picture, user.id]
      )
      user = result.rows[0]
    }

    const { password_hash: _passwordHash, ...safeUser } = user
    res.json({ token: makeToken(user), user: safeUser })
  } catch (err) {
    console.error('Google sign-in error:', err)
    res.status(500).json({ message: 'Server error' })
  }
})
export default router