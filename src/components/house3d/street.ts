import * as T from "three";
import { Batch, canvas, decal, PI, random } from "./geometry";
import type { Copy } from "./plan";
import { asphalt, brick, lampPost, paving, surface, tree } from "./props";

// Calle de Olite as the street view shows it: Nova is the white ground floor of a brick block of flats,
// with a balcony over the door, cars parked along the kerb and a walled garden to its left.
const render = "#f1eee6",
  iron = "#2c4a40",
  frame = "#f3f0e8",
  dark = "#34434d";
type Add = Parameters<Batch["add"]>;

/** A parked car, nose along local +Z. */
function car(b: Batch, x: number, z: number, yaw: number, color: string, van = false) {
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw);
  const part = (shape: Add[0], c: string, dx: number, y: number, dz: number, w: number, h: number, d: number, roll = 0) =>
    b.add(shape, c, x + dx * cos + dz * sin, y, z + dz * cos - dx * sin, w, h, d, yaw, 0, roll);
  const side = Math.abs(sin) > 0.7;
  b.shade(x, z, side ? 5.4 : 2.9, side ? 2.9 : 5.4, -0.11);
  const top = van ? 0.82 : 0.52,
    long = van ? 3.0 : 2.25,
    back = van ? -0.4 : -0.18;
  part("round:gloss", color, 0, 0.42, 0, 1.76, 0.6, 4.15);
  part("round:gloss", color, 0, 0.72 + top / 2, back, 1.62, top, long);
  part("box:gloss", "#16212a", 0, 0.74 + top * 0.56, back, 1.64, top * 0.56, long - 0.52);
  part("box:gloss", "#16212a", 0, 0.74 + top * 0.56, back, 1.42, top * 0.6, long + 0.02);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      part("post", "#141618", s * 0.79, 0.19, t * 1.3, 0.62, 0.22, 0.62, PI / 2);
      part("post:metal", "#b9bec3", s * 0.905, 0.19, t * 1.3, 0.34, 0.02, 0.34, PI / 2);
    }
    part("box:gloss", "#f4f1e4", s * 0.6, 0.5, 2.07, 0.36, 0.13, 0.03);
    part("box:gloss", "#b3261e", s * 0.62, 0.55, -2.07, 0.3, 0.12, 0.03);
    part("soft:gloss", color, s * 0.94, 0.78, 0.62, 0.16, 0.1, 0.09);
  }
  for (const t of [-1, 1]) {
    part("soft", "#24272b", 0, 0.2, t * 2.05, 1.62, 0.17, 0.09);
    part("box", "#f2f2ee", 0, 0.3, t * 2.1, 0.46, 0.1, 0.012);
  }
}

