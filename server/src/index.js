require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { connectDB } = require("./db");

const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const taskRoutes = require("./routes/tasks");
const leaveRoutes = require("./routes/leaves");
const certificateRoutes = require("./routes/certificates");
const appraisalRoutes = require("./routes/appraisals");
const assetRoutes = require("./routes/assets");
const approvalRoutes = require("./routes/approvals");
const esupportRoutes = require("./routes/esupport");
const incidentRoutes = require("./routes/incidents");
const leadershipLineRoutes = require("./routes/leadershipline");
const rosterRoutes = require("./routes/roster");
const reportRoutes = require("./routes/reports");
const skillMatrixRoutes = require("./routes/skillmatrix");
const chatRoutes = require("./routes/chat");
const performanceRoutes = require("./routes/performance");
const departmentRoutes = require("./routes/departments");
const notificationRoutes = require("./routes/notifications");
const dashboardRoutes = require("./routes/dashboard");
const publicRoutes = require("./routes/public");
const { router: alertRoutes, ingest: alertIngest } = require("./routes/alerts");

const app = express();

const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim());
// The Android app (client/android) serves its pages from https://localhost.
// appassets.androidplatform.net is the earlier WebView build of the app.
allowedOrigins.push("https://localhost", "https://appassets.androidplatform.net");

// The public employee directory has its own permissive CORS and sits ahead of
// the app-wide restrictive CORS below - it's intentionally readable from any
// origin (the separate team-showcase site, or anywhere else), carries no
// cookies/credentials, and only ever returns the 3 non-sensitive fields
// whitelisted in User.toPublicJSON(). Every other route stays locked to
// CLIENT_ORIGIN as before.
app.use("/api/public", cors(), express.json(), publicRoutes);
// Machine-to-machine alert ingest (shared-secret auth, no JWT, own CORS) — like /api/public.
app.post("/api/alerts/ingest", cors(), express.json({ limit: "64kb" }), alertIngest);

app.use(cors({ origin: allowedOrigins, credentials: true }));
// Ending an internship can carry the LOR PDF (base64), so that one route gets a
// bigger body limit; the 2mb parser below then skips the already-parsed body.
app.post("/api/users/:id/end", express.json({ limit: "12mb" }));
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/certificates", certificateRoutes);
app.use("/api/appraisals", appraisalRoutes);
app.use("/api/assets", assetRoutes);
app.use("/api/approvals", approvalRoutes);
app.use("/api/esupport", esupportRoutes);
app.use("/api/support247", incidentRoutes);
app.use("/api/leadershipline", leadershipLineRoutes);
app.use("/api/roster", rosterRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/skillmatrix", skillMatrixRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/performance", performanceRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/alerts", alertRoutes);

// 404 for unknown API routes
app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));

// Central error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server" });
});

const PORT = process.env.PORT || 8080;

connectDB()
  .then(() => {
    app.listen(PORT, () => console.log(`API server listening on port ${PORT}`));
  })
  .catch((err) => {
    console.error("Failed to connect to MongoDB:", err.message);
    process.exit(1);
  });
