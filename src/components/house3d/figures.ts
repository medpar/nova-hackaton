import * as T from "three";
import { Batch, cream, PI, pose, random, teal, type Shape } from "./geometry";
import type { Spot } from "./plan";

// The people of the house: a big rounded head with a modelled face on a small body of soft capsules.
// They walk the way people do: the feet stay where they land and the legs follow them.
export type Cut = "crop" | "wave" | "bob" | "bun" | "curls" | "long" | "pony" | "buzz" | "cap" | "beanie";
export type Outfit = "hoodie" | "shirt" | "jacket" | "sweater" | "tee";
export type Look = {
  skin: string;
  hair: string;
  cut: Cut;
  /** The frame's colour, or empty for no glasses. */
  glasses: string;
  beard: boolean;
  mouth: "smile" | "grin" | "o";
  outfit: Outfit;
  top: string;
  pants: string;
  shoes: string;
  /** A second colour: the hat, the scarf, the headphones. */
  accent: string;
  extra: "none" | "scarf" | "headphones" | "earrings";
};

const SKIN = ["#f6cda6", "#efba8f", "#e0a273", "#c98858", "#a86a42", "#84502f", "#f2c39b"];
const HAIR = ["#2a1d19", "#3a2a22", "#5b3a26", "#8a5a34", "#b9853f", "#dbb56c", "#1c1a1c", "#9a3d2a", "#cfc9c1", "#3d6f73"];
const TOPS = ["#e2674a", "#2f6f73", "#f0c24f", "#3d5a8c", "#8a9a5b", "#d98aa0", "#f2efe6", "#5b4b8a", "#2f3540", "#e08a3c", "#7fb7c9", "#b5533c"];
const PANTS = ["#2e3441", "#4b6082", "#b29a78", "#34383d", "#6b7f95", "#4d5a44"];
const SHOES = ["#f4f1ea", "#22262e", "#e9dcc3", "#8a5a3a"];
const CUTS: Cut[] = ["crop", "wave", "bob", "bun", "curls", "long", "pony", "buzz", "cap", "beanie", "wave", "crop"];
const FRAMES = ["#241c1a", "#241c1a", "#7a3b2e", "#2f6f73"];

/** The same person always looks the same: everything is drawn from their id. */
export function appearance(id: string): { look: Look; phase: number } {
  let seed = 217;
  for (const ch of id) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  const rng = random(seed);
  rng();
  rng();
  const pick = <V>(xs: readonly V[]) => xs[Math.floor(rng() * xs.length)];
  const cut = pick(CUTS);
  const top = pick(TOPS);
  const look: Look = {
    skin: pick(SKIN),
    hair: pick(HAIR),
    cut,
    glasses: rng() < 0.3 ? pick(FRAMES) : "",
    beard: !["bob", "bun", "long", "pony"].includes(cut) && rng() < 0.24,
    mouth: pick(["smile", "smile", "grin", "o"] as const),
    outfit: pick(["hoodie", "shirt", "jacket", "sweater", "tee"] as const),
    top,
    pants: pick(PANTS),
    shoes: pick(SHOES),
    accent: pick(TOPS.filter((c) => c !== top)),
    extra: pick(["none", "none", "none", "scarf", "headphones", "earrings"] as const),
  };
  return { look, phase: rng() * 2 * PI };
}

const mix = (a: string, b: string, t: number) => "#" + new T.Color(a).lerp(new T.Color(b), t).getHexString();
const shade = (c: string, t = 0.16) => mix(c, "#1a1410", t);

type Part = (shape: Shape, c: string, x: number, y: number, z: number, w: number, h: number, d: number, roll?: number, pitch?: number, yaw?: number) => void;
const bound =
  (b: Batch, bone: T.Matrix4): Part =>
  (shape, c, x, y, z, w, h, d, roll = 0, pitch = 0, yaw = 0) =>
    b.add(shape, c, x, y, z, w, h, d, yaw, pitch, roll, bone);

// ---- the head: a rounded block, centred on its bone ----
const HW = 0.56,
  HH = 0.52,
  HD = 0.5;
