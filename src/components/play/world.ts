import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { CLAUDE_PATH } from "../claude-mark";
import { building } from "../house3d/building";
import { strideFor, type Drive } from "../house3d/figures";
import { Batch, dispose, PI } from "../house3d/geometry";
import { MILAN, type Copy, type Plan, type Spot } from "../house3d/plan";
import { playDoor, playSit, playStep } from "../sfx";
import { castFor, type Npc } from "./cast";
import { BOUNDS, cell, hits, picture, sight, survey, type Grid } from "./collide";
import type { Input } from "./input";
import { engine, playBell, playBite, playBonk, playCoin, playDoorCar, playHorn, playJump, playSlurp, playSwish, playThrow, startMusic } from "./sounds";

// Nova House as a place to walk around in: the same building and people as the arrival,
// with a player who moves, a camera that follows, and things to use.

export type TargetKind =
  | "npc"
  | "guide"
  | "seat" // the player's own seat in Milan
  | "chair" // any free seat in the house
  | "pc" // the computer in front of the seat the player is on
  | "coffee"
  | "fridge"
  | "selfie"
  | "poster"
  | "pitch"
  | "shelf"
  | "booth"
  | "screen"
  | "bell"
  | "car"
  | "jukebox";
export type Target = { id: string; kind: TargetKind; x: number; z: number; y: number; r: number; npc?: Npc; seat?: Spot; name?: string; pc?: boolean };
export type Zone = "street" | "lounge" | "lobby" | "cowork" | "library" | "dining" | "kitchen" | "milan" | "lisboa" | "booths";

/** What can be carried: made at the espresso bar or taken from the fridge. */
export const DRINKS = ["espresso", "cappuccino", "latte", "iced"] as const;
export const FOODS = ["bocadillo", "tortilla", "apple", "yogurt", "juice", "gazpacho"] as const;
export type Item = (typeof DRINKS)[number] | (typeof FOODS)[number];
const BITES: Record<Item, number> = { espresso: 2, cappuccino: 3, latte: 3, iced: 3, bocadillo: 3, tortilla: 3, apple: 4, yogurt: 3, juice: 3, gazpacho: 2 };
const SIPPED = new Set<Item>(["espresso", "cappuccino", "latte", "iced", "juice", "gazpacho"]);
/** Seconds of quicker walking a drink gives once finished. */
const KICK: Partial<Record<Item, number>> = { espresso: 45, cappuccino: 30, latte: 30, iced: 40 };

export type Snapshot = {
  x: number;
  z: number;
  yaw: number;
  view: number;
  zone: Zone;
  npcs: { x: number; z: number; kind: Npc["kind"]; id: string }[];
  seated: boolean;
  buff: number;
  driving: boolean;
  held: Item | null;
  left: number;
  music: boolean;
};
export type GameEvent =
  | { type: "toss"; scored: boolean }
  | { type: "bonk"; npc: Npc }
  | { type: "entered" }
  | { type: "arrived"; npc: Npc }
  | { type: "use"; target: Target }
  | { type: "ate"; item: Item }
  | { type: "drive"; on: boolean }
  | { type: "music"; on: boolean };
export type Hooks = {
  onPrompt: (t: Target | null) => void;
  onTick: (s: Snapshot) => void;
  onEvent: (e: GameEvent) => void;
};
export type Mode = "play" | "talk" | "ui" | "selfie";
export type Pin = { id: string; tone: "circle" | "guest" };

const clamp = T.MathUtils.clamp;
const turnTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const damp = (k: number, dt: number) => 1 - Math.exp(-k * dt);
const smooth = (t: number) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

const RADIUS = 0.24, // the player's footprint
  WALK = 1.8,
  RUN = 4.8,
  GRAVITY = 13,
  JUMP = 4.6;
const KERB = 3.3,
  FAR_KERB = 10.3,
  ROAD = -0.12;

/** Fixed things to use, in the coordinates of LAYOUT.md (z = -d). */
const PLACES: Omit<Target, "id">[] = [
  { kind: "coffee", x: 17.0, z: -35.6, y: 1.5, r: 1.3, seat: { x: 17.0, z: -35.6, yaw: PI / 2 } },
  { kind: "fridge", x: 13.6, z: -34.45, y: 1.9, r: 1.1, seat: { x: 13.6, z: -34.45, yaw: -PI / 2 } },
  { kind: "selfie", x: 3.55, z: -2.45, y: 2.3, r: 1.05, seat: { x: 3.55, z: -2.45, yaw: -PI / 2 } },
  { kind: "poster", x: 3.0, z: -1.35, y: 2.6, r: 0.85 },
  { kind: "pitch", x: -9.0, z: -5.45, y: 2.4, r: 1.4, seat: { x: -9.0, z: -5.45, yaw: PI } },
  { kind: "shelf", x: -4.0, z: -31.75, y: 2.2, r: 1.25 },
  { kind: "booth", x: -1.6, z: -44.0, y: 2.4, r: 0.85, name: "B1" },
  { kind: "booth", x: -0.39, z: -44.0, y: 2.4, r: 0.85, name: "B2" },
  { kind: "screen", x: 5.7, z: -44.7, y: 2.2, r: 1.2 },
  { kind: "bell", x: 12.5, z: -39.05, y: 1.5, r: 1.1 },
];
/** Paper bins for the toss: in the lobby, by the windows and in the kitchen. */
const BINS: [number, number][] = [
  [3.95, -5.9],
  [-4.4, -29.6],
  [11.6, -35.6],
  [-1.85, -21.6],
];
const BELL = { x: 12.5, y: 1.04, z: -40.3 };
/** Where the jukebox may stand, best first: the first with room around it is used. */
const JUKE_SPOTS: [number, number][] = [
  [-7.3, -5.85],
  [-10.25, -0.75],
  [-7.0, -5.3],
  [-1.3, -30.9],
];

/** The part of the house a point is in, for the HUD. */
export function zoneAt(x: number, z: number): Zone {
  if (z > 0.05) return "street";
  if (z > -6.4) return x < -5 ? "lounge" : "lobby";
  if (z < -40.8) return x > 2.15 ? "milan" : x < -2.15 ? "lisboa" : "booths";
  if (z < -33.6 && x > 1.5) return x > 11.5 ? "kitchen" : "dining";
  if (z < -31.5 && x < 1.5) return "library";
  return "cowork";
}

// ---------------------------------------------------------------- models

