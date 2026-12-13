"use client";
import { useLayoutEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { people } from "./people";
import { building } from "./building";
import { STRIDE, type Drive } from "./figures";
import { dispose, PI } from "./geometry";
import { MILAN, type Copy, type Plan, type Spot } from "./plan";

// arrival: the whole house from above, a flight down to the street, the member walks in and looks at the
// green wall, the camera flies down the aisle to their room, they come in and sit. table: the camera rests over the circle.
export type Stage = { mode: "arrival" | "table"; run: number };
export type Cue = "rise" | "door" | "step" | "sit";
export type Pin = { x: number; y: number };
export type View = { points: Record<string, Pin>; width: number; height: number; run: number; aerial: boolean };
type Props = {
  project: (view: View) => void;
  plan: Plan;
  sign: Copy["house3d"]["signs"];
  stage: Stage;
  /** The guest has been invited: they are in the room, and walk in if it happens while the page is open. */
  guestIn: boolean;
  /** The two people of the exchange pointed at: the room dims around them. */
  lit?: string[] | null;
  /** The member has sat down: the arrival is over. */
  onArrived: () => void;
  /** Moments worth a sound. */
  onCue: (cue: Cue) => void;
};
const clamp = T.MathUtils.clamp;
const ease = (t: number) => {
  const a = clamp(t, 0, 1);
  return a * a * (3 - 2 * a);
};
const turnTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

// ---- the guest's way in ----
const STROLL = 1.45, // their walk, metres per second: three or four steps and they are in
  AWAY: Spot = { x: 0, z: 900, yaw: 0 }; // out of the house, beyond anything a camera sees
/**
 * The invited guest comes in from the aisle at the corner of the room nearest the camera (the glass there
 * is not drawn at the table), stops at the open seat, turns to the table and waves.
 * Everything is a function of the seconds since they set off, so it can be held at any moment.
 */
function entrance(spot: Spot) {
  const way = new T.CatmullRomCurve3(
    [
      [spot.x - 1.4, spot.z + 0.57],
      [spot.x - 0.7, spot.z + 0.2],
      [spot.x, spot.z],
    ].map(([x, z]) => new T.Vector3(x, 0, z)),
    false,
    "centripetal",
  );
  const length = way.getLength(),
    go = 0.3,
    halt = 0.45,
    walk = length / STROLL + (go + halt) / 2; // seconds on their feet
  const gone = (u: number) => {
    if (u <= 0) return 0;
    if (u < go) return (STROLL * u * u) / (2 * go);
    if (u < walk - halt) return STROLL * (u - go / 2);
    if (u < walk) return length - (STROLL * (walk - u) ** 2) / (2 * halt);
    return length;
  };
  const p = new T.Vector3(),
    d = new T.Vector3();
  way.getTangentAt(1, d);
  const last = Math.atan2(d.x, d.z),
    round = turnTo(last, spot.yaw); // the turn to the table, made on the spot
  const turned = (u: number) => ease((u - walk + 0.25) / 0.6);
  return {
    /** Seconds until they stand at their place. */
    walk,
    /** Sets the guest at u seconds in. Returns how much the circle looks at them and waves back. */
    at(u: number, drive: Drive & { at: Spot }) {
      const s = gone(u),
        k = clamp(s / length, 0, 1);
      way.getPointAt(k, p);
      way.getTangentAt(k, d);
      const speed = (gone(u + 0.02) - gone(u - 0.02)) / 0.04,
        turning = (Math.abs(round) * (turned(u + 0.02) - turned(u - 0.02))) / 0.04,
        effort = speed + 0.3 * turning;
      drive.at.x = p.x;
      drive.at.z = p.z;
      drive.at.yaw = Math.atan2(d.x, d.z) + round * turned(u);
      drive.step = (2 * PI * (s + 0.3 * Math.abs(round) * turned(u))) / STRIDE;
      drive.walk = clamp(effort / 0.5, 0, 1);
      drive.reach = effort > 1e-4 ? speed / effort : 1;
      drive.greet = Math.sin(ease((u - walk + 0.3) / 1.5) * PI);
      return {
        pull: ease((u - 0.3) / 0.6) * (1 - ease((u - walk - 1.1) / 0.9)),
        back: Math.sin(ease((u - walk - 0.15) / 1.4) * PI),
      };
    },
  };
}

// ---- the arrival, in seconds ----
const HOLD = 2.3, // the house from above
  DIVE = 3.2, // the flight down to the street
  LAND = HOLD + DIVE,
  SPEED = 1.35, // the member's walk, metres per second
  GO = 0.45,
  HALT = 0.5,
  LOOK = 1.2, // in front of the green wall
  FLIGHT = 4.6, // down the aisle
  TURN = 1.25, // turning to the chair and sitting down on it
  SWIVEL = 0.9,
  RISE = 2.1;
const RATE = 120;

/** Where the member and their chair are at every moment of the arrival. */
function choreography(seat: Spot) {
  const curve = (points: [number, number][]) => {
    const c = new T.CatmullRomCurve3(
      points.map(([x, z]) => new T.Vector3(x, 0, z)),
      false,
      "centripetal",
    );
    c.arcLengthDivisions = 400;
    return c;
  };
  // in from the street and round to the green wall; off down the aisle; into the room, to the front of the chair
  const w1 = curve([
      [0.5, 2.2],
      [0.5, 1.0],
      [0.5, -0.6],
      [0.55, -1.7],
      [0.78, -2.6],
      [1.05, -2.95],
    ]),
    w2 = curve([
      [1.05, -2.95],
      [0.95, -3.7],
      [0.5, -5.2],
      [0.15, -7.5],
      [0.1, -13],
    ]),
    w3 = curve([
      [0.95, seat.z + 3.0],
      [1.0, seat.z + 1.7],
      [1.2, seat.z + 0.82],
      [MILAN.glass, seat.z + 0.22],
      [MILAN.glass + 0.55, seat.z + 0.14],
      [MILAN.glass + 0.9, seat.z + 0.02],
    ]);
  const l1 = w1.getLength(),
    l2 = w2.getLength(),
    l3 = w3.getLength();
  const span = (l: number) => l / SPEED + (GO + HALT) / 2;
  const T1 = LAND - 0.9,
    WALL = T1 + span(l1),
    T2 = WALL + LOOK,
    FLY = T2 - 0.2,
    DOOR = FLY + FLIGHT,
    T3 = DOOR - 0.7, // they set off down the last of the aisle from beside the camera, out of the picture
    TS = T3 + span(l3),
    SEATED = TS + TURN,
    END = TS + 0.9 + RISE;
  /** Metres walked a time after setting off, easing in and out. */
  const walked = (u: number, l: number, stop = true) => {
    const all = span(l);
    if (u <= 0) return 0;
    if (u < GO) return (SPEED * u * u) / (2 * GO);
    if (!stop || u < all - HALT) return Math.min(l, SPEED * (u - GO / 2));
    if (u < all) return l - (SPEED * (all - u) ** 2) / (2 * HALT);
    return l;
  };
  // The chair is turned out to the door: the member sits down on it sideways and swivels in to the table.
  const out: Spot = { x: MILAN.glass + 0.9, z: seat.z - 0.4, yaw: 0 };
  const p = new T.Vector3(),
    d = new T.Vector3();
  const n = Math.ceil(END * RATE) + 2;
  const track = { x: new Float32Array(n), z: new Float32Array(n), yaw: new Float32Array(n), sit: new Float32Array(n), step: new Float32Array(n), walk: new Float32Array(n), reach: new Float32Array(n), cx: new Float32Array(n), cz: new Float32Array(n), cyaw: new Float32Array(n) };
  let yaw = PI,
    step = 0,
    walk = 0,
    reach = 1,
    px = 0.5,
    pz = 2.2;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    let x = 0.5,
      z = 2.2,
      face = PI,
      sit = 0,
      jump = i === 0;
    const on = (c: T.CatmullRomCurve3, s: number, l: number) => {
      const k = clamp(s / l, 0, 1);
      c.getPointAt(k, p);
      c.getTangentAt(k, d);
      x = p.x;
      z = p.z;
      face = Math.atan2(d.x, d.z);
    };
    let chairX = out.x,
      chairZ = out.z,
      chairYaw = out.yaw;
    if (t < T1) {
      // waiting on the pavement
    } else if (t < T2) {
      on(w1, walked(t - T1, l1), l1);
      if (t > WALL - 0.35) face = PI / 2;
    } else if (t < T3) on(w2, walked(t - T2, l2, false), l2);
    else if (t < TS) {
      jump = t - T3 < 1 / RATE;
      on(w3, walked(t - T3, l3), l3);
    } else {
      // turn their back to the chair and sit; then the chair turns to the table and rolls in
      const down = ease((t - TS - 0.3) / (TURN - 0.3)),
        k = ease((t - SEATED + 0.15) / SWIVEL);
      on(w3, l3, l3);
      face = 0;
      x += (out.x - x) * down;
      z += (out.z - z) * down;
      sit = down;
      chairX = out.x + (seat.x - out.x) * k;
      chairZ = out.z + (seat.z - out.z) * k;
      chairYaw = out.yaw + turnTo(out.yaw, seat.yaw) * k;
      if (k > 0) {
        x = chairX;
        z = chairZ;
        face = chairYaw;
      }
    }
    // The body turns as fast as a person does, not as fast as the path does.
    const dt = 1 / RATE;
    if (jump || t >= SEATED - 0.15) yaw = face;
    else yaw += turnTo(yaw, face) * (1 - Math.exp(-dt * (t < TS ? 7 : 5.5)));
    const moved = jump ? 0 : Math.hypot(x - px, z - pz),
      turned = jump || i === 0 ? 0 : Math.abs(turnTo(track.yaw[i - 1], yaw));
    const effort = moved + 0.3 * turned;
    step += (2 * PI * effort) / STRIDE;
    const blend = 1 - Math.exp(-dt * 11);
    walk += (clamp(effort / dt / 0.5, 0, 1) - walk) * blend;
    reach += ((effort > 1e-6 ? moved / effort : reach) - reach) * blend;
    if (jump) {
      walk = clamp(moved / dt / 0.5, 0, 1);
      reach = 1;
    }
    px = x;
    pz = z;
    track.x[i] = x;
    track.z[i] = z;
    track.yaw[i] = yaw;
    track.sit[i] = sit;
    track.step[i] = step;
    track.walk[i] = walk * (1 - sit);
    track.reach[i] = reach;
    track.cx[i] = chairX;
    track.cz[i] = chairZ;
    track.cyaw[i] = chairYaw;
  }
  return { track, n, T1, WALL, T2, FLY, DOOR, T3, TS, SEATED, END };
}

