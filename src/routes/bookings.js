const express = require("express");
const { createBooking, listBookings } = require("../controllers/bookingsController");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.post("/", requireAuth, createBooking);
router.get("/", requireAuth, listBookings);

module.exports = router;
