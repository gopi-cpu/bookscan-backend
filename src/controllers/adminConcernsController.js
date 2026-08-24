const { pool } = require("../db");

function mapRow(r) {
  return { id: r.id, name: r.name, icon: r.icon, colorClass: r.color_class, keywords: r.keywords, order: r.sort_order };
}

async function listConcernsForAdmin(req, res) {
  try {
    const { rows } = await pool.query("SELECT * FROM concerns ORDER BY sort_order ASC");
    res.json(rows.map(mapRow));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load concerns." });
  }
}

async function createConcern(req, res) {
  try {
    const { name, icon, colorClass, keywords, order } = req.body || {};
    if (!name?.trim() || !icon || !colorClass) {
      return res.status(400).json({ error: "name, icon, and colorClass are required." });
    }
    const { rows } = await pool.query(
      `INSERT INTO concerns (name, icon, color_class, keywords, sort_order) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [name.trim(), icon, colorClass, Array.isArray(keywords) ? keywords : [], order || 0]
    );
    res.status(201).json(mapRow(rows[0]));
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ error: "A concern with this name already exists." });
    console.error(err);
    res.status(500).json({ error: "Could not create the concern." });
  }
}

async function updateConcern(req, res) {
  try {
    const { id } = req.params;
    const { name, icon, colorClass, keywords, order } = req.body || {};
    if (!name?.trim() || !icon || !colorClass) {
      return res.status(400).json({ error: "name, icon, and colorClass are required." });
    }
    const { rows } = await pool.query(
      `UPDATE concerns SET name=$1, icon=$2, color_class=$3, keywords=$4, sort_order=$5 WHERE id=$6 RETURNING *`,
      [name.trim(), icon, colorClass, Array.isArray(keywords) ? keywords : [], order || 0, id]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Concern not found." });
    res.json(mapRow(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not update the concern." });
  }
}

async function deleteConcern(req, res) {
  try {
    await pool.query("DELETE FROM concerns WHERE id = $1", [req.params.id]);
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not delete the concern." });
  }
}

module.exports = { listConcernsForAdmin, createConcern, updateConcern, deleteConcern };
