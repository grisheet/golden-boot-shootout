/**
 * /api/scores — leaderboard routes.
 *
 * GET  /api/scores?limit=10   → { scores: [{ name, score, createdAt }] }
 * POST /api/scores            → { entry, rank }   (body: { name, score })
 */

const express = require("express");
const { getScores, addScore } = require("../lib/store");

const router = express.Router();

// Gameplay bounds — used to reject impossible scores.
// 10 kicks × 150 pts max × 2.0 max streak multiplier = 3000.
const MAX_POSSIBLE_SCORE = 3000;
const NAME_MAX_LENGTH = 20;

/**
 * Sanitise a player name: trim, collapse whitespace, strip control
 * characters and angle brackets, cap length. Returns null if nothing
 * usable remains.
 */
function cleanName(raw) {
  if (typeof raw !== "string") return null;
  const cleaned = raw
    .replace(/[<>\u0000-\u001f\u007f]/g, "") // no tags / control chars
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, NAME_MAX_LENGTH);
  return cleaned.length > 0 ? cleaned : null;
}

// GET /api/scores — top scores, highest first.
router.get("/", async (req, res, next) => {
  try {
    const limitRaw = Number.parseInt(req.query.limit, 10);
    const limit = Number.isNaN(limitRaw) ? 10 : Math.min(Math.max(limitRaw, 1), 50);
    const scores = await getScores(limit);
    res.json({ scores });
  } catch (err) {
    next(err);
  }
});

// POST /api/scores — submit a score.
router.post("/", async (req, res, next) => {
  try {
    const { name, score } = req.body ?? {};

    const cleanedName = cleanName(name);
    if (!cleanedName) {
      return res
        .status(400)
        .json({ error: `Name is required (1–${NAME_MAX_LENGTH} characters).` });
    }

    if (
      typeof score !== "number" ||
      !Number.isInteger(score) ||
      score < 0 ||
      score > MAX_POSSIBLE_SCORE
    ) {
      return res.status(400).json({
        error: `Score must be an integer between 0 and ${MAX_POSSIBLE_SCORE}.`,
      });
    }

    const result = await addScore({ name: cleanedName, score });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
