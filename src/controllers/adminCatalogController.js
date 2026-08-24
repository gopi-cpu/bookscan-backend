const { pool } = require("../db");
const { mapRow } = require("./catalogController");

function slugify(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function createCatalogItem(req, res) {
  try {
    const b = req.body || {};
    if (!b.name?.trim() || !b.type || !b.group?.trim() || !b.icon || !b.colorClass || b.was == null || b.now == null) {
      return res.status(400).json({ error: "name, type, group, icon, colorClass, was, and now are required." });
    }
    const slug = b.slug?.trim() || slugify(b.name);

    const { rows } = await pool.query(
      `INSERT INTO catalog_items
        (slug, type, name, group_name, icon, color_class, was_price, now_price, age_band, gender, season, modality, body_part, meta, description, popular, featured, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
       RETURNING *`,
      [
        slug,
        b.type,
        b.name.trim(),
        b.group.trim(),
        b.icon,
        b.colorClass,
        b.was,
        b.now,
        b.age || "all",
        b.gender || "all",
        b.season || "all",
        b.modality || null,
        b.bodyPart || null,
        b.meta || "",
        b.description || "",
        b.popular === true,
        b.featured === true,
        b.order || 0
      ]
    );
    res.status(201).json({ id: rows[0].id, ...mapRow(rows[0]) });
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ error: "A test with this slug already exists." });
    console.error(err);
    res.status(500).json({ error: "Could not create the item." });
  }
}

async function updateCatalogItem(req, res) {
  try {
    const { id } = req.params;
    const b = req.body || {};
    if (!b.name?.trim() || !b.type || !b.group?.trim() || !b.icon || !b.colorClass || b.was == null || b.now == null) {
      return res.status(400).json({ error: "name, type, group, icon, colorClass, was, and now are required." });
    }

    const { rows } = await pool.query(
      `UPDATE catalog_items SET
        name=$1, type=$2, group_name=$3, icon=$4, color_class=$5, was_price=$6, now_price=$7,
        age_band=$8, gender=$9, season=$10, modality=$11, body_part=$12, meta=$13, description=$14,
        popular=$15, featured=$16, sort_order=$17, updated_at=now()
       WHERE id=$18
       RETURNING *`,
      [
        b.name.trim(),
        b.type,
        b.group.trim(),
        b.icon,
        b.colorClass,
        b.was,
        b.now,
        b.age || "all",
        b.gender || "all",
        b.season || "all",
        b.modality || null,
        b.bodyPart || null,
        b.meta || "",
        b.description || "",
        b.popular === true,
        b.featured === true,
        b.order || 0,
        id
      ]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Item not found." });
    res.json({ id: rows[0].id, ...mapRow(rows[0]) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not update the item." });
  }
}

async function deleteCatalogItem(req, res) {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM catalog_items WHERE id = $1", [id]);
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not delete the item." });
  }
}

async function listCatalogForAdmin(req, res) {
  try {
    const { rows } = await pool.query("SELECT * FROM catalog_items ORDER BY type ASC, sort_order ASC");
    res.json(rows.map((r) => ({ id: r.id, ...mapRow(r) })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load the catalog." });
  }
}

module.exports = { createCatalogItem, updateCatalogItem, deleteCatalogItem, listCatalogForAdmin };
