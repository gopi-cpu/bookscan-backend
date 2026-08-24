const express = require("express");
const { listLeads, updateLeadStatus } = require("../../controllers/leadsController");
const { requireAuth } = require("../../middleware/auth");
const { requireAdmin } = require("../../middleware/admin");

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get("/", listLeads);
router.put("/:id", updateLeadStatus);

module.exports = router;
