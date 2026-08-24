const { pool } = require("../db");

async function getDashboardStats(req, res) {
  try {
    const totals = await pool.query(`
      SELECT
        count(*) AS total,
        count(*) FILTER (WHERE status = 'Pending') AS pending,
        count(*) FILTER (WHERE status = 'Assigned') AS assigned,
        count(*) FILTER (WHERE status = 'Completed') AS completed,
        count(*) FILTER (WHERE status = 'Cancelled') AS cancelled,
        coalesce(sum(total) FILTER (WHERE status != 'Cancelled'), 0) AS revenue,
        count(*) FILTER (WHERE created_at::date = current_date) AS today
      FROM bookings
    `);

    const byCenter = await pool.query(`
      SELECT dc.id, dc.name, dc.branch, count(b.id) AS bookings
      FROM diagnostic_centers dc
      LEFT JOIN bookings b ON b.center_id = dc.id
      GROUP BY dc.id, dc.name, dc.branch
      ORDER BY bookings DESC
    `);

    const row = totals.rows[0];
    res.json({
      total: Number(row.total),
      pending: Number(row.pending),
      assigned: Number(row.assigned),
      completed: Number(row.completed),
      cancelled: Number(row.cancelled),
      revenue: Number(row.revenue),
      today: Number(row.today),
      byCenter: byCenter.rows.map((r) => ({
        id: r.id,
        name: r.name,
        branch: r.branch,
        bookings: Number(r.bookings)
      }))
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load dashboard stats." });
  }
}

module.exports = { getDashboardStats };
