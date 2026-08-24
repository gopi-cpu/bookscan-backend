require("dotenv").config();
const express = require("express");
const cors = require("cors");

const catalogRoutes = require("./routes/catalog");
const bodyPartsRoutes = require("./routes/bodyParts");
const concernsRoutes = require("./routes/concerns");
const heroSlidesRoutes = require("./routes/heroSlides");
const authRoutes = require("./routes/auth");
const profileRoutes = require("./routes/profile");
const bookingsRoutes = require("./routes/bookings");
const leadsRoutes = require("./routes/leads");
const supportRoutes = require("./routes/support");

const adminBookingsRoutes = require("./routes/admin/bookings");
const adminCentersRoutes = require("./routes/admin/centers");
const adminCatalogRoutes = require("./routes/admin/catalog");
const adminBodyPartsRoutes = require("./routes/admin/bodyParts");
const adminConcernsRoutes = require("./routes/admin/concerns");
const adminHeroSlidesRoutes = require("./routes/admin/heroSlides");
const adminDashboardRoutes = require("./routes/admin/dashboard");
const adminLeadsRoutes = require("./routes/admin/leads");
const adminTrackerRoutes = require("./routes/admin/tracker");
const adminSupportRoutes = require("./routes/admin/support");

const app = express();

const ALLOWED_ORIGINS = (process.env.FRONTEND_URL || "http://localhost:3000,http://localhost:3001")
  .split(",")
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser requests (no Origin header, e.g. curl/Postman) and any
      // origin in the allowlist. FRONTEND_URL can be a single URL or a comma-separated
      // list — set it to both your customer site and admin app URLs in production,
      // e.g. FRONTEND_URL=https://scanease.com,https://admin.scanease.com
      if (!origin || ALLOWED_ORIGINS.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    }
  })
);
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.use("/api/catalog", catalogRoutes);
app.use("/api/body-parts", bodyPartsRoutes);
app.use("/api/concerns", concernsRoutes);
app.use("/api/hero-slides", heroSlidesRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/bookings", bookingsRoutes);
app.use("/api/leads", leadsRoutes);
app.use("/api/support", supportRoutes);

app.use("/api/admin/bookings", adminBookingsRoutes);
app.use("/api/admin/centers", adminCentersRoutes);
app.use("/api/admin/catalog", adminCatalogRoutes);
app.use("/api/admin/body-parts", adminBodyPartsRoutes);
app.use("/api/admin/concerns", adminConcernsRoutes);
app.use("/api/admin/hero-slides", adminHeroSlidesRoutes);
app.use("/api/admin/dashboard", adminDashboardRoutes);
app.use("/api/admin/leads", adminLeadsRoutes);
app.use("/api/admin/tracker", adminTrackerRoutes);
app.use("/api/admin/support", adminSupportRoutes);

app.use((req, res) => {
  res.status(404).json({ error: "Not found." });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong." });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`ScanEase API listening on http://localhost:${PORT}`);
});
