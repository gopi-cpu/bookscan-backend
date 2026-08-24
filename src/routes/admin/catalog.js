const express = require("express");
const {
  createCatalogItem,
  updateCatalogItem,
  deleteCatalogItem,
  listCatalogForAdmin
} = require("../../controllers/adminCatalogController");
const { requireAuth } = require("../../middleware/auth");
const { requireAdmin } = require("../../middleware/admin");

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get("/", listCatalogForAdmin);
router.post("/", createCatalogItem);
router.put("/:id", updateCatalogItem);
router.delete("/:id", deleteCatalogItem);

module.exports = router;
