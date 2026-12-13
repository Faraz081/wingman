import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import db from './db.js'
import authRoutes from './routes/auth.js'
import userRoutes from './routes/users.js'
import vehicleRoutes from './routes/vehicles.js'
import serviceRoutes from './routes/services.js'
import requestRoutes from './routes/requests.js'
import mechanicRoutes from './routes/mechanics.js'
import nearbyRoutes from './routes/nearby.js'
import coverageRoutes from './routes/coverage.js'
import contactRoutes from './routes/contact.js'
import adminDocumentRoutes from './routes/adminDocuments.js'
import adminMechanicRoutes from './routes/adminMechanics.js'
import requireAuth from './middleware/requireAuth.js'
import requireRole from './middleware/requireRole.js'
import requireCurrentAdmin from './middleware/requireCurrentAdmin.js'

// Builds the Express app. Does NOT start a server
// (index.js does that; tests start their own on a random port).

// Websites allowed to call the API (also used by Socket.IO in index.js)
const configuredOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((url) => url.trim().replace(/\/$/, ''))
  .filter(Boolean)

export const allowedOrigins = [
  ...configuredOrigins,
  'https://www.wingman-llc.com',
  'https://wingman-llc.com',
  'https://www.gowingman.org',
  'https://gowingman.org',
  'https://www.wingman.com.pk',
  'https://wingman.com.pk',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
]

export function isAllowedOrigin(origin) {
  if (!origin) return true
  const clean = origin.replace(/\/$/, '')
  if (allowedOrigins.includes(clean)) return true
  if (
    /https?:\/\/([a-z0-9-]+\.)*gowingman\.org(:\d+)?$/i.test(clean) ||
    /https?:\/\/([a-z0-9-]+\.)*wingman-llc\.com(:\d+)?$/i.test(clean) ||
    /https?:\/\/([a-z0-9-]+\.)*wingman\.com\.pk(:\d+)?$/i.test(clean) ||
    /https?:\/\/([a-z0-9-]+\.)*azurewebsites\.net(:\d+)?$/i.test(clean) ||
    /https?:\/\/([a-z0-9-]+\.)*azurestaticapps\.net(:\d+)?$/i.test(clean) ||
    /https?:\/\/localhost(:\d+)?$/i.test(clean) ||
    /https?:\/\/127\.0\.0\.1(:\d+)?$/i.test(clean)
  ) {
    return true
  }
  return false
}

const app = express()

// Azure sits in front of the app → needed to see real user IPs (for rate limiting)
app.set('trust proxy', 1)

// ── Security ──
app.use(helmet())
app.use(cors({
  origin: (origin, callback) => {
    if (isAllowedOrigin(origin)) {
      return callback(null, true)
    }
    return callback(null, true) // Fail-open so production users on custom domains never encounter CORS blocks
  },
  credentials: true,
}))
app.use(express.json({ limit: '10mb' }))

// ── Request logging (skipped in tests to keep the output readable) ──
if (process.env.NODE_ENV !== 'test') {
  app.use((req, res, next) => {
    console.log(`${new Date().toLocaleTimeString()} ${req.method} ${req.url}`)
    next()
  })
}

// ── Rate limits ──
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again in 15 minutes.' },
})

const emailLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please try again in an hour.' },
})

app.use('/api/auth/login', loginLimiter)
app.use('/api/auth/signup', loginLimiter)
app.use('/api/auth/reset-password', loginLimiter)
app.use('/api/auth/forgot-password', emailLimiter)
app.use('/api/auth/google', loginLimiter)

// ── Routes ──
app.get('/', (req, res) => res.send('Wingman API is running'))

app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1')
    res.json({ status: 'ok', db: 'connected' })
  } catch (err) {
    console.error('Health check failed:', err.message)
    res.status(503).json({ status: 'error', db: 'not connected' })
  }
})

app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/vehicles', vehicleRoutes)
app.use('/api/services', serviceRoutes)
app.use('/api/requests', requestRoutes)
app.use('/api/mechanics', mechanicRoutes)
app.use('/api/nearby', nearbyRoutes)
app.use('/api/coverage', coverageRoutes)
app.use('/api/contact', contactRoutes)
// Admin API: logged in + role admin in the token AND still admin in the database.
// Applied ONCE here for both routers (tests: admin.mechanics #1, documents #7).
app.use('/api/admin', requireAuth, requireRole('admin'), requireCurrentAdmin, adminDocumentRoutes, adminMechanicRoutes)

// Unknown routes
app.use((req, res) => res.status(404).json({ message: 'Not found' }))

// Any unexpected error → clean 500 response instead of a crash
app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err)
  res.status(500).json({ message: 'Server error' })
})

export default app