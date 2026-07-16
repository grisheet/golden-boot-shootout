# ⚽ Golden Boot Shootout

**A World Cup–themed penalty shootout arcade game with a live leaderboard — vanilla JavaScript frontend, Node.js/Express backend.**

You get ten kicks. A golden target sweeps across the goal, faster with every attempt. Time your strike, beat a goalkeeper that *learns where you like to shoot*, build a streak multiplier, and put your name in the Hall of Champions.

> Original, fan-made football theming — no official tournament branding or assets are used.

---

## ✨ Features

- **Playable arcade loop** — one-button controls (click / tap / `Space`), intuitive in under ten seconds
- **Adaptive keeper AI** — the keeper tracks your shot history and dives toward your habits, so spamming one corner stops working
- **Streak scoring** — corners pay 150, centre pays 100, consecutive goals multiply points up to ×2.0
- **Live leaderboard** — scores are validated, sanitised, persisted server-side, and rendered from the API
- **Stadium-night UI** — LED scoreboard HUD, floodlights, animated keeper dives, net ripple, goal/save calls, synthesised sound effects (Web Audio, zero audio assets)
- **Responsive & accessible** — mobile-friendly layout, keyboard play, visible focus states, `prefers-reduced-motion` respected

## 🧱 Tech stack

| Layer    | Tech                                        |
|----------|---------------------------------------------|
| Frontend | HTML5, CSS3, vanilla JavaScript (ES modules) |
| Backend  | Node.js, Express                             |
| Storage  | JSON file store (queued writes)              |
| Audio    | Web Audio API (synthesised SFX)              |

No frontend frameworks, no build step — clone and run.

## 🚀 Getting started

**Requirements:** Node.js 18+

```bash
git clone https://github.com/<your-username>/golden-boot-shootout.git
cd golden-boot-shootout
npm install
npm start
```

Open **http://localhost:3000** and kick off. (`npm run dev` restarts the server on file changes.)

The score file (`server/data/scores.json`) is created automatically on the first submission.

## 🔌 API

| Method | Route                    | Description                                   |
|--------|--------------------------|-----------------------------------------------|
| `GET`  | `/api/scores?limit=10`   | Top scores, highest first (limit 1–50)        |
| `POST` | `/api/scores`            | Submit `{ "name": string, "score": integer }` |
| `GET`  | `/api/health`            | Health check                                  |

**Validation on submit:**
- `name` — required, sanitised (control characters and `<>` stripped), max 20 characters
- `score` — integer, `0 ≤ score ≤ 3000` (the theoretical in-game maximum)
- Invalid payloads return `400` with a JSON error message

Example:

```bash
curl -X POST http://localhost:3000/api/scores \
  -H "Content-Type: application/json" \
  -d '{"name": "Ada", "score": 1450}'
```

## 🎮 How the game works

1. Press **Kick off** — a target reticle sweeps across the goal mouth on a Lissajous-style path
2. Click / tap / press `Space` to shoot at the reticle's current position
3. The goal is divided into a 3×2 zone grid; the keeper dives to one zone
   - Dive choice is weighted by *your* shot history (with a 20% random guess so he's never fully readable)
4. Keeper's zone ≠ your zone → **goal**: corners score 150, centre 100, times your streak multiplier
5. Ten kicks, then submit your total to the leaderboard

## 📁 Project structure

```
golden-boot-shootout/
├── client/                 # frontend (served statically by Express)
│   ├── index.html
│   ├── css/styles.css
│   └── js/
│       ├── main.js         # entry point — wires everything together
│       ├── game.js         # engine: sweep, keeper AI, scoring (no DOM)
│       ├── ui.js           # all DOM rendering and animation
│       ├── api.js          # leaderboard API client
│       └── audio.js        # Web Audio sound effects
├── server/
│   ├── server.js           # Express app + static hosting
│   ├── routes/scores.js    # /api/scores routes + validation
│   ├── lib/store.js        # JSON file store with queued writes
│   └── data/               # scores.json lives here (gitignored)
├── package.json
└── README.md
```

## 📸 Screenshots

<!-- Add screenshots or a GIF here after your first run: -->
<!-- ![Gameplay](docs/screenshot-gameplay.png) -->
<!-- ![Leaderboard](docs/screenshot-leaderboard.png) -->

## ☁️ Deployment

The Express server serves both the API and the frontend, so **one deploy runs everything**:

- **Render / Railway / Fly.io** — connect the repo, build command `npm install`, start command `npm start`. Free tiers work fine for a demo.
- **GitHub Pages** — hosts static files only, so it can serve `client/` but **not** the Node backend. If you go this route, deploy the backend to Render (or similar) and set `API_BASE` in `client/js/api.js` to that URL.

> Note: on free hosts with ephemeral filesystems, the JSON score file resets on redeploy. See below for the database upgrade path.

## 🗺️ Future improvements

- Swap the JSON store for **SQLite** (`better-sqlite3`) or Postgres — only `server/lib/store.js` needs to change
- Sudden-death bonus round after a perfect 10
- Country-flag picker next to the player name
- Rate limiting on score submission
- Unit tests for the engine (zone math, streak multiplier, keeper weighting)

## 📄 License

MIT — see [LICENSE](LICENSE).
