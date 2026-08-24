const { Pool } = require("pg");
require("dotenv").config();

// Hosted Postgres providers (AWS RDS, Supabase, Neon, Render, etc.) require SSL by
// default and reject plain connections outright — that's what a
// "no pg_hba.conf entry for host ..., no encryption" error means. A plain local
// Postgres on your own machine doesn't need this, so it's controlled by an env var
// rather than always-on.
const useSSL = process.env.DB_SSL !== "false";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: useSSL ? { rejectUnauthorized: false } : false
});

pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL client error", err);
});

module.exports = { pool };
