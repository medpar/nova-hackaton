import * as T from "three";
import { Batch, canvas, PI, random } from "./geometry";

// Small pieces and drawn surfaces shared by the house and the street.
const steel = "#1f2327";

/** A point (dx, dz) of a piece's own frame, in the world. */
function at(x: number, z: number, yaw: number, dx: number, dz: number): [number, number] {
  return [x + dx * Math.cos(yaw) + dz * Math.sin(yaw), z + dz * Math.cos(yaw) - dx * Math.sin(yaw)];
}

/** A hanging lamp: a metal shade on a cord with a warm disc inside. Its rim is at height y. */
export function pendant(b: Batch, x: number, y: number, z: number, d = 0.46, color = steel, ceiling = 3.5) {
  b.add("post", "#15171a", x, (y + d * 0.42 + ceiling) / 2, z, 0.012, ceiling - y - d * 0.42, 0.012);
  b.add("dome:satin", color, x, y, z, d, d * 0.95, d);
  b.add("post", color, x, y + d * 0.47, z, d * 0.2, d * 0.14, d * 0.2);
  b.add("glow", "#ffe2a8", x, y + 0.012, z, d * 0.66, 0.012, d * 0.66, PI / 4);
  b.add("post", color, x, y + 0.002, z, d * 0.98, 0.006, d * 0.98);
}

const GREENS = ["#2f6b47", "#3f8054", "#567f3d", "#2a5a3f", "#6c9a4f"];
/** A potted plant with broad leaves, about s metres wide. */
export function plant(b: Batch, x: number, z: number, s = 1, seed = 7, y = 0, pot = "#ece7dc") {
  const rng = random(seed * 977 + 13);
  if (y === 0) b.shade(x, z, 1.1 * s, 1.1 * s);
  b.add("cone", pot, x, y + 0.19 * s, z, 0.4 * s, 0.38 * s, 0.4 * s, 0, PI);
  b.add("post", "#3d3128", x, y + 0.372 * s, z, 0.36 * s, 0.012, 0.36 * s);
  b.add("post", "#5c6b3a", x, y + 0.62 * s, z, 0.03 * s, 0.5 * s, 0.03 * s);
  const leaves = 13;
  for (let i = 0; i < leaves; i++) {
    const a = i * 2.399 + rng() * 0.5,
      up = 0.25 + (i / leaves) * 0.95 + rng() * 0.15,
      len = (0.34 + rng() * 0.16) * s,
      reach = len * 0.52;
    const base = y + (0.5 + (i / leaves) * 0.42) * s;
    b.add(
      "sphere:satin",
      GREENS[Math.floor(rng() * GREENS.length)],
      x + Math.sin(a) * Math.cos(up) * reach,
      base + Math.sin(up) * reach,
      z + Math.cos(a) * Math.cos(up) * reach,
      len * 0.5,
      0.02 * s,
      len,
      a,
      -up,
    );
  }
}

