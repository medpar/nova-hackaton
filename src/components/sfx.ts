// Small interface sounds, synthesised with Web Audio so there are no files to load.
// Browsers only let a page make sound after a click, so call primeSfx() from a click handler first.

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined" || typeof AudioContext === "undefined") return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** Wakes the audio context up inside a click, so later sounds are allowed to play. */
export function primeSfx() {
  audio();
}

function note(c: AudioContext, freq: number, at: number, length: number, peak: number, type: OscillatorType = "sine") {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(c.destination);
  osc.start(at);
  osc.stop(at + length + 0.03);
}

// C6, D6, E6, G6, A6: each finished step sounds one note higher than the last.
const SCALE = [1046.5, 1174.66, 1318.51, 1567.98, 1760];

/** A soft tick for a finished step; `step` (from 0) picks the pitch. */
export function playTick(step = 0) {
  const c = audio();
  if (!c) return;
  const at = c.currentTime + 0.01;
  const freq = SCALE[Math.min(Math.max(step, 0), SCALE.length - 1)];
  note(c, freq, at, 0.16, 0.075);
  note(c, freq * 2, at, 0.05, 0.03, "triangle"); // the short click on top
}

/** A two-note chime for the moment everything is ready. */
export function playDone() {
  const c = audio();
  if (!c) return;
  const at = c.currentTime + 0.16;
  note(c, 1567.98, at, 0.5, 0.06);
  note(c, 2093, at + 0.11, 0.7, 0.07);
  note(c, 1046.5, at + 0.11, 0.7, 0.03, "triangle");
}
