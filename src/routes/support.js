const express = require("express");
const { getMyThread, sendMyMessage } = require("../controllers/supportController");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

router.get("/", getMyThread);
router.post("/", sendMyMessage);

module.exports = router;
