const express = require("express");
const { getDashboardStats } = require("../../controllers/dashboardController");
const { requireAuth } = require("../../middleware/auth");
const { requireAdmin } = require("../../middleware/admin");

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get("/", getDashboardStats);

module.exports = router;
