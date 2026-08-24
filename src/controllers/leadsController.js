const { pool } = require("../db");

function mapLead(r) {
  return {
    id: String(r.id),
    name: r.name,
    phone: r.phone,
    email: r.email || undefined,
    message: r.message || undefined,
    source: r.source,
    status: r.status,
    createdAt: r.created_at.toISOString()
  };
}

async function createLead(req, res) {
  try {
    const { name, phone, email, message } = req.body || {};
    if (!name?.trim() || !phone?.trim()) {
      return res.status(400).json({ error: "Name and phone number are required." });
    }
    const { rows } = await pool.query(
      `INSERT INTO leads (name, phone, email, message) VALUES ($1, $2, $3, $4) RETURNING *`,
      [name.trim(), phone.trim(), email?.trim() || null, message?.trim() || null]
    );
    res.status(201).json(mapLead(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not submit your request. Try again." });
  }
}

async function listLeads(req, res) {
  try {
    const { rows } = await pool.query("SELECT * FROM leads ORDER BY created_at DESC");
    res.json(rows.map(mapLead));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load leads." });
  }
}

async function updateLeadStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body || {};
    if (!status) return res.status(400).json({ error: "status is required." });
    const { rows } = await pool.query(
      "UPDATE leads SET status = $1 WHERE id = $2 RETURNING *",
      [status, id]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Lead not found." });
    res.json(mapLead(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not update this lead." });
  }
}

module.exports = { createLead, listLeads, updateLeadStatus };
