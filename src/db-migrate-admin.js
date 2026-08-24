// Runs only the additive admin-panel migration (004_admin.sql) plus the sample
// diagnostic centers seed (005_seed_centers.sql). Unlike db-migrate.js /
// `npm run db:setup`, this does NOT touch 001_schema.sql, so it's safe to run against
// a database that already has real users/bookings in it — nothing gets dropped.
const fs = require("fs");
const path = require("path");
const { pool } = require("./db");

const FILES = ["004_admin.sql", "005_seed_centers.sql"];

async function run() {
  const client = await pool.connect();
  try {
    for (const file of FILES) {
      const filePath = path.join(__dirname, "..", "sql", file);
      const sql = fs.readFileSync(filePath, "utf8");
      console.log(`Running ${file}...`);
      await client.query(sql);
    }
    console.log("Admin migration complete.");
  } catch (err) {
    console.error("Admin migration failed:", err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

run();
