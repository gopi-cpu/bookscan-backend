const express = require("express");
const { createLead } = require("../controllers/leadsController");

const router = express.Router();

router.post("/", createLead);

module.exports = router;
