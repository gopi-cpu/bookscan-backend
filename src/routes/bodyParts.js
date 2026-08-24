const express = require("express");
const { listBodyParts } = require("../controllers/bodyPartsController");

const router = express.Router();

router.get("/", listBodyParts);

module.exports = router;