const shadowed = <O extends T.Object3D>(o: O) => {
  o.traverse((c) => {
    if ((c as T.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return o;
};

/** Claude's mark, extruded: the guide. */
function claudeLogo() {
  const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${CLAUDE_PATH}"/></svg>`);
  const shapes = data.paths.flatMap((p) => SVGLoader.createShapes(p));
  const geo = new T.ExtrudeGeometry(shapes, { depth: 2.2, bevelEnabled: true, bevelThickness: 0.7, bevelSize: 0.45, bevelSegments: 4, curveSegments: 10 });
  geo.center();
  // SVG runs y down: half a turn about x shows it the right way up, its face towards -z
  geo.rotateX(PI);
  geo.scale(0.018, 0.018, 0.018);
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ color: "#d97757", emissive: "#c4603f", emissiveIntensity: 0.45, roughness: 0.32, metalness: 0.08 });
  const mesh = new T.Mesh(geo, mat);
  mesh.castShadow = true;
  return { mesh, mat };
}

/** A soft round glow, for sprites. */
function glowTexture(inner: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, inner);
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function plateTexture(text: string) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f5f3ee";
  g.fillRect(0, 0, 256, 64);
  g.fillStyle = "#1c4fa0";
  g.fillRect(0, 0, 30, 64);
  g.fillStyle = "#111";
  g.font = "bold 40px ui-sans-serif, system-ui, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 143, 34);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

/** A small open-top car in Nova teal, nose along local +Z. */
function novaCar() {
  const g = new T.Group();
  const paint = new T.MeshStandardMaterial({ color: "#12a99c", roughness: 0.3, metalness: 0.3 });
  const trim = new T.MeshStandardMaterial({ color: "#20292e", roughness: 0.6 });
  const seat = new T.MeshStandardMaterial({ color: "#efe4cc", roughness: 0.75 });
  const chrome = new T.MeshStandardMaterial({ color: "#d3d8dc", roughness: 0.18, metalness: 0.95 });
  const rubber = new T.MeshStandardMaterial({ color: "#151719", roughness: 0.9 });
  const glass = new T.MeshStandardMaterial({ color: "#cfeaf0", roughness: 0.05, transparent: true, opacity: 0.32, depthWrite: false });
  const box = (m: T.Material, w: number, h: number, d: number, x: number, y: number, z: number, rx = 0) => {
    const mesh = new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.3), m);
    mesh.position.set(x, y, z);
    mesh.rotation.x = rx;
    g.add(mesh);
    return mesh;
  };
  box(paint, 1.64, 0.46, 1.18, 0, 0.56, 1.18); // bonnet
  box(paint, 1.64, 0.5, 0.96, 0, 0.58, -1.2); // boot
  for (const s of [-1, 1]) box(paint, 0.14, 0.5, 1.5, s * 0.75, 0.58, -0.02); // doors
  box(trim, 1.42, 0.1, 1.5, 0, 0.37, 0); // floor
  box(trim, 1.72, 0.17, 0.2, 0, 0.38, 1.79);
  box(trim, 1.72, 0.17, 0.2, 0, 0.4, -1.7);
  for (const s of [-1, 1]) {
    box(seat, 0.52, 0.14, 0.5, s * 0.36, 0.5, -0.28);
    box(seat, 0.52, 0.62, 0.14, s * 0.36, 0.8, -0.56, -0.16);
  }
  // the windscreen in a thin frame
  const screen = new T.Mesh(new T.BoxGeometry(1.46, 0.4, 0.012), glass);
  screen.position.set(0, 1.02, 0.62);
  screen.rotation.x = -0.42;
  g.add(screen);
  box(trim, 1.52, 0.04, 0.05, 0, 1.2, 0.54, -0.42);
  for (const s of [-1, 1]) box(trim, 0.04, 0.44, 0.05, s * 0.75, 1.0, 0.63, -0.42);
  // the wheel, in front of the driver on the left
  const wheel = new T.Mesh(new T.TorusGeometry(0.13, 0.022, 10, 28), trim);
  wheel.position.set(0.36, 0.88, 0.3);
  wheel.rotation.x = -0.5;
  g.add(wheel);
  const column = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.32), trim);
  column.position.set(0.36, 0.8, 0.42);
  column.rotation.x = 1.05;
  g.add(column);
  // lights and plates
  const head = new T.MeshStandardMaterial({ color: "#fff9e6", emissive: "#fff2c4", emissiveIntensity: 1.2 });
  const tail = new T.MeshStandardMaterial({ color: "#d22c22", emissive: "#d22c22", emissiveIntensity: 0.9 });
  for (const s of [-1, 1]) {
    const h = new T.Mesh(new T.SphereGeometry(0.085, 16, 10), head);
    h.position.set(s * 0.56, 0.62, 1.77);
    h.scale.z = 0.5;
    g.add(h);
    const t = new T.Mesh(new T.BoxGeometry(0.26, 0.09, 0.03), tail);
    t.position.set(s * 0.58, 0.66, -1.69);
    g.add(t);
  }
  const plate = new T.MeshBasicMaterial({ map: plateTexture("NOVA 2026") });
  for (const [z, ry] of [
    [1.9, 0],
    [-1.81, PI],
  ] as const) {
    const p = new T.Mesh(new T.PlaneGeometry(0.5, 0.12), plate);
    p.position.set(0, 0.4, z);
    p.rotation.y = ry;
    g.add(p);
  }
  // wheels: the front pair steers
  const tyre = new T.CylinderGeometry(0.31, 0.31, 0.24, 24);
  tyre.rotateZ(PI / 2);
  const hub = new T.CylinderGeometry(0.15, 0.15, 0.25, 16);
  hub.rotateZ(PI / 2);
  const wheels: T.Group[] = [],
    pivots: T.Group[] = [];
  for (const z of [1.18, -1.2])
    for (const s of [-1, 1]) {
      const pivot = new T.Group();
      pivot.position.set(s * 0.8, 0.31, z);
      const spin = new T.Group();
      spin.add(new T.Mesh(tyre, rubber), new T.Mesh(hub, chrome));
      pivot.add(spin);
      g.add(pivot);
      wheels.push(spin);
      if (z > 0) pivots.push(pivot);
    }
  return { group: shadowed(g), wheels, pivots, wheel };
}

/** A jukebox with a neon arch, front along local +Z. */
function jukebox() {
  const g = new T.Group();
  const wood = new T.MeshStandardMaterial({ color: "#7d2f2a", roughness: 0.45, metalness: 0.1 });
  const body = new T.Mesh(new RoundedBoxGeometry(0.8, 1.2, 0.52, 4, 0.1), wood);
  body.position.y = 0.6;
  const dome = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 0.52, 32), wood);
  dome.rotation.x = PI / 2;
  dome.position.y = 1.2;
  const neon = new T.MeshBasicMaterial({ color: "#ff5fa8", toneMapped: false });
  const arch = new T.Mesh(new T.TorusGeometry(0.33, 0.028, 10, 40, PI), neon);
  arch.position.set(0, 1.2, 0.265);
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const x = c.getContext("2d")!;
  const stripes = ["#ff5fa8", "#ffb84f", "#ffe76a", "#62e3a8", "#4fc7ff", "#9a7bff"];
  stripes.forEach((s, i) => {
    x.fillStyle = s;
    x.fillRect(0, (i * 128) / stripes.length, 128, 128 / stripes.length);
  });
  const panelTex = new T.CanvasTexture(c);
  panelTex.colorSpace = T.SRGBColorSpace;
  const panelMat = new T.MeshBasicMaterial({ map: panelTex, toneMapped: false });
  const panel = new T.Mesh(new T.PlaneGeometry(0.56, 0.42), panelMat);
  panel.position.set(0, 0.86, 0.262);
  const grille = new T.Mesh(new T.CircleGeometry(0.19, 28), new T.MeshStandardMaterial({ color: "#2a1d18", roughness: 0.9 }));
  grille.position.set(0, 0.36, 0.262);
  g.add(body, dome, arch, panel, grille);
  return { group: shadowed(g), neon, panelMat };
}

/** Something to carry, centred on where the hand holds it. */
function itemModel(id: Item) {
  const g = new T.Group();
  const mat = (color: string, extra: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color, roughness: 0.5, ...extra });
  const add = (geo: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(geo, m);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  const cup = mat("#f7f4ee", { roughness: 0.25 });
  const clear = mat("#e8f4f6", { roughness: 0.05, transparent: true, opacity: 0.38, depthWrite: false });
  const handle = (r: number, y: number) => {
    const h = add(new T.TorusGeometry(0.017, 0.005, 8, 16), cup, r + 0.01, y);
    h.rotation.y = PI / 2;
  };
  switch (id) {
    case "espresso":
      add(new T.CylinderGeometry(0.032, 0.026, 0.045, 20), cup);
      add(new T.CylinderGeometry(0.029, 0.029, 0.004, 20), mat("#3a2215"), 0, 0.021);
      handle(0.03, 0);
      break;
    case "cappuccino":
      add(new T.CylinderGeometry(0.044, 0.034, 0.06, 22), cup);
      add(new T.CylinderGeometry(0.041, 0.041, 0.006, 22), mat("#efe2cb"), 0, 0.028);
      add(new T.CylinderGeometry(0.012, 0.012, 0.007, 12), mat("#7a4a2a"), 0, 0.03);
      handle(0.04, 0);
      break;
    case "latte":
      add(new T.CylinderGeometry(0.036, 0.031, 0.11, 22), clear);
      add(new T.CylinderGeometry(0.031, 0.029, 0.06, 22), mat("#a77452"), 0, -0.022);
      add(new T.CylinderGeometry(0.033, 0.031, 0.035, 22), mat("#eddcc3"), 0, 0.026);
      break;
    case "iced": {
      add(new T.CylinderGeometry(0.036, 0.031, 0.115, 22), clear);
      add(new T.CylinderGeometry(0.031, 0.029, 0.085, 22), mat("#4b2a1a"), 0, -0.01);
      const ice = mat("#ffffff", { transparent: true, opacity: 0.75, roughness: 0.1 });
      for (const [x, y, z] of [
        [0.01, 0.03, 0.005],
        [-0.012, 0.022, -0.01],
        [0.004, 0.04, -0.012],
      ])
        add(new T.BoxGeometry(0.022, 0.022, 0.022), ice, x, y, z).rotation.set(x * 40, y * 30, z * 50);
      const straw = add(new T.CylinderGeometry(0.004, 0.004, 0.15, 8), mat("#13a99c"), 0.012, 0.05, 0.004);
      straw.rotation.z = -0.25;
      break;
    }
    case "bocadillo": {
      const bread = add(new T.CapsuleGeometry(0.03, 0.12, 6, 14), mat("#d9a24c", { roughness: 0.8 }));
      bread.rotation.z = PI / 2;
      add(new T.BoxGeometry(0.15, 0.012, 0.05), mat("#b8322a"), 0, 0.002, 0.004);
      add(new T.BoxGeometry(0.14, 0.008, 0.052), mat("#5aa04a"), 0, 0.011, 0.004);
      break;
    }
    case "tortilla": {
      const slice = add(new T.CylinderGeometry(0.07, 0.07, 0.035, 18, 1, false, 0, PI / 3), mat("#f1c64f", { roughness: 0.85 }));
      slice.position.set(-0.03, 0, -0.03);
      break;
    }
    case "apple":
      add(new T.SphereGeometry(0.038, 18, 14), mat("#d33a2c", { roughness: 0.35 }));
      add(new T.CylinderGeometry(0.003, 0.003, 0.022, 6), mat("#5a3a1e"), 0, 0.044);
      add(new T.BoxGeometry(0.022, 0.003, 0.012), mat("#4c9a3c"), 0.01, 0.047);
      break;
    case "yogurt":
      add(new T.CylinderGeometry(0.03, 0.025, 0.055, 20), cup);
      add(new T.CylinderGeometry(0.0305, 0.028, 0.02, 20), mat("#0eb0a4"), 0, -0.004);
      add(new T.CylinderGeometry(0.031, 0.031, 0.003, 20), mat("#cfd5d8", { metalness: 0.8, roughness: 0.3 }), 0, 0.029);
      break;
    case "juice":
      add(new T.CylinderGeometry(0.026, 0.026, 0.1, 18), mat("#f39a1e", { transparent: true, opacity: 0.88, roughness: 0.2 }));
      add(new T.CylinderGeometry(0.012, 0.022, 0.03, 16), mat("#f39a1e", { transparent: true, opacity: 0.88 }), 0, 0.064);
      add(new T.CylinderGeometry(0.013, 0.013, 0.014, 16), mat("#f5f5f0"), 0, 0.084);
      break;
    case "gazpacho":
      add(new T.CylinderGeometry(0.03, 0.026, 0.075, 20), clear);
      add(new T.CylinderGeometry(0.026, 0.024, 0.055, 20), mat("#d4472b", { roughness: 0.6 }), 0, -0.006);
      break;
  }
  g.traverse((c) => ((c as T.Mesh).castShadow = (c as T.Mesh).isMesh));
  return g;
}