/** A point on the front of the head and the turn that lays a part against the surface there. */
function onFace(x: number, y: number, lift = 0) {
  const R = 0.395,
    I = 0.105;
  const u = x / HW,
    v = y / HH;
  const du = Math.max(Math.abs(u) - I, 0) * Math.sign(u),
    dv = Math.max(Math.abs(v) - I, 0) * Math.sign(v);
  const dw = Math.sqrt(Math.max(R * R - du * du - dv * dv, 1e-4));
  let nx = du / HW,
    ny = dv / HH,
    nz = dw / HD;
  const len = Math.hypot(nx, ny, nz);
  nx /= len;
  ny /= len;
  nz /= len;
  return { x: x + nx * lift, y: y + ny * lift, z: (I + dw) * HD + nz * lift, yaw: Math.atan2(nx, nz), pitch: -Math.asin(ny) };
}

/** The face is modelled, not painted: every feature is a small solid half sunk into the head. */
function face(p: Part, look: Look) {
  const { skin } = look;
  const ink = "#241c1a";
  const put = (shape: Shape, c: string, x: number, y: number, lift: number, w: number, h: number, d: number, roll = 0) => {
    const f = onFace(x, y, lift);
    p(shape, c, f.x, f.y, f.z, w, h, d, roll, f.pitch, f.yaw);
  };
  p("head", skin, 0, 0, 0, HW, HH, HD);
  const brow = mix(look.hair, "#2a1d19", 0.3);
  for (const s of [-1, 1]) {
    p("sphere", skin, s * 0.273, -0.022, -0.005, 0.09, 0.125, 0.1);
    // a glossy bead for the eye, with the light caught on the same side of both
    put("sphere:gloss", ink, s * 0.105, -0.012, -0.007, 0.05, 0.07, 0.042);
    put("sphere", "#ffffff", s * 0.105 + 0.008, 0.006, 0.0105, 0.014, 0.016, 0.008);
    put("pill:satin", brow, s * 0.108, 0.072, -0.003, 0.025, 0.088, 0.024, PI / 2 - s * 0.13);
    if (look.extra === "earrings") p("sphere:metal", "#e6b450", s * 0.288, -0.1, -0.005, 0.034, 0.034, 0.034);
  }
  put("sphere", mix(skin, "#b5563c", 0.1), 0, -0.047, -0.005, 0.062, 0.05, 0.05);
  // the mouth is a dark hollow; the upper lip closes over it and leaves the smile
  const up = look.beard ? 0.012 : 0;
  if (look.mouth === "o") put("sphere", "#5a2a22", 0, -0.1 + up, -0.008, 0.042, 0.046, 0.02);
  else {
    const wide = look.mouth === "grin" ? 0.112 : 0.088;
    put("sphere", "#5a2a22", 0, -0.097 + up, -0.007, wide, 0.058, 0.02);
    put("sphere", skin, 0, -0.077 + up, -0.005, wide + 0.014, 0.036, 0.024);
    if (look.mouth === "grin") put("sphere", "#e8806a", 0, -0.117 + up, -0.002, 0.05, 0.022, 0.014);
  }
  if (look.glasses) {
    const c = look.glasses;
    let depth = 0;
    for (const s of [-1, 1]) {
      const f = onFace(s * 0.105, -0.012, 0.03);
      depth = f.z;
      p("ring:gloss", c, s * 0.103, f.y, f.z, 0.158, 0.158, 0.13, 0, 0, s * 0.12);
      // the arm runs back from the rim to the ear
      const from = [s * 0.18, f.z - 0.012],
        to = [s * 0.292, 0.0];
      p("box", c, (from[0] + to[0]) / 2, 0.0, (from[1] + to[1]) / 2, 0.012, 0.014, Math.hypot(to[0] - from[0], to[1] - from[1]), 0, 0, Math.atan2(from[0] - to[0], from[1] - to[1]));
    }
    p("pill", c, 0, -0.008, depth + 0.004, 0.014, 0.052, 0.014, PI / 2);
  }
  if (look.beard) p("head:satin", look.hair, 0, -0.06, -0.006, 0.569, 0.52, 0.492);
}

