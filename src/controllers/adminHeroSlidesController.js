const { pool } = require("../db");

function mapRow(r) {
  return {
    id: r.id,
    slug: r.slug,
    illustration: r.illustration,
    eyebrow: r.eyebrow,
    title: r.title,
    subtitle: r.subtitle,
    cta: r.cta_label,
    href: r.cta_href,
    bg: r.bg_class,
    accent: r.accent_class,
    stats: r.stats || undefined,
    order: r.sort_order,
    active: r.active
  };
}

function slugify(title) {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function listHeroSlidesForAdmin(req, res) {
  try {
    const { rows } = await pool.query("SELECT * FROM hero_slides ORDER BY sort_order ASC");
    res.json(rows.map(mapRow));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load hero slides." });
  }
}

async function createHeroSlide(req, res) {
  try {
    const b = req.body || {};
    if (!b.title?.trim() || !b.subtitle?.trim() || !b.illustration || !b.eyebrow || !b.cta || !b.href) {
      return res.status(400).json({ error: "title, subtitle, illustration, eyebrow, cta, and href are required." });
    }
    const slug = b.slug?.trim() || slugify(b.title);
    const { rows } = await pool.query(
      `INSERT INTO hero_slides (slug, illustration, eyebrow, title, subtitle, cta_label, cta_href, bg_class, accent_class, stats, sort_order, active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [
        slug,
        b.illustration,
        b.eyebrow,
        b.title.trim(),
        b.subtitle.trim(),
        b.cta,
        b.href,
        b.bg || "bg-mint",
        b.accent || "text-primary",
        b.stats ? JSON.stringify(b.stats) : null,
        b.order || 0,
        b.active !== false
      ]
    );
    res.status(201).json(mapRow(rows[0]));
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ error: "A slide with this slug already exists." });
    console.error(err);
    res.status(500).json({ error: "Could not create the slide." });
  }
}

async function updateHeroSlide(req, res) {
  try {
    const { id } = req.params;
    const b = req.body || {};
    if (!b.title?.trim() || !b.subtitle?.trim() || !b.illustration || !b.eyebrow || !b.cta || !b.href) {
      return res.status(400).json({ error: "title, subtitle, illustration, eyebrow, cta, and href are required." });
    }
    const { rows } = await pool.query(
      `UPDATE hero_slides SET illustration=$1, eyebrow=$2, title=$3, subtitle=$4, cta_label=$5, cta_href=$6,
         bg_class=$7, accent_class=$8, stats=$9, sort_order=$10, active=$11
       WHERE id=$12 RETURNING *`,
      [
        b.illustration,
        b.eyebrow,
        b.title.trim(),
        b.subtitle.trim(),
        b.cta,
        b.href,
        b.bg || "bg-mint",
        b.accent || "text-primary",
        b.stats ? JSON.stringify(b.stats) : null,
        b.order || 0,
        b.active !== false,
        id
      ]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Slide not found." });
    res.json(mapRow(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not update the slide." });
  }
}

async function deleteHeroSlide(req, res) {
  try {
    await pool.query("DELETE FROM hero_slides WHERE id = $1", [req.params.id]);
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not delete the slide." });
  }
}

module.exports = { listHeroSlidesForAdmin, createHeroSlide, updateHeroSlide, deleteHeroSlide };
