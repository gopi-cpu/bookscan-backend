const { pool } = require("../db");

async function updateProfile(req, res) {
  try {
    const { name, phone, age, gender } = req.body || {};
    if (!name?.trim() || !phone?.trim()) {
      return res.status(400).json({ error: "Name and phone number are required." });
    }

    const { rows } = await pool.query(
      `UPDATE users SET name = $1, phone = $2, age = $3, gender = $4
       WHERE id = $5
       RETURNING *`,
      [name.trim(), phone.trim(), age || null, gender || null, req.userId]
    );

    if (rows.length === 0) return res.status(404).json({ error: "User not found." });

    const row = rows[0];
    res.json({
      id: row.id,
      name: row.name,
      phone: row.phone,
      age: row.age || undefined,
      gender: row.gender || undefined
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not update your profile." });
  }
}

module.exports = { updateProfile };
