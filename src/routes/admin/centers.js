const express = require("express");
const { listCenters, createCenter, updateCenter, deleteCenter } = require("../../controllers/centersController");
const { requireAuth } = require("../../middleware/auth");
const { requireAdmin } = require("../../middleware/admin");

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get("/", listCenters);
router.post("/", createCenter);
router.put("/:id", updateCenter);
router.delete("/:id", deleteCenter);

module.exports = router;
