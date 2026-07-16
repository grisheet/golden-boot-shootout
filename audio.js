/**
 * audio.js — tiny synthesised sound effects with the Web Audio API.
 * No audio files needed, which keeps the repo asset-free.
 */

let ctx = null;
let muted = localStorage.getItem("gbs-muted") === "1";

function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

/** Play one tone. */
function tone({ freq = 440, time = 0, duration = 0.15, type = "square", gain = 0.06, slide = 0 }) {
  if (muted) return;
  const ac = getCtx();
  const osc = ac.createOscillator();
  const amp = ac.createGain();

  const t0 = ac.currentTime + time;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + duration);

  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export const sounds = {
  /** Referee whistle: two sharp high notes. */
  whistle() {
    tone({ freq: 2200, duration: 0.12, type: "square", gain: 0.045 });
    tone({ freq: 2200, time: 0.16, duration: 0.22, type: "square", gain: 0.045 });
  },
  /** Boot on ball. */
  kick() {
    tone({ freq: 150, duration: 0.09, type: "triangle", gain: 0.09, slide: -90 });
  },
  /** Goal fanfare: rising major arpeggio. */
  goal() {
    tone({ freq: 523, duration: 0.12, type: "square" });
    tone({ freq: 659, time: 0.1, duration: 0.12, type: "square" });
    tone({ freq: 784, time: 0.2, duration: 0.22, type: "square" });
  },
  /** Save: low descending buzz. */
  save() {
    tone({ freq: 220, duration: 0.28, type: "sawtooth", gain: 0.05, slide: -120 });
  },
  /** Full-time chord. */
  fullTime() {
    tone({ freq: 392, duration: 0.5, type: "triangle", gain: 0.05 });
    tone({ freq: 494, duration: 0.5, type: "triangle", gain: 0.05 });
    tone({ freq: 587, duration: 0.6, type: "triangle", gain: 0.05 });
  },
};

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  localStorage.setItem("gbs-muted", muted ? "1" : "0");
  return muted;
}
