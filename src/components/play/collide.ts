import * as T from "three";

// Where a person can stand, read from the house itself rather than from a list of walls:
// the scene is drawn twice from straight above and straight below into small depth images.
// A spot is blocked when something stands there (its top is above ankle height, seen from above)
// and reaches down to the floor (its underside is below head height, seen from below).
// Rugs are not obstacles (too low), balconies and tree tops are not (too high), walls, glass, tables and chairs are.

export const RES = 20; // cells per metre: thin glazing bars (0.068 m) always cover a cell centre
export const BOUNDS = { x0: -20, x1: 24, z0: -47.2, z1: 12.6 };
const TOP = 8, // the camera above, metres
  REACH = TOP + 0.5,
  BELOW = -0.3, // the camera below
  SPAN = 3;

export type Grid = {
  w: number;
  h: number;
  /** 1 where a person cannot stand. */
  blocked: Uint8Array;
  /** 1 where a wall reaches the ceiling: the camera stops in front of it. */
  wall: Uint8Array;
  /** Height of the highest surface seen from above, metres. */
  top: Float32Array;
};

function shoot(gl: T.WebGLRenderer, scene: T.Scene, camera: T.OrthographicCamera, w: number, h: number) {
  const target = new T.WebGLRenderTarget(w, h, { depthBuffer: true });
  const pixels = new Uint8Array(w * h * 4);
  const clear = gl.getClearColor(new T.Color()),
    alpha = gl.getClearAlpha();
  gl.setClearColor(0x000000, 1);
  gl.setRenderTarget(target);
  gl.clear();
  gl.render(scene, camera);
  gl.readRenderTargetPixels(target, 0, 0, w, h, pixels);
  gl.setRenderTarget(null);
  gl.setClearColor(clear, alpha);
  target.dispose();
  return pixels;
}

/** Draws the floor plan of what is in the scene now. Hidden objects do not count. */
export function survey(gl: T.WebGLRenderer, scene: T.Scene): Grid {
  const { x0, x1, z0, z1 } = BOUNDS;
  const w = Math.round((x1 - x0) * RES),
    h = Math.round((z1 - z0) * RES);
  const cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2;
  const half = [(x1 - x0) / 2, (z1 - z0) / 2];
  const depth = new T.MeshDepthMaterial({ depthPacking: T.BasicDepthPacking, side: T.FrontSide });
  const background = scene.background,
    environment = scene.environment,
    override = scene.overrideMaterial;
  scene.background = null;
  scene.environment = null;
  scene.overrideMaterial = depth;
  scene.updateMatrixWorld(true);

  // from above: screen right is +x, screen up is -z
  const above = new T.OrthographicCamera(-half[0], half[0], half[1], -half[1], 0, REACH);
  above.up.set(0, 0, -1);
  above.position.set(cx, TOP, cz);
  above.lookAt(cx, 0, cz);
  above.updateMatrixWorld();
  const a = shoot(gl, scene, above, w, h);
  // from below: screen right is -x, screen up is -z; the near plane cuts away everything under the floor
  const below = new T.OrthographicCamera(-half[0], half[0], half[1], -half[1], -BELOW - 0.005, SPAN);
  below.up.set(0, 0, -1);
  below.position.set(cx, BELOW, cz);
  below.lookAt(cx, 10, cz);
  below.updateMatrixWorld();
  const b = shoot(gl, scene, below, w, h);

  scene.background = background;
  scene.environment = environment;
  scene.overrideMaterial = override;
  depth.dispose();

  // Rows come bottom first: row 0 is the street side (largest z), as the camera's screen is oriented.
  const blocked = new Uint8Array(w * h),
    wall = new Uint8Array(w * h),
    top = new Float32Array(w * h);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const va = a[(j * w + i) * 4] / 255,
        vb = b[(j * w + (w - 1 - i)) * 4] / 255;
      const high = va > 0 ? TOP - (1 - va) * REACH : -1;
      const near = -BELOW - 0.005;
      const low = vb > 0 ? BELOW + near + (1 - vb) * (SPAN - near) : 99;
      const k = (h - 1 - j) * w + i; // stored with row 0 at the far end of the house (smallest z)
      top[k] = high;
      blocked[k] = high > 0.12 && low < 1.95 ? 1 : 0;
      wall[k] = high > 2.2 && low < 0.4 ? 1 : 0;
    }
  return { w, h, blocked, wall, top };
}

/** The cell a point falls in, or -1 outside the plan. */
export function cell(g: Grid, x: number, z: number) {
  const i = Math.floor((x - BOUNDS.x0) * RES),
    j = Math.floor((z - BOUNDS.z0) * RES);
  if (i < 0 || j < 0 || i >= g.w || j >= g.h) return -1;
  return j * g.w + i;
}

/** True when a disc of radius r at (x, z) overlaps something solid or leaves the plan. */
export function hits(g: Grid, x: number, z: number, r: number) {
  const i0 = Math.floor((x - r - BOUNDS.x0) * RES),
    i1 = Math.floor((x + r - BOUNDS.x0) * RES),
    j0 = Math.floor((z - r - BOUNDS.z0) * RES),
    j1 = Math.floor((z + r - BOUNDS.z0) * RES);
  if (i0 < 0 || j0 < 0 || i1 >= g.w || j1 >= g.h) return true;
  const r2 = (r + 0.5 / RES) ** 2;
  for (let j = j0; j <= j1; j++) {
    const dz = BOUNDS.z0 + (j + 0.5) / RES - z;
    for (let i = i0; i <= i1; i++) {
      if (!g.blocked[j * g.w + i]) continue;
      const dx = BOUNDS.x0 + (i + 0.5) / RES - x;
      if (dx * dx + dz * dz < r2) return true;
    }
  }
  return false;
}

/** How far along the line from (ax, az) to (bx, bz) one can see before a wall, 0 to 1. */
export function sight(g: Grid, ax: number, az: number, bx: number, bz: number) {
  const len = Math.hypot(bx - ax, bz - az),
    n = Math.max(1, Math.ceil(len * RES));
  for (let s = 1; s <= n; s++) {
    const k = cell(g, ax + ((bx - ax) * s) / n, az + ((bz - az) * s) / n);
    if (k < 0 || g.wall[k]) return Math.max(0, (s - 1) / n);
  }
  return 1;
}

/** The floor plan as a picture, for the map: walls dark, furniture mid, floor light. */
export function picture(g: Grid) {
  const el = document.createElement("canvas");
  el.width = g.w;
  el.height = g.h;
  const c = el.getContext("2d")!;
  const img = c.createImageData(g.w, g.h);
  for (let k = 0; k < g.w * g.h; k++) {
    const t = g.top[k];
    let rgb: [number, number, number, number];
    if (g.wall[k]) rgb = [38, 42, 46, 255];
    else if (g.blocked[k]) rgb = [150, 140, 126, 255];
    else if (t < -0.5) rgb = [0, 0, 0, 0];
    else if (t < -0.05) rgb = [196, 194, 190, 255];
    else rgb = [236, 231, 222, 255];
    img.data.set(rgb, k * 4);
  }
  c.putImageData(img, 0, 0);
  return el;
}