type Key = { t: number; eye: T.Vector3; target: T.Vector3; fov: number };

function create(plan: Plan, sign: Props["sign"], camera: T.PerspectiveCamera, gl: T.WebGLRenderer, scene: T.Scene) {
  const house = building(plan, sign),
    root = house.root;
  const cast = people(plan);
  root.add(cast.group);
  // light: the room's own bounce, a sun, the sky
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
  const air = new T.HemisphereLight("#e6f0fa", "#b9ac98", 0.5);
  root.add(sun, sun.target, air);
  // Parts of the picture come and go: the ceiling and the near walls for the views from above,
  // the street for the view of the house alone, the room's glass when the camera rests over the table.
  const fader = (group: T.Object3D) => {
    const parts: { m: T.Material; opacity: number; clear: boolean }[] = [];
    group.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const m = o.material as T.Material;
      parts.push({ m, opacity: m.opacity, clear: m.transparent });
      if (m.depthWrite) o.renderOrder = -1;
    });
    let shown = -1;
    return (k: number) => {
      if (k === shown) return;
      shown = k;
      group.visible = k > 0.004;
      for (const { m, opacity, clear } of parts) {
        m.opacity = opacity * k;
        const see = clear || k < 1;
        if (m.transparent !== see) {
          m.transparent = see;
          m.needsUpdate = true;
        }
      }
    };
  };
  const ceiling = fader(house.roof),
    walls = fader(house.edge),
    glass = fader(house.near),
    street = fader(house.street),
    flats = fader(house.upper),
    sky = fader(house.sky);

  const chair = plan.main.seats[plan.main.seats.length - 1];
  const act = choreography(chair),
    { track, END } = act;
  const me: Drive & { at: Spot } = { at: { x: 0, z: 0, yaw: 0 } };
  const chairAt: Spot = { x: 0, z: 0, yaw: 0 };
  // The guest is out of the house until invited. Invited while the page is open, they walk in; invited before, they are simply there.
  const visitor: Drive & { at: Spot } = { at: { ...AWAY } };
  const entry = plan.guest ? entrance(plan.guestSpot) : null;
  // The open seat itself: a dashed ring on the floor where the guest will stand, until they do.
  const openSeat = new T.Group();
  if (plan.guest) {
    const dash = new T.MeshBasicMaterial({ color: "#b26a00", transparent: true, opacity: 0.7, side: T.DoubleSide });
    for (let i = 0; i < 14; i++) {
      const mesh = new T.Mesh(new T.RingGeometry(0.31, 0.345, 5, 1, (i * 2 * PI) / 14, (1.15 * PI) / 14), dash);
      mesh.rotation.x = -PI / 2;
      openSeat.add(mesh);
    }
    openSeat.position.set(plan.guestSpot.x, 0.02, plan.guestSpot.z);
    root.add(openSeat);
  }
  // ---- the light on an exchange: the picture dims except around the two people it joins ----
  // Drawn here, on every frame of the 3D itself, so it moves with the picture and never lags behind it.
  const SPOTS = 6;
  const veil = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        who: { value: Array.from({ length: SPOTS }, () => new T.Vector3()) }, // where on the screen, and how lit
        reach: { value: new T.Vector2(1, 1) },
        dark: { value: 0 },
      },
      vertexShader: "varying vec2 p; void main() { p = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `
        uniform vec3 who[${SPOTS}];
        uniform vec2 reach;
        uniform float dark;
        varying vec2 p;
        void main() {
          float shade = 1.0;
          for (int i = 0; i < ${SPOTS}; i++) shade *= 1.0 - who[i].z * (1.0 - smoothstep(0.5, 1.0, length((p - who[i].xy) / reach)));
          gl_FragColor = vec4(0.06, 0.06, 0.065, 0.55 * dark * shade);
        }`,
    }),
  );
  veil.frustumCulled = false;
  veil.renderOrder = 1000;
  veil.visible = false;
  root.add(veil);
  const spots = veil.material.uniforms.who.value as T.Vector3[];
  let came: number | null = null, // seconds since the guest set off; null while they are out
    wasIn: boolean | null = null,
    pinned = NaN; // the moment of the guest's the page was last told about
  /** The member and their chair at a moment of the arrival. Returns how many steps they have taken. */
  function member(t: number) {
    const f = clamp(t * RATE, 0, act.n - 1.001),
      i = Math.floor(f),
      k = f - i;
    const mix = (a: Float32Array) => a[i] + (a[i + 1] - a[i]) * k;
    // across the cut to the far end of the aisle there is nothing to blend
    const cut = Math.abs(track.z[i + 1] - track.z[i]) > 1;
    me.at.x = cut ? track.x[i] : mix(track.x);
    me.at.z = cut ? track.z[i] : mix(track.z);
    me.at.yaw = track.yaw[i] + turnTo(track.yaw[i], track.yaw[i + 1]) * k;
    me.sit = mix(track.sit);
    me.step = mix(track.step);
    me.walk = mix(track.walk);
    me.reach = mix(track.reach);
    chairAt.x = mix(track.cx);
    chairAt.z = mix(track.cz);
    chairAt.yaw = mix(track.cyaw);
    return me.walk > 0.5 ? Math.floor(me.step / PI + 0.35) : -1;
  }

  // ---- the camera: one curve through these moments, so there is never a cut ----
  const overview = new T.Vector3(4.0, 0, -23),
    aerial = new T.Vector3(),
    tableEye = new T.Vector3(),
    tableTarget = new T.Vector3();
  let keys: Key[] = [];
  function shots(aspect: number) {
    aerial.set(0.625, 0.776, 0.098).normalize().multiplyScalar(Math.max(50, 80 / aspect)).add(overview);
    const reach = Math.max(6.1, 4.3 / aspect + 3.4);
    // A tall frame takes a longer view: it aims lower, so the picture never reaches above the brick wall.
    tableTarget.set(MILAN.x + 0.25, Math.min(1.0, 4.1 - 0.368 * reach), -MILAN.d);
    tableEye.set(tableTarget.x - reach * 0.74, tableTarget.y + reach * 0.67, tableTarget.z);
    const key = (t: number, e: [number, number, number], g: [number, number, number], fov: number): Key => ({ t, eye: new T.Vector3(...e), target: new T.Vector3(...g), fov });
    const far = aerial.clone().sub(overview).multiplyScalar(1.05).add(overview);
    const list: Key[] = [
      { t: 0, eye: far, target: overview.clone(), fov: 44 },
      { t: HOLD, eye: aerial.clone(), target: overview.clone(), fov: 44 },
      // out over the street and round to face the front of the house
      key(HOLD + DIVE * 0.36, [20, 25, 8.5], [3, 1.5, -7], 44),
      key(HOLD + DIVE * 0.7, [7, 8.5, 9.6], [1.2, 1.6, -2], 46),
    ];
    // behind the member along the pavement and through the door
    for (let t = LAND; t < act.WALL - 0.5; t += 0.6) {
      member(t);
      const outside = ease((me.at.z + 0.4) / 2.2);
      // a little to their left and above, so the way ahead shows over their shoulder
      list.push(key(t, [0.22 + 0.75 * outside, 2.08 - 0.26 * outside, me.at.z + 2.65 + 1.05 * outside], [0.5 + 0.3 * me.at.x, 1.16 + 0.14 * outside, me.at.z - 3], 48));
    }
    list.push(
      // over their shoulder at the green wall and its logo
      key(act.WALL + 0.25, [-0.9, 1.95, -2.2], [4.1, 1.3, -2.45], 44),
      key(act.FLY + 0.1, [-0.8, 1.95, -2.35], [4.1, 1.3, -2.5], 44),
      // round to the aisle and down it, under the ducts
      key(act.FLY + FLIGHT * 0.21, [-0.35, 2.12, -4.3], [1.0, 1.5, -11.5], 50),
      key(act.FLY + FLIGHT * 0.42, [0.15, 2.2, -12.5], [0.25, 1.55, -24], 52),
      key(act.FLY + FLIGHT * 0.64, [0.15, 2.2, -26.5], [0.35, 1.5, -38], 52),
      // past the wall of the dining room before turning to the room
      key(act.FLY + FLIGHT * 0.84, [-0.95, 2.0, -39.6], [0.6, 1.4, -46.5], 50),
      // across the aisle from the door of their room, watching them come in
      key(act.DOOR, [-1.5, 1.88, chair.z + 0.5], [4.0, 1.15, chair.z], 47),
      key(act.TS, [-1.25, 1.9, chair.z + 0.38], [4.0, 1.1, chair.z], 46),
      key(act.TS + 0.9, [-1.1, 2.0, chair.z + 0.3], [4.05, 1.08, chair.z], 45),
      { t: END, eye: tableEye.clone(), target: tableTarget.clone(), fov: 40 },
    );
    keys = list;
  }
  const m0 = new T.Vector3(),
    m1 = new T.Vector3();
  /** A point on the curve through one field of the keys, leaving and reaching each key at the pace of its neighbours. */
  function along(t: number, field: "eye" | "target", into: T.Vector3) {
    let i = 0;
    while (i < keys.length - 2 && keys[i + 1].t <= t) i++;
    const a = keys[i],
      b = keys[i + 1],
      before = keys[Math.max(0, i - 1)],
      after = keys[Math.min(keys.length - 1, i + 2)];
    const h = b.t - a.t,
      u = clamp((t - a.t) / h, 0, 1),
      u2 = u * u,
      u3 = u2 * u;
    // The ends of the curve, and the keys on either side of a rest, are places to stop.
    if (i === 0 || i === 1) m0.set(0, 0, 0);
    else m0.subVectors(b[field], before[field]).multiplyScalar(h / (b.t - before.t));
    if (i >= keys.length - 2 || i === 0) m1.set(0, 0, 0);
    else m1.subVectors(after[field], a[field]).multiplyScalar(h / (after.t - a.t));
    return into
      .copy(a[field])
      .multiplyScalar(2 * u3 - 3 * u2 + 1)
      .addScaledVector(m0, u3 - 2 * u2 + u)
      .addScaledVector(b[field], 3 * u2 - 2 * u3)
      .addScaledVector(m1, u3 - u2);
  }
  function lens(t: number) {
    let i = 0;
    while (i < keys.length - 2 && keys[i + 1].t <= t) i++;
    const a = keys[i],
      b = keys[i + 1];
    return a.fov + (b.fov - a.fov) * ease((t - a.t) / (b.t - a.t));
  }

  /** Everything is drawn once, small and unseen, see-through and solid, so nothing is compiled or loaded mid-flight. */
  function prepare() {
    const unseen = new T.WebGLRenderTarget(32, 32);
    camera.position.set(4, 230, 80);
    camera.lookAt(4, 0, -21);
    camera.near = 1;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    house.sky.position.copy(camera.position);
    house.contact.visible = true;
    gl.setRenderTarget(unseen);
    for (const k of [0.5, 1]) {
      for (const layer of [ceiling, walls, glass, street, flats, sky]) layer(k);
      gl.render(scene, camera);
    }
    gl.setRenderTarget(null);
    unseen.dispose();
  }

  let lastRun = -1,
    warmed = false,
    t = 0,
    // The people's own clock: it never restarts, so nobody jumps pose when the arrival hands over.
    clock = 0,
    lastWidth = 0,
    lastHeight = 0,
    lastStep = -1,
    arrived = false,
    overlay: "none" | "aerial" | "table" = "none";
  const cued = new Set<Cue>();
  const previousView = new T.Matrix4();
  const target = new T.Vector3(),
    eye = new T.Vector3(),
    tmp = new T.Vector3();
  // Where the camera was when the arrival ended, so the table view eases in instead of cutting.
  const fromEye = new T.Vector3(),
    fromTarget = new T.Vector3();
  let fromFov = 0,
    easeIn = false,
    eased = 0; // when the glide to the table's view began
  const sunny = new T.Color("#fff3df"),
    warm = new T.Color("#ffe4c0");

  function frame(dt: number, { stage, guestIn, lit, onArrived, onCue, project }: Props, width: number, height: number) {
    const { mode, run } = stage;
    if (!warmed) {
      warmed = true;
      prepare();
    }
    const reset = lastRun !== run;
    if (reset) {
      easeIn = lastRun !== -1 && mode === "table";
      fromEye.copy(camera.position);
      fromTarget.copy(target);
      fromFov = camera.fov;
      lastRun = run;
      t = 0;
      eased = 0;
      lastStep = -1;
      arrived = false;
      overlay = "none";
      cued.clear();
    }
    t += Math.min(0.08, dt);
    clock += Math.min(0.08, dt);
    // Rehearsal only: window.__t holds the arrival at one moment, to look at it.
    const held = process.env.NODE_ENV === "production" ? undefined : (window as unknown as { __t?: number }).__t;
    if (typeof held === "number") t = held;
    const changed = reset || width !== lastWidth || height !== lastHeight;
    // The frame changed shape at the table (it settles into the dashboard): glide to the view that fits it, never jump there.
    if (changed && !reset && mode === "table") {
      easeIn = true;
      fromEye.copy(camera.position);
      fromTarget.copy(target);
      fromFov = camera.fov;
      eased = t;
    }
    if (changed) shots(width / height);
    lastWidth = width;
    lastHeight = height;
    const once = (cue: Cue, when: number) => {
      if (t >= when && !cued.has(cue)) {
        cued.add(cue);
        onCue(cue);
      }
    };
    const arriving = mode === "arrival" && t < END;

    // the member, their chair, and the circle that looks up when they come in
    const steps = member(arriving ? t : END);
    let greet = arriving ? Math.sin(ease((t - act.T3 - 0.5) / 2.4) * PI) : 0,
      attention = arriving ? ease((t - act.T3 - 0.3) / 0.7) * (1 - ease((t - act.SEATED - 0.4) / 1.2)) : 0;

    // the guest: a beat after the invitation (the dialog is closing), in from the corner, a wave, and the circle waves back
    if (wasIn === null) came = guestIn ? 1e3 : null;
    else if (guestIn !== wasIn) came = guestIn ? -0.3 : null;
    wasIn = guestIn;
    if (came !== null) came += Math.min(0.08, dt);
    const here = entry !== null && came !== null && came >= 0;
    let pull = 0;
    if (here) {
      const they = entry.at(came!, visitor);
      pull = they.pull;
      if (!arriving) {
        greet = they.back;
        attention = pull;
      }
    } else Object.assign(visitor.at, AWAY);
    openSeat.visible = !here;
    me.watch = visitor.at;
    me.attention = arriving ? 0 : pull;

    // the camera, and what it should see
    let fov = 40,
      roofed = 0,
      edged = 1,
      fronted = 0,
      outdoors = 1,
      inside = 1,
      near = 0.12;
    eye.copy(tableEye);
    target.copy(tableTarget);
    if (arriving) {
      along(t, "eye", eye);
      along(t, "target", target);
      fov = lens(t);
      if (t < LAND) {
        // from above the house stands alone, open; on the way down its roof, its street and the flats over it return
        const k = (t - HOLD) / DIVE;
        // the roof closes once the camera is down in the street, where nobody sees it happen
        roofed = ease((k - 0.62) / 0.2);
        edged = roofed;
        outdoors = ease(k / 0.16);
        inside = 0.3 * (1 - ease(k / 0.6));
        near = eye.y > 12 ? 2 : 0.12;
      } else {
        const rise = (t - (END - RISE)) / RISE;
        roofed = 1 - ease(rise / 0.42);
        inside = ease((0.6 - eye.z) / 2.6);
      }
      fronted = 1 - ease((t - (END - RISE) + 0.2) / (RISE * 0.32));
      once("rise", HOLD);
      once("door", act.T1 + 0.55);
      once("sit", act.SEATED - 0.45);
    }
    // the leaf swings right back against the inside wall, clear of the way in and of the view
    house.door.rotation.y = (-PI / 2) * 1.66 * (arriving ? ease((t - act.T1 - 0.55) / 1.3) : 0);
    ceiling(roofed);
    walls(edged);
    glass(fronted);
    street(outdoors);
    flats(outdoors);
    sky(outdoors);
    house.contact.visible = outdoors < 0.5;
    // a footfall each time a heel lands, while the member is in the picture
    if (arriving && steps >= 0 && (t < act.T2 + 0.6 || t > act.DOOR)) {
      if (steps !== lastStep && lastStep !== -1) onCue("step");
      lastStep = steps;
    } else lastStep = -1;
    if (mode === "arrival" && !arrived && t >= END) {
      arrived = true;
      onArrived();
    }
    if (easeIn && mode === "table" && t - eased < 1.1) {
      const k = ease((t - eased) / 1.1);
      eye.lerpVectors(fromEye, eye, k);
      target.lerpVectors(fromTarget, target, k);
      fov = fromFov + (fov - fromFov) * k;
    }
    // out in the street the day is bright and cool; indoors it is softer and warmer
    sun.intensity = 3.3 - 1.1 * inside;
    sun.color.lerpColors(sunny, warm, inside);
    air.intensity = 0.55 + 0.1 * inside;
    scene.environmentIntensity = 0.5 + 0.08 * inside;
    gl.toneMappingExposure = 0.98 + 0.07 * inside;
    for (const lamp of house.lamps) lamp.intensity = 2.8 * inside;
    cast.animate(clock, me, chairAt, greet, attention, visitor, arriving ? me.at : visitor.at);

    camera.position.copy(eye);
    camera.fov = fov;
    camera.near = near;
    camera.updateProjectionMatrix();
    camera.lookAt(target);
    camera.updateMatrixWorld();
    house.sky.position.copy(eye);

    // the light on the exchange pointed at: quick to come and go, and from one pair to the next it crosses over
    const on = !arriving && lit ? lit : null,
      uniforms = veil.material.uniforms,
      was = uniforms.dark.value as number,
      quick = 1 - Math.exp(-Math.min(0.08, dt) * 22);
    uniforms.dark.value = was + ((on ? 1 : 0) - was) * quick;
    veil.visible = uniforms.dark.value > 0.004;
    if (veil.visible) {
      // a seated person on the screen, measured down from the pin over their head
      uniforms.reach.value.set((0.2 * height) / width, 0.3);
      plan.main.seats.slice(0, SPOTS).forEach((seat, i) => {
        const spot = spots[i],
          v = tmp.set(seat.x, 1.5, seat.z).project(camera);
        // while the light goes out the pair stays lit: only the dark around them lifts
        const want = on ? Number(on.includes(plan.circle.memberIds[i])) : spot.z;
        spot.set(v.x, v.y - 0.17, was < 0.02 ? want : spot.z + (want - spot.z) * quick);
      });
    }

    // what the page draws over the picture: the house's numbers from above, the circle's names at the table
    const above = arriving && t < HOLD + 0.4,
      seated = !arriving;
    if (above) {
      if (overlay !== "aerial" || changed) project({ points: {}, width, height, run, aerial: true });
      overlay = "aerial";
    } else if (seated) {
      // The guest's name goes with them on the way in: until they stand still, the page hears about every step.
      const moment = !here ? (came === null ? -2 : -1) : Math.min(came!, entry.walk + 0.1);
      if (overlay !== "table" || changed || moment !== pinned || !previousView.equals(camera.matrixWorld)) {
        pinned = moment;
        previousView.copy(camera.matrixWorld);
        const points: Record<string, Pin> = {};
        const pin = (id: string, x: number, y: number, z: number) => {
          const v = tmp.set(x, y, z).project(camera);
          if (v.z < 1 && v.z > -1) points[id] = { x: (width * (1 + v.x)) / 2, y: (height * (1 - v.y)) / 2 };
        };
        plan.main.seats.forEach((seat, i) => pin(plan.circle.memberIds[i], seat.x, 1.5, seat.z));
        if (plan.guest) pin("seat", plan.guestSpot.x, 1.66, plan.guestSpot.z);
        if (here) pin("guest", visitor.at.x, 1.66, visitor.at.z);
        project({ points, width, height, run, aerial: false });
      }
      overlay = "table";
    } else {
      if (overlay !== "none") project({ points: {}, width, height, run, aerial: false });
      overlay = "none";
    }
  }
  return {
    root,
    frame,
    cleanup() {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
      sun.dispose();
      dispose(root);
    },
  };
}
export default function Scene(props: Props) {
  const { scene, camera, gl } = useThree();
  const { plan, sign } = props;
  const world = useRef<ReturnType<typeof create> | null>(null);
  useLayoutEffect(() => {
    const obj = create(plan, sign, camera as T.PerspectiveCamera, gl, scene);
    world.current = obj;
    scene.add(obj.root);
    return () => {
      world.current = null;
      scene.remove(obj.root);
      obj.cleanup();
    };
  }, [scene, plan, camera, sign, gl]);
  useFrame(({ size }, dt) => world.current?.frame(dt, props, size.width, size.height));
  return <color attach="background" args={["#edeae3"]} />;
}
