const { pool } = require("../db");

async function listConcerns(req, res) {
  try {
    const { rows } = await pool.query("SELECT * FROM concerns ORDER BY sort_order ASC");
    res.json(
      rows.map((r) => ({
        name: r.name,
        icon: r.icon,
        colorClass: r.color_class,
        keywords: r.keywords
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load concerns." });
  }
}

module.exports = { listConcerns };
