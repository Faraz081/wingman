import 'dotenv/config'
import dotenv from 'dotenv'
import path from 'path'
import pg from 'pg'

// Load environment variables from server/.env or root .env if present
dotenv.config({ path: path.resolve(process.cwd(), 'server/.env') })
dotenv.config({ path: path.resolve(process.cwd(), '.env') })

const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  console.error('\n[ERROR] DATABASE_URL is not set.')
  console.error('Please configure DATABASE_URL in server/.env (or set it in your environment).')
  console.error('Format: postgresql://[user]:[password]@[neon-host]/[dbname]?sslmode=require\n')
  process.exit(1)
}

const pool = new pg.Pool({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
})

async function migrate() {
  console.log('Running chat migration on Neon database...')
  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    await client.query(`
      CREATE TABLE IF NOT EXISTS chat_conversations (
        id SERIAL PRIMARY KEY,
        job_id VARCHAR(64) UNIQUE NOT NULL,
        customer_id INTEGER NOT NULL,
        mechanic_id INTEGER NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'open',
        customer_read_up_to INTEGER DEFAULT 0,
        mechanic_read_up_to INTEGER DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        closed_at TIMESTAMP WITH TIME ZONE
      );
    `)

    await client.query(`
      CREATE TABLE IF NOT EXISTS chat_messages (
        id SERIAL PRIMARY KEY,
        conversation_id INTEGER REFERENCES chat_conversations(id) ON DELETE CASCADE,
        job_id VARCHAR(64) NOT NULL,
        sender_id INTEGER NOT NULL,
        client_id VARCHAR(64),
        text TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `)

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_chat_conv_job_id ON chat_conversations(job_id);
      CREATE INDEX IF NOT EXISTS idx_chat_msg_job_id_id ON chat_messages(job_id, id);
      CREATE INDEX IF NOT EXISTS idx_chat_msg_conv_id ON chat_messages(conversation_id);
    `)

    await client.query('COMMIT')
    console.log('Chat migration completed successfully! Created tables: chat_conversations, chat_messages.')
  } catch (err) {
    await client.query('ROLLBACK')
    console.error('Migration failed:', err)
    process.exit(1)
  } finally {
    client.release()
    await pool.end()
  }
}

migrate()
