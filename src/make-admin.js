// Usage: node src/make-admin.js <phone-number>
// Promotes an already-registered user (created via the normal /api/auth/register flow
// or the site's registration page) to admin, so they can log in and see /admin on the
// frontend.
const { pool } = require("./db");

async function run() {
  const phone = process.argv[2];
  if (!phone) {
    console.error("Usage: node src/make-admin.js <phone-number>");
    process.exit(1);
  }

  const { rows } = await pool.query(
    "UPDATE users SET is_admin = TRUE WHERE phone = $1 RETURNING id, name, phone",
    [phone]
  );

  if (rows.length === 0) {
    console.error(`No user found with phone number "${phone}". Register that account on the site first.`);
    process.exitCode = 1;
  } else {
    console.log(`${rows[0].name} (${rows[0].phone}) is now an admin.`);
  }

  await pool.end();
}

run();