type Flats = { floors: number; base?: number; tone: string; bricks?: T.Material; balconies?: boolean; shops?: boolean; seed?: number };
/** A block of flats. Its front is the plane z = at, looking along `facing`; it goes `depth` back from there. */
function flats(layer: Batch, group: T.Object3D, x0: number, x1: number, at: number, depth: number, facing: 1 | -1, { floors, base = 0, tone, bricks, balconies = true, shops = false, seed = 1 }: Flats) {
  const rng = random(seed * 97 + 3),
    w = x1 - x0,
    mx = (x0 + x1) / 2,
    storey = 3.0,
    h = floors * storey + (base ? 0 : 0.4),
    f = facing;
  layer.box(tone, mx, base + h / 2, at - (f * depth) / 2, w, h, depth);
  if (bricks) group.add(surface(bricks, mx, base + h / 2, at + f * 0.012, w, h, [2.4, 1.2], f > 0 ? 0 : PI));
  // the roof's edge
  layer.box("#d8d2c6", mx, base + h + 0.14, at - (f * depth) / 2, w + 0.3, 0.28, depth + 0.3);
  layer.box("#8d8983", mx, base + h + 0.3, at - (f * depth) / 2, w - 0.5, 0.06, depth - 0.5);
  // on the roof: the head of the stairs, chimneys and air conditioners
  const top = base + h + 0.33,
    mid = at - (f * depth) / 2,
    lot = random(seed * 31 + 7);
  layer.box("#cfc9bd", mx + (lot() - 0.5) * w * 0.3, top + 1.1, mid, 2.6, 2.2, Math.min(3.2, depth - 2));
  for (let i = 0, m = Math.max(2, Math.round(w / 6)); i < m; i++) {
    const x = x0 + (w * (i + 0.25 + lot() * 0.5)) / m,
      z = mid + (lot() - 0.5) * (depth - 3);
    if (i % 2) {
      layer.box("#b4543f", x, top + 0.5, z, 0.72, 1.0, 0.52);
      layer.box("#3a3d40", x, top + 1.04, z, 0.86, 0.08, 0.66);
    } else {
      layer.add("soft", "#e7e6e1", x, top + 0.34, z, 0.95, 0.64, 0.44);
      layer.add("soft", "#54595c", x, top + 0.34, z + f * 0.225, 0.5, 0.5, 0.012);
    }
  }
  if (!base) layer.box(shops ? "#d9d4c8" : tone, mx, 1.6, at + f * 0.04, w, 3.2, 0.08);
  const n = Math.max(1, Math.round(w / 2.9));
  for (let k = 0; k < floors; k++)
    for (let i = 0; i < n; i++) {
      const x = x0 + (w * (i + 0.5)) / n,
        y = base + k * storey + (base ? 1.5 : 1.75);
      if (!base && k === 0) {
        // the ground floor: a door, a shutter or a barred window
        const kind = (i + seed) % 3;
        if (kind === 0) {
          layer.add("soft", "#4a3a30", x, 1.12, at + f * 0.09, 1.15, 2.24, 0.06);
          layer.add("soft", frame, x, 2.42, at + f * 0.09, 1.25, 0.3, 0.05);
        } else if (kind === 1 && shops) {
          layer.add("soft", "#8c9093", x, 1.3, at + f * 0.09, 2.1, 2.5, 0.05);
          for (let r = 0; r < 9; r++) layer.box("#7a7e81", x, 0.25 + r * 0.26, at + f * 0.12, 2.06, 0.02, 0.012);
        } else {
          layer.add("soft", frame, x, 1.75, at + f * 0.085, 1.3, 1.3, 0.05);
          layer.add("box:gloss", dark, x, 1.75, at + f * 0.1, 1.12, 1.12, 0.03);
          for (let r = -2; r <= 2; r++) layer.box("#23282b", x + r * 0.22, 1.75, at + f * 0.13, 0.025, 1.14, 0.025);
        }
        continue;
      }
      const door = balconies && (i + k + seed) % 3 === 0;
      const tall = door ? 2.1 : 1.45,
        cy = door ? y - 0.3 : y;
      layer.add("soft", frame, x, cy, at + f * 0.045, 1.3, tall + 0.16, 0.06);
      layer.add("box:gloss", dark, x, cy, at + f * 0.062, 1.14, tall, 0.04);
      layer.box(frame, x, cy, at + f * 0.086, 0.045, tall, 0.012);
      // a blind, down a different amount at every window
      const drop = 0.2 + rng() * 0.7;
      layer.add("soft", ["#e6dfcd", "#d9d2bf", "#5f7f6e", "#e6dfcd"][Math.floor(rng() * 4)], x, cy + tall / 2 - (tall * drop) / 2, at + f * 0.09, 1.14, tall * drop, 0.02);
      if (door) {
        layer.box("#eceae4", x, cy - tall / 2 - 0.09, at + f * 0.5, 2.0, 0.16, 0.92);
        layer.box(iron, x, cy - tall / 2 + 0.98, at + f * 0.93, 2.0, 0.045, 0.045);
        for (const e of [-1, 1]) layer.box(iron, x + e * 0.98, cy - tall / 2 + 0.98, at + f * 0.52, 0.045, 0.045, 0.86);
        for (let r = 0; r <= 12; r++) layer.box(iron, x - 0.98 + r * 0.1633, cy - tall / 2 + 0.49, at + f * 0.93, 0.022, 0.98, 0.022);
        for (const e of [-1, 1]) for (let r = 1; r < 5; r++) layer.box(iron, x + e * 0.98, cy - tall / 2 + 0.49, at + f * (0.93 - r * 0.172), 0.022, 0.98, 0.022);
      } else layer.add("soft", "#dcd7cc", x, cy - tall / 2 - 0.1, at + f * 0.1, 1.42, 0.07, 0.16);
    }
}

