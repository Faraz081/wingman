-- 013_chat.sql — chat tables (same structure as server/chat/migrate.js created on main).
-- IF NOT EXISTS: safe to run where the tables already exist.

BEGIN;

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

CREATE TABLE IF NOT EXISTS chat_messages (
  id SERIAL PRIMARY KEY,
  conversation_id INTEGER REFERENCES chat_conversations(id) ON DELETE CASCADE,
  job_id VARCHAR(64) NOT NULL,
  sender_id INTEGER NOT NULL,
  client_id VARCHAR(64),
  text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_conv_job_id ON chat_conversations(job_id);
CREATE INDEX IF NOT EXISTS idx_chat_msg_job_id_id ON chat_messages(job_id, id);
CREATE INDEX IF NOT EXISTS idx_chat_msg_conv_id ON chat_messages(conversation_id);

-- New: messages of one chat, newest first (used for loading and paging)
CREATE INDEX IF NOT EXISTS idx_chat_msg_conv_id_id ON chat_messages(conversation_id, id);

COMMIT;