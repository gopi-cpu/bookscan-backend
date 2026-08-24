// Runs 006_leads_sample_support.sql. Additive only, safe against a live database with
// real data — same pattern as db-migrate-admin.js.
const fs = require("fs");
const path = require("path");
const { pool } = require("./db");

async function run() {
  const client = await pool.connect();
  try {
    const filePath = path.join(__dirname, "..", "sql", "006_leads_sample_support.sql");
    const sql = fs.readFileSync(filePath, "utf8");
    console.log("Running 006_leads_sample_support.sql...");
    await client.query(sql);
    console.log("Migration complete.");
  } catch (err) {
    console.error("Migration failed:", err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

run();
