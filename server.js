/**
 * Golden Boot Shootout — API + static file server
 *
 * Serves the game frontend from /client and exposes a small
 * JSON API for the leaderboard under /api/scores.
 */

const path = require("path");
const express = require("express");

const scoresRouter = require("./routes/scores");

const app = express();
const PORT = process.env.PORT || 3000;

// --- Middleware -----------------------------------------------------------

// Parse JSON bodies (scores are tiny, so a small limit is plenty).
app.use(express.json({ limit: "10kb" }));

// Minimal CORS so the frontend can also be hosted separately
// (e.g. GitHub Pages frontend + hosted API). Same-origin requests
// are unaffected.
app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// --- Routes ---------------------------------------------------------------

app.use("/api/scores", scoresRouter);

// Simple health check (useful for uptime pings on free hosts).
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

// Serve the game itself.
app.use(express.static(path.join(__dirname, "..", "client")));

// --- Error handling -------------------------------------------------------

// 404 for unknown API routes (static handler covers everything else).
app.use("/api", (req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Central error handler: never leak stack traces to the client.
app.use((err, req, res, next) => {
  console.error(err);
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON body" });
  }
  res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`⚽ Golden Boot Shootout running at http://localhost:${PORT}`);
});
