/**
 * game.js — the shootout engine.
 *
 * Pure game logic + a requestAnimationFrame loop for the sweeping reticle.
 * No DOM access in here: the engine reports everything through callbacks,
 * and ui.js turns that into pixels. That separation keeps the logic easy
 * to reason about (and easy to talk through in an interview).
 *
 * The goal mouth is a 3×2 grid of zones:
 *
 *   0 | 1 | 2      (top-left, top-centre, top-right)
 *   --+---+--
 *   3 | 4 | 5      (bottom-left, bottom-centre, bottom-right)
 */

export const TOTAL_KICKS = 10;

const ZONE_POINTS = [150, 100, 150, 150, 100, 150]; // corners pay more
const STREAK_STEP = 0.25;  // +25% per consecutive goal…
const STREAK_CAP = 4;      // …capped at ×2.0
const BASE_SPEED = 1.15;   // reticle sweep speed (radians/sec-ish)
const SPEED_STEP = 0.16;   // added every kick — kick 10 is a real test

/** Multiplier applied to the NEXT goal given the current streak. */
export function streakMultiplier(streak) {
  return 1 + STREAK_STEP * Math.min(streak, STREAK_CAP);
}

export class GameEngine {
  /**
   * @param {object} hooks
   * @param {(pos: {x:number, y:number}) => void} hooks.onTick
   *        Reticle position in goal-mouth coordinates (0–1 on both axes).
   * @param {(result: object) => void} hooks.onKickResolved
   * @param {(summary: object) => void} hooks.onGameOver
   */
  constructor({ onTick, onKickResolved, onGameOver }) {
    this.onTick = onTick;
    this.onKickResolved = onKickResolved;
    this.onGameOver = onGameOver;
    this.reset();
  }

  reset() {
    this.kick = 0;              // kicks taken so far
    this.score = 0;
    this.goals = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.keeperMemory = [1, 1, 1, 1, 1, 1]; // dive weights per zone
    this.phase = "idle";        // idle | sweeping | resolving | over
    this._t = 0;
    this._lastFrame = null;
    this._raf = null;
    this.pos = { x: 0.5, y: 0.5 };
  }

  /** Begin a fresh 10-kick shootout. */
  start() {
    this.reset();
    this._beginKick();
  }

  _beginKick() {
    this.phase = "sweeping";
    this._t = Math.random() * Math.PI * 2; // start each sweep somewhere new
    this._lastFrame = null;
    cancelAnimationFrame(this._raf);
    const loop = (now) => {
      if (this.phase !== "sweeping") return;
      if (this._lastFrame !== null) {
        const dt = Math.min((now - this._lastFrame) / 1000, 0.05);
        this._t += dt * (BASE_SPEED + SPEED_STEP * this.kick);
        this.pos = this._pathAt(this._t);
        this.onTick(this.pos);
      }
      this._lastFrame = now;
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  }

  /**
   * Lissajous-style sweep that visits the whole goal mouth,
   * clamped so the reticle never leaves the frame.
   */
  _pathAt(t) {
    const x = 0.5 + 0.44 * Math.sin(t);
    const y = 0.5 + 0.34 * Math.sin(t * 1.7 + 1.1);
    return { x: clamp01(x), y: clamp01(y) };
  }

  /** Which of the six zones a goal-mouth position falls in. */
  static zoneAt({ x, y }) {
    const col = Math.min(2, Math.floor(x * 3));
    const row = Math.min(1, Math.floor(y * 2));
    return row * 3 + col;
  }

  /**
   * The keeper studies your habits: every past shot makes its zone a more
   * likely dive. 20% of the time he ignores the scouting report and
   * guesses at random, so he's never fully readable.
   */
  _pickKeeperZone() {
    if (Math.random() < 0.2) return Math.floor(Math.random() * 6);
    const total = this.keeperMemory.reduce((a, b) => a + b, 0);
    let roll = Math.random() * total;
    for (let z = 0; z < 6; z++) {
      roll -= this.keeperMemory[z];
      if (roll <= 0) return z;
    }
    return 5;
  }

  /** Player strikes the ball at the reticle's current position. */
  shoot() {
    if (this.phase !== "sweeping") return null;
    this.phase = "resolving";
    cancelAnimationFrame(this._raf);

    const shotPos = { ...this.pos };
    const shotZone = GameEngine.zoneAt(shotPos);
    const keeperZone = this._pickKeeperZone();
    const saved = keeperZone === shotZone;

    // Keeper learns from this attempt.
    this.keeperMemory[shotZone] += 0.9;

    let points = 0;
    if (!saved) {
      points = Math.round(ZONE_POINTS[shotZone] * streakMultiplier(this.streak));
      this.score += points;
      this.goals += 1;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
    } else {
      this.streak = 0;
    }

    this.kick += 1;
    const result = {
      kick: this.kick,
      shotPos,
      shotZone,
      keeperZone,
      saved,
      points,
      score: this.score,
      streak: this.streak,
      nextMultiplier: streakMultiplier(this.streak),
      isLastKick: this.kick >= TOTAL_KICKS,
    };
    this.onKickResolved(result);

    // Pause for the animation, then continue or finish.
    setTimeout(() => {
      if (result.isLastKick) {
        this.phase = "over";
        this.onGameOver({
          score: this.score,
          goals: this.goals,
          totalKicks: TOTAL_KICKS,
          bestStreak: this.bestStreak,
        });
      } else {
        this._beginKick();
      }
    }, 1400);

    return result;
  }

  destroy() {
    cancelAnimationFrame(this._raf);
  }
}

function clamp01(v) {
  return Math.max(0.04, Math.min(0.96, v));
}
