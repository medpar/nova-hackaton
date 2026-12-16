// The game's own small sounds, synthesised with Web Audio like the rest of the app's (no files).
// Silent until a click has woken the audio up, as browsers require.

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (typeof window === "undefined" || typeof AudioContext === "undefined") return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx.state === "running" ? ctx : null;
  } catch {
    return null;
  }
}
export function primeGameAudio() {
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
  } catch {
    // no sound on this browser
  }
}

function tone(freq: number, at: number, length: number, peak: number, type: OscillatorType = "sine", slide = 0) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + at;
  const osc = c.createOscillator(),
    gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(c.destination);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

function noise(at: number, length: number, peak: number, freq = 1200) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + at;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * length), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = c.createBufferSource(),
    filter = c.createBiquadFilter(),
    gain = c.createGain();
  src.buffer = buf;
  filter.type = "bandpass";
  filter.frequency.value = freq;
  gain.gain.value = peak;
  src.connect(filter).connect(gain).connect(c.destination);
  src.start(t);
}

export const playJump = () => tone(320, 0, 0.18, 0.05, "triangle", 1.8);
export const playThrow = () => noise(0, 0.14, 0.2, 2400);
export const playSwish = () => {
  noise(0, 0.25, 0.25, 3000);
  tone(880, 0.05, 0.25, 0.06);
  tone(1320, 0.15, 0.35, 0.06);
};
export const playBonk = () => {
  tone(190, 0, 0.16, 0.12, "square", 0.5);
  noise(0, 0.06, 0.2, 600);
};
export const playCoin = () => {
  tone(988, 0, 0.1, 0.06, "square");
  tone(1319, 0.08, 0.35, 0.06, "square");
};
export const playBell = () => {
  for (const [f, a] of [
    [880, 0.12],
    [1760, 0.05],
    [2637, 0.03],
  ] as const)
    for (let i = 0; i < 3; i++) tone(f, i * 0.35, 1.4, a);
};
export const playCard = () => {
  noise(0, 0.08, 0.12, 4000);
  tone(1568, 0.06, 0.18, 0.05);
  tone(2093, 0.14, 0.3, 0.05);
};
export const playPop = () => tone(660, 0, 0.09, 0.05, "sine", 1.5);
export const playFail = () => tone(300, 0, 0.35, 0.06, "sawtooth", 0.5);
export const playBrew = () => {
  noise(0, 1.2, 0.08, 500);
  tone(140, 0, 1.2, 0.03, "sawtooth");
};
export const playShutter = () => {
  noise(0, 0.05, 0.4, 5000);
  noise(0.08, 0.06, 0.3, 3000);
};
export const playBite = () => {
  noise(0, 0.07, 0.3, 1800);
  noise(0.09, 0.06, 0.22, 1400);
};
export const playSlurp = () => noise(0, 0.4, 0.12, 900);
export const playSteam = () => noise(0, 0.5, 0.1, 3600);
export const playClink = () => tone(2400 + Math.random() * 600, 0, 0.2, 0.05);
export const playPour = () => noise(0, 0.6, 0.07, 700);
export const playFridge = () => {
  tone(90, 0, 0.5, 0.03, "sine");
  noise(0, 0.12, 0.12, 900);
};
export const playHorn = () => {
  for (const f of [392, 494]) tone(f, 0, 0.42, 0.06, "square");
};
export const playDoorCar = () => noise(0, 0.1, 0.25, 500);

/** An engine hum that follows the car's speed; stop() fades it out. */
export function engine() {
  const c = audio();
  if (!c) return { set: () => {}, stop: () => {} };
  const osc = c.createOscillator(),
    sub = c.createOscillator(),
    filter = c.createBiquadFilter(),
    gain = c.createGain();
  osc.type = "sawtooth";
  sub.type = "square";
  filter.type = "lowpass";
  filter.frequency.value = 380;
  gain.gain.value = 0.0001;
  osc.connect(filter);
  sub.connect(filter);
  filter.connect(gain).connect(c.destination);
  osc.start();
  sub.start();
  gain.gain.exponentialRampToValueAtTime(0.025, c.currentTime + 0.3);
  return {
    set(speed: number) {
      const f = 38 + Math.abs(speed) * 7;
      osc.frequency.setTargetAtTime(f, c.currentTime, 0.08);
      sub.frequency.setTargetAtTime(f / 2, c.currentTime, 0.08);
      filter.frequency.setTargetAtTime(300 + Math.abs(speed) * 60, c.currentTime, 0.1);
    },
    stop() {
      gain.gain.setTargetAtTime(0.0001, c.currentTime, 0.12);
      osc.stop(c.currentTime + 0.6);
      sub.stop(c.currentTime + 0.6);
    },
  };
}

/** A small loop for the jukebox: four chords, a bass line and a hi-hat, until stop(). */
export function startMusic() {
  const c = audio();
  if (!c) return () => {};
  const out = c.createGain();
  out.gain.value = 0.0001;
  out.connect(c.destination);
  out.gain.exponentialRampToValueAtTime(0.9, c.currentTime + 0.4);
  const beat = 60 / 112;
  // I–vi–IV–V in C, a bar each
  const chords = [
    [261.63, 329.63, 392.0],
    [220.0, 261.63, 329.63],
    [174.61, 220.0, 261.63],
    [196.0, 246.94, 293.66],
  ];
  const note = (f: number, t: number, len: number, peak: number, type: OscillatorType) => {
    const o = c.createOscillator(),
      g = c.createGain();
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + len + 0.05);
  };
  const hat = (t: number) => {
    const buf = c.createBuffer(1, Math.ceil(c.sampleRate * 0.05), c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    src.buffer = buf;
    f.type = "highpass";
    f.frequency.value = 7000;
    g.gain.value = 0.05;
    src.connect(f).connect(g).connect(out);
    src.start(t);
  };
  let next = c.currentTime + 0.05,
    bar = 0,
    alive = true;
  const plan = () => {
    if (!alive) return;
    while (next < c.currentTime + 0.6) {
      const chord = chords[bar % 4];
      for (let b = 0; b < 4; b++) {
        const t = next + b * beat;
        // stabs on the off-beat, the bass on the beat, the hat on every eighth
        for (const f of chord) note(f * 2, t + beat / 2, beat * 0.35, 0.018, "triangle");
        note(chord[0] / 2, t, beat * 0.8, 0.05, "sine");
        hat(t);
        hat(t + beat / 2);
        if (b === 3) note(chord[2] * 2, t + beat * 0.75, beat * 0.25, 0.015, "square");
      }
      next += beat * 4;
      bar++;
    }
    timer = window.setTimeout(plan, 200);
  };
  let timer = window.setTimeout(plan, 0);
  return () => {
    alive = false;
    window.clearTimeout(timer);
    out.gain.setTargetAtTime(0.0001, c.currentTime, 0.15);
    window.setTimeout(() => out.disconnect(), 1200);
  };
}