// ---- the street ----
/** A street tree: a trunk and a few round crowns. */
export function tree(b: Batch, x: number, z: number, s = 1, seed = 1) {
  const rng = random(seed * 53 + 5);
  b.shade(x, z, 3.2 * s, 3.2 * s);
  b.add("soft", "#4b4f52", x, 0.012, z, 1.2, 0.02, 1.2);
  b.add("post", "#3b2f27", x, 0.02, z, 0.9, 0.02, 0.9);
  b.add("post", "#7a5a43", x, 1.25 * s, z, 0.2 * s, 2.5 * s, 0.2 * s);
  const greens = ["#4f8a4b", "#5f9a52", "#437a47", "#74a85a"];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + rng(),
      r = i ? 0.75 * s : 0;
    const d = (1.5 + rng() * 0.5) * s;
    b.add("sphere", greens[i % 4], x + Math.sin(a) * r, (3.0 + (i ? rng() * 0.5 : 0.75)) * s, z + Math.cos(a) * r, d, d * 0.9, d);
  }
}
/** A street lamp with its arm over the pavement (local +Z). */
export function lampPost(b: Batch, x: number, z: number, yaw = 0) {
  b.add("post", steel, x, 0.06, z, 0.3, 0.12, 0.3);
  b.add("post", steel, x, 2.1, z, 0.09, 4.2, 0.09);
  const [ax, az] = at(x, z, yaw, 0, 0.45);
  b.add("soft", steel, ax, 4.17, az, 0.07, 0.07, 1.0, yaw);
  const [hx, hz] = at(x, z, yaw, 0, 0.9);
  b.add("round", steel, hx, 4.12, hz, 0.26, 0.1, 0.5, yaw);
  b.add("glow", "#fff1cf", hx, 4.066, hz, 0.18, 0.01, 0.36, yaw);
}
// ---- surfaces with a drawn texture ----
function mottle(c: CanvasRenderingContext2D, size: number, rng: () => number, spots: number, dark: string, light: string) {
  for (let i = 0; i < spots; i++) {
    const x = rng() * size,
      y = rng() * size,
      r = size * (0.02 + rng() * 0.07);
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rng() > 0.5 ? dark : light);
    g.addColorStop(1, "#00000000");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
}
/** Polished concrete: soft clouds of tone, fine grain, a sheen that varies with the clouds. One tile is 6 m. */
export function concrete(tone = "#8f8b85") {
  const size = 1024;
  const paint = (rough: boolean) =>
    canvas(
      size,
      size,
      (c) => {
        const rng = random(12);
        c.fillStyle = rough ? "#8a8a8a" : tone;
        c.fillRect(0, 0, size, size);
        mottle(c, size, rng, 260, rough ? "#00000024" : "#4b44360c", rough ? "#ffffff2a" : "#ffffff10");
        for (let i = 0; i < 26000; i++) {
          c.fillStyle = rng() > 0.5 ? "#ffffff10" : "#3f382b10";
          const w = rng() * 2.2;
          c.fillRect(rng() * size, rng() * size, w, w);
        }
      },
      !rough,
    );
  const map = paint(false),
    roughnessMap = paint(true);
  for (const m of [map, roughnessMap]) m.wrapS = m.wrapT = T.RepeatWrapping;
  return new T.MeshStandardMaterial({ map, roughnessMap, roughness: 0.7, metalness: 0 });
}
/** Raw concrete cast against planks, for the pillars: plank marks, streaks and pores. One tile is a face of a pillar. */
export function castConcrete() {
  const w = 128,
    h = 1024;
  const map = canvas(w, h, (c) => {
    const rng = random(31);
    c.fillStyle = "#a59e93";
    c.fillRect(0, 0, w, h);
    // faint marks of the planks, then broad patches of lighter and darker cement
    for (let y = 0; y < h; ) {
      const plank = 54 + rng() * 26;
      c.fillStyle = rng() > 0.5 ? `rgba(255,255,255,${0.008 + rng() * 0.02})` : `rgba(44,38,28,${0.01 + rng() * 0.025})`;
      c.fillRect(0, y, w, plank);
      c.fillStyle = "rgba(52,45,34,0.1)";
      c.fillRect(0, y + plank - 1, w, 1);
      y += plank;
    }
    for (let i = 0; i < 34; i++) {
      const x = rng() * w,
        y = rng() * h,
        r = 30 + rng() * 90,
        g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rng() > 0.5 ? "rgba(60,52,40,0.13)" : "rgba(255,255,255,0.1)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (let i = 0; i < 26; i++) {
      // a stain running down from a joint
      const x = rng() * w,
        y = rng() * h,
        g = c.createLinearGradient(0, y, 0, y + 60 + rng() * 120);
      g.addColorStop(0, rng() > 0.4 ? "rgba(58,50,38,0.1)" : "rgba(255,255,255,0.08)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.fillRect(x, y, 5 + rng() * 22, 190);
    }
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = rng() > 0.6 ? "rgba(255,255,255,0.1)" : "rgba(46,40,30,0.16)";
      const d = rng() * 2.2;
      c.fillRect(rng() * w, rng() * h, d, d);
    }
  });
  return new T.MeshStandardMaterial({ map, roughness: 0.94, metalness: 0 });
}
/** Old red brick with pale mortar. One tile is 2.4 m wide and 1.2 m high. */
export function brick() {
  const W = 1024,
    H = 512,
    rows = 12,
    cols = 8;
  const tones = ["#a85237", "#b7603f", "#964630", "#c06c47", "#a65a41", "#b9785a", "#8d3f2c", "#c2805f"];
  const paint = (bump: boolean) =>
    canvas(
      W,
      H,
      (c) => {
        const rng = random(38);
        c.fillStyle = bump ? "#3a3a3a" : "#c9b6a0";
        c.fillRect(0, 0, W, H);
        const bw = W / cols,
          bh = H / rows;
        for (let i = 0; i < rows; i++)
          for (let j = -1; j < cols; j++) {
            const tone = tones[Math.floor(rng() * tones.length)];
            const v = 190 + Math.floor(rng() * 60);
            c.fillStyle = bump ? `rgb(${v},${v},${v})` : tone;
            const x = j * bw + (i % 2) * (bw / 2) + 3,
              y = i * bh + 3;
            c.beginPath();
            c.roundRect(x, y, bw - 7, bh - 7, 5);
            c.fill();
            if (!bump) {
              c.fillStyle = rng() > 0.5 ? "#ffffff12" : "#00000016";
              c.fillRect(x + rng() * bw * 0.5, y + 2, bw * 0.4, bh - 10);
            }
          }
        if (!bump) mottle(c, W, rng, 40, "#3a1d1220", "#ffe9d51c");
      },
      !bump,
    );
  const map = paint(false),
    bumpMap = paint(true);
  for (const m of [map, bumpMap]) m.wrapS = m.wrapT = T.RepeatWrapping;
  return new T.MeshStandardMaterial({ map, bumpMap, bumpScale: 2.2, roughness: 0.93 });
}
/**
 * A flat surface whose texture is laid out in world metres, so neighbouring pieces line up.
 * It faces +Z before yaw (a wall), or up when flat is set (a floor: w along X, h along Z).
 */
