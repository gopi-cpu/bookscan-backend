const express = require("express");
const { getTracker } = require("../../controllers/trackerController");
const { requireAuth } = require("../../middleware/auth");
const { requireAdmin } = require("../../middleware/admin");

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get("/", getTracker);

module.exports = router;