/** Hair as a few soft volumes, or a hat with the hair showing under it. */
function coif(p: Part, look: Look) {
  const c = look.hair,
    a = look.accent;
  const vol = (x: number, y: number, z: number, w: number, h: number, d: number, roll = 0, color = c) => p("head:satin", color, x, y, z, w, h, d, roll);
  const puff = (x: number, y: number, z: number, w: number, h: number, d: number, roll = 0) => p("sphere:satin", c, x, y, z, w, h, d, roll);
  const back = () => vol(0, 0.063, -0.11, 0.592, 0.471, 0.371);
  const top = () => vol(0, 0.2, 0.011, 0.59, 0.241, 0.518);
  const nape = () => vol(0, -0.03, -0.118, 0.588, 0.3, 0.352);
  if (look.cut === "buzz") vol(0, 0.082, -0.024, 0.578, 0.388, 0.49);
  if (look.cut === "crop") {
    back();
    top();
    for (let i = 0; i < 4; i++) puff(-0.2 + i * 0.133, 0.224 + 0.02 * Math.sin(i * 1.7), 0.172, 0.215, 0.15, 0.215, 0.45);
  }
  if (look.cut === "wave") {
    back();
    top();
    for (let i = 0; i < 4; i++) puff(-0.206 + i * 0.132, 0.226 + 0.027 * Math.sin(i), 0.171, 0.215, 0.25, 0.22, 0.476);
  }
  if (look.cut === "bob") {
    back();
    top();
    vol(0, 0.014, -0.131, 0.622, 0.605, 0.363);
    for (const s of [-1, 1]) vol(0.254 * s, 0.043, 0.047, 0.124, 0.455, 0.303, s * 0.121);
    puff(-0.093, 0.218, 0.208, 0.403, 0.155, 0.142, 0.29);
  }
  if (look.cut === "bun") {
    back();
    top();
    puff(0, 0.375, -0.13, 0.27, 0.25, 0.27);
    puff(0.06, 0.217, 0.2, 0.36, 0.14, 0.15, -0.25);
  }
  if (look.cut === "curls") {
    back();
    top();
    for (let i = 0; i < 13; i++) puff(0.235 * Math.sin(i * 2.39), 0.215 + 0.07 * Math.sin(i * 1.1), 0.2 * Math.cos(i * 2.39) - 0.02, 0.24, 0.24, 0.23);
  }
  if (look.cut === "long") {
    top();
    vol(0, -0.07, -0.135, 0.626, 0.74, 0.33);
    for (const s of [-1, 1]) {
      vol(0.264 * s, -0.06, 0.03, 0.115, 0.6, 0.3, s * 0.05);
      puff(s * 0.125, 0.202, 0.195, 0.3, 0.16, 0.16, -s * 0.45);
    }
  }
  if (look.cut === "pony") {
    back();
    top();
    puff(-0.08, 0.217, 0.2, 0.38, 0.15, 0.15, 0.28);
    p("pill:satin", c, 0, 0.02, -0.38, 0.15, 0.4, 0.15, 0, 0.45);
    p("ring", a, 0, 0.15, -0.318, 0.19, 0.19, 0.5, 0, 0.45 - PI / 2);
  }
  if (look.cut === "cap") {
    nape();
    p("head", a, 0, 0.236, 0.012, 0.606, 0.27, 0.552);
    p("round", a, 0, 0.158, 0.25, 0.5, 0.046, 0.3);
    p("sphere", a, 0, 0.372, 0.012, 0.055, 0.03, 0.055);
  }
  if (look.cut === "beanie") {
    nape();
    p("head", a, 0, 0.228, -0.005, 0.612, 0.3, 0.554);
    p("head", shade(a), 0, 0.142, -0.005, 0.63, 0.1, 0.572);
    p("sphere", cream, 0, 0.4, -0.02, 0.13, 0.13, 0.13);
  }
}

