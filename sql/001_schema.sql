-- ScanEase database schema
-- Run with: psql "$DATABASE_URL" -f sql/001_schema.sql

-- Start from a clean slate every time this file runs. Without this, a table left over
-- from an earlier partial/failed run (e.g. connection dropped mid-setup) would be
-- skipped by "CREATE TABLE IF NOT EXISTS" below even if it doesn't match the current
-- schema — causing confusing "column ... does not exist" errors on later statements
-- (like the indexes) that reference columns the old table never had.
DROP TABLE IF EXISTS booking_items CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS hero_slides CASCADE;
DROP TABLE IF EXISTS concerns CASCADE;
DROP TABLE IF EXISTS body_parts CASCADE;
DROP TABLE IF EXISTS catalog_items CASCADE;

-- Extension for gen_random_uuid() if you'd rather use UUIDs than serial ints.
-- Not required by the schema below (which uses serial/bigserial), but handy if you
-- extend this later.
-- CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================
-- catalog_items — every scan, pathology test, and health package
-- ============================================================
CREATE TABLE IF NOT EXISTS catalog_items (
  id            BIGSERIAL PRIMARY KEY,
  slug          TEXT NOT NULL UNIQUE,
  type          TEXT NOT NULL CHECK (type IN ('scan', 'pathology', 'package')),
  name          TEXT NOT NULL,
  group_name    TEXT NOT NULL,               -- e.g. 'MRI', 'Thyroid', 'Packages'
  icon          TEXT NOT NULL,                -- key used by CategoryIllustration/Icon on the frontend
  color_class   TEXT NOT NULL,                -- e.g. 'd-gold', 'd-sky' — Tailwind utility group on the frontend
  was_price     INTEGER NOT NULL,             -- in paise-free rupees (whole rupees), matches frontend fmtPrice()
  now_price     INTEGER NOT NULL,
  age_band      TEXT NOT NULL DEFAULT 'all',  -- 'all' | 'u30' | '30-45' | '45-60' | '60p'
  gender        TEXT NOT NULL DEFAULT 'all',  -- 'all' | 'men' | 'women'
  season        TEXT NOT NULL DEFAULT 'all',  -- 'all' | 'summer' | 'monsoon' | 'winter'
  modality      TEXT,                         -- scans only: 'CT' | 'MRI' | 'X-Ray' | 'Ultrasound' | 'Other'
  body_part     TEXT,                         -- scans only: 'Spine' | 'Brain' | 'Chest' | 'Joints' | 'Abdomen'
  meta          TEXT NOT NULL,                -- short line shown under the name, e.g. 'Reports in 24 hrs'
  description   TEXT NOT NULL,
  popular       BOOLEAN NOT NULL DEFAULT FALSE, -- shown in the curated "default" view
  featured      BOOLEAN NOT NULL DEFAULT FALSE, -- gets the "Best value" badge on package cards
  sort_order    INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_catalog_items_type ON catalog_items(type);
CREATE INDEX IF NOT EXISTS idx_catalog_items_body_part ON catalog_items(body_part);
CREATE INDEX IF NOT EXISTS idx_catalog_items_group_name ON catalog_items(group_name);

-- ============================================================
-- body_parts — powers "Browse scans by body part"
-- ============================================================
CREATE TABLE IF NOT EXISTS body_parts (
  id           SERIAL PRIMARY KEY,
  name         TEXT NOT NULL UNIQUE,   -- must match catalog_items.body_part values
  icon         TEXT NOT NULL,          -- key used by CategoryIllustration on the frontend
  color_class  TEXT NOT NULL,
  sort_order   INTEGER NOT NULL DEFAULT 0
);

-- ============================================================
-- concerns — powers "Find lab tests by health concern"
-- ============================================================
CREATE TABLE IF NOT EXISTS concerns (
  id           SERIAL PRIMARY KEY,
  name         TEXT NOT NULL UNIQUE,
  icon         TEXT NOT NULL,
  color_class  TEXT NOT NULL,
  keywords     TEXT[] NOT NULL DEFAULT '{}', -- matched against catalog_items.name/group_name
  sort_order   INTEGER NOT NULL DEFAULT 0
);

-- ============================================================
-- hero_slides — powers the homepage hero carousel
-- ============================================================
CREATE TABLE IF NOT EXISTS hero_slides (
  id            SERIAL PRIMARY KEY,
  slug          TEXT NOT NULL UNIQUE,
  illustration  TEXT NOT NULL,   -- key used by HeroIllustrations on the frontend
  eyebrow       TEXT NOT NULL,
  title         TEXT NOT NULL,
  subtitle      TEXT NOT NULL,
  cta_label     TEXT NOT NULL,
  cta_href      TEXT NOT NULL,
  bg_class      TEXT NOT NULL,   -- e.g. 'bg-mint'
  accent_class  TEXT NOT NULL,   -- e.g. 'text-teal-dark'
  stats         JSONB,           -- optional: [{"value":"50,000+","label":"Tests booked"}, ...]
  sort_order    INTEGER NOT NULL DEFAULT 0,
  active        BOOLEAN NOT NULL DEFAULT TRUE
);

-- ============================================================
-- users
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id             BIGSERIAL PRIMARY KEY,
  name           TEXT NOT NULL,
  phone          TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  age            TEXT,
  gender         TEXT,       -- 'male' | 'female' | 'other'
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- bookings + booking_items
-- ============================================================
CREATE TABLE IF NOT EXISTS bookings (
  id              BIGSERIAL PRIMARY KEY,
  user_id         BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date            DATE NOT NULL,
  slot            TEXT NOT NULL,
  total           INTEGER NOT NULL,
  status          TEXT NOT NULL DEFAULT 'Upcoming' CHECK (status IN ('Upcoming', 'Completed', 'Cancelled')),
  patient_name    TEXT NOT NULL,
  patient_age     TEXT NOT NULL,
  patient_gender  TEXT NOT NULL,
  patient_phone   TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(user_id);

CREATE TABLE IF NOT EXISTS booking_items (
  id           BIGSERIAL PRIMARY KEY,
  booking_id   BIGINT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  catalog_item_id BIGINT REFERENCES catalog_items(id) ON DELETE SET NULL,
  name         TEXT NOT NULL,   -- denormalized snapshot at time of booking, survives catalog edits
  type         TEXT NOT NULL,
  price        INTEGER NOT NULL,
  qty          INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_booking_items_booking_id ON booking_items(booking_id);
