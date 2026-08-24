const { pool } = require("../db");

async function listHeroSlides(req, res) {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM hero_slides WHERE active = TRUE ORDER BY sort_order ASC"
    );
    res.json(
      rows.map((r) => ({
        id: r.slug,
        illustration: r.illustration,
        eyebrow: r.eyebrow,
        title: r.title,
        subtitle: r.subtitle,
        cta: r.cta_label,
        href: r.cta_href,
        bg: r.bg_class,
        accent: r.accent_class,
        stats: r.stats || undefined
      }))
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load hero slides." });
  }
}

module.exports = { listHeroSlides };