// ---- the body ----
// Metres, facing local +Z. The pelvis carries the legs, the chest the arms and the head.
const HIP = 0.66,
  THIGH = 0.31,
  SHIN = 0.28,
  ANKLE = 0.07,
  HIPX = 0.085,
  FOOTX = 0.092,
  TORSO = { w: 0.38, h: 0.47, d: 0.25, y: 0.19 },
  SHOULDER = { x: 0.2, y: 0.335 },
  UPPER = 0.2,
  FORE = 0.18,
  NECK = TORSO.y + TORSO.h / 2 - 0.035,
  /** The hips of someone sitting on a chair of the house, whose seat is 0.478 m high. */
  PERCH = 0.533;
// ---- the walk ----
/** Metres covered by two steps. The gait is driven by distance, so a foot on the floor stays where it landed. */
export const STRIDE = 0.92;
/** A run's two steps cover more ground, with both feet off the floor between them. */
const RUN_STRIDE = 1.5,
  RUN_DUTY = 0.38,
  RUN_LIFT = 0.17,
  RUN_CROUCH = 0.075,
  RUN_BOB = 0.032,
  RUN_LEAN = 0.2;
/** Metres covered by two steps at a blend of walk (0) and run (1): drive the step phase with it. */
export const strideFor = (run = 0) => STRIDE + (RUN_STRIDE - STRIDE) * run;
const TAU = 2 * PI,
  DUTY = 0.6, // the share of a cycle a foot spends on the floor
  HALF = (DUTY * STRIDE) / 2,
  ROCK = 0.14, // the heel lands first…
  PUSH = 0.58, // …and the toes leave last
  TOES_UP = 0.3,
  HEEL_UP = 0.66,
  HEEL = 0.055,
  BALL = 0.105,
  LIFT = 0.045,
  CROUCH = 0.03,
  BOB = 0.022,
  SWAY = 0.017,
  TWIST = 0.1,
  LIST = 0.03,
  ARM = 0.42;
