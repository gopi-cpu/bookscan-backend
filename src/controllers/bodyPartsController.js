const { pool } = require("../db");

async function listBodyParts(req, res) {
  try {
    const { rows } = await pool.query("SELECT * FROM body_parts ORDER BY sort_order ASC");
    res.json(
      rows.map((r) => ({
        name: r.name,
        icon: r.icon,
        colorClass: r.color_class
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load body parts." });
  }
}

module.exports = { listBodyParts };
