const { pool } = require("../db");

function mapRow(r) {
  return { id: r.id, name: r.name, icon: r.icon, colorClass: r.color_class, order: r.sort_order };
}

async function listBodyPartsForAdmin(req, res) {
  try {
    const { rows } = await pool.query("SELECT * FROM body_parts ORDER BY sort_order ASC");
    res.json(rows.map(mapRow));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load body parts." });
  }
}

async function createBodyPart(req, res) {
  try {
    const { name, icon, colorClass, order } = req.body || {};
    if (!name?.trim() || !icon || !colorClass) {
      return res.status(400).json({ error: "name, icon, and colorClass are required." });
    }
    const { rows } = await pool.query(
      `INSERT INTO body_parts (name, icon, color_class, sort_order) VALUES ($1,$2,$3,$4) RETURNING *`,
      [name.trim(), icon, colorClass, order || 0]
    );
    res.status(201).json(mapRow(rows[0]));
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ error: "A body part with this name already exists." });
    console.error(err);
    res.status(500).json({ error: "Could not create the body part." });
  }
}

async function updateBodyPart(req, res) {
  try {
    const { id } = req.params;
    const { name, icon, colorClass, order } = req.body || {};
    if (!name?.trim() || !icon || !colorClass) {
      return res.status(400).json({ error: "name, icon, and colorClass are required." });
    }
    const { rows } = await pool.query(
      `UPDATE body_parts SET name=$1, icon=$2, color_class=$3, sort_order=$4 WHERE id=$5 RETURNING *`,
      [name.trim(), icon, colorClass, order || 0, id]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Body part not found." });
    res.json(mapRow(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not update the body part." });
  }
}

async function deleteBodyPart(req, res) {
  try {
    await pool.query("DELETE FROM body_parts WHERE id = $1", [req.params.id]);
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not delete the body part." });
  }
}

module.exports = { listBodyPartsForAdmin, createBodyPart, updateBodyPart, deleteBodyPart };
