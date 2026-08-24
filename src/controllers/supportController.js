const { pool } = require("../db");

async function getOrCreateThread(userId, client) {
  const existing = await client.query(
    "SELECT * FROM support_threads WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1",
    [userId]
  );
  if (existing.rows.length > 0) return existing.rows[0];

  const created = await client.query(
    "INSERT INTO support_threads (user_id) VALUES ($1) RETURNING *",
    [userId]
  );
  return created.rows[0];
}

async function getMyThread(req, res) {
  const client = await pool.connect();
  try {
    const thread = await getOrCreateThread(req.userId, client);
    const { rows: messages } = await client.query(
      "SELECT id, sender_type, message, created_at FROM support_messages WHERE thread_id = $1 ORDER BY created_at ASC",
      [thread.id]
    );
    res.json({
      id: String(thread.id),
      status: thread.status,
      messages: messages.map((m) => ({
        id: String(m.id),
        senderType: m.sender_type,
        message: m.message,
        createdAt: m.created_at.toISOString()
      }))
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load your support messages." });
  } finally {
    client.release();
  }
}

async function sendMyMessage(req, res) {
  const client = await pool.connect();
  try {
    const { message } = req.body || {};
    if (!message?.trim()) return res.status(400).json({ error: "Message can't be empty." });

    const thread = await getOrCreateThread(req.userId, client);
    await client.query(
      "INSERT INTO support_messages (thread_id, sender_type, message) VALUES ($1, 'user', $2)",
      [thread.id, message.trim()]
    );
    await client.query("UPDATE support_threads SET updated_at = now(), status = 'Open' WHERE id = $1", [thread.id]);

    res.status(201).json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not send your message." });
  } finally {
    client.release();
  }
}

module.exports = { getMyThread, sendMyMessage };
