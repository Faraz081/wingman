import pg from 'pg'

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: true } : false,
  max: 10,                        // max open connections
  idleTimeoutMillis: 30000,       // close unused connections after 30s
  connectionTimeoutMillis: 15000, // give a sleeping Neon DB time to wake up
  keepAlive: true,
})

// If the DB drops an idle connection (e.g. Neon goes to sleep), log it instead of crashing
pool.on('error', (err) => {
  console.error('Idle database connection error:', err.message)
})

const RETRYABLE_CODES = [
  'ECONNRESET', 'ETIMEDOUT', 'EPIPE', 'ECONNREFUSED',
  '57P01', '57P02', '57P03', '08000', '08001', '08003', '08006',
]

function isRetryable(err) {
  return (
    RETRYABLE_CODES.includes(err.code) ||
    /Connection terminated|timeout exceeded when trying to connect/i.test(err.message || '')
  )
}

// Same as pool.query, but retries up to 2 more times on temporary connection problems
async function query(text, params, attempt = 1) {
  try {
    return await pool.query(text, params)
  } catch (err) {
    if (attempt < 3 && isRetryable(err)) {
      console.warn(`DB connection issue (${err.code || err.message}), retry ${attempt}...`)
      await new Promise((resolve) => setTimeout(resolve, 500 * attempt))
      return query(text, params, attempt + 1)
    }
    throw err
  }
}

export default { query, pool }