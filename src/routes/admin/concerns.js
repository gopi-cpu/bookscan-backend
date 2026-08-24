const express = require("express");
const {
  listConcernsForAdmin,
  createConcern,
  updateConcern,
  deleteConcern
} = require("../../controllers/adminConcernsController");
const { requireAuth } = require("../../middleware/auth");
const { requireAdmin } = require("../../middleware/admin");

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get("/", listConcernsForAdmin);
router.post("/", createConcern);
router.put("/:id", updateConcern);
router.delete("/:id", deleteConcern);

module.exports = router;