const frac = (v: number) => v - Math.floor(v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
const foot = { z: 0, y: ANKLE, pitch: 0 };
/** Where an ankle is and how its foot tilts, at fraction c of the leg's cycle. reach shortens the step; run lengthens it. */
function footfall(c: number, reach: number, run = 0) {
  const duty = run ? lerp(DUTY, RUN_DUTY, run) : DUTY,
    a = (run ? (duty * strideFor(run)) / 2 : HALF) * reach,
    up = TOES_UP * reach,
    off = HEEL_UP * (0.3 + 0.7 * reach);
  if (c < duty) {
    const s = c / duty,
      g = a - 2 * a * s;
    if (s < ROCK) {
      // rolling down from the heel
      const tilt = up * (1 - s / ROCK);
      foot.pitch = -tilt;
      foot.z = g - HEEL + HEEL * Math.cos(tilt) - ANKLE * Math.sin(tilt);
      foot.y = HEEL * Math.sin(tilt) + ANKLE * Math.cos(tilt);
    } else if (s < PUSH) {
      foot.pitch = 0;
      foot.z = g;
      foot.y = ANKLE;
    } else {
      // the heel peels off over the ball of the foot
      const tilt = off * smooth((s - PUSH) / (1 - PUSH));
      foot.pitch = tilt;
      foot.z = g + BALL - BALL * Math.cos(tilt) + ANKLE * Math.sin(tilt);
      foot.y = BALL * Math.sin(tilt) + ANKLE * Math.cos(tilt);
    }
    return foot;
  }
  // The swing: from where the toes left to where the heel lands, leaving and arriving at the floor's own speed.
  const u = (c - duty) / (1 - duty),
    z0 = -a + BALL - BALL * Math.cos(off) + ANKLE * Math.sin(off),
    y0 = BALL * Math.sin(off) + ANKLE * Math.cos(off),
    z1 = a - HEEL + HEEL * Math.cos(up) - ANKLE * Math.sin(up),
    y1 = HEEL * Math.sin(up) + ANKLE * Math.cos(up),
    m = (-2 * a * (1 - duty)) / duty,
    u2 = u * u,
    u3 = u2 * u;
  foot.z = (2 * u3 - 3 * u2 + 1) * z0 + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * z1 + (u3 - u2) * m;
  // running, the heel kicks up behind before the knee drives forward
  foot.y = lerp(y0, y1, u) + (run ? lerp(LIFT, RUN_LIFT, run) : LIFT) * (0.45 + 0.55 * reach) * Math.sin(PI * Math.pow(u, run ? lerp(0.8, 0.55, run) : 0.8)) ** 2;
  foot.pitch = lerp(off, -up, smooth(Math.min(1, u / 0.75)));
  return foot;
}

/** What moves a figure on one frame. Everything is optional: left alone, they sit or stand where they were put. */
export type Drive = {
  at?: Spot;
  /** 0 standing, 1 seated. */
  sit?: number;
  /** 0 to 1: how much of a walk the body is making. */
  walk?: number;
  /** Where in the gait they are, in radians: two steps to a turn. */
  step?: number;
  /** 0 to 1: how long the steps are. At 0 the feet step on the spot, as in a turn. */
  reach?: number;
  /** 0 to 1: a wave. */
  greet?: number;
  /** Somewhere to look, and how much. */
  watch?: { x: number; z: number };
  attention?: number;
  /** 0 to 1: from a walk to a run. Drive the step with strideFor(run). */
  run?: number;
  /** 0 to 1: the right hand held up in front, carrying something. */
  hold?: number;
  /** 0 to 1: the held hand brought up to the mouth. */
  bite?: number;
};
/** Moves a figure; hand is the bone of the carrying forearm, for something held in it. */
export type Motion = ((time: number, drive?: Drive) => void) & { hand?: T.Matrix4 };
const REST: Drive = {};

/**
 * Adds one person to the batch and returns the function that moves them.
 * Thirteen bones: pelvis, chest, head, two arms of two, two legs of two, two feet. The legs are solved
 * from where the feet are, so shoes stay on the floor and knees only ever bend the right way.
 */
export function figure(b: Batch, look: Look, phase: number, spot: Spot, seated: boolean, opts: { lead?: boolean; mug?: boolean } = {}): Motion {
  const root = pose(),
    pelvis = pose(),
    chest = pose(),
    head = pose(),
    ground = pose();
  const limbs = [1, -1].map((s) => ({ s, upper: pose(), fore: pose(), thigh: pose(), shin: pose(), shoe: pose() }));
  const torso = bound(b, chest);
  const { skin, top } = look;
  bound(b, ground)("shadow", "#ffffff", 0, 0.016, 0, 0.95, 0.95, 1, 0, -PI / 2);

  // the torso is a capsule: how far its front is from the middle, so clothes can lie on it
  const cap = TORSO.h / 4;
  const girth = (y: number) => {
    const over = Math.abs(y - TORSO.y) - cap;
    return over <= 0 ? 1 : Math.sqrt(Math.max(0, 1 - (over / cap) ** 2));
  };
  const depth = (x: number, y: number) => {
    const r = girth(y);
    return (TORSO.d / 2) * r * Math.sqrt(Math.max(0, 1 - Math.min(0.94, (x / Math.max(1e-4, (TORSO.w / 2) * r)) ** 2)));
  };
  const wear = (shp: Shape, c: string, x: number, y: number, lift: number, ww: number, hh: number, dd: number, roll = 0) => {
    const pitch = Math.atan((depth(x, y + 0.012) - depth(x, y - 0.012)) / 0.024),
      yaw = Math.atan(-(depth(x + 0.01, y) - depth(x - 0.01, y)) / 0.02);
    torso(shp, c, x, y, depth(x, y) + lift, ww, hh, dd, roll, pitch, yaw);
  };
  const band = (c: string, y: number, thick: number, tall: number) =>
    torso("ring", c, 0, y, 0, TORSO.w * girth(y) + thick, TORSO.d * girth(y) + thick, tall / 0.12, 0, PI / 2);
  torso("pill", top, 0, TORSO.y, 0, TORSO.w, TORSO.h, TORSO.d);
  bound(b, pelvis)("sphere", look.pants, 0, 0.0, 0, TORSO.w * 0.93, 0.2, TORSO.d * 0.96);
  if (look.outfit === "hoodie") torso("sphere", top, 0, NECK + 0.005, -0.09, 0.29, 0.16, 0.18);
  if (look.outfit === "shirt") band(mix(top, "#ffffff", 0.6), NECK - 0.012, 0.03, 0.035);
  if (look.outfit === "sweater") band(shade(top, 0.14), NECK - 0.014, 0.04, 0.05);
  if (look.outfit === "jacket") for (let y = TORSO.y - cap; y < NECK - 0.03; y += 0.03) wear("box", cream, 0, y, -0.006, 0.066, 0.042, 0.014);
  const badgeY = TORSO.y - 0.01;
  if (look.extra === "scarf") {
    band(look.accent, NECK - 0.01, 0.085, 0.085);
    wear("round", look.accent, 0.095, NECK - 0.1, 0.004, 0.072, 0.15, 0.04, -0.12);
  } else {
    if (look.extra === "headphones") {
      band("#2b2f36", NECK - 0.005, 0.055, 0.04);
      for (const s of [-1, 1]) torso("post", look.accent, s * 0.11, NECK - 0.03, 0.072, 0.1, 0.045, 0.1, 0, PI / 2 - 0.5, s * 0.55);
    }
    // the event lanyard: two ribbons down the chest to the badge
    const span = 0.072,
      drop = NECK - 0.03 - (badgeY + 0.05);
    const piece = (Math.hypot(span, drop) / 4) * 1.3;
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) wear("box", teal, s * span * (1 - (k + 0.5) / 4), NECK - 0.03 - (drop * (k + 0.5)) / 4, 0.0015, 0.014, piece, 0.006, -s * Math.atan2(span, drop));
  }
  // on a pale top a cream card would vanish, so it takes a little of the lanyard's colour
  const pale = new T.Color(top).getHSL({ h: 0, s: 0, l: 0 }).l > 0.78;
  wear("soft", opts.lead ? "#37dcc2" : teal, 0, badgeY + 0.038, 0.007, 0.08, 0.026, 0.012);
  wear("soft", opts.lead ? "#37dcc2" : pale ? mix(cream, teal, 0.3) : cream, 0, badgeY - 0.012, 0.007, 0.08, 0.074, 0.012);

  // Limbs are capsules that overlap at the joint, with a ball in it: a bend never opens a gap.
  const sleeve = look.outfit === "tee" ? skin : top;
  for (const { s, upper, fore, thigh, shin, shoe } of limbs) {
    torso("sphere", top, s * (SHOULDER.x - 0.012), SHOULDER.y, 0, 0.125, 0.125, 0.125);
    bound(b, upper)("pill", top, 0, -UPPER / 2, 0, 0.108, UPPER + 0.108, 0.112);
    const lower = bound(b, fore);
    lower("sphere", sleeve, 0, 0, 0, 0.1, 0.1, 0.104);
    lower("pill", sleeve, 0, -FORE / 2, 0, 0.094, FORE + 0.094, 0.098);
    lower("sphere", skin, 0, -FORE - 0.022, 0.004, 0.104, 0.108, 0.104);
    bound(b, thigh)("pill", look.pants, 0, -THIGH / 2, 0, 0.152, THIGH + 0.15, 0.16);
    const calf = bound(b, shin);
    calf("sphere", look.pants, 0, 0, 0, 0.136, 0.136, 0.142);
    calf("pill", look.pants, 0, -SHIN / 2 + 0.01, 0, 0.126, SHIN + 0.1, 0.134);
    const sole = bound(b, shoe);
    sole("round", look.shoes, 0, -ANKLE + 0.047, 0.045, 0.122, 0.09, 0.245);
    sole("soft", shade(look.shoes, 0.45), 0, -ANKLE + 0.011, 0.045, 0.126, 0.022, 0.25);
  }
  if (opts.mug) {
    // held level in front of the chest: the cup's own tilt undoes the forearm's
    const hold = bound(b, limbs[0].fore);
    hold("post:satin", cream, 0, -FORE - 0.03, 0.05, 0.085, 0.1, 0.085, 0, PI / 2);
    hold("post", "#5a3520", 0, -FORE - 0.03, 0.098, 0.07, 0.008, 0.07, 0, PI / 2);
  }
  const crown = bound(b, head);
  face(crown, look);
  coif(crown, look);
  const HEAD = NECK + HH / 2 - 0.03;

  const tmp = new T.Matrix4(),
    local = new T.Matrix4(),
    euler = new T.Euler(0, 0, 0, "YXZ");
  function joint(bone: T.Matrix4, parent: T.Matrix4, x: number, y: number, z: number, pitch = 0, yaw = 0, roll = 0) {
    tmp.makeRotationFromEuler(euler.set(pitch, yaw, roll)).setPosition(x, y, z);
    bone.multiplyMatrices(parent, tmp);
  }
  const update: Motion = (time, drive = REST) => {
    const position = drive.at ?? spot,
      sit = drive.sit ?? (seated ? 1 : 0),
      walk = (drive.walk ?? 0) * (1 - sit),
      reach = drive.reach ?? 1,
      greet = drive.greet ?? 0,
      run = (drive.run ?? 0) * walk,
      hold = opts.mug ? 1 : (drive.hold ?? 0),
      bite = drive.bite ?? 0,
      up = 1 - sit,
      still = 1 - walk;
    const pulse = time + phase,
      breath = Math.sin(2.4 * pulse),
      talk = Math.max(0, Math.sin(1.47 * pulse)) ** 3 * still;
    const c = frac((drive.step ?? 0) / TAU),
      ph = TAU * c,
      // how much of the body's sway the steps carry: little when stepping on the spot
      amp = walk * (0.3 + 0.7 * reach);
    root.makeRotationY(position.yaw).setPosition(position.x, 0, position.z);
    ground.copy(root);
    root.elements[13] = position.y ?? 0;

    // The pelvis: lowest with both feet down, over the standing leg in between, turning with the leg that swings.
    // running: lowest over the standing foot, highest with both feet in the air
    const bob = -BOB * Math.cos(2 * ph - 0.2 * PI) * amp * (1 - run) - RUN_BOB * Math.cos(2 * ph - TAU * RUN_DUTY) * run,
      sway = SWAY * Math.sin(ph - 0.1 * PI) * amp + 0.006 * Math.sin(0.63 * pulse) * still * up,
      turn = -TWIST * Math.cos(ph) * amp * (1 + 0.5 * run),
      list = LIST * Math.sin(ph - 0.1 * PI) * amp;
    const tall = HIP - CROUCH * walk - RUN_CROUCH * run + bob + 0.003 * breath;
    local.makeRotationFromEuler(euler.set(0.45 * RUN_LEAN * run, turn, list)).setPosition(sway, lerp(tall, PERCH + 0.003 * breath, sit), 0.07 * sit);
    pelvis.multiplyMatrices(root, local);
    const e = local.elements;

    // Someone to look at: the head turns most of the way, the chest a little.
    let gaze = 0;
    if (drive.watch && drive.attention) {
      let a = Math.atan2(drive.watch.x - position.x, drive.watch.z - position.z) - position.yaw;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      gaze = Math.max(-1.25, Math.min(1.25, a)) * drive.attention;
    }
    // The shoulders turn against the hips. Getting up or down, the body leans over the feet.
    joint(
      chest,
      pelvis,
      0,
      0.012,
      0,
      -0.055 * walk * reach * (1 - run) + 0.55 * RUN_LEAN * run - 0.34 * Math.sin(PI * sit) + 0.035 * sit + 0.012 * breath,
      -1.75 * turn + 0.22 * gaze,
      -1.35 * list,
    );
    const nod = 0.05 * breath + 0.075 * talk * Math.sin(8 * pulse) + 0.2 * Math.sin(PI * sit) + 0.03 * walk - 0.6 * RUN_LEAN * run,
      wander = (0.26 + 0.06 * sit) * Math.sin(1.41 * pulse) * still * (1 - Math.abs(gaze) / 1.25);
    joint(head, chest, 0, HEAD, 0, nod - 0.05 * greet, 0.75 * turn + wander + 0.78 * gaze, 0.03 * breath + 0.3 * list);

    for (const { s, upper, fore, thigh, shin, shoe } of limbs) {
      const own = s > 0 ? ph : ph + PI;
      // ---- arm: it swings against its own leg, and bends more on the way forward ----
      let pitch = 0.03 + ARM * Math.cos(own) * amp,
        bend = -(0.2 + 0.22 * walk + 0.34 * amp * Math.max(0, -Math.cos(own - 0.45))),
        roll = s * 0.09;
      if (run) {
        // running: elbows bent square, pumping close to the body
        pitch = lerp(pitch, -0.12 + 0.78 * Math.cos(own), run);
        bend = lerp(bend, -1.5 - 0.22 * Math.sin(own), run);
        roll = lerp(roll, s * 0.05, run);
      }
      // seated: forearms to the table
      pitch = lerp(pitch, -0.55, sit);
      bend = lerp(bend, -1.45, sit);
      roll = lerp(roll, s * 0.13, sit);
      // talking with the hands, one more than the other
      const say = talk * (s > 0 ? 1 : 0.45);
      pitch -= 0.24 * say;
      bend -= say * (0.42 + 0.2 * Math.sin(7 * pulse + s));
      roll += s * 0.13 * say;
      let flap = 0;
      if (s > 0 && hold > 0) {
        pitch = lerp(pitch, -0.25 - 0.04 * talk, hold);
        bend = lerp(bend, -1.32 - 0.1 * talk, hold);
        roll = lerp(roll, 0.03, hold);
        if (bite > 0) {
          // up to the mouth
          pitch = lerp(pitch, -0.62, bite);
          bend = lerp(bend, -2.3, bite);
          roll = lerp(roll, -0.28, bite);
        }
      } else if (s > 0 && greet > 0) {
        // a wave: the arm out to the side, the forearm up and going from side to side, clear of the head
        pitch = lerp(pitch, -0.25, greet);
        roll = lerp(roll, 1.5, greet);
        bend = lerp(bend, -0.1, greet);
        flap = (1.4 + 0.28 * Math.sin(9 * pulse)) * greet;
      }
      joint(upper, chest, s * SHOULDER.x, SHOULDER.y, 0, pitch, 0, roll);
      joint(fore, upper, 0, -UPPER, 0, bend, 0, flap);

      // ---- leg: solved from where the ankle is ----
      const f = footfall(s > 0 ? c : frac(c + 0.5), reach, run);
      const ax = lerp(s * FOOTX, s * 0.1, sit),
        ay = lerp(lerp(ANKLE, f.y, walk), 0.105, sit),
        az = lerp(f.z * walk, 0.37, sit),
        tilt = lerp(f.pitch * walk, 0.25, sit);
      // the hip, in the body's own space
      const hx = e[0] * s * HIPX + e[12],
        hy = e[1] * s * HIPX + e[13],
        hz = e[2] * s * HIPX + e[14];
      const dx = ax - hx,
        dy = ay - hy,
        dz = az - hz;
      const far = Math.min(Math.hypot(dx, dy, dz), (THIGH + SHIN) * 0.999),
        knee = Math.acos(Math.max(-1, Math.min(1, (far * far - THIGH * THIGH - SHIN * SHIN) / (2 * THIGH * SHIN)))),
        m = THIGH + SHIN * Math.cos(knee),
        out = Math.asin(Math.max(-0.5, Math.min(0.5, dx / m)));
      let swing = Math.atan2(dz, dy) - Math.atan2(-SHIN * Math.sin(knee), -Math.cos(out) * m);
      swing = Math.atan2(Math.sin(swing), Math.cos(swing));
      joint(thigh, root, hx, hy, hz, swing, 0, out);
      joint(shin, thigh, 0, -THIGH, 0, knee);
      joint(shoe, root, ax, ay, az, tilt);
    }
  };
  update.hand = limbs[0].fore;
  update(0);
  return update;
}
