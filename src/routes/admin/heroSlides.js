const express = require("express");
const {
  listHeroSlidesForAdmin,
  createHeroSlide,
  updateHeroSlide,
  deleteHeroSlide
} = require("../../controllers/adminHeroSlidesController");
const { requireAuth } = require("../../middleware/auth");
const { requireAdmin } = require("../../middleware/admin");

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get("/", listHeroSlidesForAdmin);
router.post("/", createHeroSlide);
router.put("/:id", updateHeroSlide);
router.delete("/:id", deleteHeroSlide);

module.exports = router;
