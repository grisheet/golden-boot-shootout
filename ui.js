/**
 * ui.js — everything DOM.
 *
 * The engine speaks in game terms (zones, scores, streaks); this module
 * translates that into pixels, classes, and animations.
 */

const $ = (sel) => document.querySelector(sel);

const els = {
  scene: $("#scene"),
  reticle: $("#reticle"),
  keeper: $("#keeper"),
  ball: $("#ball"),
  net: document.querySelector(".goal-net"),
  goal: document.querySelector(".goal"),
  call: $("#call"),
  hudKick: $("#hud-kick"),
  hudScore: $("#hud-score"),
  hudStreak: $("#hud-streak"),
  panelIntro: $("#panel-intro"),
  panelEnd: $("#panel-end"),
  endHeadline: $("#end-headline"),
  endScore: $("#end-score"),
  endGoals: $("#end-goals"),
  endStreak: $("#end-streak"),
  submitStatus: $("#submit-status"),
  boardList: $("#board-list"),
  boardStatus: $("#board-status"),
  stageHint: $("#stage-hint"),
};

/** Centre of each zone in goal-mouth coordinates (0–1). */
const ZONE_CENTERS = [
  { x: 0.16, y: 0.28 }, { x: 0.5, y: 0.28 }, { x: 0.84, y: 0.28 },
  { x: 0.16, y: 0.75 }, { x: 0.5, y: 0.75 }, { x: 0.84, y: 0.75 },
];

// ---------------------------------------------------------------- HUD

export function updateHud({ kick, totalKicks, score, multiplier }) {
  els.hudKick.textContent = `${kick} / ${totalKicks}`;
  if (els.hudScore.textContent !== String(score)) {
    els.hudScore.textContent = score;
    bump(els.hudScore);
  }
  els.hudStreak.textContent = `×${multiplier.toFixed(2).replace(/0$/, "")}`;
}

function bump(el) {
  el.classList.remove("bump");
  void el.offsetWidth; // restart the animation
  el.classList.add("bump");
}

// ------------------------------------------------------------- Scene

export function setPlayable(on) {
  els.scene.classList.toggle("playable", on);
  els.reticle.classList.toggle("active", on);
  els.stageHint.hidden = !on;
}

/** Move the reticle. pos is 0–1 within the goal mouth. */
export function moveReticle(pos) {
  const { left, top } = goalRelative(pos);
  els.reticle.style.left = left;
  els.reticle.style.top = top;
}

/** Convert goal-mouth coords into percentages within .goal. */
function goalRelative({ x, y }) {
  return { left: `${x * 100}%`, top: `${y * 100}%` };
}

/** Reset keeper and ball for the next kick. */
export function resetActors() {
  els.keeper.removeAttribute("data-dive");
  els.ball.classList.remove("strike");
  els.ball.style.left = "50%";
  els.ball.style.bottom = "7%";
}

/**
 * Play out one kick: ball flies to the shot position, keeper dives,
 * banner announces the outcome.
 */
export function playKick(result, { onDone } = {}) {
  const { shotPos, keeperZone, saved, points } = result;

  // Ball flight — target expressed in scene coordinates.
  const goalRect = els.goal.getBoundingClientRect();
  const sceneRect = els.scene.getBoundingClientRect();
  const targetX = goalRect.left - sceneRect.left + shotPos.x * goalRect.width;
  const targetYFromTop = goalRect.top - sceneRect.top + shotPos.y * goalRect.height;
  const targetBottom = sceneRect.height - targetYFromTop;

  els.ball.classList.add("strike");
  els.ball.style.left = `${(targetX / sceneRect.width) * 100}%`;
  els.ball.style.bottom = `${(targetBottom / sceneRect.height) * 100}%`;

  // Keeper dive.
  els.keeper.setAttribute("data-dive", keeperZone);

  // Outcome, timed to land as the ball arrives.
  setTimeout(() => {
    if (saved) {
      announce("Saved!", "save");
      els.scene.classList.add("shake");
      setTimeout(() => els.scene.classList.remove("shake"), 400);
    } else {
      announce(`Goal! +${points}`, "goal");
      els.net.classList.add("ripple");
      setTimeout(() => els.net.classList.remove("ripple"), 450);
    }
    onDone?.();
  }, 340);
}

function announce(text, kind) {
  els.call.textContent = text;
  els.call.classList.remove("show-goal", "show-save");
  void els.call.offsetWidth;
  els.call.classList.add(kind === "goal" ? "show-goal" : "show-save");
}

// ------------------------------------------------------------ Panels

export function showIntro() {
  els.panelIntro.hidden = false;
  els.panelEnd.hidden = true;
}

export function showPlaying() {
  els.panelIntro.hidden = true;
  els.panelEnd.hidden = true;
}

export function showEnd(summary) {
  const { score, goals, totalKicks, bestStreak } = summary;
  els.endHeadline.textContent =
    goals === totalKicks ? "Perfect ten!" :
    goals >= 7 ? "Golden Boot form!" :
    goals >= 4 ? "Solid shootout!" :
    "The keeper read you…";
  els.endScore.textContent = score;
  els.endGoals.textContent = `${goals} / ${totalKicks}`;
  els.endStreak.textContent = bestStreak;
  els.submitStatus.textContent = "";
  els.submitStatus.classList.remove("error");
  els.panelEnd.hidden = false;
}

export function setSubmitStatus(message, isError = false) {
  els.submitStatus.textContent = message;
  els.submitStatus.classList.toggle("error", isError);
}

// ------------------------------------------------------- Leaderboard

export function renderLeaderboard(scores, { highlight } = {}) {
  els.boardList.innerHTML = "";

  if (!scores.length) {
    els.boardStatus.textContent = "No scores yet — be the first name on the trophy.";
    return;
  }
  els.boardStatus.textContent = "";

  scores.forEach((entry, i) => {
    const li = document.createElement("li");
    li.className = `board-row top-${i + 1}`;
    if (
      highlight &&
      entry.name === highlight.name &&
      entry.score === highlight.score &&
      entry.createdAt === highlight.createdAt
    ) {
      li.classList.add("is-you");
    }

    const rank = document.createElement("span");
    rank.className = "rank";
    rank.textContent = String(i + 1).padStart(2, "0");

    const name = document.createElement("span");
    name.className = "name";
    name.textContent = entry.name; // textContent = XSS-safe rendering

    const pts = document.createElement("span");
    pts.className = "pts";
    pts.textContent = entry.score;

    li.append(rank, name, pts);
    els.boardList.appendChild(li);
  });
}

export function setBoardStatus(message) {
  els.boardStatus.textContent = message;
}
