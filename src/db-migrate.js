const fs = require("fs");
const path = require("path");
const { pool } = require("./db");

const FILES = ["001_schema.sql", "002_seed_catalog.sql", "003_seed_reference.sql"];

async function run() {
  const client = await pool.connect();
  try {
    for (const file of FILES) {
      const filePath = path.join(__dirname, "..", "sql", file);
      const sql = fs.readFileSync(filePath, "utf8");
      console.log(`Running ${file}...`);
      await client.query(sql);
    }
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
