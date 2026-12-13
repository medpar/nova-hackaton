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

// ---- the arrival at Nova House ----
// These only play once a click has woken the audio up (the interview's Start button does);
// a page opened cold stays silent instead of asking the browser for sound it will refuse.
function live(): AudioContext | null {
  return ctx && ctx.state === "running" ? ctx : null;
}

/** A burst of filtered noise: the body of a footstep, a door, moving air. */
function hiss(c: AudioContext, at: number, length: number, peak: number, from: number, to = from, type: BiquadFilterType = "lowpass") {
  const frames = Math.ceil(c.sampleRate * length);
  const buffer = c.createBuffer(1, frames, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + length);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + Math.min(0.03, length / 3));
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  src.connect(filter).connect(gain).connect(c.destination);
  src.start(at);
  src.stop(at + length + 0.03);
}

let foot = 0;
/** One footfall on a hard floor; left and right differ slightly. */
export function playStep() {
  const c = live();
  if (!c) return;
  const at = c.currentTime + 0.005;
  const left = foot++ % 2 === 0;
  hiss(c, at, 0.05, 0.034, left ? 520 : 440);
  note(c, left ? 92 : 84, at, 0.08, 0.034);
}

/** The glass door swinging open. */
export function playDoor() {
  const c = live();
  if (!c) return;
  const at = c.currentTime + 0.01;
  hiss(c, at, 0.5, 0.035, 300, 1400, "bandpass");
  note(c, 196, at + 0.02, 0.12, 0.03, "triangle");
}

/** Air moving as the view lifts above the house. */
export function playRise() {
  const c = live();
  if (!c) return;
  const at = c.currentTime + 0.01;
  hiss(c, at, 1.5, 0.03, 260, 2200, "bandpass");
  note(c, 392, at + 0.25, 1.2, 0.018);
  note(c, 587.33, at + 0.6, 1.1, 0.014);
}

/** Sitting down: the chair takes the weight. */
export function playSit() {
  const c = live();
  if (!c) return;
  const at = c.currentTime + 0.01;
  hiss(c, at, 0.16, 0.05, 300, 140);
  note(c, 70, at, 0.16, 0.05);
}

/** You are at your table: a warm three-note welcome. */
export function playArrive() {
  const c = live();
  if (!c) return;
  const at = c.currentTime + 0.05;
  note(c, 523.25, at, 0.9, 0.045);
  note(c, 659.25, at + 0.1, 0.9, 0.04);
  note(c, 783.99, at + 0.2, 1.2, 0.045);
  note(c, 261.63, at, 1.2, 0.02, "triangle");
}
