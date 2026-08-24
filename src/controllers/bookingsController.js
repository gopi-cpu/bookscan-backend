const { pool } = require("../db");

async function mapBooking(row, client) {
  const { rows: items } = await client.query(
    "SELECT name, type, price, qty FROM booking_items WHERE booking_id = $1",
    [row.id]
  );
  return {
    id: String(row.id),
    date: row.date.toISOString().slice(0, 10),
    slot: row.slot,
    total: row.total,
    status: row.status,
    sampleStatus: row.sample_status,
    createdAt: row.created_at.toISOString(),
    patient: {
      name: row.patient_name,
      age: row.patient_age,
      gender: row.patient_gender,
      phone: row.patient_phone
    },
    items
  };
}

async function createBooking(req, res) {
  const client = await pool.connect();
  try {
    const { items, date, slot, patient, total } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Your cart is empty." });
    }
    if (!date || !slot) {
      return res.status(400).json({ error: "Pick a date and time slot." });
    }
    if (!patient?.name || !patient?.age || !patient?.gender || !patient?.phone) {
      return res.status(400).json({ error: "Patient name, age, sex, and phone are required." });
    }

    await client.query("BEGIN");

    const computedTotal = total ?? items.reduce((sum, i) => sum + i.price * (i.qty || 1), 0);

    const initialSampleStatus = items.some((i) => i.type === "pathology")
      ? "Pending Collection"
      : "Not Applicable";

    const { rows } = await client.query(
      `INSERT INTO bookings (user_id, date, slot, total, patient_name, patient_age, patient_gender, patient_phone, sample_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [req.userId, date, slot, computedTotal, patient.name, patient.age, patient.gender, patient.phone, initialSampleStatus]
    );
    const booking = rows[0];

    for (const item of items) {
      await client.query(
        `INSERT INTO booking_items (booking_id, name, type, price, qty)
         VALUES ($1, $2, $3, $4, $5)`,
        [booking.id, item.name, item.type, item.price, item.qty || 1]
      );
    }

    await client.query("COMMIT");

    const result = await mapBooking(booking, client);
    res.status(201).json(result);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Could not confirm your booking. Try again." });
  } finally {
    client.release();
  }
}

async function listBookings(req, res) {
  const client = await pool.connect();
  try {
    const { rows } = await client.query(
      "SELECT * FROM bookings WHERE user_id = $1 ORDER BY created_at DESC",
      [req.userId]
    );
    const bookings = [];
    for (const row of rows) {
      bookings.push(await mapBooking(row, client));
    }
    res.json(bookings);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load your bookings." });
  } finally {
    client.release();
  }
}

module.exports = { createBooking, listBookings };