export function surface(material: T.Material, x: number, y: number, z: number, w: number, h: number, tile: [number, number], yaw = 0, flat = false) {
  const g = new T.PlaneGeometry(w, h),
    uv = g.getAttribute("uv");
  const along = flat ? x : yaw ? z : x,
    up = flat ? -z : y;
  for (let i = 0; i < 4; i++) uv.setXY(i, (along + (uv.getX(i) - 0.5) * w) / tile[0], (up + (uv.getY(i) - 0.5) * h) / tile[1]);
  const m = new T.Mesh(g, material);
  m.position.set(x, y, z);
  m.rotation.set(flat ? -PI / 2 : 0, yaw, 0, "YXZ");
  m.receiveShadow = true;
  m.castShadow = !flat;
  return m;
}
/** Pavement slabs laid in rows. One tile is 2.4 m. */
export function paving() {
  const size = 1024;
  const paint = (bump: boolean) =>
    canvas(
      size,
      size,
      (c) => {
        const rng = random(91);
        c.fillStyle = bump ? "#2c2c2c" : "#8f8a82";
        c.fillRect(0, 0, size, size);
        const rows = 6,
          cols = 4,
          bw = size / cols,
          bh = size / rows;
        for (let i = 0; i < rows; i++)
          for (let j = -1; j < cols; j++) {
            const v = 205 + Math.floor(rng() * 40);
            const t = 196 + Math.floor(rng() * 22);
            c.fillStyle = bump ? `rgb(${v},${v},${v})` : `rgb(${t},${t - 5},${t - 13})`;
            c.fillRect(j * bw + (i % 2) * (bw / 2) + 3, i * bh + 3, bw - 6, bh - 6);
          }
        if (!bump) {
          mottle(c, size, rng, 70, "#3a342a16", "#ffffff14");
          for (let i = 0; i < 9000; i++) {
            c.fillStyle = rng() > 0.5 ? "#ffffff12" : "#2f2a2212";
            c.fillRect(rng() * size, rng() * size, 2, 2);
          }
        }
      },
      !bump,
    );
  const map = paint(false),
    bumpMap = paint(true);
  for (const m of [map, bumpMap]) m.wrapS = m.wrapT = T.RepeatWrapping;
  return new T.MeshStandardMaterial({ map, bumpMap, bumpScale: 1.2, roughness: 0.94 });
}
/** Asphalt: dark, grainy, a little patched. One tile is 6 m. */
export function asphalt() {
  const size = 1024;
  const map = canvas(size, size, (c) => {
    const rng = random(57);
    c.fillStyle = "#4a4c50";
    c.fillRect(0, 0, size, size);
    mottle(c, size, rng, 90, "#1c1d2030", "#8a8c9018");
    for (let i = 0; i < 52000; i++) {
      c.fillStyle = rng() > 0.55 ? "#ffffff14" : "#00000022";
      const w = 1 + rng() * 1.6;
      c.fillRect(rng() * size, rng() * size, w, w);
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return new T.MeshStandardMaterial({ map, roughness: 0.96 });
}
