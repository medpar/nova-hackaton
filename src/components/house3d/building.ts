import * as T from "three";
import { Batch, black, canvas, cream, decal, lettering, PI, random, teal, wood } from "./geometry";
import { CLAUDE_PATH } from "../claude-mark";
import { MILAN, type Copy, type Place, type Plan } from "./plan";
import { brick as brickwork, castConcrete, concrete, pendant as hang, plant as greenery, surface } from "./props";
import { street } from "./street";

// Nova House as LAYOUT.md draws it. The street and the floors above it are in street.ts.
const steel = "#24282a",
  plaster = "#f1eee6",
  paint = "#e2eaee", // Milan's walls: a cool white, apart from the warm grey of the floor
  leather = "#8c5032",
  navy = "#355370";
type Add = Parameters<Batch["add"]>;
/** A chair of the house: a shell on a five-star base for desks and rooms, on wooden legs elsewhere. With a bone it can be moved. */
export function seat(b: Batch, color: string, style: "task" | "meeting" | "wood", x: number, z: number, yaw: number, bone?: T.Matrix4) {
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw);
  const put = (shape: Add[0], c: string, lx: number, y: number, lz: number, w: number, h: number, d: number, turn = 0, pitch = 0) =>
    b.add(shape, c, x + lx * cos + lz * sin, y, z + lz * cos - lx * sin, w, h, d, yaw + turn, pitch, 0, bone);
  put("round", color, 0, 0.434, 0, 0.53, 0.087, 0.49);
  put("round", color, 0, 0.733, -0.238, 0.505, 0.57, 0.084, 0, -0.08);
  if (style === "wood") {
    for (const j of [-1, 1]) for (const k of [-1, 1]) put("box", wood, j * 0.16, 0.205, k * 0.16, 0.043, 0.41, 0.043);
    return;
  }
  if (style === "meeting") for (let k = 0; k < 11; k++) put("box", "#3b3e40", 0, 0.54 + 0.042 * k, -0.19, 0.435, 0.012, 0.014);
  put("post:metal", "#8d9296", 0, 0.232, 0, 0.066, 0.38, 0.066);
  for (let j = 0; j < 5; j++) {
    const t = (j * 2 * PI) / 5;
    put("box", steel, 0.126 * Math.sin(t), 0.082, 0.126 * Math.cos(t), 0.04, 0.04, 0.28, t);
    put("ball", black, 0.26 * Math.sin(t), 0.044, 0.26 * Math.cos(t), 0.078, 0.087, 0.078);
  }
  for (const side of [-1, 1]) {
    put("round", black, side * 0.266, 0.647, 0, 0.061, 0.05, 0.28);
    put("box", steel, side * 0.255, 0.542, 0, 0.04, 0.21, 0.04);
  }
}
function furnish(b: Batch, p: Place, plant: (x: number, z: number, y: number, s: number) => void) {
  const { x, z, kind, seats } = p;
  const lounge = kind === "pallet" || kind === "sofa" || kind === "rear",
    round = kind === "round" || kind === "sofa",
    work = kind === "desk",
    meeting = kind === "milan",
    room = meeting || kind === "r1";
  // The two rooms' tables run front to back, so everyone can face the screen.
  const w = round ? 1.32 : work ? 2.08 : room ? 1.25 : 1.82,
    d = round ? 1.32 : room ? 2.5 : kind === "wall" ? 0.79 : kind === "dine" ? 0.91 : 1.08,
    h = lounge ? 0.4 : 0.75;
  const top = meeting ? "#373639" : work || kind === "round" ? cream : "#ca945e";
  b.shade(x, z, w + 1, d + 1);
  b.add(round ? "post:satin" : "round:satin", top, x, h - 0.04, z, w, 0.08, d);
  if (round) {
    b.add("post", steel, x, h / 2, z, 0.1, h, 0.1);
    b.add("post", steel, x, 0.04, z, 0.6, 0.07, 0.6);
  } else
    for (const i of [-1, 1]) {
      for (const j of [-1, 1])
        b.box(work ? cream : steel, x + i * (w / 2 - 0.14), h * 0.46, z + j * (d / 2 - 0.12), 0.065, h * 0.9, 0.065);
      if (work) b.box(cream, x + i * (w / 2 - 0.14), 0.05, z, 0.07, 0.07, d - 0.19);
    }
  if (lounge) {
    for (let i = -3; i <= 3; i++) b.box("#bd8858", x, h + 0.005, z + 0.126 * i, 1.49, 0.014, 0.112);
    plant(x, z, h + 0.01, 0.23);
  }
  if (work) {
    for (const side of [-1, 1]) {
      const sx = x + 0.49 * side;
      b.box(steel, sx, h + 0.14, z, 0.045, 0.28, 0.05);
      b.add("soft", steel, sx, h + 0.37, z, 0.59, 0.35, 0.05);
      b.add("box:gloss", "#394754", sx, h + 0.37, z + 0.027 * side, 0.55, 0.31, 0.004);
      for (let line = 0; line < 6; line++) {
        const len = 0.09 + (((line + p.room.room) * 7) % 11) * 0.021;
        b.add(
          "glow",
          line % 3 === 0 ? "#35bfaf" : line % 2 ? "#7a8eab" : "#dfad64",
          sx + side * (len / 2 - 0.205 + 0.026 * (line % 2)),
          h + 0.463 - line * 0.034,
          z + 0.031 * side,
          len,
          0.009,
          0.003,
        );
      }
      b.add("soft", "#61686e", sx, h + 0.012, z + side * 0.36, 0.36, 0.024, 0.12);
      b.add("soft", "#ece5d2", sx + 0.25, h + 0.012, z + side * 0.36, 0.06, 0.025, 0.085);
    }
  } else if (room) {
    // an open laptop in front of the two far seats
    for (const s of seats.slice(0, -1).filter((q) => Math.abs(q.x - x) > 0.5)) {
      const f = Math.sign(s.x - x);
      b.add("soft:metal", "#aab1b6", s.x - f * 0.62, h + 0.012, s.z, 0.24, 0.016, 0.33);
      b.add("soft:metal", "#aab1b6", s.x - f * 0.76, h + 0.115, s.z, 0.016, 0.22, 0.33, 0, 0, f * 0.3);
      b.add("glow", "#dfe9ee", s.x - f * 0.751, h + 0.117, s.z, 0.004, 0.19, 0.3, 0, 0, f * 0.3);
    }
    b.add("soft", "#e9c45c", x - 0.2, h + 0.008, z + 0.78, 0.21, 0.012, 0.29, 0.2);
  } else if (!lounge) {
    // an open laptop: the screen is on the side of its keyboard, the mark on the back of the lid
    b.box("#acb8bb", x + 0.13, h + 0.015, z, 0.4, 0.03, 0.27, 0.12);
    b.add("round", "#87949d", x + 0.11, h + 0.14, z - 0.13, 0.4, 0.26, 0.025, 0.12, -0.22);
    b.add("glow", "#dfe9ee", x + 0.1116, h + 0.1429, z - 0.1169, 0.36, 0.222, 0.004, 0.12, -0.22);
    b.add("ball", cream, x + 0.1084, h + 0.1371, z - 0.1431, 0.051, 0.052, 0.012, 0.12, -0.22);
  }
  b.add("post", p.room.room % 2 ? teal : "#ecba65", x - 0.35, h + 0.062, z + 0.22, 0.093, 0.122, 0.093);
  b.add("post", "#452719", x - 0.35, h + 0.124, z + 0.22, 0.076, 0.007, 0.076);
  seats.forEach(({ x: a, z: c, yaw }, i) => {
    if ((kind === "sofa" && i < 3) || (kind === "pallet" && i === 0) || (kind === "rear" && i < 4)) return;
    // The member's own chair is theirs to move: people.ts brings it.
    if (p.featured && i === seats.length - 1) return;
    b.shade(a, c, 1, 0.96);
    seat(b, kind === "dine" ? "#f1b833" : round || lounge ? "#e6d9bb" : steel, meeting ? "meeting" : work || kind === "r1" ? "task" : "wood", a, c, yaw);
  });
}
export function building(plan: Plan, sign: Copy["house3d"]["signs"]) {
  const root = new T.Group(),
    b = new Batch(),
    high = new Batch(),
    edge = new Batch(),
    outer = new Batch(),
    upper = new Batch(),
    swing = new Batch(),
    marks = new Batch(),
    main = new Batch();
  const { box } = b,
    rng = random(38);
  const slab = concrete(),
    bricks = brickwork();
  function floor(x: number, z: number, w: number, d: number) {
    root.add(surface(slab, x, 0, z, w, d, [6, 6], 0, true));
    box("#8f8779", x, -0.185, z, w, 0.35, d);
    box("#36393b", x, -0.41, z, w - 0.08, 0.12, d - 0.08);
    high.box(cream, x, 3.57, z, w, 0.14, d);
  }
  floor(-3.3, -3.2, 15.4, 6.4);
  floor(6, -20, 22, 27.2);
  floor(6.75, -37.2, 23.5, 7.2);
  floor(0, -43.4, 13, 5.2);
  /** Brick on a wall, facing the way the angle turns it. Walls on the camera's side of the view from above go with them. */
  function brick(x: number, z: number, width: number, angle = 0, group: T.Object3D = x > 16 ? edge.group : root) {
    group.add(surface(bricks, x, 1.75, z, width, 3.5, [2.4, 1.2], angle));
  }
  function plant(x: number, z: number, y = 0, s = 1) {
    greenery(b, x, z, s, Math.abs(Math.round(x * 7 + z * 3)) + 1, y);
  }
  function glass(x: number, z: number, w: number, side = false, base = 0, h = 3.45, layer = b) {
    const bar = (color: string, u: number, v: number, a: number, c: number, t = 0.068) =>
      layer.box(color, x + (side ? 0 : u), v, z + (side ? u : 0), side ? t : a, c, side ? a : t);
    bar(steel, 0, base + h - 0.045, w, 0.09);
    bar(steel, 0, base + 0.04, w, 0.08);
    for (let j = 0, n = Math.ceil(w / 1.53); j <= n; j++) bar(steel, w * (j / n - 0.5), base + h / 2, 0.055, h);
    if (h > 2.65) bar(steel, 0, base + h - 0.68, w, 0.055);
    layer.add("pane", "#8fc5d3", x, base + h / 2, z, side ? 0.02 : w, h, side ? w : 0.02);
  }
  function sofa(x: number, z: number, w: number, yaw: number, clr: string) {
    const part = (x1: number, y: number, z1: number, a: number, h: number, d: number, c = clr) =>
      b.add(
        "round",
        c,
        x + x1 * Math.cos(yaw) + z1 * Math.sin(yaw),
        y,
        z + z1 * Math.cos(yaw) - x1 * Math.sin(yaw),
        a,
        h,
        d,
        yaw,
      );
    b.shade(x, z, w + 1, 1.8);
    part(0, 0.29, 0, w, 0.29, 0.88);
    part(0, 0.65, -0.35, w, 0.6, 0.22);
    for (const s of [-1, 1]) {
      part(s * (w / 2 - 0.09), 0.51, 0.02, 0.18, 0.38, 0.84);
      part(s * (w / 4 - 0.045), 0.421, 0.06, w / 2 - 0.18, 0.12, 0.66);
      for (const t of [-1, 1]) part(s * (w / 2 - 0.17), 0.09, t * 0.29, 0.064, 0.18, 0.07, wood);
    }
  }
  const lamps: T.PointLight[] = [];
  /** A black pendant; the ones that are lit warm the table under them. */
  function pendant(x: number, z: number, lit = false) {
    hang(high, x, 2.3, z, 0.44, steel, 3.5);
    if (!lit) return;
    const glow = new T.PointLight("#ffd9a0", 2.4, 7, 1.8);
    glow.position.set(x, 2.15, z);
    lamps.push(glow);
    root.add(glow);
  }
  // The front wall: white render, glass blocks, the door and a window. The street itself is in street.ts.
  for (const [x, w] of [
    [-10.4, 1.2],
    [-7, 2.48],
    [-4.5, 0.51],
    [-1.42, 0.77],
    [1.16, 0.27],
    [3.91, 0.98],
  ])
    box(plaster, x, 1.75, 0, w, 3.5, 0.17);
  for (const [start, w] of [
    [-9.8, 1.56],
    [-5.76, 1.02],
    [-4.25, 2.44],
  ]) {
    box(plaster, start + w / 2, 0.35, 0, w, 0.7, 0.17);
    for (let i = 0; i < Math.round(w / 0.2); i++)
      for (let j = 0; j < 14; j++) {
        const k = w / Math.round(w / 0.2);
        b.add("round:gloss", (i + j) % 3 === 0 ? "#a9b8ba" : "#98a9ac", start + (i + 0.5) * k, 0.8 + 0.2 * j, 0, k - 0.012, 0.188, 0.12);
      }
  }
  // the window by the Chester: tall and narrow, as on the street
  box(plaster, 1.71, 1.75, 0, 0.83, 3.5, 0.17);
  box(plaster, 3.2, 1.75, 0, 0.45, 3.5, 0.17);
  box(plaster, 2.55, 0.575, 0, 0.85, 1.15, 0.17);
  box(plaster, 2.55, 3.1, 0, 0.85, 0.8, 0.17);
  glass(2.55, 0, 0.85, false, 1.15, 1.55);
  b.add("soft", "#dcd7cc", 2.55, 1.13, -0.12, 0.92, 0.05, 0.16);
  // the door: a fixed pane with the mark on it, the name on the band above, and a dark leaf that opens
  glass(-0.54, 0, 1.01, false, 0, 2.49);
  box("#15181a", 0, 2.995, 0, 2.0, 0.93, 0.09);
  for (const y of [2.51, 3.46]) box(steel, 0, y, 0, 2.08, 0.07, 0.1);
  for (const y of [0.06, 2.45]) swing.box(steel, -0.528, y, 0, 1.054, 0.09, 0.07);
  for (const x of [-1.03, -0.026]) swing.box(steel, x, 1.245, 0, 0.07, 2.49, 0.07);
  // a solid dark leaf in a dark frame, as on the street, with a long pull on each side
  swing.add("soft:satin", "#34383b", -0.528, 1.245, 0, 0.94, 2.33, 0.04);
  for (const f of [-1, 1]) swing.add("soft:metal", "#b9bdc1", -0.93, 1.25, f * 0.06, 0.03, 0.9, 0.03);
  swing.group.position.x = 1.025;
  decal(root, lettering("", cream, "", true), -0.54, 1.32, 0.05, 1.85, 0.462);
  decal(root, lettering(sign.logo, "white", "", true), 0, 2.995, 0.052, 1.5, 0.375);
  decal(root, lettering(sign.logo, "white", "", true), 0, 2.995, -0.052, 1.5, 0.375, PI);
  decal(root, lettering(sign.exit, "white", "#19835b"), 0.51, 2.66, -0.062, 0.64, 0.16, PI);
  for (const s of [-1, 1]) box(black, s * 1.04, 1.75, 0, 0.085, 3.5, 0.21);
  glass(-6.64, -6.32, 3.17);
  box(plaster, -9.6, 1.75, -6.27, 2.83, 3.5, 0.18);
  box(black, -9.55, 1.65, -6.15, 1.92, 1.12, 0.09);
  box("#303943", -9.55, 1.65, -6.099, 1.84, 1.04, 0.02);
  decal(root, lettering(sign.brand, "white"), -9.55, 1.65, -6.082, 1.13, 0.33);
  for (let i = 0; i < 3; i++) {
    glass(-11, -1.13 - 2.09 * i, 1.45, true, 0.54, 2.62);
    box("#a85a40", -11, 1.75, -0.18 - 2.09 * i, 0.16, 3.5, 0.47);
  }
  box("#a85a40", -11, 0.27, -3.2, 0.15, 0.54, 6.4);
  box("#a85a40", -11, 3.33, -3.2, 0.15, 0.34, 6.4);
  for (let i = 0; i < 8; i++) {
    glass(-5, -8 - i * 3.2, 3.2, true, 0.33, 3.17);
    box(plaster, -5, 0.16, -8 - i * 3.2, 0.16, 0.32, 3.2);
  }
  // Green wall, lobby and lounge.
  box("#264328", 4.4, 1.75, -2, 0.17, 3.5, 4);
  for (let i = 0; i < 3600; i++) {
    const y = rng() * 3.43 + 0.036,
      z = -rng() * 3.9 - 0.04;
    b.add(
      "gem",
      ["#294a25", "#37652f", "#557936", "#203d22", "#70934b", "#4b712c"][i % 6],
      4.3 - rng() * 0.075,
      y,
      z,
      0.11,
      0.08 + rng() * 0.138,
      0.072 + rng() * 0.103,
      rng(),
      rng() * PI,
    );
  }
  decal(root, lettering(sign.logo, "white", "", true), 4.132, 1.83, -1.99, 1.68, 0.42, -PI / 2);
  // The event banner next to the plant wall: the hackathon's poster, redrawn tall.
  const banner = canvas(720, 1680, (c) => {
    const ink = "#2a1a14",
      paper = "#fff4e6",
      W = 720;
    const spaced = (px: number) => ((c as unknown as { letterSpacing: string }).letterSpacing = `${px}px`);
    c.fillStyle = "#d9714e";
    c.fillRect(0, 0, W, 1680);
    // the constellation behind everything: thin lines between small rings
    const stars: [number, number][] = [
      [40, 250],
      [190, 215],
      [330, 262],
      [520, 205],
      [690, 248],
      [110, 820],
      [300, 880],
      [470, 815],
      [650, 900],
      [60, 1010],
      [680, 1040],
    ];
    c.strokeStyle = "rgba(255, 222, 200, 0.5)";
    c.lineWidth = 2.5;
    c.beginPath();
    for (const [i, j] of [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [5, 6],
      [6, 7],
      [7, 8],
      [5, 9],
      [8, 10],
      [2, 7],
    ]) {
      c.moveTo(...stars[i]);
      c.lineTo(...stars[j]);
    }
    c.stroke();
    for (const [x, y] of stars) {
      c.beginPath();
      c.arc(x, y, 7, 0, 2 * PI);
      c.fillStyle = "#d9714e";
      c.fill();
      c.stroke();
    }
    // who runs it: Claude and Nova on top, the partners under them
    c.fillStyle = paper;
    c.save();
    c.translate(58, 62);
    c.scale(60 / 24, 60 / 24);
    c.fill(new Path2D(CLAUDE_PATH));
    c.restore();
    c.textBaseline = "middle";
    c.textAlign = "left";
    c.font = "500 54px Georgia";
    c.fillText("Claude", 134, 94);
    c.textAlign = "right";
    c.font = "bold 46px Arial";
    spaced(5);
    c.fillText(sign.logo, 664, 95);
    spaced(0);
    c.beginPath();
    c.moveTo(482, 62);
    c.lineTo(508, 122);
    c.lineTo(452, 122);
    c.fill();
    c.textAlign = "center";
    c.font = "bold 30px Arial";
    c.fillText(sign.partners, 360, 168);
    // what it is
    c.fillStyle = ink;
    c.font = "500 29px Menlo, Courier New, monospace";
    spaced(6);
    c.fillText(`${sign.hack} · ${sign.city}`, 360, 352);
    spaced(0);
    c.font = "112px Georgia";
    c.fillText(sign.title[0], 360, 468, 660);
    c.fillText(sign.title[1], 360, 588, 660);
    c.fillStyle = paper;
    c.font = "98px Georgia";
    c.fillText(sign.era, 360, 704, 660);
    c.fillStyle = ink;
    c.font = "27px Menlo, Courier New, monospace";
    spaced(4);
    c.fillText(sign.edition, 360, 790);
    spaced(0);
    // the community's name on an arc over the globe
    const cx = 360,
      cy = 1345,
      R = 252;
    const arc = sign.event.toUpperCase();
    c.fillStyle = paper;
    c.font = "bold 58px Arial";
    const step = 0.168;
    [...arc].forEach((ch, i) => {
      const a = (i - (arc.length - 1) / 2) * step;
      c.save();
      c.translate(cx + Math.sin(a) * (R + 62), cy - Math.cos(a) * (R + 62));
      c.rotate(a);
      c.fillText(ch, 0, 0);
      c.restore();
    });
    // the globe: one circle, two meridians, three parallels, and people where they cross
    c.strokeStyle = ink;
    c.lineWidth = 11;
    c.lineCap = "round";
    c.beginPath();
    c.arc(cx, cy, R, 0, 2 * PI);
    c.moveTo(cx + R * 0.5, cy);
    c.ellipse(cx, cy, R * 0.5, R, 0, 0, 2 * PI);
    c.moveTo(cx, cy - R);
    c.lineTo(cx, cy + R);
    for (const k of [-0.5, 0, 0.5]) {
      const half = R * Math.sqrt(1 - k * k);
      c.moveTo(cx - half, cy + k * R);
      c.quadraticCurveTo(cx, cy + k * R + (k ? -k * 46 : 0), cx + half, cy + k * R);
    }
    c.stroke();
    c.fillStyle = "#ffffff";
    c.lineWidth = 9;
    for (const [dx, dy] of [
      [0, -0.41],
      [-1, 0],
      [-0.5, 0],
      [0.5, 0],
      [1, 0],
      [0, 0.41],
    ]) {
      c.beginPath();
      c.arc(cx + dx * R, cy + dy * R, 23, 0, 2 * PI);
      c.fill();
      c.stroke();
    }
    // when and where
    c.fillStyle = ink;
    c.font = "40px Georgia";
    c.textAlign = "left";
    c.fillText(sign.dates, 44, 1634);
    c.textAlign = "right";
    c.fillText(sign.place, 676, 1634);
  });
  // It hangs on the wall, high enough for the globe to show over the sofa.
  box("#d9714e", 3.98, 1.63, -0.516, 0.033, 2.16, 0.889);
  decal(root, banner, 3.955, 1.63, -0.516, 0.896, 2.16, -PI / 2);
  box(plaster, 4.4, 1.75, -5.2, 0.16, 3.5, 2.4);
  box(plaster, 10.7, 1.75, -6.4, 12.6, 3.5, 0.16);
  box("#d6c5a6", -8.52, 0.011, -3.48, 4.3, 0.018, 4.21);
  sofa(-10.22, -3.54, 2.95, PI / 2, leather);
  sofa(-8.33, -2.16, 2.56, PI, navy);
  sofa(-6.97, -3.93, 1.21, -PI / 2, leather);
  sofa(-4.42, -0.95, 2.52, PI, "#808789");
  sofa(2.65, -0.63, 1.97, PI, leather);
  for (const x of [-9, -5.16, -2.62]) pendant(x, -1.02, x < -8);
  for (let i = 0; i < 3; i++) root.add(surface(bricks, -10.915, 1.75, -0.18 - 2.09 * i, 0.47, 3.5, [2.4, 1.2], PI / 2));
  b.add("post", "#c94733", -5.91, 0.56, -4.84, 0.184, 0.59, 0.184);
  box(steel, -5.91, 0.89, -4.84, 0.067, 0.135, 0.17);
  b.add("post", "#c94733", -4.6, 0.56, -33.95, 0.184, 0.59, 0.184);
  box(steel, -4.6, 0.89, -33.95, 0.067, 0.135, 0.17);

  for (const [x, z] of [
    [-6.02, -5.7],
    [3.89, -3.74],
    [-10.43, -5.8],
    [-1.48, -0.77],
  ])
    plant(x, z, 0, 1.12);
  // The pillars are raw concrete, as cast: one drawn surface for all of them.
  const pillars: [number, number][] = [];
  function column(x: number, z: number) {
    pillars.push([x, z]);
    box("#938f85", x, 0.074, z, 0.36, 0.148, 0.36);
    b.shade(x, z, 1.42, 1.42);
  }
  column(1.19, -4.06);
  column(-2.16, -3.58);
  column(-6.16, -4.84);
  for (let i = 0; i < 6; i++) for (const x of [-5, -1.34, 1.34, 9]) if (i < 5 || Math.abs(x) < 2) column(x, -6.4 - i * 6.4);
  for (const x of [-2.7, 0.45, 6.55, 12.5]) {
    high.add("post", "#adafae", x, 3.13, -20.3, 0.37, 40, 0.37, 0, PI / 2);
    for (let j = 0; j < 24; j++) high.add("post", "#7f8686", x, 3.13, -1.15 - j * 1.64, 0.389, 0.038, 0.389, 0, PI / 2);
  }
  for (const x of [-4, -0.85, 3.38, 8, 11, 15]) {
    high.box(steel, x, 3.37, -19, 0.04, 0.05, 36);
    for (let j = 0; j < 14; j++) {
      high.add("post", steel, x, 3.22, -1.8 - j * 2.67, 0.132, 0.24, 0.132);
      high.add("glow", "#fff9e0", x, 3.096, -1.8 - j * 2.67, 0.115, 0.011, 0.115);
    }
  }

  // Inner wing and the return through the dining room.
  edge.box(plaster, 17, 1.75, -20, 0.16, 3.5, 27.2);
  brick(16.91, -25.99, 13.4, -PI / 2);
  for (let i = 0; i < 4; i++) {
    const z = -9.2 - i * 6.4;
    if (i === 3) {
      box(plaster, 5, 0.46, z, 0.14, 0.92, 4.52);
      glass(5, z, 4.52, true, 0.92, 2.58);
    } else {
      box(wood, 5, 0.3, z, 0.43, 0.6, 4.5);
      for (let j = -2; j <= 2; j++) plant(5, z + j * 0.82, 0.6, 0.54);
    }
  }
  for (const [z, w] of [
    [-21.5, 4.6],
    [-27.35, 3.9],
    [-31.6, 1.4],
  ])
    glass(9, z, w, true);
  glass(10.08, -19.2, 2.16);
  glass(14.76, -19.2, 4.48);
  for (const z of [-8, -14, -21, -28, -31]) {
    plant(16.42, z);
    plant(-4.49, z, 0, 0.8);
  }
  box(plaster, -5, 1.75, -36.4, 0.15, 3.5, 8.8);
  box(wood, -4.73, 1, -32.95, 0.49, 2, 1.58);
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 13; j++)
      box(
        [navy, cream, leather, teal][(i + j) % 4],
        -4.45,
        0.21 + i * 0.395,
        -32.26 - j * 0.11,
        0.23,
        0.22 + rng() * 0.119,
        0.1,
      );
  box("#c7b598", -3.14, 0.005, -37.22, 3.36, 0.009, 6.54);
  sofa(-3, -34.69, 2.64, PI, navy);
  for (const x of [-3.6, -2.4]) sofa(x, -36.49, 0.98, 0, leather);
  box(plaster, 10.8, 1.75, -33.6, 15.4, 3.5, 0.13);
  box(plaster, 2.92, 1.75, -33.79, 0.56, 3.5, 0.14, -PI / 4);
  box(plaster, 1.67, 1.75, -35.025, 0.5, 3.5, 0.14, -PI / 4);
  glass(1.5, -36.24, 2.08, true);
  glass(6.98, -35.25, 7.96);
  box(plaster, 1.5, 1.75, -39.99, 0.16, 3.5, 1.62);
  brick(1.41, -39.99, 1.62, -PI / 2);
  box(wood, 1.28, 0.91, -39.99, 0.46, 0.115, 1.6);
  box(plaster, 12.5, 1.75, -40.8, 12, 3.5, 0.15);
  brick(12.5, -40.71, 12, 0);
  edge.box(plaster, 18.5, 1.75, -37.2, 0.15, 3.5, 7.2);
  for (let i = 0; i < 22; i++)
    for (let j = 0; j < 4; j++)
      box((j + i) % 2 ? "#7a8a8e" : "#ece8df", 3.17 + i * 0.4, 0.009, -33.84 - j * 0.4, 0.39, 0.015, 0.39);
  for (let i = 0; i < 9; i++) {
    const z = -34.37 - i * 0.71;
    box(cream, 17.97, 0.45, z, 0.86, 0.9, 0.7);
    box(wood, 17.94, 0.943, z, 0.97, 0.08, 0.712);
    box(black, 17.52, 0.766, z, 0.022, 0.041, 0.19);
    for (let j = 0; j < 8; j++) box("#f9f8f2", 18.405, 1.07 + j * 0.162, z, 0.08, 0.155, 0.703);
  }
  for (const i of [0, 1]) {
    box("#b3b7b5", 12.63, 1.025, -34.12 - i * 0.69, 1.03, 2.05, 0.68);
    box(steel, 13.16, 1.02, -34.46 + i * 0.06, 0.04, 0.68, 0.03);
  }
  decal(root, lettering(sign.exit, "white", "#19835b"), 11.52, 2.36, -33.685, 0.82, 0.21, PI);
  box(black, 17.81, 1.215, -35, 0.42, 0.49, 0.43);
  box(wood, 18.22, 1.82, -37.72, 0.38, 0.062, 4.35);
  for (let i = 0; i < 9; i++) b.add("post", i % 2 ? teal : cream, 18.19, 1.935, -36 - i * 0.28, 0.106, 0.167, 0.106);
  decal(root, lettering(sign.coffee), 17.59, 1.29, -35, 0.37, 0.11, -PI / 2);
  box(wood, 14.4, 1, -40.31, 4.7, 0.08, 0.62);
  for (let i = 0; i < 5; i++) {
    b.add("post", steel, 12.6 + i * 0.91, 0.38, -39.66, 0.08, 0.76, 0.08);
    b.add("post", wood, 12.6 + i * 0.91, 0.76, -39.66, 0.39, 0.073, 0.39);
  }
  for (const x of [3.8, 7, 10.2, 13, 16]) {
    pendant(x, -36.55, x === 7);
    pendant(x, -39.52, x === 13);
  }
  // Two separate rooms flank the booths. The end wall stays visible down the aisle.
  box(plaster, 0, 1.75, -46, 13, 3.5, 0.18);
  for (const s of [-1, 1]) {
    const layer = s === 1 ? main : b;
    (s > 0 ? edge : b).box(s > 0 ? paint : plaster, 6.5 * s, 1.75, -43.4, 0.17, 3.5, 5.2);
    // Lisboa looks onto the sitting corner through glass; Milan is walled off from the dining room and the coffee.
    if (s < 0) glass(s * 4.325, -40.8, 4.35, false, 0, 3.46, b);
    else {
      box(paint, 4.325, 1.75, -40.8, 4.35, 3.5, 0.15);
      brick(4.325, -40.715, 4.35, 0);
      box(paint, 4.325, 1.75, -45.9, 4.35, 3.5, 0.02);
    }
    glass(s * 2.15, -41.695, 1.79, true, 0, 3.46, layer);
    glass(s * 2.15, -45.025, 1.95, true, 0, 3.46, layer);
    layer.box(steel, s * 2.15, 3.01, -43.32, 0.08, 0.96, 1.46);
    // the room's name over its door, read from the aisle
    decal(layer.group, lettering(s > 0 ? sign.right : sign.left, "white"), s * (MILAN.glass - 0.045), 3.01, -43.32, 1.2, 0.3, (-s * PI) / 2);
    if (s > 0) {
      // Milan: the screen faces the member's seat, on a painted wall
      // (wall and screen both go when the house is seen from above on that side)
      edge.box(black, 6.36, 1.72, -43.32, 0.083, 1.03, 1.74);
      edge.box("#36393f", 6.31, 1.72, -43.32, 0.045, 0.94, 1.65);
      decal(edge.group, lettering(sign.logo, cream, "", true), 6.283, 1.72, -43.32, 1.1, 0.275, -PI / 2);
      // the plant takes the corner the guest is not standing in
      plant(5.95, plan.guest && plan.guestSpot.z > -MILAN.d ? -45.45 : -41.3, 0, 0.93);
    } else {
      box(black, s * 4.55, 1.63, -45.88, 1.74, 1.03, 0.083);
      box("#36393f", s * 4.55, 1.63, -45.83, 1.65, 0.94, 0.045);
      for (let i = 0; i < 6; i++) b.add("glow", i % 2 ? "#35bfaf" : "#6d86b3", s * 4.55 - 0.6 + i * 0.24, 1.38 + (0.2 + ((i * 5) % 7) * 0.1) / 2, -45.8, 0.14, 0.2 + ((i * 5) % 7) * 0.1, 0.004);
      plant(s * 5.88, -45.32);
      plant(s * 5.88, -41.39, 0, 0.93);
    }
    high.box(steel, s * 4.19, 3.39, -43.32, 3.8, 0.046, 0.069);
    for (const i of [-1, 0, 1]) high.add("post", steel, s * 4.19 + i, 3.28, -43.32, 0.112, 0.23, 0.112);
  }
  const milan = new T.PointLight("#ffe3b8", 2.6, 8, 1.6);
  milan.position.set(MILAN.x, 2.7, -MILAN.d);
  lamps.push(milan);
  root.add(milan);
  for (const x of [-1.6, -0.39]) {
    b.add("round", cream, x, 1.139, -45.27, 1.17, 2.278, 1.24);
    b.add("round", steel, x, 1.14, -44.66, 1.026, 2.098, 0.088);
    b.add("round:gloss", "#69818a", x, 1.09, -44.607, 0.95, 1.85, 0.036);
    box(wood, x + 0.36, 1.05, -44.55, 0.055, 0.59, 0.056);
    decal(root, lettering(x < -1 ? sign.b1 : sign.b2, "white"), x, 2.092, -44.6, 0.633, 0.157);
  }
  column(0.51, -45.74);
  // The white unit at the end of the aisle carries prints, not a second logo: the name is on the screen in the room.
  box(cream, 1.43, 0.5, -45.62, 1.29, 1, 0.54);
  ["#e2674a", "#2f6f73", "#f0c24f"].forEach((c, i) => {
    b.add("soft", "#f6f4ee", 1.05 + i * 0.38, 1.75, -45.9, 0.32, 0.44, 0.03);
    b.add("soft", c, 1.05 + i * 0.38, 1.75 + (i - 1) * 0.04, -45.88, 0.2, 0.24, 0.012);
  });
  plant(1.75, -45.6, 1.0, 0.34);
  // Every table is furnished; the ones whose circle is in today get a ring on the floor and their number.
  for (const p of plan.places) {
    furnish(b, p, plant);
    if (!p.busy) continue;
    const ring = new T.Group();
    ring.position.set(p.x, 0.033, p.z);
    const open = p.room.status === "open",
      color = p.featured ? teal : open ? "#087f77" : "#0f0f10";
    // A dining table's ring stops at the wall it shares with Milan: it never shows on the room's floor.
    const gap = p.z + 40.69,
      cut = gap > 0 && gap < 1.5 && p.x > MILAN.glass - 1.5 ? Math.asin(gap / 1.5) : PI / 2;
    const mesh = new T.Mesh(
      new T.RingGeometry(1.45, 1.5, 96, 1, PI - cut, PI + 2 * cut),
      new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, side: T.DoubleSide }),
    );
    if (open) {
      const idx = mesh.geometry.getIndex()!;
      for (let i = 0; i < idx.count; i += 12) for (let k = 6; k < 12; k++) idx.setX(i + k, idx.getX(i));
    }
    mesh.rotation.x = -PI / 2;
    ring.add(mesh);
    marks.group.add(ring);
    const label = lettering(p.room.id, "white", p.featured ? teal : steel);
    if (!p.featured) decal(marks.group, label, p.x - 0.59, 0.837, p.z, 0.47, 0.151, -PI / 2, -1.03);
  }
  const sky = street(root, outer, upper, sign);
  root.add(edge.finish(), b.finish(), high.finish(), outer.finish(), upper.finish(), swing.finish(), marks.finish(), main.finish());
  for (const child of [high.group, upper.group])
    child.traverse((o) => {
      o.castShadow = false;
    });
  // A soft shadow under the whole house, for the view from above where it stands alone.
  const contact = decal(
    root,
    canvas(128, 128, (c) => {
      c.shadowColor = "#514331";
      c.shadowBlur = 10;
      c.fillStyle = "#766354";
      c.fillRect(14, 14, 100, 100);
    }),
    5,
    -0.6,
    -21,
    27,
    42,
    0,
    -PI / 2,
  );
  contact.material.opacity = 0.29;
  const cast = new T.InstancedMesh(new T.BoxGeometry(0.34, 3.5, 0.34), castConcrete(), pillars.length);
  pillars.forEach(([x, z], i) => cast.setMatrixAt(i, new T.Matrix4().makeTranslation(x, 1.75, z)));
  cast.castShadow = cast.receiveShadow = true;
  root.add(cast);
  return {
    root,
    /** Walls on the camera's side of the view from above. */
    edge: edge.group,
    /** Ceiling, ducts and lamps. */
    roof: high.group,
    /** The street, and the floors over the house. */
    street: outer.group,
    upper: upper.group,
    door: swing.group,
    /** The glass between the aisle and the member's room. */
    near: main.group,
    contact,
    lamps,
    sky,
  };
}
