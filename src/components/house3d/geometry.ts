import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const PI = Math.PI,
  black = "#242931",
  cream = "#f5f1e7",
  wood = "#c08a57",
  teal = "#08ac9f";
export function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function canvas(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void, color = true) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  paint(el.getContext("2d")!);
  const map = new T.CanvasTexture(el);
  if (color) map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
export function decal(
  parent: T.Object3D,
  map: T.Texture,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  yaw = 0,
  pitch = 0,
) {
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: T.FrontSide, toneMapped: false }),
  );
  m.position.set(x, y, z);
  m.rotation.set(pitch, yaw, 0, "YXZ");
  parent.add(m);
  return m;
}
export function lettering(str: string, fg = black, bg = "", mark = false) {
  return canvas(768, 192, (c) => {
    if (bg) {
      c.fillStyle = bg;
      c.fillRect(0, 0, 768, 192);
    }
    if (mark) {
      c.translate(str ? 12 : 293, 4);
      c.fillStyle = "#05b8b2";
      c.beginPath();
      c.moveTo(88, 0);
      c.lineTo(142, 110);
      c.quadraticCurveTo(58, 118, 0, 184);
      c.fill();
      c.fillStyle = "#00908f";
      c.beginPath();
      c.moveTo(145, 117);
      c.lineTo(178, 184);
      c.quadraticCurveTo(100, 145, 10, 184);
      c.quadraticCurveTo(66, 124, 145, 117);
      c.fill();
      c.resetTransform();
    }
    c.font = mark ? "bold 151px Arial" : "bold 106px Arial";
    c.fillStyle = fg;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(str, mark ? 472 : 384, 106, mark ? 553 : 734);
  });
}
// Every shape fills a unit box, so an instance's scale is its size in metres.
function geometries() {
  return {
    head: new RoundedBoxGeometry(1, 1, 1, 6, 0.395),
    box: new T.BoxGeometry(),
    round: new RoundedBoxGeometry(1, 1, 1, 3, 0.19),
    soft: new RoundedBoxGeometry(1, 1, 1, 3, 0.07),
    ball: new T.SphereGeometry(0.5, 20, 14),
    sphere: new T.SphereGeometry(0.5, 36, 24),
    pill: new T.CapsuleGeometry(0.5, 1, 10, 28).scale(1, 0.5, 1),
    dome: new T.SphereGeometry(0.5, 32, 14, 0, 2 * PI, 0, PI / 2),
    ring: new T.TorusGeometry(0.44, 0.06, 12, 36),
    arc: new T.TorusGeometry(0.42, 0.085, 10, 20, PI),
    gem: new T.DodecahedronGeometry(0.5),
    post: new T.CylinderGeometry(0.5, 0.5, 1, 32),
    cone: new T.CylinderGeometry(0.29, 0.5, 1, 28),
    pane: new T.BoxGeometry(),
    shadow: new T.PlaneGeometry(),
    glow: new T.BoxGeometry(),
  };
}
type Solid = keyof ReturnType<typeof geometries>;
// Built once and shared by every batch; disposing a scene only frees their buffers until the next use.
let shared: ReturnType<typeof geometries> | null = null;
// How a surface takes the light. A shape is written "sphere" or "sphere:gloss".
const finishes = {
  matte: { roughness: 0.9, metalness: 0 },
  satin: { roughness: 0.56, metalness: 0 },
  gloss: { roughness: 0.2, metalness: 0 },
  metal: { roughness: 0.42, metalness: 0.85 },
};
type Finish = keyof typeof finishes;
export type Shape = Solid | `${Solid}:${Finish}`;
export function pose(x = 0, y = 0, z = 0, yaw = 0, pitch = 0, roll = 0) {
  return new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ")).setPosition(x, y, z);
}
// One instanced draw per primitive, finish and visibility layer. Animated parts share a bone matrix.
export class Batch {
  group = new T.Group();
  private bins = new Map<Shape, { local: T.Matrix4; color: string; bone?: T.Matrix4 }[]>();
  private moving: { mesh: T.InstancedMesh; parts: { i: number; local: T.Matrix4; bone: T.Matrix4 }[] }[] = [];
  private tmp = new T.Matrix4();
  add(
    shape: Shape,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    pitch = 0,
    roll = 0,
    bone?: T.Matrix4,
  ) {
    const local = pose(x, y, z, yaw, pitch, roll).scale(new T.Vector3(w, h, d));
    if (!this.bins.has(shape)) this.bins.set(shape, []);
    this.bins.get(shape)!.push({ local, color, bone });
  }
  box = (color: string, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0) =>
    this.add("box", color, x, y, z, w, h, d, yaw);
  shade = (x: number, z: number, w: number, d: number, y = 0.012) =>
    this.add("shadow", "#ffffff", x, y, z, w, d, 1, 0, -PI / 2);
  finish() {
    const shapes = (shared ??= geometries());
    this.bins.forEach((items, key) => {
      const [solid, finish = "matte"] = key.split(":") as [Solid, Finish?];
      let material: T.Material = new T.MeshStandardMaterial(finishes[finish]);
      if (solid === "shadow")
        material = new T.MeshBasicMaterial({
          map: canvas(96, 96, (c) => {
            const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
            g.addColorStop(0, "#24180f66");
            g.addColorStop(0.55, "#27191430");
            g.addColorStop(1, "#27191400");
            c.fillStyle = g;
            c.fillRect(0, 0, 96, 96);
          }),
          transparent: true,
          depthWrite: false,
        });
      if (solid === "pane")
        material = new T.MeshStandardMaterial({ transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0.1, depthWrite: false });
      if (solid === "glow") material = new T.MeshBasicMaterial({ toneMapped: false });
      const mesh = new T.InstancedMesh(shapes[solid], material, items.length);
      const parts = [] as { i: number; local: T.Matrix4; bone: T.Matrix4 }[];
      items.forEach(({ local, color, bone }, i) => {
        mesh.setMatrixAt(i, bone ? this.tmp.multiplyMatrices(bone, local) : local);
        mesh.setColorAt(i, new T.Color(color));
        if (bone) parts.push({ i, local, bone });
      });
      if (parts.length) {
        mesh.frustumCulled = false;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        this.moving.push({ mesh, parts });
      }
      mesh.castShadow = solid !== "pane" && solid !== "shadow" && solid !== "glow";
      mesh.receiveShadow = mesh.castShadow;
      this.group.add(mesh);
    });
    this.bins.clear();
    return this.group;
  }
  update() {
    for (const { mesh, parts } of this.moving) {
      for (const p of parts) mesh.setMatrixAt(p.i, this.tmp.multiplyMatrices(p.bone, p.local));
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
export function dispose(root: T.Object3D) {
  const seen = new Set<T.BufferGeometry>();
  root.traverse((o) => {
    if (o instanceof T.Mesh) {
      if (!seen.has(o.geometry)) o.geometry.dispose();
      seen.add(o.geometry);
      for (const key of ["map", "bumpMap", "roughnessMap", "emissiveMap"]) o.material[key]?.dispose();
      o.material.dispose();
      if (o instanceof T.InstancedMesh) o.dispose();
    }
  });
}
