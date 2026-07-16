/**
 * main.js — wires the engine, UI, API, and inputs together.
 */

import { GameEngine, TOTAL_KICKS, streakMultiplier } from "./game.js";
import * as ui from "./ui.js";
import { fetchLeaderboard, submitScore } from "./api.js";
import { sounds, isMuted, toggleMute } from "./audio.js";

// --------------------------------------------------------------- Engine

let lastSummary = null;

const engine = new GameEngine({
  onTick: (pos) => ui.moveReticle(pos),

  onKickResolved: (result) => {
    ui.setPlayable(false);
    sounds.kick();
    ui.playKick(result, {
      onDone: () => (result.saved ? sounds.save() : sounds.goal()),
    });
    ui.updateHud({
      kick: result.kick,
      totalKicks: TOTAL_KICKS,
      score: result.score,
      multiplier: result.nextMultiplier,
    });
    if (!result.isLastKick) {
      // Reset actors just before the next sweep begins (engine waits 1.4s).
      setTimeout(() => {
        ui.resetActors();
        ui.setPlayable(true);
      }, 1200);
    }
  },

  onGameOver: (summary) => {
    lastSummary = summary;
    sounds.fullTime();
    ui.setPlayable(false);
    ui.showEnd(summary);
    document.getElementById("player-name").focus();
  },
});

function startGame() {
  ui.showPlaying();
  ui.resetActors();
  ui.updateHud({ kick: 0, totalKicks: TOTAL_KICKS, score: 0, multiplier: streakMultiplier(0) });
  sounds.whistle();
  engine.start();
  ui.setPlayable(true);
}

// --------------------------------------------------------------- Inputs

document.getElementById("btn-start").addEventListener("click", startGame);
document.getElementById("btn-restart").addEventListener("click", startGame);

// Shoot on click/tap anywhere in the scene…
document.getElementById("scene").addEventListener("pointerdown", () => {
  engine.shoot();
});

// …or with the space bar.
document.addEventListener("keydown", (e) => {
  if (e.code !== "Space") return;
  // Don't hijack space while typing a name.
  if (document.activeElement?.tagName === "INPUT") return;
  e.preventDefault();
  engine.shoot();
});

// --------------------------------------------------------------- Sound

const muteBtn = document.getElementById("mute-toggle");

function renderMuteState() {
  const muted = isMuted();
  muteBtn.setAttribute("aria-pressed", String(muted));
  muteBtn.querySelector("[data-sound-on]").hidden = muted;
  muteBtn.querySelector("[data-sound-off]").hidden = !muted;
}

muteBtn.addEventListener("click", () => {
  toggleMute();
  renderMuteState();
});
renderMuteState();

// --------------------------------------------------------- Leaderboard

async function loadLeaderboard(highlight) {
  try {
    ui.setBoardStatus("Loading standings…");
    const scores = await fetchLeaderboard(10);
    ui.renderLeaderboard(scores, { highlight });
  } catch (err) {
    ui.setBoardStatus(`Couldn't load the leaderboard — ${err.message}`);
  }
}

document.getElementById("btn-refresh").addEventListener("click", () => loadLeaderboard());

// ------------------------------------------------------ Score submission

const form = document.getElementById("submit-form");
const nameInput = document.getElementById("player-name");
const submitBtn = document.getElementById("btn-submit");

// Remember the last name used on this device.
nameInput.value = localStorage.getItem("gbs-name") || "";

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!lastSummary) return;

  const name = nameInput.value.trim();
  if (!name) {
    ui.setSubmitStatus("Enter a name first — the trophy needs an engraving.", true);
    nameInput.focus();
    return;
  }

  submitBtn.disabled = true;
  ui.setSubmitStatus("Submitting…");
  try {
    const { entry, rank } = await submitScore(name, lastSummary.score);
    localStorage.setItem("gbs-name", name);
    ui.setSubmitStatus(
      rank
        ? `Saved! You're ranked #${rank} overall.`
        : "Saved! Keep practising to crack the top 100."
    );
    await loadLeaderboard(entry);
  } catch (err) {
    ui.setSubmitStatus(err.message, true);
    submitBtn.disabled = false; // allow retry on failure
  }
});

// ----------------------------------------------------------------- Boot

ui.showIntro();
ui.updateHud({ kick: 0, totalKicks: TOTAL_KICKS, score: 0, multiplier: 1 });
ui.setPlayable(false);
loadLeaderboard();
