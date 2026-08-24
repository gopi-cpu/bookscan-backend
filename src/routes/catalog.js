const express = require("express");
const { listCatalog, getCatalogItem } = require("../controllers/catalogController");

const router = express.Router();

router.get("/", listCatalog);
router.get("/:type/:slug", getCatalogItem);

module.exports = router;
