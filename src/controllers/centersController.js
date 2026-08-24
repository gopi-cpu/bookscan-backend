const { pool } = require("../db");

function mapCenter(row) {
  return {
    id: row.id,
    name: row.name,
    branch: row.branch,
    city: row.city || undefined,
    active: row.active
  };
}

async function listCenters(req, res) {
  try {
    const { rows } = await pool.query("SELECT * FROM diagnostic_centers ORDER BY name ASC, branch ASC");
    res.json(rows.map(mapCenter));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load diagnostic centers." });
  }
}

async function createCenter(req, res) {
  try {
    const { name, branch, city, active } = req.body || {};
    if (!name?.trim() || !branch?.trim()) {
      return res.status(400).json({ error: "Name and branch are required." });
    }
    const { rows } = await pool.query(
      `INSERT INTO diagnostic_centers (name, branch, city, active)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [name.trim(), branch.trim(), city?.trim() || null, active !== false]
    );
    res.status(201).json(mapCenter(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not create the center." });
  }
}

async function updateCenter(req, res) {
  try {
    const { id } = req.params;
    const { name, branch, city, active } = req.body || {};
    if (!name?.trim() || !branch?.trim()) {
      return res.status(400).json({ error: "Name and branch are required." });
    }
    const { rows } = await pool.query(
      `UPDATE diagnostic_centers SET name = $1, branch = $2, city = $3, active = $4
       WHERE id = $5 RETURNING *`,
      [name.trim(), branch.trim(), city?.trim() || null, active !== false, id]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Center not found." });
    res.json(mapCenter(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not update the center." });
  }
}

async function deleteCenter(req, res) {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM diagnostic_centers WHERE id = $1", [id]);
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not delete the center." });
  }
}

module.exports = { listCenters, createCenter, updateCenter, deleteCenter };
