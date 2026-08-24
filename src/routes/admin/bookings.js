const express = require("express");
const { listAllBookings, assignBooking, updateBookingStatus } = require("../../controllers/adminBookingsController");
const { createBookingAsAdmin } = require("../../controllers/adminCreateBookingController");
const { requireAuth } = require("../../middleware/auth");
const { requireAdmin } = require("../../middleware/admin");

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get("/", listAllBookings);
router.post("/", createBookingAsAdmin);
router.put("/:id/assign", assignBooking);
router.put("/:id/status", updateBookingStatus);

module.exports = router;