/** The street's own signs: the blue plate with its name, and the no-parking plate by the door. */
function plates(root: T.Group, outer: Batch) {
  const name = canvas(256, 192, (c) => {
    c.fillStyle = "#1b3f8c";
    c.fillRect(0, 0, 256, 192);
    c.strokeStyle = "#e9edf5";
    c.lineWidth = 6;
    c.strokeRect(9, 9, 238, 174);
    c.fillStyle = "#f3f5fa";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold 44px Georgia";
    c.fillText("CALLE", 128, 52);
    c.font = "bold 24px Georgia";
    c.fillText("DE", 128, 96);
    c.font = "bold 52px Georgia";
    c.fillText("OLITE", 128, 142);
  });
  outer.add("soft", "#16306b", -1.42, 2.72, 0.1, 0.5, 0.38, 0.025);
  decal(root, name, -1.42, 2.72, 0.116, 0.47, 0.35);
  const vado = canvas(192, 288, (c) => {
    c.fillStyle = "#f4f4f1";
    c.fillRect(0, 0, 192, 288);
    c.strokeStyle = "#1f2a33";
    c.lineWidth = 5;
    c.strokeRect(6, 6, 180, 276);
    c.beginPath();
    c.arc(96, 128, 62, 0, 2 * PI);
    c.fillStyle = "#1f4fa3";
    c.fill();
    c.lineWidth = 15;
    c.strokeStyle = "#cf2a27";
    c.stroke();
    c.beginPath();
    c.moveTo(52, 84);
    c.lineTo(140, 172);
    c.stroke();
    c.fillStyle = "#1f2a33";
    c.font = "bold 20px Arial";
    c.textAlign = "center";
    c.fillText("VADO PERMANENTE", 96, 236, 164);
    c.font = "17px Arial";
    c.fillText("Nº 2", 96, 262);
  });
  outer.add("soft", "#dadad6", -1.42, 1.78, 0.1, 0.3, 0.45, 0.02);
  decal(root, vado, -1.42, 1.78, 0.113, 0.28, 0.42);
  // the alarm company's yellow stickers
  for (const x of [-7.0, 1.16]) {
    outer.add("soft", "#e8b923", x, 1.72, 0.1, 0.15, 0.17, 0.015);
    outer.box("#1d1d1b", x, 1.775, 0.11, 0.13, 0.05, 0.004);
  }
}

