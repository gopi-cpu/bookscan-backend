# ScanEase backend

Node.js + Express + PostgreSQL API for the ScanEase frontend. Makes the catalog
(scans/pathology tests/packages), body parts, health concerns, and hero slides fully
database-driven — edit a row in Postgres and the frontend picks it up (see caching note at
the bottom). Also handles real user accounts and bookings.

## Setup

### 1. Create the database

```bash
createdb scanease
# or, if that user/role doesn't exist yet:
psql postgres -c "CREATE USER scanease_user WITH PASSWORD 'change_me';"
psql postgres -c "CREATE DATABASE scanease OWNER scanease_user;"
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` — at minimum set `DATABASE_URL` to match your Postgres setup, and set
`JWT_SECRET` to a real random string (`openssl rand -hex 32`).

### 3. Install dependencies and set up the schema + seed data

```bash
npm install
npm run db:setup
```

This runs, in order:
- `sql/001_schema.sql` — creates all tables (`catalog_items`, `body_parts`, `concerns`,
  `hero_slides`, `users`, `bookings`, `booking_items`)
- `sql/002_seed_catalog.sql` — inserts the 25 scans/pathology tests/packages that shipped
  with the frontend (auto-generated from the original `lib/catalog.ts`, so nothing changes
  visually on first run)
- `sql/003_seed_reference.sql` — inserts the 5 body parts, 7 health concerns, and 4 hero
  slides

**⚠️ `npm run db:setup` drops and recreates every table.** It's meant for first-time setup
only — running it again on a database with real users/bookings in it will wipe them. For
the separate admin-panel migration below, use `db:setup-admin` instead, which never drops
anything.

You can re-run individual files any time with `psql "$DATABASE_URL" -f sql/00X_....sql` —
the schema file uses `CREATE TABLE IF NOT EXISTS` so it's safe to re-run, but the seed files
will error on a second run (unique constraint) unless you clear the tables first.

### 4. Set up the admin panel (additive, safe to run any time)

```bash
npm run db:setup-admin
```

