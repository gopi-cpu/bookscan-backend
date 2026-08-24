const express = require("express");
const { listHeroSlides } = require("../controllers/heroSlidesController");

const router = express.Router();

router.get("/", listHeroSlides);

module.exports = router;