/** Everything outside the house: ground, cars, neighbours, the flats above. Returns the sky. */
export function street(root: T.Group, outer: Batch, upper: Batch, sign: Copy["house3d"]["signs"]) {
  void sign;
  const bricks = brick(),
    stone = paving(),
    tar = asphalt();
  // Madrid's pavement is grey slab, darker than the white wall behind it; the brick of these blocks is a dark red-brown
  stone.color.set("#a9a59e");
  bricks.color.set("#b98a7c");
  const add = (m: T.Object3D) => outer.group.add(m);
  // ---- sky ----
  const sky = new T.Mesh(
    new T.SphereGeometry(190, 32, 16),
    new T.MeshBasicMaterial({
      map: canvas(8, 256, (c) => {
        const g = c.createLinearGradient(0, 0, 0, 256);
        g.addColorStop(0, "#7fb6e8");
        g.addColorStop(0.4, "#c6e0f4");
        g.addColorStop(0.5, "#eef0ec");
        g.addColorStop(1, "#e7e2d8");
        c.fillStyle = g;
        c.fillRect(0, 0, 8, 256);
      }),
      side: T.BackSide,
      toneMapped: false,
      depthWrite: false,
      fog: false,
      transparent: true,
    }),
  );
  sky.renderOrder = -10;
  root.add(sky);

  // ---- ground: pavement, kerb, the road with its parking lane, the far pavement ----
  const KERB = 3.3,
    LANE = 5.55,
    FAR = 10.3,
    ROAD = -0.12;
  add(surface(stone, 0, 0, (0.085 + KERB) / 2, 96, KERB - 0.085, [2.4, 2.4], 0, true));
  add(surface(tar, 0, ROAD, (KERB + FAR) / 2, 96, FAR - KERB, [6, 6], 0, true));
  add(surface(stone, 0, 0, FAR + 1.2, 96, 2.4, [2.4, 2.4], 0, true));
  outer.box("#9d9a94", 0, -0.2, 6, 110, 0.1, 40);
  for (const z of [KERB + 0.07, FAR - 0.07]) outer.box("#b9b5ac", 0, ROAD / 2, z, 96, -ROAD + 0.005, 0.14);
  // Madrid's green resident parking: dashes along the lane, none across the door, which is a way in for cars
  for (let i = -24; i <= 24; i++) {
    const x = i * 1.9;
    if (x > -2.9 && x < 8.4) continue;
    outer.box("#57c46a", x, ROAD + 0.006, LANE, 0.95, 0.01, 0.16);
  }
  outer.box("#e9e7e1", 0, ROAD + 0.006, FAR - 0.5, 96, 0.01, 0.12);
  const fleet: [number, string, boolean][] = [
    [-5.4, "#6f8fb4", true],
    [-10.4, "#1c2b4f", false],
    [-15.2, "#2f5aa5", false],
    [-20.0, "#e7e6e1", false],
    [-25.0, "#8f2f2a", false],
    [11.2, "#3b3f45", false],
    [16.1, "#c9ccd0", false],
    [21.4, "#2f5aa5", true],
  ];
  for (const [x, color, van] of fleet) car(outer, x, KERB + 1.12, x < 0 ? PI / 2 : -PI / 2, color, van);
  lampPost(outer, -7.6, FAR + 0.5, PI);
  lampPost(outer, 14.5, FAR + 0.5, PI);
  tree(outer, 3.5, FAR + 1.1, 0.8, 4);
  tree(outer, -18.5, FAR + 1.1, 0.85, 5);
  // the bins at the corner
  for (const [x, c] of [
    [26.4, "#2f5fa8"],
    [27.7, "#e4b62b"],
  ] as const) {
    outer.add("soft", c, x, 0.62, 2.55, 1.15, 1.1, 0.8);
    outer.add("soft", "#2b2e31", x, 1.2, 2.55, 1.19, 0.09, 0.84);
    outer.shade(x, 2.55, 1.9, 1.5);
  }

  // ---- the front of the house: what hangs on the white wall ----
  plates(root, outer);
  // a conduit and a cable along the top of the ground floor, under the balcony
  outer.add("post", "#9c3b2e", -3.3, 3.53, 0.11, 0.035, 15.4, 0.035, 0, 0, PI / 2);
  outer.add("post", "#9c3b2e", -10.9, 2.6, 0.11, 0.035, 1.86, 0.035);
  outer.add("post", "#1b1d1f", 4, 3.585, 0.12, 0.016, 30, 0.016, 0, 0, PI / 2);
  // the air conditioning on its brackets
  outer.add("soft", "#e3e3df", 3.92, 2.62, 0.3, 0.82, 0.56, 0.3);
  outer.add("post", "#2b2e31", 3.8, 2.62, 0.455, 0.42, 0.012, 0.42, 0, PI / 2);
  for (const s of [-1, 1]) outer.box("#8d9093", 3.92 + s * 0.33, 2.31, 0.25, 0.03, 0.03, 0.34);
  // the balcony over the door, and a smaller one over the corner
  for (const [x0, x1] of [
    [-1.9, 12.2],
    [-11.4, -7.3],
  ]) {
    const mx = (x0 + x1) / 2,
      w = x1 - x0;
    outer.box("#eceae4", mx, 3.74, 0.62, w, 0.22, 1.1);
    outer.box(iron, mx, 4.86, 1.14, w, 0.05, 0.05);
    outer.box(iron, mx, 3.93, 1.14, w, 0.04, 0.04);
    for (const e of [x0 + 0.02, x1 - 0.02]) {
      outer.box(iron, e, 4.86, 0.63, 0.05, 0.05, 1.06);
      for (let r = 0; r < 7; r++) outer.box(iron, e, 4.38, 0.14 + r * 0.167, 0.022, 0.95, 0.022);
    }
    for (let r = 0; r <= Math.round(w / 0.13); r++) outer.box(iron, x0 + (w * r) / Math.round(w / 0.13), 4.38, 1.14, 0.022, 0.95, 0.022);
    outer.add("box", "#3f5a4f", mx, 4.3, 1.11, w - 0.1, 0.7, 0.008);
  }

  // ---- the same block to the right of Nova: more white wall, a barred window, a meter cupboard, the flats' door ----
  outer.box(render, 17.3, 1.75, -3.1, 25.7, 3.5, 6.4);
  outer.add("soft", frame, 6.1, 1.95, 0.1, 1.2, 1.3, 0.05);
  outer.add("box:gloss", dark, 6.1, 1.95, 0.115, 1.02, 1.12, 0.03);
  for (let r = -2; r <= 2; r++) outer.box("#23282b", 6.1 + r * 0.2, 1.95, 0.15, 0.025, 1.14, 0.025);
  for (const y of [1.6, 2.3]) outer.box("#23282b", 6.1, y, 0.15, 1.04, 0.025, 0.025);
  outer.add("soft", "#8f9291", 5.15, 0.72, 0.1, 0.62, 0.8, 0.04);
  // the door of the flats: wood, with a light over it
  outer.box("#2b2420", 9.6, 1.3, 0.1, 1.62, 2.6, 0.05);
  for (const s of [-1, 1]) {
    outer.add("soft:satin", "#5a4234", 9.6 + s * 0.38, 1.06, 0.115, 0.7, 2.06, 0.05);
    outer.add("soft:satin", "#6b5140", 9.6 + s * 0.38, 1.5, 0.13, 0.46, 0.8, 0.03);
    outer.add("soft:satin", "#6b5140", 9.6 + s * 0.38, 0.55, 0.13, 0.46, 0.7, 0.03);
  }
  outer.add("box:gloss", dark, 9.6, 2.33, 0.115, 1.46, 0.4, 0.03);
  outer.add("sphere:metal", "#c9a45a", 9.55, 1.1, 0.15, 0.05, 0.05, 0.05);
  for (const x of [13.2, 16.4, 21, 25.5]) {
    outer.add("soft", frame, x, 1.9, 0.1, 1.3, 1.4, 0.05);
    outer.add("box:gloss", dark, x, 1.9, 0.115, 1.12, 1.22, 0.03);
    outer.add("soft", "#d9d2bf", x, 2.2, 0.135, 1.12, 0.6, 0.02);
  }
  // ---- the flats over all of it ----
  flats(upper, upper.group, -11.4, 30.1, 0.1, 6.5, 1, { floors: 4, base: 3.68, tone: "#a75a40", bricks, seed: 2 });

  // ---- to the left: a gate, the garden wall with its trees, the salmon house ----
  outer.box(render, -11.35, 1.2, 0.02, 0.5, 2.4, 0.3);
  outer.add("soft", "#2b2e31", -12.3, 1.05, 0.02, 1.4, 2.1, 0.06);
  for (let r = 0; r < 7; r++) outer.box("#3a3e42", -12.9 + r * 0.2, 1.05, 0.06, 0.02, 2.0, 0.02);
  outer.box("#55585a", -15.55, 1.05, 0.02, 5.1, 2.1, 0.28);
  outer.box("#c9c5bc", -15.55, 2.14, 0.02, 5.2, 0.08, 0.36);
  outer.box("#77736b", -11.6, -0.03, -24, 13.2, 0.04, 48);
  outer.box("#8d8a84", -18.2, 1.3, -24, 0.25, 2.6, 48);
  const rng = random(7);
  for (let i = 0; i < 5; i++) outer.add("sphere", ["#4f8a4b", "#5f9a52", "#437a47"][i % 3], -13.3 - i * 1.05, 2.5 + rng() * 0.5, -0.5 - rng() * 0.5, 1.7, 1.5, 1.4);
  for (const [x, z, s] of [
    [-14.2, -3.4, 1.15],
    [-16.2, -7.5, 1.0],
    [-13.0, -9.5, 0.9],
  ])
    tree(outer, x, z, s, Math.round(-z * 3));
  for (let i = 0; i < 9; i++) tree(outer, -7.6 - (i % 3) * 0.9 - (i % 2) * 1.6, -9.4 - i * 4.1, 0.78 + (i % 3) * 0.09, 20 + i);
  for (let i = 0; i < 14; i++) outer.add("sphere", ["#4f8a4b", "#5f9a52", "#437a47"][i % 3], -17.5, 0.55, -2 - i * 3.2, 0.9, 1.1, 2.6);
  flats(outer, outer.group, -36, -18.5, -0.2, 15, 1, { floors: 3, tone: "#dc9c7a", seed: 4 });
  outer.box("#b65f42", -27.25, 9.75, -7.7, 18.3, 0.3, 15.8);

  // ---- across the street ----
  flats(outer, outer.group, -46, -13.4, FAR + 2.4, 11, -1, { floors: 4, tone: "#a9573d", bricks, shops: true, seed: 3 });
  flats(outer, outer.group, -13, 9.4, FAR + 2.4, 11, -1, { floors: 4, tone: "#e9dfcd", shops: true, seed: 5 });
  flats(outer, outer.group, 9.8, 46, FAR + 2.4, 11, -1, { floors: 5, tone: "#b5674a", bricks, shops: true, seed: 6 });
  return sky;
}
