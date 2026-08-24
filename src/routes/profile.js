const express = require("express");
const { updateProfile } = require("../controllers/profileController");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.put("/", requireAuth, updateProfile);

module.exports = router;
