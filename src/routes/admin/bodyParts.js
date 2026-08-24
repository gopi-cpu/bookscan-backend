const express = require("express");
const {
  listBodyPartsForAdmin,
  createBodyPart,
  updateBodyPart,
  deleteBodyPart
} = require("../../controllers/adminBodyPartsController");
const { requireAuth } = require("../../middleware/auth");
const { requireAdmin } = require("../../middleware/admin");

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get("/", listBodyPartsForAdmin);
router.post("/", createBodyPart);
router.put("/:id", updateBodyPart);
router.delete("/:id", deleteBodyPart);

module.exports = router;
