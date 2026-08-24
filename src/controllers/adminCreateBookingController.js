const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { pool } = require("../db");

async function createBookingAsAdmin(req, res) {
  const client = await pool.connect();
  try {
    const { name, phone, age, gender, items, date, slot, total, leadId } = req.body || {};

    if (!name?.trim() || !phone?.trim()) {
      return res.status(400).json({ error: "Patient name and phone number are required." });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Select at least one test." });
    }
    if (!date || !slot) {
      return res.status(400).json({ error: "Pick a date and time slot." });
    }

    await client.query("BEGIN");

    let userId;
    const existing = await client.query("SELECT id FROM users WHERE phone = $1", [phone.trim()]);
    if (existing.rows.length > 0) {
      userId = existing.rows[0].id;
    } else {
      const randomPassword = crypto.randomBytes(16).toString("hex");
      const passwordHash = await bcrypt.hash(randomPassword, 10);
      const created = await client.query(
        `INSERT INTO users (name, phone, password_hash, age, gender) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [name.trim(), phone.trim(), passwordHash, age || null, gender || null]
      );
      userId = created.rows[0].id;
    }

    const computedTotal = total ?? items.reduce((sum, i) => sum + i.price * (i.qty || 1), 0);

    const bookingRows = await client.query(
      `INSERT INTO bookings (user_id, date, slot, total, patient_name, patient_age, patient_gender, patient_phone)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [userId, date, slot, computedTotal, name.trim(), age || "", gender || "", phone.trim()]
    );
    const booking = bookingRows.rows[0];

    for (const item of items) {
      await client.query(
        `INSERT INTO booking_items (booking_id, name, type, price, qty) VALUES ($1, $2, $3, $4, $5)`,
        [booking.id, item.name, item.type, item.price, item.qty || 1]
      );
    }

    if (leadId) {
      await client.query("UPDATE leads SET status = 'Converted' WHERE id = $1", [leadId]);
    }

    await client.query("COMMIT");

    const { rows: itemRows } = await client.query(
      "SELECT name, type, price, qty FROM booking_items WHERE booking_id = $1",
      [booking.id]
    );

    res.status(201).json({
      id: String(booking.id),
      date: booking.date.toISOString().slice(0, 10),
      slot: booking.slot,
      total: booking.total,
      status: booking.status,
      patient: { name: booking.patient_name, age: booking.patient_age, gender: booking.patient_gender, phone: booking.patient_phone },
      items: itemRows
    });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Could not create this booking." });
  } finally {
    client.release();
  }
}

module.exports = { createBookingAsAdmin };
