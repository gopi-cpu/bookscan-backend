const { pool } = require("../db");

async function listThreads(req, res) {
  try {
    const { rows } = await pool.query(`
      SELECT
        t.id, t.status, t.created_at, t.updated_at,
        u.id AS user_id, u.name AS user_name, u.phone AS user_phone,
        (SELECT message FROM support_messages WHERE thread_id = t.id ORDER BY created_at DESC LIMIT 1) AS last_message,
        (SELECT sender_type FROM support_messages WHERE thread_id = t.id ORDER BY created_at DESC LIMIT 1) AS last_sender,
        (SELECT count(*) FROM support_messages WHERE thread_id = t.id) AS message_count
      FROM support_threads t
      JOIN users u ON u.id = t.user_id
      ORDER BY t.updated_at DESC
    `);
    res.json(
      rows.map((r) => ({
        id: String(r.id),
        status: r.status,
        user: { id: String(r.user_id), name: r.user_name, phone: r.user_phone },
        lastMessage: r.last_message || undefined,
        lastSender: r.last_sender || undefined,
        messageCount: Number(r.message_count),
        updatedAt: r.updated_at.toISOString()
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load support threads." });
  }
}

async function getThread(req, res) {
  try {
    const { id } = req.params;
    const threadRows = await pool.query(
      `SELECT t.*, u.name AS user_name, u.phone AS user_phone FROM support_threads t JOIN users u ON u.id = t.user_id WHERE t.id = $1`,
      [id]
    );
    if (threadRows.rows.length === 0) return res.status(404).json({ error: "Thread not found." });
    const thread = threadRows.rows[0];

    const { rows: messages } = await pool.query(
      "SELECT id, sender_type, message, created_at FROM support_messages WHERE thread_id = $1 ORDER BY created_at ASC",
      [id]
    );

    res.json({
      id: String(thread.id),
      status: thread.status,
      user: { name: thread.user_name, phone: thread.user_phone },
      messages: messages.map((m) => ({
        id: String(m.id),
        senderType: m.sender_type,
        message: m.message,
        createdAt: m.created_at.toISOString()
      }))
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load this thread." });
  }
}

async function replyToThread(req, res) {
  try {
    const { id } = req.params;
    const { message } = req.body || {};
    if (!message?.trim()) return res.status(400).json({ error: "Message can't be empty." });

    const exists = await pool.query("SELECT id FROM support_threads WHERE id = $1", [id]);
    if (exists.rows.length === 0) return res.status(404).json({ error: "Thread not found." });

    await pool.query(
      "INSERT INTO support_messages (thread_id, sender_type, message) VALUES ($1, 'admin', $2)",
      [id, message.trim()]
    );
    await pool.query("UPDATE support_threads SET updated_at = now() WHERE id = $1", [id]);

    res.status(201).json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not send your reply." });
  }
}

async function updateThreadStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body || {};
    if (!["Open", "Closed"].includes(status)) return res.status(400).json({ error: "Invalid status." });
    const { rows } = await pool.query(
      "UPDATE support_threads SET status = $1, updated_at = now() WHERE id = $2 RETURNING id, status",
      [status, id]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Thread not found." });
    res.json({ id: String(rows[0].id), status: rows[0].status });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not update this thread." });
  }
}

module.exports = { listThreads, getThread, replyToThread, updateThreadStatus };
