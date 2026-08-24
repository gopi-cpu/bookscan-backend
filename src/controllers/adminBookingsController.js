const { pool } = require("../db");

function formatResponseTime(createdAt, assignedAt) {
  const end = assignedAt ? new Date(assignedAt) : new Date();
  const ms = end.getTime() - new Date(createdAt).getTime();
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${h}h ${m}m ${s}s`;
}

async function mapAdminBooking(row, client) {
  const { rows: items } = await client.query(
    "SELECT name, type, price, qty FROM booking_items WHERE booking_id = $1",
    [row.id]
  );

  let center = null;
  if (row.center_id) {
    const { rows: centerRows } = await client.query(
      "SELECT id, name, branch, city FROM diagnostic_centers WHERE id = $1",
      [row.center_id]
    );
    if (centerRows.length > 0) center = centerRows[0];
  }

  const modality = items[0]?.type || "—";

  return {
    id: String(row.id),
    patient: {
      name: row.patient_name,
      age: row.patient_age,
      gender: row.patient_gender,
      phone: row.patient_phone
    },
    modality,
    items,
    date: row.date.toISOString().slice(0, 10),
    slot: row.slot,
    total: row.total,
    status: row.status,
    priority: row.priority,
    sampleStatus: row.sample_status,
    createdAt: row.created_at.toISOString(),
    assignedAt: row.assigned_at ? row.assigned_at.toISOString() : null,
    responseTime: formatResponseTime(row.created_at, row.assigned_at),
    center: center
      ? { id: center.id, name: center.name, branch: center.branch, city: center.city || undefined }
      : null
  };
}

async function listAllBookings(req, res) {
  const client = await pool.connect();
  try {
    const { rows } = await client.query("SELECT * FROM bookings ORDER BY created_at DESC");
    const bookings = [];
    for (const row of rows) {
      bookings.push(await mapAdminBooking(row, client));
    }
    res.json(bookings);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load bookings." });
  } finally {
    client.release();
  }
}

async function assignBooking(req, res) {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { centerId } = req.body || {};
    if (!centerId) return res.status(400).json({ error: "centerId is required." });

    const { rows } = await client.query(
      `UPDATE bookings SET center_id = $1, assigned_at = now(), status = 'Assigned'
       WHERE id = $2 RETURNING *`,
      [centerId, id]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Booking not found." });

    res.json(await mapAdminBooking(rows[0], client));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not assign this booking." });
  } finally {
    client.release();
  }
}

async function updateBookingStatus(req, res) {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { status, priority, sampleStatus } = req.body || {};

    const current = await client.query("SELECT * FROM bookings WHERE id = $1", [id]);
    if (current.rows.length === 0) return res.status(404).json({ error: "Booking not found." });

    const nextStatus = status || current.rows[0].status;
    const nextPriority = priority || current.rows[0].priority;
    const nextSampleStatus = sampleStatus || current.rows[0].sample_status;

    const { rows } = await client.query(
      `UPDATE bookings SET status = $1, priority = $2, sample_status = $3 WHERE id = $4 RETURNING *`,
      [nextStatus, nextPriority, nextSampleStatus, id]
    );

    res.json(await mapAdminBooking(rows[0], client));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not update this booking." });
  } finally {
    client.release();
  }
}

module.exports = { listAllBookings, assignBooking, updateBookingStatus };
