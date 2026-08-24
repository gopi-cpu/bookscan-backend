-- Additive migration for the admin panel. Safe to run against an existing database —
-- uses ADD COLUMN IF NOT EXISTS / CREATE TABLE IF NOT EXISTS, doesn't touch existing data.
-- Run with: psql "$DATABASE_URL" -f sql/004_admin.sql

-- ============================================================
-- diagnostic_centers — the branches/labs a booking gets assigned to
-- ============================================================
CREATE TABLE IF NOT EXISTS diagnostic_centers (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  branch     TEXT NOT NULL,
  city       TEXT,
  active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (name, branch)
);

-- ============================================================
-- Admin flag on users — no separate admin table, just a flag.
-- Promote an existing account with:
--   node src/make-admin.js <phone-number>
-- ============================================================
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_admin BOOLEAN NOT NULL DEFAULT FALSE;

-- ============================================================
-- Booking assignment fields
-- ============================================================
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS center_id INTEGER REFERENCES diagnostic_centers(id) ON DELETE SET NULL;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMPTZ;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'Normal';

-- Widen the status values to include the admin workflow states (Pending -> Assigned -> Completed).
-- Existing 'Upcoming' rows are left as-is; new bookings default to 'Pending' from now on.
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE bookings ADD CONSTRAINT bookings_status_check
  CHECK (status IN ('Pending', 'Assigned', 'Upcoming', 'Completed', 'Cancelled'));
ALTER TABLE bookings ALTER COLUMN status SET DEFAULT 'Pending';

ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_priority_check;
ALTER TABLE bookings ADD CONSTRAINT bookings_priority_check
  CHECK (priority IN ('Normal', 'Urgent', 'High'));

CREATE INDEX IF NOT EXISTS idx_bookings_center_id ON bookings(center_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