// ---------------------------------------------------------------- the world

export function createWorld(o: {
  plan: Plan;
  sign: Copy["house3d"]["signs"];
  gl: T.WebGLRenderer;
  scene: T.Scene;
  camera: T.PerspectiveCamera;
  labels: HTMLElement;
  input: Input;
  hooks: { current: Hooks };
  walkers: string[];
  guestIn: boolean;
}) {
  const { plan, gl, scene, camera, input } = o;
  const house = building(plan, o.sign),
    root = house.root;
  const cast = castFor(plan, { walkers: o.walkers, guestIn: o.guestIn });
  root.add(cast.group);
  house.contact.visible = false;

  // ---- light: as indoors in the arrival, a little brighter for walking about ----
  const pmrem = new T.PMREMGenerator(gl);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  const sun = new T.DirectionalLight("#fff3df", 3.2);
  sun.position.set(-30, 62, 2);
  sun.target.position.set(4, 0, -21);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 40, bottom: -40, near: 1, far: 170 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.05;
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 3;
  const air = new T.HemisphereLight("#e6f0fa", "#b9ac98", 0.6);
  root.add(sun, sun.target, air);

  // ---- things added for play: paper bins, the bell on the bar ----
  const extras = new Batch();
  for (const [x, z] of BINS) {
    extras.shade(x, z, 0.7, 0.7);
    extras.add("post:satin", "#2f6f73", x, 0.27, z, 0.42, 0.54, 0.42);
    extras.add("post", "#17393b", x, 0.545, z, 0.36, 0.012, 0.36);
    extras.add("ring", "#e9e4d8", x, 0.54, z, 0.47, 0.47, 0.3, 0, PI / 2);
  }
  extras.add("post:metal", "#6b4a22", BELL.x, BELL.y + 0.01, BELL.z, 0.2, 0.02, 0.2);
  extras.add("post:metal", "#3a2a18", BELL.x, BELL.y + 0.2, BELL.z, 0.02, 0.36, 0.02);
  root.add(extras.finish());
  const bell = new T.Group();
  const brass = new T.MeshStandardMaterial({ color: "#d5a63c", metalness: 0.9, roughness: 0.28 });
  const cup = new T.Mesh(new T.SphereGeometry(0.11, 24, 12, 0, 2 * PI, 0, PI / 2), brass);
  cup.material.side = T.DoubleSide;
  cup.position.y = -0.11;
  bell.add(cup);
  bell.position.set(BELL.x, BELL.y + 0.36, BELL.z);
  root.add(bell);

  // ---- the floor plan: what stands where, read from the house with the door open ----
  house.door.rotation.y = (-PI / 2) * 1.66;
  for (const g of [house.roof, house.upper, house.sky, cast.group]) g.visible = false;
  root.updateMatrixWorld(true);
  scene.add(root);
  const grid: Grid = survey(gl, scene);
  scene.remove(root);
  for (const g of [house.roof, house.upper, house.sky, cast.group]) g.visible = true;

  // ---- the jukebox, wherever there is room for it in the lounge ----
  const free = (x: number, z: number, hw: number, hd: number) => {
    for (let dx = -hw; dx <= hw; dx += 0.05)
      for (let dz = -hd; dz <= hd; dz += 0.05) {
        const k = cell(grid, x + dx, z + dz);
        if (k < 0 || grid.blocked[k]) return false;
      }
    return true;
  };
  const [jx, jz] = JUKE_SPOTS.find(([x, z]) => free(x, z, 0.48, 0.36) && sight(grid, -7.6, -4.2, x, z) > 0.999) ?? JUKE_SPOTS[JUKE_SPOTS.length - 1];
  const juke = jukebox();
  const jyaw = Math.atan2(-7.8 - jx, -3.2 - jz);
  juke.group.position.set(jx, 0, jz);
  juke.group.rotation.y = jyaw;
  root.add(juke.group);
  for (let dx = -0.42; dx <= 0.42; dx += 0.05)
    for (let dz = -0.32; dz <= 0.32; dz += 0.05) {
      const x = jx + dx * Math.cos(jyaw) + dz * Math.sin(jyaw),
        z = jz - dx * Math.sin(jyaw) + dz * Math.cos(jyaw);
      const k = cell(grid, x, z);
      if (k >= 0) {
        grid.blocked[k] = 1;
        grid.top[k] = 1.6;
      }
    }
  const plan2d = picture(grid);
  // a mirror ball and coloured beams over it, for when the music plays
  const disco = new T.Group();
  const ball = new T.Mesh(new T.IcosahedronGeometry(0.17, 1), new T.MeshStandardMaterial({ color: "#dfe6ea", metalness: 1, roughness: 0.12, flatShading: true }));
  disco.add(ball);
  const beamGeo = new T.ConeGeometry(0.55, 3.0, 20, 1, true);
  beamGeo.translate(0, -1.5, 0);
  const beams = ["#ff5fa8", "#4fc7ff", "#ffe76a", "#62e3a8", "#9a7bff", "#ffb84f"].map((c, i) => {
    const m = new T.Mesh(beamGeo, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.14, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false }));
    m.rotation.set(0.55, (i * 2 * PI) / 6, 0, "YXZ");
    disco.add(m);
    return m;
  });
  disco.position.set(jx + Math.sin(jyaw) * 1.4, 3.05, jz + Math.cos(jyaw) * 1.4);
  disco.visible = false;
  root.add(disco);

  // ---- the car, parked by the door: added after the survey, as it moves ----
  const auto = novaCar();
  const car = { x: 5.4, z: KERB + 1.12, yaw: -PI / 2, v: 0, steer: 0, roll: 0 };
  root.add(auto.group);
  const CAR_HX = 0.86,
    CAR_HZ = 1.86;
  function carHits(x: number, z: number, yaw: number) {
    const fx = Math.sin(yaw),
      fz = Math.cos(yaw);
    for (const u of [-1, -0.5, 0, 0.5, 1])
      for (const v of [-1, 1]) {
        const px = x + fx * u * CAR_HZ + fz * v * CAR_HX,
          pz = z + fz * u * CAR_HZ - fx * v * CAR_HX;
        if (pz < KERB + 0.05 || pz > FAR_KERB - 0.05 || px < BOUNDS.x0 + 0.6 || px > BOUNDS.x1 - 0.6) return true;
        const k = cell(grid, px, pz);
        if (k < 0 || grid.blocked[k]) return true;
      }
    return false;
  }
  function inCar(x: number, z: number, r: number) {
    const dx = x - car.x,
      dz = z - car.z;
    const lx = dx * Math.cos(car.yaw) - dz * Math.sin(car.yaw),
      lz = dx * Math.sin(car.yaw) + dz * Math.cos(car.yaw);
    return Math.abs(lx) < CAR_HX + r && Math.abs(lz) < CAR_HZ + r;
  }

  // ---- the guide: Claude's mark, turning slowly, that waits at the door and then follows ----
  const guide = new T.Group();
  const logo = claudeLogo();
  const halo = new T.Sprite(new T.SpriteMaterial({ map: glowTexture("rgba(255,170,130,0.55)"), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
  halo.scale.setScalar(0.85);
  const glow = new T.PointLight("#ffb08a", 1.2, 4, 2);
  guide.add(halo, logo.mesh, glow);
  guide.position.set(1.1, 1.7, 1.6);
  root.add(guide);
  let guideHold: { x: number; z: number } | null = null,
    guideTalk = 0;

  // ---- paper balls, confetti and dust ----
  const ballGeo = new T.IcosahedronGeometry(0.06, 1),
    ballMat = new T.MeshStandardMaterial({ color: "#f4f1e8", roughness: 0.95, flatShading: true });
  type Ball = { mesh: T.Mesh; v: T.Vector3; life: number; done: boolean; scored: boolean; hit: Set<string> };
  const balls: Ball[] = [];
  const CONFETTI = 360;
  const confetti = new T.InstancedMesh(new T.PlaneGeometry(0.05, 0.08), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), CONFETTI);
  confetti.frustumCulled = false;
  confetti.visible = false;
  const bits = Array.from({ length: CONFETTI }, () => ({ p: new T.Vector3(), v: new T.Vector3(), spin: new T.Vector3() }));
  const palette = ["#d97757", "#08ac9f", "#f0c24f", "#3d5a8c", "#e2674a", "#ffffff"].map((c) => new T.Color(c));
  for (let i = 0; i < CONFETTI; i++) confetti.setColorAt(i, palette[i % palette.length]);
  root.add(confetti);
  let party = 0;
  const dustMap = glowTexture("rgba(235,228,214,0.9)");
  const puffs = Array.from({ length: 18 }, () => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: dustMap, transparent: true, depthWrite: false, opacity: 0 }));
    s.visible = false;
    root.add(s);
    return { s, life: 0 };
  });
  let puffAt = 0;
  function puff(x: number, y: number, z: number, size = 0.32) {
    const p = puffs[puffAt++ % puffs.length];
    p.s.position.set(x, y + 0.06, z);
    p.s.scale.setScalar(size);
    p.s.visible = true;
    p.life = 0.5;
  }

  // ---- what can be used ----
  const targets: Target[] = [];
  PLACES.forEach((p, i) => targets.push({ ...p, id: `${p.kind}-${i}` }));
  targets.push({ id: "seat", kind: "seat", x: cast.chairSpot.x, z: cast.chairSpot.z, y: 1.7, r: 1.0, seat: cast.chairSpot, pc: true });
  // every free seat in the house: chairs at tables come with the table's computer
  const sitting = cast.npcs.filter((n) => n.seated).map((n) => n.at);
  const takenSeat = (s: Spot) =>
    sitting.some((a) => Math.hypot(a.x - s.x, a.z - s.z) < 0.35) || Math.hypot(s.x - cast.chairSpot.x, s.z - cast.chairSpot.z) < 0.3 || (plan.guest && Math.hypot(s.x - plan.guestSpot.x, s.z - plan.guestSpot.z) < 0.45);
  for (const p of plan.places) {
    const lounge = p.kind === "pallet" || p.kind === "sofa" || p.kind === "rear";
    p.seats.forEach((s, i) => {
      if (takenSeat(s)) return;
      targets.push({ id: `chair-${p.room.room}-${i}`, kind: "chair", x: s.x, z: s.z, y: lounge ? 1.15 : 1.35, r: 1.0, seat: s, pc: !lounge, name: lounge ? "sofa" : undefined });
    });
  }
  for (const n of cast.npcs) targets.push({ id: n.id, kind: "npc", x: n.at.x, z: n.at.z, y: n.seated ? 1.55 : 2.05, r: n.seated ? 1.55 : 1.7, npc: n });
  const guideTarget: Target = { id: "guide", kind: "guide", x: guide.position.x, z: guide.position.z, y: 2.1, r: 1.6 };
  targets.push(guideTarget);
  const carTarget: Target = { id: "car", kind: "car", x: car.x, z: car.z, y: 1.6, r: 2.5 };
  targets.push(carTarget);
  const jukeTarget: Target = { id: "jukebox", kind: "jukebox", x: jx, z: jz, y: 1.8, r: 1.45 };
  targets.push(jukeTarget);
  const pcTarget: Target = { id: "pc", kind: "pc", x: 0, z: 0, y: 1.4, r: 9 };

  // ---- the player ----
  const me = cast.player;
  const drive: Drive & { at: Spot } = me;
  const vel = new T.Vector2();
  let vy = 0,
    grounded = true,
    sit = 0,
    seatAt: (Target & { seat: Spot }) | null = null,
    standFrom: Spot | null = null,
    emote: { kind: "wave" | "dance"; left: number } | null = null,
    buff = 0,
    stepCount = -1,
    entered = false,
    driving = false,
    motor: ReturnType<typeof engine> | null = null,
    held: Item | null = null,
    left = 0,
    holdItem: T.Group | null = null,
    biting = 0,
    music: (() => void) | null = null,
    musicAt = 0,
    beat = -1;
  drive.step = 0;
  drive.walk = 0;
  drive.reach = 1;
  drive.hold = 0;
  const HOLD = new T.Matrix4().makeRotationX(PI / 2).setPosition(0, -0.21, 0.05);

  // ---- the camera ----
  /** True from sitting down until the mouse moves: the camera settles behind the seat. */
  let settle = false;
  let yaw = PI,
    pitch = 0.32,
    dist = 3.4,
    shake = 0;
  const eye = new T.Vector3(0.5, 2.6, 5.6),
    look = new T.Vector3(0.5, 1.4, 2.2),
    wantEye = new T.Vector3(),
    wantLook = new T.Vector3();
  camera.position.copy(eye);
  camera.near = 0.08;
  camera.far = 420;
  camera.fov = 58;
  camera.updateProjectionMatrix();

  let mode: Mode = "play",
    focusNpc: string | null = null,
    talkTo: Target | null = null,
    prompt: Target | null = null,
    clock = 0,
    tick = 0,
    doorOpen = 0;
  let marker: { x: number; z: number; y: number } | null = null;
  let pins: Pin[] = [];

  // ---- labels: the name of whoever you face, speech, quest pins, the marker ----
  type Bubble = { who: string; text: string; until: number };
  const bubbles: Bubble[] = [];
  const pool: HTMLDivElement[] = [];
  const tmp = new T.Vector3();
  function label(i: number) {
    while (pool.length <= i) {
      const el = document.createElement("div");
      el.className = "play-label";
      o.labels.appendChild(el);
      pool.push(el);
    }
    return pool[i];
  }
  function drawLabels(width: number, height: number) {
    let used = 0;
    const put = (x: number, y: number, z: number, html: string, cls: string, key: string) => {
      tmp.set(x, y, z).project(camera);
      if (tmp.z > 1 || tmp.z < -1 || Math.abs(tmp.x) > 1.15 || Math.abs(tmp.y) > 1.15) return;
      const el = label(used++);
      if (el.dataset.key !== key) {
        el.dataset.key = key;
        el.innerHTML = html;
      }
      if (el.className !== cls) el.className = cls;
      el.style.transform = `translate3d(${((1 + tmp.x) * width) / 2}px, ${((1 - tmp.y) * height) / 2}px, 0) translate(-50%, -100%)`;
      el.style.display = "";
    };
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
    const speaking = new Set(mode === "play" ? bubbles.filter((b) => b.until > clock).map((b) => b.who) : []);
    for (const b of bubbles) {
      if (b.until <= clock || mode !== "play") continue;
      const at = b.who === "player" ? { x: drive.at.x, z: drive.at.z, y: (drive.at.y ?? 0) + 2.15 } : b.who === "guide" ? { x: guide.position.x, z: guide.position.z, y: guide.position.y + 0.32 } : null;
      const n = at ? null : cast.npcs.find((p) => p.id === b.who);
      const p = at ?? (n ? { x: n.at.x, z: n.at.z, y: (n.seated ? 1.62 : 2.12) + (n.at.y ?? 0) } : null);
      if (p) put(p.x, p.y, p.z, esc(b.text), "play-label play-bubble", `b:${b.who}:${b.text}`);
    }
    if (mode === "play" && !driving) {
      const n = prompt?.npc;
      if (n && !speaking.has(n.id)) put(n.at.x, (n.seated ? 1.55 : 2.06) + (n.at.y ?? 0), n.at.z, `<b>${esc(n.name)}</b><span>${esc(n.role)}</span>`, "play-label play-tag is-focus", `t:${n.id}`);
      for (const pin of pins) {
        const p = cast.npcs.find((c) => c.id === pin.id);
        if (!p || p === n || speaking.has(p.id)) continue;
        const d = Math.hypot(p.at.x - drive.at.x, p.at.z - drive.at.z);
        if (d > 16 || (d > 3 && sight(grid, drive.at.x, drive.at.z, p.at.x, p.at.z) < 0.97)) continue;
        put(p.at.x, (p.seated ? 1.6 : 2.1) + (p.at.y ?? 0), p.at.z, "", `play-label play-pin is-${pin.tone}`, `p:${p.id}`);
      }
    }
    if (mode === "play" && marker && Math.hypot(marker.x - drive.at.x, marker.z - drive.at.z) > 1.5) put(marker.x, marker.y, marker.z, "", "play-label play-marker", "marker");
    for (let i = used; i < pool.length; i++) if (pool[i].style.display !== "none") pool[i].style.display = "none";
  }
  function say(who: string, text: string, seconds = 3.6) {
    for (let i = bubbles.length - 1; i >= 0; i--) if (bubbles[i].who === who || bubbles[i].until <= clock) bubbles.splice(i, 1);
    bubbles.push({ who, text, until: clock + seconds });
  }

  // ---- moving the player ----
  const ground = (z: number) => (z > KERB + 0.08 && z < FAR_KERB - 0.08 ? ROAD : 0);
  function tryMove(dx: number, dz: number) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.04));
    const sx = dx / n,
      sz = dz / n;
    for (let i = 0; i < n; i++) {
      const x = drive.at.x + sx,
        z = drive.at.z + sz;
      if (!blocked(x, z)) {
        drive.at.x = x;
        drive.at.z = z;
      } else if (!blocked(x, drive.at.z)) drive.at.x = x;
      else if (!blocked(drive.at.x, z)) drive.at.z = z;
    }
  }
  function blocked(x: number, z: number) {
    // a player already caught in something (a walker stepped into them, a teleport) may always move out
    if (hits(grid, x, z, RADIUS) && !hits(grid, drive.at.x, drive.at.z, RADIUS)) return true;
    if (inCar(x, z, RADIUS) && !inCar(drive.at.x, drive.at.z, RADIUS)) return true;
    for (const n of cast.npcs) {
      if (n.seated) continue;
      const next = (n.at.x - x) ** 2 + (n.at.z - z) ** 2;
      if (next < 0.34 * 0.34 && next < (n.at.x - drive.at.x) ** 2 + (n.at.z - drive.at.z) ** 2) return true;
    }
    return false;
  }

  function sitDown(t: Target & { seat: Spot }) {
    seatAt = t;
    settle = true;
    standFrom = { x: drive.at.x, z: drive.at.z, yaw: drive.at.yaw };
    vel.set(0, 0);
    playSit();
    o.hooks.current.onEvent({ type: "use", target: t });
  }
  function standUp() {
    if (!seatAt) return;
    seatAt = null;
  }

  // ---- the car ----
  function enterCar() {
    if (driving) return;
    driving = true;
    seatAt = null;
    sit = 1;
    vel.set(0, 0);
    car.v = 0;
    playDoorCar();
    motor = engine();
    o.hooks.current.onEvent({ type: "drive", on: true });
  }
  function exitCar() {
    if (!driving) return;
    driving = false;
    car.v = 0;
    motor?.stop();
    motor = null;
    playDoorCar();
    // out on the side nearer the pavement, if there is room
    const lx = Math.cos(car.yaw),
      lz = -Math.sin(car.yaw);
    const sides = [1, -1].map((s) => ({ x: car.x + lx * s * 1.3, z: car.z + lz * s * 1.3 })).sort((a, b) => a.z - b.z);
    const out = sides.find((p) => !hits(grid, p.x, p.z, RADIUS)) ?? sides[0];
    drive.at.x = out.x;
    drive.at.z = out.z;
    drive.at.y = ground(out.z);
    drive.at.yaw = car.yaw;
    standFrom = null;
    sit = 0;
    yaw = car.yaw;
    o.hooks.current.onEvent({ type: "drive", on: false });
  }
  function stepCar(dt: number, live: boolean) {
    const thr = live ? (input.down("KeyW") || input.down("ArrowUp") ? 1 : 0) - (input.down("KeyS") || input.down("ArrowDown") ? 1 : 0) : 0;
    const st = live ? (input.down("KeyA") || input.down("ArrowLeft") ? 1 : 0) - (input.down("KeyD") || input.down("ArrowRight") ? 1 : 0) : 0;
    if (thr) car.v += thr * (thr * car.v >= 0 ? 6.5 : 13) * dt;
    else car.v -= Math.sign(car.v) * Math.min(Math.abs(car.v), 3.2 * dt);
    if (live && input.down("Space")) car.v -= Math.sign(car.v) * Math.min(Math.abs(car.v), 16 * dt);
    car.v = clamp(car.v, -4.5, 13);
    car.steer += (st * 0.52 - car.steer) * damp(7, dt);
    const nyaw = car.yaw + ((car.v * Math.tan(car.steer)) / 2.4) * dt;
    const nx = car.x + Math.sin(nyaw) * car.v * dt,
      nz = car.z + Math.cos(nyaw) * car.v * dt;
    if (!carHits(nx, nz, nyaw)) {
      car.x = nx;
      car.z = nz;
      car.yaw = nyaw;
    } else if (!carHits(car.x, car.z, nyaw)) car.yaw = nyaw;
    else {
      if (Math.abs(car.v) > 2.2) {
        playBonk();
        shake = 0.35;
      }
      car.v *= -0.25;
    }
    car.roll += (-car.steer * car.v * 0.012 - car.roll) * damp(6, dt);
    motor?.set(car.v);
  }
  function placeCar(dt: number) {
    auto.group.position.set(car.x, ROAD, car.z);
    auto.group.rotation.set(0, car.yaw, 0);
    auto.group.rotateZ(car.roll);
    for (const w of auto.wheels) w.rotation.x += (car.v * dt) / 0.31;
    for (const p of auto.pivots) p.rotation.y = car.steer;
    auto.wheel.rotation.z = -car.steer * 2.2;
    carTarget.x = car.x;
    carTarget.z = car.z;
  }

  // ---- carrying, eating and drinking ----
  function hold(item: Item | null) {
    if (holdItem) {
      cast.group.remove(holdItem);
      dispose(holdItem);
      holdItem = null;
    }
    held = item;
    left = item ? BITES[item] : 0;
    biting = 0;
    if (!item) return;
    holdItem = itemModel(item);
    holdItem.matrixAutoUpdate = false;
    cast.group.add(holdItem);
  }
  function bite() {
    if (!held || biting > 0 || driving) return;
    biting = 0.9;
  }

  // ---- throwing paper ----
  function toss() {
    if (balls.filter((b) => !b.done).length >= 6) return;
    const f = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const mesh = new T.Mesh(ballGeo, ballMat);
    mesh.castShadow = true;
    const hand = new T.Vector3(drive.at.x + f.x * 0.35 + Math.cos(yaw) * -0.18, (drive.at.y ?? 0) + 1.45, drive.at.z + f.z * 0.35 + Math.sin(yaw) * 0.18);
    mesh.position.copy(hand);
    const lift = 2.6 + clamp(0.32 - pitch, -0.3, 0.6) * 4;
    const v = new T.Vector3(f.x * 6.2 + vel.x * 0.5, lift, f.z * 6.2 + vel.y * 0.5);
    root.add(mesh);
    balls.push({ mesh, v, life: 7, done: false, scored: false, hit: new Set() });
    drive.greet = 1;
    emote = { kind: "wave", left: 0.35 };
    playThrow();
  }
  function stepBalls(dt: number) {
    for (const b of balls) {
      if (b.done) continue;
      b.life -= dt;
      const p = b.mesh.position;
      b.v.y -= 9.8 * dt;
      const nx = p.x + b.v.x * dt,
        nz = p.z + b.v.z * dt,
        ny = p.y + b.v.y * dt;
      // walls turn it back; furniture catches it on top
      const k = cell(grid, nx, nz);
      if (k < 0) b.life = 0;
      else if (grid.wall[k] && ny < 3.3) {
        const kx = cell(grid, nx, p.z),
          kz = cell(grid, p.x, nz);
        if (kx >= 0 && grid.wall[kx]) b.v.x *= -0.45;
        if (kz >= 0 && grid.wall[kz]) b.v.z *= -0.45;
      } else {
        p.x = nx;
        p.z = nz;
      }
      const floor = k >= 0 && grid.blocked[k] && !grid.wall[k] && grid.top[k] < 1.3 ? grid.top[k] : ground(p.z);
      p.y = ny;
      if (p.y < floor + 0.06) {
        p.y = floor + 0.06;
        if (b.v.y < 0) b.v.y *= -0.35;
        b.v.x *= 0.7;
        b.v.z *= 0.7;
        if (Math.abs(b.v.y) < 0.4) b.v.y = 0;
      }
      if (p.y > 3.38 && p.z < 0) {
        p.y = 3.38;
        b.v.y = -Math.abs(b.v.y) * 0.3;
      }
      b.mesh.rotation.x += b.v.length() * dt * 3;
      // in a bin?
      if (!b.scored)
        for (const [x, z] of BINS)
          if ((p.x - x) ** 2 + (p.z - z) ** 2 < 0.17 ** 2 && p.y < 0.62 && p.y > 0.1 && b.v.y < 0) {
            b.scored = true;
            b.life = Math.min(b.life, 0.6);
            b.v.set(0, -1, 0);
            p.set(x, 0.45, z);
            playSwish();
            o.hooks.current.onEvent({ type: "toss", scored: true });
          }
      // on somebody?
      for (const n of cast.npcs) {
        if (b.hit.has(n.id)) continue;
        const top = n.seated ? 1.45 : 1.85;
        if ((p.x - n.at.x) ** 2 + (p.z - n.at.z) ** 2 < 0.3 ** 2 && p.y > 0.3 && p.y < top) {
          b.hit.add(n.id);
          b.v.x *= -0.3;
          b.v.z *= -0.3;
          n.hop = 0.5;
          n.look = 1;
          playBonk();
          o.hooks.current.onEvent({ type: "bonk", npc: n });
        }
      }
      if (b.life <= 0) {
        b.done = true;
        root.remove(b.mesh);
        if (!b.scored) o.hooks.current.onEvent({ type: "toss", scored: false });
      }
    }
    for (let i = balls.length - 1; i >= 0; i--) if (balls[i].done) balls.splice(i, 1);
  }

  // ---- the bell: everyone cheers ----
  let swing = 0;
  const m4 = new T.Matrix4(),
    q = new T.Quaternion(),
    s3 = new T.Vector3(1, 1, 1);
  function ring() {
    swing = 1.6;
    party = 4.5;
    playBell();
    confetti.visible = true;
    for (const bit of bits) {
      bit.p.set(drive.at.x + (Math.random() - 0.5) * 6, 3.2 + Math.random() * 0.3, drive.at.z + (Math.random() - 0.5) * 6);
      bit.v.set((Math.random() - 0.5) * 1.2, -0.4 - Math.random() * 0.8, (Math.random() - 0.5) * 1.2);
      bit.spin.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    }
    for (const n of cast.npcs) n.hop = 0.8 + Math.random();
  }
  function stepConfetti(dt: number) {
    if (!confetti.visible) return;
    const e = new T.Euler();
    bits.forEach((bit, i) => {
      bit.p.addScaledVector(bit.v, dt);
      bit.v.x += Math.sin(clock * 3 + i) * dt * 0.8;
      if (bit.p.y < 0.01) bit.p.y = 0.01;
      e.set(bit.spin.x * clock, bit.spin.y * clock, bit.spin.z * clock);
      confetti.setMatrixAt(i, m4.compose(bit.p, q.setFromEuler(e), s3));
    });
    confetti.instanceMatrix.needsUpdate = true;
    if (party <= 0) confetti.visible = false;
  }

  // ---- the jukebox ----
  function toggleMusic() {
    if (music) {
      music();
      music = null;
    } else {
      music = startMusic();
      musicAt = clock;
      beat = -1;
    }
    disco.visible = Boolean(music);
    o.hooks.current.onEvent({ type: "music", on: Boolean(music) });
  }
  function stepMusic(dt: number) {
    const on = Boolean(music);
    const b = on ? Math.floor((clock - musicAt) / (60 / 112)) : -1;
    const pulse = on ? Math.exp(-((clock - musicAt) % (60 / 112)) * 7) : 0;
    juke.neon.color.setHSL((clock * 0.15) % 1, 0.85, 0.6 + 0.15 * pulse);
    if (!on) return;
    disco.rotation.y += dt * 0.9;
    ball.rotation.y -= dt * 2;
    for (const [i, m] of beams.entries()) (m.material as T.MeshBasicMaterial).opacity = 0.08 + 0.1 * pulse * ((i + b) % 2 ? 1 : 0.5);
    if (b !== beat) {
      beat = b;
      // everyone near the jukebox dances on the beat
      for (const n of cast.npcs) {
        const d = Math.hypot(n.at.x - jx, n.at.z - jz);
        if (d > 11) continue;
        if (!n.seated) n.hop = Math.max(n.hop, 0.22);
        if (b % 4 === (n.id.charCodeAt(n.id.length - 1) % 4)) n.wave = Math.max(n.wave, 0.6);
      }
    }
  }

  // ---- one frame ----
  function frame(dt: number, width: number, height: number) {
    dt = Math.min(dt, 0.05);
    clock += dt;
    const k = input.take();
    if (mode !== "ui") {
      yaw -= k.dx * 0.0032;
      if (k.dx) settle = false;
      pitch = clamp(pitch + k.dy * 0.0026, -0.15, 1.15);
      dist = clamp(dist + k.wheel * 0.0035, 1.4, 8);
    }
    const live = mode === "play";

    // ---- in the car ----
    if (driving) {
      stepCar(dt, live);
      if (live && k.pressed.has("KeyH")) {
        playHorn();
        for (const n of cast.npcs)
          if (Math.hypot(n.at.x - car.x, n.at.z - car.z) < 14) {
            n.look = 1;
            n.hop = Math.max(n.hop, 0.3);
          }
      }
      if (live && k.pressed.has("KeyE")) exitCar();
    }
    placeCar(dt);
    if (driving) {
      // the driver's seat, on the left
      const lx = 0.36,
        lz = -0.3;
      drive.at.x = car.x + lx * Math.cos(car.yaw) + lz * Math.sin(car.yaw);
      drive.at.z = car.z - lx * Math.sin(car.yaw) + lz * Math.cos(car.yaw);
      drive.at.y = ROAD + 0.57 - 0.478;
      drive.at.yaw = car.yaw;
      drive.sit = 1;
      drive.walk = 0;
      drive.run = 0;
      yaw += turnTo(yaw, car.yaw) * damp(car.v === 0 ? 0.6 : 2.6, dt);
    }

    // ---- on foot ----
    let ix = 0,
      iz = 0;
    if (live && !driving) {
      ix = (input.down("KeyD") || input.down("ArrowRight") ? 1 : 0) - (input.down("KeyA") || input.down("ArrowLeft") ? 1 : 0);
      iz = (input.down("KeyW") || input.down("ArrowUp") ? 1 : 0) - (input.down("KeyS") || input.down("ArrowDown") ? 1 : 0);
    }
    if (seatAt && (ix || iz || k.pressed.has("Space"))) standUp();
    const fx = Math.sin(yaw),
      fz = Math.cos(yaw);
    let wx = fx * iz - fz * ix,
      wz = fz * iz + fx * ix;
    const len = Math.hypot(wx, wz);
    if (len > 0) {
      wx /= len;
      wz /= len;
    }
    buff = Math.max(0, buff - dt);
    const sprint = input.down("ShiftLeft") || input.down("ShiftRight");
    const top = (sprint ? RUN : WALK) * (buff > 0 ? 1.3 : 1);
    if (driving || seatAt || sit > 0.02) vel.set(0, 0);
    else {
      vel.x += (wx * top - vel.x) * damp(len > 0 ? 9 : 11, dt);
      vel.y += (wz * top - vel.y) * damp(len > 0 ? 9 : 11, dt);
    }
    const before = { x: drive.at.x, z: drive.at.z };
    if (!driving && !seatAt && sit < 0.02) tryMove(vel.x * dt, vel.y * dt);
    let moved = driving ? 0 : Math.hypot(drive.at.x - before.x, drive.at.z - before.z);

    // jumping, and a cheer that is a small jump with a wave
    if (live && !driving && grounded && !seatAt && sit < 0.02 && (k.pressed.has("Space") || k.pressed.has("Digit3"))) {
      const cheer = !k.pressed.has("Space");
      vy = cheer ? 3.3 : JUMP;
      grounded = false;
      if (cheer) emote = { kind: "wave", left: 1.2 };
      playJump();
    }
    if (!driving) {
      const floor = ground(drive.at.z);
      let y = drive.at.y ?? 0;
      if (!grounded || y > floor + 0.001) {
        vy -= GRAVITY * dt;
        y += vy * dt;
        if (y <= floor) {
          y = floor;
          if (!grounded) {
            playStep();
            if (vy < -4) {
              puff(drive.at.x + 0.12, floor, drive.at.z, 0.4);
              puff(drive.at.x - 0.12, floor, drive.at.z, 0.4);
            }
          }
          vy = 0;
          grounded = true;
        }
      } else y = floor;
      drive.at.y = y;
    }

    // sitting down and getting up
    if (!driving) {
      if (seatAt) {
        sit = Math.min(1, sit + dt / 0.55);
        const s = seatAt.seat;
        const k2 = damp(9, dt);
        drive.at.x += (s.x - drive.at.x) * k2;
        drive.at.z += (s.z - drive.at.z) * k2;
        drive.at.yaw += turnTo(drive.at.yaw, s.yaw) * k2;
        // the camera swings round behind the seat, until the mouse takes it
        if (settle) yaw += turnTo(yaw, s.yaw) * damp(3.2, dt);
        moved = 0;
      } else if (sit > 0) {
        sit = Math.max(0, sit - dt / 0.45);
        if (standFrom) {
          const k2 = damp(7, dt);
          drive.at.x += (standFrom.x - drive.at.x) * k2;
          drive.at.z += (standFrom.z - drive.at.z) * k2;
        }
      }
      drive.sit = sit * sit * (3 - 2 * sit);
    }

    // which way the body faces
    const speed = Math.hypot(vel.x, vel.y);
    if (!driving) {
      if (mode === "selfie") drive.at.yaw += turnTo(drive.at.yaw, -PI / 2) * damp(8, dt);
      else if (talkTo && !seatAt) drive.at.yaw += turnTo(drive.at.yaw, Math.atan2(talkTo.x - drive.at.x, talkTo.z - drive.at.z)) * damp(6, dt);
      else if (!seatAt && speed > 0.25) drive.at.yaw += turnTo(drive.at.yaw, Math.atan2(vel.x, vel.y)) * damp(speed > 3 ? 8 : 10, dt);
    }

    // the gait, from the distance covered: a walk that turns into a run with speed
    if (!driving) {
      const run = smooth((speed - 2.0) / 2.4);
      drive.run = (drive.run ?? 0) + (run - (drive.run ?? 0)) * damp(8, dt);
      drive.step = (drive.step ?? 0) + (2 * PI * moved) / strideFor(drive.run);
      const pace = moved / dt / 0.5;
      drive.walk = (drive.walk ?? 0) + (clamp(grounded ? pace : 0.3, 0, 1) - (drive.walk ?? 0)) * damp(11, dt);
      drive.reach = 1;
      const steps = drive.walk > 0.5 && grounded ? Math.floor(drive.step / PI + 0.35) : -1;
      if (steps >= 0 && steps !== stepCount && stepCount !== -1) {
        if (drive.run < 0.5 || steps % 2 === 0) playStep();
        if (drive.run > 0.55) puff(drive.at.x - Math.sin(drive.at.yaw) * 0.15, drive.at.y ?? 0, drive.at.z - Math.cos(drive.at.yaw) * 0.15, 0.22 + 0.12 * Math.random());
      }
      stepCount = steps;
    }

    // emotes: a wave, or a dance
    if (live && !driving && k.pressed.has("Digit1")) emote = { kind: "wave", left: 1.6 };
    if (live && !driving && k.pressed.has("Digit2")) emote = { kind: "dance", left: music ? 6 : 3.2 };
    if (emote) {
      emote.left -= dt;
      if (emote.left <= 0) emote = null;
    }
    drive.greet = emote && !held ? Math.sin(Math.min(1, emote.left / 0.4) * (PI / 2)) * (emote.kind === "dance" ? 0.5 + 0.5 * Math.sin(clock * 9) : 1) : 0;
    if (emote?.kind === "dance" && grounded && !seatAt && !driving) {
      drive.at.yaw += dt * 5.5;
      drive.at.y = Math.abs(Math.sin(clock * 9)) * 0.14 + ground(drive.at.z);
      drive.walk = 0.6;
      drive.run = 0;
      drive.step = (drive.step ?? 0) + dt * 9;
    }
    if (live && !driving && k.pressed.has("KeyF") && !seatAt) toss();
    if (live && !driving && k.pressed.has("KeyR")) bite();

    // what is carried: up in the hand, a bite or a sip at a time
    drive.hold = (drive.hold ?? 0) + ((held && !driving ? 1 : 0) - (drive.hold ?? 0)) * damp(9, dt);
    if (biting > 0) {
      const was = biting;
      biting = Math.max(0, biting - dt);
      if (was > 0.45 && biting <= 0.45 && held) {
        if (SIPPED.has(held)) playSlurp();
        else playBite();
        left -= 1;
      }
      if (biting === 0 && held && left <= 0) {
        const done = held;
        if (KICK[done]) {
          buff = Math.max(buff, KICK[done]!);
          playCoin();
        }
        hold(null);
        o.hooks.current.onEvent({ type: "ate", item: done });
      }
    }
    drive.bite = biting > 0 ? Math.sin((PI * (0.9 - biting)) / 0.9) : 0;

    // the door opens for the player
    const nearDoor = Math.hypot(drive.at.x - 0.5, drive.at.z) < 3.2;
    const was = doorOpen;
    doorOpen += ((nearDoor ? 1 : 0) - doorOpen) * damp(4, dt);
    if (was < 0.05 && doorOpen >= 0.05) playDoor();
    house.door.rotation.y = (-PI / 2) * 1.66 * doorOpen;
    if (!entered && drive.at.z < -0.6) {
      entered = true;
      o.hooks.current.onEvent({ type: "entered" });
    }

    // the guide floats beside the player once they are on their way; in a talk it stays put
    guideTalk = Math.max(0, guideTalk - dt);
    const gx = guideHold ? guideHold.x : drive.at.x + Math.cos(drive.at.yaw) * 0.75 - Math.sin(drive.at.yaw) * 0.2,
      gz = guideHold ? guideHold.z : drive.at.z - Math.sin(drive.at.yaw) * 0.75 - Math.cos(drive.at.yaw) * 0.2;
    if (!driving && (entered || guideHold || Math.hypot(drive.at.x - guide.position.x, drive.at.z - guide.position.z) < 2.5)) {
      guide.position.x += (gx - guide.position.x) * damp(guideHold ? 4 : 2.2, dt);
      guide.position.z += (gz - guide.position.z) * damp(guideHold ? 4 : 2.2, dt);
    }
    if (driving) {
      // riding along, over the passenger seat
      guide.position.x += (car.x - 0.36 * Math.cos(car.yaw) - guide.position.x) * damp(6, dt);
      guide.position.z += (car.z + 0.36 * Math.sin(car.yaw) - guide.position.z) * damp(6, dt);
    }
    guide.position.y = (driving ? 1.25 : 1.72) + Math.sin(clock * 2.1) * 0.07 + (driving ? 0 : (drive.at.y ?? 0) * 0.5);
    {
      // the mark faces the camera and sways a little, so it reads as the logo and still shows its depth
      const face = Math.atan2(camera.position.x - guide.position.x, camera.position.z - guide.position.z);
      const sway = Math.sin(clock * 0.9) * (guideHold ? 0.25 : 0.75);
      logo.mesh.rotation.y += turnTo(logo.mesh.rotation.y, face + PI + sway) * damp(4, dt);
      logo.mesh.rotation.z = Math.sin(clock * 1.3) * 0.08;
    }
    const speak = guideTalk > 0 ? 1 + 0.08 * Math.abs(Math.sin(clock * 11)) : 1;
    logo.mesh.scale.setScalar(speak);
    logo.mat.emissiveIntensity = 0.45 + 0.35 * (guideTalk > 0 ? Math.abs(Math.sin(clock * 11)) : 0);
    halo.scale.setScalar(0.85 + Math.sin(clock * 3.3) * 0.08);
    guideTarget.x = guide.position.x;
    guideTarget.z = guide.position.z;

    // people
    party = Math.max(0, party - dt);
    cast.update(clock, dt, drive.at, focusNpc, party);
    for (const t of targets)
      if (t.npc) {
        t.x = t.npc.at.x;
        t.z = t.npc.at.z;
      }
    for (const n of cast.arrivals.splice(0)) {
      for (const c of cast.npcs) if (c.kind === "circle") c.wave = 1.4;
      o.hooks.current.onEvent({ type: "arrived", npc: n });
    }
    cast.pose(clock, drive);
    if (holdItem) {
      holdItem.matrix.multiplyMatrices(cast.hand, HOLD);
      if (held && !SIPPED.has(held)) {
        const s = 0.55 + (0.45 * left) / BITES[held];
        holdItem.matrix.scale(tmp.set(s, s, s));
      }
      holdItem.visible = !driving;
    }

    stepBalls(dt);
    stepConfetti(dt);
    stepMusic(dt);
    for (const p of puffs) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.s.position.y += dt * 0.35;
      p.s.scale.multiplyScalar(1 + dt * 1.6);
      p.s.material.opacity = Math.max(0, p.life / 0.5) * 0.55;
      if (p.life <= 0) p.s.visible = false;
    }
    swing = Math.max(0, swing - dt);
    bell.rotation.z = Math.sin(clock * 18) * 0.5 * (swing / 1.6);
    if (k.pressed.has("KeyE") && live && !driving) interact();

    // what is in reach: the nearest thing roughly in front, people first when it is close
    let best: Target | null = null,
      score = Infinity;
    if (live && !driving && !seatAt) {
      const ax = Math.sin(drive.at.yaw),
        az = Math.cos(drive.at.yaw);
      for (const t of targets) {
        if (t.kind === "guide") continue;
        const dx = t.x - drive.at.x,
          dz = t.z - drive.at.z,
          d = Math.hypot(dx, dz);
        if (d > t.r) continue;
        const facing = d > 0.3 ? (dx * ax + dz * az) / d : 1;
        const s = d * (1.6 - 0.6 * facing) * (t.kind === "npc" ? 0.8 : t.kind === "chair" ? 1.25 : 1);
        if (facing > -0.35 && s < score) {
          score = s;
          best = t;
        }
      }
    } else if (live && seatAt?.pc && sit > 0.8) {
      pcTarget.x = seatAt.seat.x;
      pcTarget.z = seatAt.seat.z;
      best = pcTarget;
    }
    if (best !== prompt) {
      prompt = best;
      o.hooks.current.onPrompt(best);
    }

    // ---- the camera ----
    const head = (drive.at.y ?? 0) + 1.45 - 0.45 * (drive.sit ?? 0);
    if (driving) {
      const fwdx = Math.sin(car.yaw),
        fwdz = Math.cos(car.yaw);
      wantLook.set(car.x + fwdx * 1.6, 1.0, car.z + fwdz * 1.6);
      const back = 6.2 + Math.abs(car.v) * 0.12;
      wantEye.set(car.x - Math.sin(yaw) * back, 2.5 + pitch * 1.2, car.z - Math.cos(yaw) * back);
    } else if (mode === "selfie") {
      wantLook.set(drive.at.x + 0.1, head + 0.05, drive.at.z + 0.18);
      wantEye.set(drive.at.x - 1.55, head + 0.28, drive.at.z + 0.35);
    } else if (mode === "talk" && talkTo) {
      const mx = (drive.at.x + talkTo.x) / 2,
        mz = (drive.at.z + talkTo.z) / 2,
        d = Math.max(0.6, Math.hypot(talkTo.x - drive.at.x, talkTo.z - drive.at.z));
      const px = -(talkTo.z - drive.at.z) / d,
        pz = (talkTo.x - drive.at.x) / d;
      const side = sight(grid, mx, mz, mx + px * 2.6, mz + pz * 2.6) >= sight(grid, mx, mz, mx - px * 2.6, mz - pz * 2.6) ? 1 : -1;
      const ty = talkTo.npc?.seated ? 1.2 : 1.5;
      wantLook.set(mx, ty, mz);
      // behind the player's shoulder, looking at the person
      wantEye.set(drive.at.x - (talkTo.x - drive.at.x) * 0.7 + px * side * 1.1, ty + 0.5, drive.at.z - (talkTo.z - drive.at.z) * 0.7 + pz * side * 1.1);
    } else {
      const reach = dist * (seatAt ? 0.65 : 1);
      wantLook.set(drive.at.x, head, drive.at.z);
      wantEye.set(drive.at.x - Math.sin(yaw) * Math.cos(pitch) * reach, head + Math.sin(pitch) * reach + 0.25, drive.at.z - Math.cos(yaw) * Math.cos(pitch) * reach);
    }
    // never through a wall, never through the ceiling
    const f = sight(grid, wantLook.x, wantLook.z, wantEye.x, wantEye.z);
    if (f < 1) {
      const g = Math.max(0.1, f * 0.92 - 0.04);
      wantEye.set(wantLook.x + (wantEye.x - wantLook.x) * g, wantLook.y + (wantEye.y - wantLook.y) * Math.max(g, 0.5), wantLook.z + (wantEye.z - wantLook.z) * g);
      if (mode === "play" && !driving) {
        // in a tight room the camera climbs and looks down past the player, instead of into their hair
        const h = Math.hypot(wantEye.x - wantLook.x, wantEye.z - wantLook.z);
        const lack = clamp(1.7 - h, 0, 1.5);
        wantEye.y += lack * 1.1;
        wantLook.x += Math.sin(yaw) * lack * 0.9;
        wantLook.z += Math.cos(yaw) * lack * 0.9;
        wantLook.y -= lack * 0.35;
      }
    }
    const indoors = wantEye.z < 0.1 && wantEye.x > -11.2 && wantEye.x < 18.6;
    if (indoors) wantEye.y = Math.min(wantEye.y, 3.25);
    wantEye.y = Math.max(wantEye.y, 0.35);
    const ke = damp(mode === "play" ? (driving ? 7 : 14) : 5, dt);
    eye.lerp(wantEye, ke);
    look.lerp(wantLook, damp(mode === "play" ? (driving ? 9 : 18) : 5, dt));
    camera.position.copy(eye);
    if (shake > 0) {
      shake = Math.max(0, shake - dt);
      camera.position.x += (Math.random() - 0.5) * shake * 0.3;
      camera.position.y += (Math.random() - 0.5) * shake * 0.3;
    }
    camera.lookAt(look);
    // a wider view when going fast
    const rush = driving ? clamp(Math.abs(car.v) / 13, 0, 1) * 10 : (drive.run ?? 0) * speed > 3 ? 5 : 0;
    camera.fov += ((mode === "selfie" ? 46 : 58 + rush) - camera.fov) * damp(4, dt);
    camera.updateProjectionMatrix();
    house.sky.position.copy(eye);

    // indoors the light is softer and warmer
    const inside = clamp((0.6 - drive.at.z) / 3, 0, 1);
    sun.intensity = 3.3 - 1.0 * inside;
    air.intensity = 0.6 + 0.15 * inside;
    scene.environmentIntensity = 0.52 + 0.12 * inside;
    gl.toneMappingExposure = 1.0 + 0.08 * inside;
    for (const lamp of house.lamps) lamp.intensity = 2.8 * inside;

    drawLabels(width, height);

    tick += dt;
    if (tick > 0.12) {
      tick = 0;
      o.hooks.current.onTick({
        x: drive.at.x,
        z: drive.at.z,
        yaw: drive.at.yaw,
        view: yaw,
        zone: zoneAt(drive.at.x, drive.at.z),
        npcs: cast.npcs.map((n) => ({ x: n.at.x, z: n.at.z, kind: n.kind, id: n.id })),
        seated: Boolean(seatAt),
        buff,
        driving,
        held,
        left,
        music: Boolean(music),
      });
    }
  }

  /** What a click at (sx, sy) on the canvas points at: people first, then things, within sight. */
  function pick(sx: number, sy: number, width: number, height: number) {
    let best: Target | null = null,
      score = 70;
    for (const t of targets) {
      const far = Math.hypot(t.x - drive.at.x, t.z - drive.at.z);
      if (far > 14 || (far > 4 && sight(grid, drive.at.x, drive.at.z, t.x, t.z) < 0.97)) continue;
      const lift = t.npc?.at.y ?? 0;
      // the body and the name tag above it both count
      for (const y of t.npc ? [(t.npc.seated ? 1.05 : 1.3) + lift, t.y + 0.15 + lift] : t.kind === "guide" ? [guide.position.y] : [t.y * 0.6, t.y]) {
        tmp.set(t.x, y, t.z).project(camera);
        if (tmp.z > 1 || tmp.z < -1) continue;
        const d = Math.hypot(((1 + tmp.x) * width) / 2 - sx, ((1 - tmp.y) * height) / 2 - sy) * (t.npc || t.kind === "guide" ? 0.8 : t.kind === "chair" ? 1.4 : 1);
        if (d < score) {
          score = d;
          best = t;
        }
      }
    }
    return best ? { target: best, near: Math.hypot(best.x - drive.at.x, best.z - drive.at.z) <= best.r + 0.8 } : null;
  }
  /** Uses something the player clicked on, turning to face it. */
  function use(t: Target) {
    if (seatAt || driving) return;
    if (t.kind !== "guide") drive.at.yaw = Math.atan2(t.x - drive.at.x, t.z - drive.at.z);
    prompt = t;
    interact();
  }

  /** Uses what is in reach. Seats, the car and the jukebox are handled here; the rest is the page's to show. */
  function interact() {
    const t = prompt;
    if (!t) return;
    if ((t.kind === "seat" || t.kind === "chair") && t.seat) {
      sitDown(t as Target & { seat: Spot });
      return;
    }
    if (t.kind === "car") {
      enterCar();
      return;
    }
    if (t.kind === "jukebox") toggleMusic();
    if (t.kind === "bell") ring();
    o.hooks.current.onEvent({ type: "use", target: t });
  }

  return {
    root,
    grid,
    plan2d,
    targets,
    npcs: cast.npcs,
    frame,
    interact,
    pick,
    use,
    say,
    standUp,
    exitCar,
    /** play: walking; talk: facing someone; ui: a dialog has the keyboard; selfie: the camera turns round. */
    setMode(m: Mode, who: Target | null = null) {
      mode = m;
      talkTo = m === "talk" ? who : null;
      focusNpc = m === "talk" && who?.npc ? who.npc.id : null;
      guideHold = m === "talk" && who?.kind === "guide" ? { x: guide.position.x, z: guide.position.z } : null;
      if (m === "talk") for (let i = bubbles.length - 1; i >= 0; i--) if (bubbles[i].who === "guide" || bubbles[i].who === who?.id) bubbles.splice(i, 1);
      if (m !== "play") vel.set(0, 0);
    },
    /** The guide pulses as it speaks. */
    speak(seconds = 1.6) {
      guideTalk = seconds;
    },
    emote(npcId: string, kind: "wave" | "hop") {
      const n = cast.npcs.find((p) => p.id === npcId);
      if (!n) return;
      if (kind === "wave") n.wave = 1.4;
      else n.hop = 0.6;
    },
    cheer: ring,
    /** Puts something in the player's hand (or empties it). */
    hold,
    held: () => held,
    setPins(p: Pin[]) {
      pins = p;
    },
    inviteGuest: () => cast.inviteGuest(),
    teleport(x: number, z: number, face = drive.at.yaw) {
      if (driving) exitCar();
      seatAt = null;
      sit = 0;
      drive.at.x = x;
      drive.at.z = z;
      drive.at.y = ground(z);
      drive.at.yaw = face;
      yaw = face;
      vel.set(0, 0);
      eye.set(x - Math.sin(face) * 3, 2.4, z - Math.cos(face) * 3);
    },
    setMarker(m: { x: number; z: number; y?: number } | null) {
      marker = m ? { x: m.x, z: m.z, y: m.y ?? 2.6 } : null;
    },
    /** The picture on screen now, as a PNG data URL. */
    photo() {
      gl.render(scene, camera);
      return gl.domElement.toDataURL("image/png");
    },
    where: () => ({ x: drive.at.x, z: drive.at.z }),
    /** Where the player is and which way they and the camera face, read live every frame (for the minimap). */
    live: () => ({ x: drive.at.x, z: drive.at.z, yaw: drive.at.yaw, view: yaw }),
    carAt: () => ({ x: car.x, z: car.z }),
    milan: MILAN,
    bounds: BOUNDS,
    jukebox: { x: jx, z: jz },
    cleanup() {
      music?.();
      motor?.stop();
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
      sun.dispose();
      for (const el of pool) el.remove();
      dispose(root);
    },
  };
}
export type World = ReturnType<typeof createWorld>;
