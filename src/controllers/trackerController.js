const { pool } = require("../db");

async function getTracker(req, res) {
  try {
    const year = parseInt(req.query.year, 10) || new Date().getFullYear();
    const month = parseInt(req.query.month, 10) || new Date().getMonth() + 1;

    const { rows } = await pool.query(
      `SELECT
         dc.id AS center_id,
         dc.name AS center_name,
         dc.branch AS center_branch,
         EXTRACT(DAY FROM b.created_at)::int AS day,
         count(*)::int AS bookings
       FROM bookings b
       JOIN diagnostic_centers dc ON dc.id = b.center_id
       WHERE EXTRACT(YEAR FROM b.created_at) = $1 AND EXTRACT(MONTH FROM b.created_at) = $2
       GROUP BY dc.id, dc.name, dc.branch, day
       ORDER BY dc.name, dc.branch, day`,
      [year, month]
    );

    const unassignedRows = await pool.query(
      `SELECT EXTRACT(DAY FROM created_at)::int AS day, count(*)::int AS bookings
       FROM bookings
       WHERE center_id IS NULL
         AND EXTRACT(YEAR FROM created_at) = $1 AND EXTRACT(MONTH FROM created_at) = $2
       GROUP BY day
       ORDER BY day`,
      [year, month]
    );

    const centersMap = new Map();
    for (const r of rows) {
      if (!centersMap.has(r.center_id)) {
        centersMap.set(r.center_id, {
          id: r.center_id,
          name: r.center_name,
          branch: r.center_branch,
          total: 0,
          byDay: {}
        });
      }
      const entry = centersMap.get(r.center_id);
      entry.byDay[r.day] = r.bookings;
      entry.total += r.bookings;
    }

    const unassigned = { id: null, name: "Unassigned", branch: "", total: 0, byDay: {} };
    for (const r of unassignedRows.rows) {
      unassigned.byDay[r.day] = r.bookings;
      unassigned.total += r.bookings;
    }

    const centers = Array.from(centersMap.values()).sort((a, b) => b.total - a.total);
    if (unassigned.total > 0) centers.push(unassigned);

    const daysInMonth = new Date(year, month, 0).getDate();

    res.json({ year, month, daysInMonth, centers });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load the tracker report." });
  }
}

module.exports = { getTracker };
