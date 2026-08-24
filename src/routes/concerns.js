const express = require("express");
const { listConcerns } = require("../controllers/concernsController");

const router = express.Router();

router.get("/", listConcerns);

module.exports = router;
