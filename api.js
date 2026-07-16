/**
 * api.js — thin client for the leaderboard API.
 *
 * When the frontend is served by the Express server, relative URLs work.
 * If you host the frontend elsewhere (e.g. GitHub Pages), set API_BASE
 * to your deployed backend, e.g. "https://your-app.onrender.com".
 */

const API_BASE = ""; // same origin by default

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON error body — fall through */
  }

  if (!res.ok) {
    const message = data?.error || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data;
}

/** Fetch the top scores. Returns [{ name, score, createdAt }]. */
export async function fetchLeaderboard(limit = 10) {
  const data = await request(`/api/scores?limit=${limit}`);
  return data.scores ?? [];
}

/** Submit a score. Returns { entry, rank }. */
export function submitScore(name, score) {
  return request("/api/scores", {
    method: "POST",
    body: JSON.stringify({ name, score }),
  });
}
