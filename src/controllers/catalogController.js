const { pool } = require("../db");

function mapRow(row) {
  return {
    slug: row.slug,
    type: row.type,
    name: row.name,
    group: row.group_name,
    icon: row.icon,
    colorClass: row.color_class,
    was: row.was_price,
    now: row.now_price,
    age: row.age_band,
    gender: row.gender,
    season: row.season,
    modality: row.modality || undefined,
    bodyPart: row.body_part || undefined,
    meta: row.meta,
    description: row.description,
    popular: row.popular,
    featured: row.featured,
    order: row.sort_order
  };
}

// GET /api/catalog?type=scan|pathology|package
async function listCatalog(req, res) {
  try {
    const { type } = req.query;
    const params = [];
    let sql = "SELECT * FROM catalog_items";
    if (type) {
      params.push(type);
      sql += " WHERE type = $1";
    }
    sql += " ORDER BY sort_order ASC";
    const { rows } = await pool.query(sql, params);
    res.json(rows.map(mapRow));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load the catalog." });
  }
}

// GET /api/catalog/:type/:slug
async function getCatalogItem(req, res) {
  try {
    const { type, slug } = req.params;
    const { rows } = await pool.query(
      "SELECT * FROM catalog_items WHERE type = $1 AND slug = $2 LIMIT 1",
      [type, slug]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Not found." });
    res.json(mapRow(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load this item." });
  }
}

module.exports = { listCatalog, getCatalogItem, mapRow };
