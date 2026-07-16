/**
 * Tiny JSON-file score store.
 *
 * Good enough for a portfolio MVP: scores live in server/data/scores.json.
 * Writes go through a single queued promise so concurrent submissions
 * can't interleave and corrupt the file.
 *
 * Upgrade path: swap this module for SQLite (better-sqlite3) or Postgres —
 * the routes only depend on getScores() and addScore().
 */

const fs = require("fs/promises");
const path = require("path");

const DATA_FILE = path.join(__dirname, "..", "data", "scores.json");
const MAX_STORED = 100; // keep the file small; leaderboard only shows the top N

let writeQueue = Promise.resolve();

/** Read all stored scores (returns [] if the file doesn't exist yet). */
async function readAll() {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

/** Persist scores, creating the data directory on first run. */
async function writeAll(scores) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(scores, null, 2), "utf8");
}

/**
 * Top scores, highest first. Ties broken by earliest submission
 * (first to reach the score keeps the higher rank).
 */
async function getScores(limit = 10) {
  const scores = await readAll();
  return scores
    .slice()
    .sort((a, b) => b.score - a.score || a.createdAt - b.createdAt)
    .slice(0, limit);
}

/**
 * Add a score entry. Returns the saved entry plus its leaderboard rank.
 * Serialised through writeQueue to avoid lost updates.
 */
function addScore({ name, score }) {
  const task = writeQueue.then(async () => {
    const scores = await readAll();
    const entry = {
      name,
      score,
      createdAt: Date.now(),
    };
    scores.push(entry);

    // Sort, trim to MAX_STORED, and compute the entry's rank.
    scores.sort((a, b) => b.score - a.score || a.createdAt - b.createdAt);
    const trimmed = scores.slice(0, MAX_STORED);
    await writeAll(trimmed);

    const rank = trimmed.indexOf(entry) + 1; // 0 → not in top 100
    return { entry, rank: rank > 0 ? rank : null };
  });

  // Keep the queue alive even if this write fails.
  writeQueue = task.catch(() => {});
  return task;
}

module.exports = { getScores, addScore };
