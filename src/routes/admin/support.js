const express = require("express");
const {
  listThreads,
  getThread,
  replyToThread,
  updateThreadStatus
} = require("../../controllers/adminSupportController");
const { requireAuth } = require("../../middleware/auth");
const { requireAdmin } = require("../../middleware/admin");

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get("/threads", listThreads);
router.get("/threads/:id", getThread);
router.post("/threads/:id/messages", replyToThread);
router.put("/threads/:id/status", updateThreadStatus);

module.exports = router;