This runs `sql/004_admin.sql` (adds `diagnostic_centers`, an `is_admin` flag on `users`,
and assignment fields on `bookings` — all via `ADD COLUMN IF NOT EXISTS` /
`CREATE TABLE IF NOT EXISTS`, nothing gets dropped) and `sql/005_seed_centers.sql` (4 sample
diagnostic centers so the admin "Assign" dropdown isn't empty on first use).

Then promote your own account to admin — register normally on the site first, then:

```bash
npm run make-admin -- <your-phone-number>
```

Log out and back in on the frontend afterward so the new `isAdmin` flag is picked up.

### 5. Set up leads, sample tracking, and support/inbox (additive, safe to run any time)

```bash
npm run db:setup-leads
```

This runs `sql/006_leads_sample_support.sql` — adds the `leads` table, a `sample_status`
column on `bookings`, and the `support_threads`/`support_messages` tables. Same
non-destructive pattern as `db:setup-admin`: only `ADD COLUMN IF NOT EXISTS` /
`CREATE TABLE IF NOT EXISTS`, nothing gets dropped.

### 6. Run the server

```bash
npm start        # plain node
npm run dev       # restarts on file changes (Node's built-in --watch)
```

The API listens on `http://localhost:4000` by default (`PORT` in `.env`).

## Editing content without touching code

This is the main point of moving to a database — to change what's on the site, update rows
directly:

```sql
-- Change a price
UPDATE catalog_items SET now_price = 3999 WHERE slug = 'mri-brain-plain';

-- Add a new scan
INSERT INTO catalog_items
  (slug, type, name, group_name, icon, color_class, was_price, now_price, meta, description, modality, body_part, sort_order)
VALUES
  ('mri-knee', 'scan', 'MRI Knee', 'MRI', 'mri', 'd-gold', 6000, 4500, 'Reports in 24 hrs', 'Detailed MRI of the knee joint.', 'MRI', 'Joints', 12);

-- Add a new body part
INSERT INTO body_parts (name, icon, color_class, sort_order) VALUES ('Neck', 'chest', 'd-sky', 6);

-- Retire a hero slide without deleting it
UPDATE hero_slides SET active = FALSE WHERE slug = 'first-visit';
```

The frontend fetches these tables through `/api/catalog`, `/api/body-parts`, `/api/concerns`,
and `/api/hero-slides` — see `lib/api.ts` in the frontend project. Detail pages and listing
pages there use `{ next: { revalidate: 60 } }`, so changes typically show up within about a
minute without redeploying the frontend. Set that number lower (or to `0` for no caching) in
`lib/api.ts` if you want changes to appear instantly, at the cost of hitting the database on
every request.

## Project structure

```
src/
  index.js              Express app entry — wires up CORS, JSON parsing, and mounts routes
  db.js                 PostgreSQL connection pool
  db-migrate.js         Full fresh-install runner: schema + seed (npm run db:setup) — DROPS existing tables
  db-migrate-admin.js   Additive admin migration runner (npm run db:setup-admin) — never drops anything
  make-admin.js         CLI: promote a registered user to admin by phone number
  middleware/
    auth.js               requireAuth — verifies the JWT in Authorization: Bearer <token>
    admin.js               requireAdmin — checks the is_admin flag, run after requireAuth
  routes/                Thin — each file just maps an HTTP verb + path to a controller
    catalog.js, bodyParts.js, concerns.js, heroSlides.js, auth.js, profile.js, bookings.js
    admin/
      bookings.js, centers.js, catalog.js, bodyParts.js, concerns.js, heroSlides.js
  controllers/            All the actual business logic lives here
    catalogController.js       listCatalog, getCatalogItem, mapRow (DB row -> API shape)
    bodyPartsController.js     listBodyParts
    concernsController.js      listConcerns
    heroSlidesController.js    listHeroSlides
    authController.js          register, login, me, password hashing, JWT signing
    profileController.js       updateProfile
    bookingsController.js      createBooking, listBookings, mapBooking
    centersController.js       CRUD for diagnostic centers
    adminBookingsController.js listAllBookings, assignBooking, updateBookingStatus
    adminCatalogController.js  create/update/delete catalog items, listCatalogForAdmin (includes numeric id)
    adminBodyPartsController.js  CRUD for body parts
    adminConcernsController.js   CRUD for concerns
    adminHeroSlidesController.js CRUD for hero slides
sql/
  001_schema.sql         All CREATE TABLE statements
  002_seed_catalog.sql   Auto-generated from the frontend's original lib/catalog.ts
  003_seed_reference.sql Body parts, concerns, hero slides
  004_admin.sql          Additive: diagnostic_centers table, is_admin flag, booking assignment fields
  005_seed_centers.sql   4 sample diagnostic centers
```

Routes only handle "what URL maps to what function" — they don't touch `pool.query` directly.
Controllers hold all the SQL and business logic and are plain functions of `(req, res)`, so
they're easy to unit test independently of Express routing if you add tests later.

## API reference

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/catalog?type=scan\|pathology\|package` | - | List catalog items, optionally filtered by type |
| GET | `/api/catalog/:type/:slug` | - | Single item |
| GET | `/api/body-parts` | - | Body parts for the "browse by body part" section |
| GET | `/api/concerns` | - | Health concerns for the "browse by concern" section |
| GET | `/api/hero-slides` | - | Active hero carousel slides, in order |
| POST | `/api/auth/register` | - | `{ name, phone, password, age?, gender? }` returns `{ token, user }` |
| POST | `/api/auth/login` | - | `{ phone, password }` returns `{ token, user }` |
| GET | `/api/auth/me` | yes | Current user from the token |
| PUT | `/api/profile` | yes | `{ name, phone, age?, gender? }` returns updated user |
| GET | `/api/bookings` | yes | The logged-in user's bookings, newest first |
| POST | `/api/bookings` | yes | `{ items, date, slot, patient, total }` returns created booking |

Auth routes marked "yes" expect `Authorization: Bearer <token>`. Admin routes below
(marked "admin") expect the same header, but with a token belonging to a user whose
`is_admin` flag is `true` — otherwise they respond `403 Admin access required.`

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/admin/bookings` | admin | Every booking across all users, with patient info, computed response time, and assigned center |
| PUT | `/api/admin/bookings/:id/assign` | admin | `{ centerId }` — assigns a booking to a diagnostic center, sets `assignedAt`, flips status to `Assigned` |
| PUT | `/api/admin/bookings/:id/status` | admin | `{ status?, priority? }` — update either or both |
| GET/POST | `/api/admin/centers` | admin | List / create diagnostic centers |
| PUT/DELETE | `/api/admin/centers/:id` | admin | Update / delete a center |
| GET/POST | `/api/admin/catalog` | admin | List (with numeric `id`) / create scans, pathology tests, packages |
| PUT/DELETE | `/api/admin/catalog/:id` | admin | Update / delete a catalog item |
| GET/POST | `/api/admin/body-parts` | admin | List / create body parts |
| PUT/DELETE | `/api/admin/body-parts/:id` | admin | Update / delete a body part |
| GET/POST | `/api/admin/concerns` | admin | List / create health concerns |
| PUT/DELETE | `/api/admin/concerns/:id` | admin | Update / delete a concern |
| GET/POST | `/api/admin/hero-slides` | admin | List / create hero slides |
| PUT/DELETE | `/api/admin/hero-slides/:id` | admin | Update / delete a hero slide |
| GET | `/api/admin/dashboard` | admin | Total/pending/assigned/completed/cancelled counts, revenue, today's count, bookings per center |
| POST | `/api/leads` | - | `{ name, phone, email?, message? }` — public, called from the customer site's contact form |
| GET | `/api/admin/leads` | admin | List all leads, newest first |
| PUT | `/api/admin/leads/:id` | admin | `{ status }` — New / Contacted / Converted / Closed |
| POST | `/api/admin/bookings` (same path as GET above) | admin | `{ name, phone, age?, gender?, items, date, slot, total, leadId? }` — telecaller-created booking; finds or creates the customer by phone, optionally marks a lead Converted |
| GET | `/api/admin/tracker?year=&month=` | admin | Daily booking counts per diagnostic center for the given month |
| GET | `/api/support` | yes | The logged-in user's support thread + messages (creates the thread on first call) |
| POST | `/api/support` | yes | `{ message }` — send a message as the customer |
| GET | `/api/admin/support/threads` | admin | Every support thread with a last-message preview |
| GET | `/api/admin/support/threads/:id` | admin | Full thread + messages |
| POST | `/api/admin/support/threads/:id/messages` | admin | `{ message }` — reply as admin |
| PUT | `/api/admin/support/threads/:id/status` | admin | `{ status }` — Open / Closed |

## Notes on scope

- Passwords are hashed with bcrypt; sessions are stateless JWTs (no refresh-token rotation,
  no email/OTP verification) — reasonable for a working prototype, not yet production-grade
  auth. Add rate limiting on `/api/auth/*` before shipping this for real.
- CORS supports multiple origins via a comma-separated `FRONTEND_URL` (customer site + admin
  app by default).
- **Telecaller-created accounts**: when `POST /api/admin/bookings` creates a new customer
  (phone number not seen before), it sets a random unusable password. That customer can't log
  in on the customer site with that phone number until they use a "forgot password" flow —
  which doesn't exist yet. Worth adding before telecallers rely on this heavily.
- **Support threads are one-per-user**, not one-per-topic — a customer's whole conversation
  history lives in a single thread. Fine for a small support volume; consider splitting by
  topic/ticket if volume grows.
- No read/unread tracking on the inbox — the admin inbox shows every thread every time, no
  "unread" badge. Would need a `read_at` timestamp or similar to add that.
- Sample tracking is a single status per *booking*, not per line-item — if a booking has
  multiple pathology tests, they share one sample status. Fine for the common case (one
  sample draw covers a panel), but wouldn't model separate samples correctly.
