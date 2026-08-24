-- Run with: psql "$DATABASE_URL" -f sql/006_leads_sample_support.sql

-- ============================================================
-- leads — contact form submissions, worked by telecallers
-- ============================================================
CREATE TABLE IF NOT EXISTS leads (
  id         BIGSERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL,
  email      TEXT,
  message    TEXT,
  source     TEXT NOT NULL DEFAULT 'contact_form',
  status     TEXT NOT NULL DEFAULT 'New',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_status_check;
ALTER TABLE leads ADD CONSTRAINT leads_status_check
  CHECK (status IN ('New', 'Contacted', 'Converted', 'Closed'));

CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at);

-- ============================================================
-- Sample tracking — for home-collection pathology bookings
-- ============================================================
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS sample_status TEXT NOT NULL DEFAULT 'Not Applicable';
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_sample_status_check;
ALTER TABLE bookings ADD CONSTRAINT bookings_sample_status_check
  CHECK (sample_status IN (
    'Not Applicable', 'Pending Collection', 'Collected', 'In Transit', 'Received at Lab', 'Report Ready'
  ));

-- ============================================================
-- Support / inbox — one open thread per user, admin replies
-- ============================================================
CREATE TABLE IF NOT EXISTS support_threads (
  id         BIGSERIAL PRIMARY KEY,
  user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject    TEXT NOT NULL DEFAULT 'Support request',
  status     TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS support_messages (
  id          BIGSERIAL PRIMARY KEY,
  thread_id   BIGINT NOT NULL REFERENCES support_threads(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('user', 'admin')),
  message     TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_threads_user_id ON support_threads(user_id);
CREATE INDEX IF NOT EXISTS idx_support_messages_thread_id ON support_messages(thread_id);
