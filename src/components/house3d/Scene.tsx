"use client";
import { useLayoutEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as T from "three";
import { people } from "./people";
import { building } from "./building";
import { dispose, PI } from "./geometry";
import type { Copy, Plan } from "./plan";

// arrival: the member walks in from the street, the house is seen once from above,
// and they walk to their table. table: the camera rests over their circle.
export type Stage = { mode: "arrival" | "table"; run: number };
export type Cue = "door" | "step" | "rise" | "sit";
export type Pin = { x: number; y: number };
export type View = { points: Record<string, Pin>; width: number; height: number; run: number; aerial: boolean };
type Props = {
  project: (view: View) => void;
  plan: Plan;
  sign: Copy["house3d"]["signs"];
  stage: Stage;
  /** The member has sat down: the arrival is over. */
  onArrived: () => void;
  /** Moments worth a sound. */
  onCue: (cue: Cue) => void;
};
const ease = (t: number) => {
  const a = T.MathUtils.clamp(t, 0, 1);
  return a * a * (3 - 2 * a);
};
// The arrival runs a little faster than it was animated.
const SPEED = 1.3;
// Scene seconds: the entrance ends, the look from above ends, the walk ends.
const ENTRANCE = 7.72,
  ABOVE = ENTRANCE + 1.8,
  WALK = 11.9;
// The walk and the camera were animated for the Milan room; other rooms get the table view only.
const MILAN = { x: 4.18, z: -43.32 };
function create(plan: Plan, sign: Props["sign"], camera: T.PerspectiveCamera) {
  const house = building(plan, sign),
    root = house.root;
  const cast = people(plan);
  root.add(cast.group);
  const sun = new T.DirectionalLight("#fff1dc", 1.94);
  sun.position.set(-11, 25, -12);
  sun.target.position.set(3, 0, -23);
  sun.castShadow = true;
  sun.shadow.mapSize.set(3072, 3072);
  Object.assign(sun.shadow.camera, { left: -31, right: 31, top: 25, bottom: -25, near: 0.5, far: 68 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.0002;
  sun.shadow.radius = 2;
  root.add(sun, sun.target);
  const walkable = plan.main.kind === "milan";
  const shift = new T.Vector3(plan.main.x - MILAN.x, 0, plan.main.z - MILAN.z);
  let lastRun = -1,
    t = 0,
    // The people's own clock: it never restarts, so nobody jumps pose when the arrival hands over.
    clock = 0,
    lastWidth = 0,
    lastHeight = 0,
    lastStep = 0,
    arrived = false,
    wasAbove = false;
  const cued = new Set<Cue>();
  const previousView = new T.Matrix4();
  const target = new T.Vector3(),
    eye = new T.Vector3();
  // Where the camera was when the arrival ended, so the table view eases in instead of cutting.
  const fromEye = new T.Vector3(),
    fromTarget = new T.Vector3();
  let fromFov = 0,
    easeIn = false;
  const overview = new T.Vector3(4.0, 0, -23),
    aerial = new T.Vector3();
  function frame(dt: number, { stage, onArrived, onCue, project }: Props, width: number, height: number) {
    const { mode, run } = stage;
    const reset = lastRun !== run;
    if (reset) {
      easeIn = lastRun !== -1 && mode === "table";
      fromEye.copy(camera.position);
      fromTarget.copy(target);
      fromFov = camera.fov;
      lastRun = run;
      t = 0;
      lastStep = 0;
      arrived = false;
      cued.clear();
    }
    const arriving = mode === "arrival" && walkable;
    t += Math.min(0.08, dt) * (arriving ? SPEED : 1);
    clock += Math.min(0.08, dt) * (arriving ? SPEED : 1);
    const changed = reset || width !== lastWidth || height !== lastHeight;
    lastWidth = width;
    lastHeight = height;
    const once = (cue: Cue, at: number, now: number) => {
      if (now >= at && !cued.has(cue)) {
        cued.add(cue);
        onCue(cue);
      }
    };
    const aspect = width / height;
    const dist = Math.max(50, 80 / aspect);
    aerial.set(0.625, 0.776, 0.098).normalize().multiplyScalar(dist).add(overview);
    // Which part of the arrival this frame is in; u is the walk's own clock.
    const entering = arriving && t < ENTRANCE,
      above = arriving && !entering && t < ABOVE,
      walking = arriving && !entering && !above,
      u = t - ABOVE;
    house.edge.visible = !above;
    house.extra.visible = true;
    house.high.visible = (entering && t <= 5.46) || (walking && u <= 9.5);
    house.outside.visible = !above && !(entering && t > 5.6);
    house.glass.visible = entering || above || (walking && u < 9.3);
    house.door.rotation.y = (-PI / 2) * (entering ? ease((t - 0.35) / 1.22) : 1);
    const chair = plan.main.seats[plan.main.seats.length - 1];
    const point = { x: chair.x, z: chair.z, yaw: chair.yaw };
    let fov = 46,
      sit = 1,
      stride = 0,
      arrive = 0;
    // At the table: the circle from above, close enough to read who sits where. Milan has a
    // framed shot; any other table is seen from straight above its street side, clear of walls.
    if (walkable) {
      eye.set(1.37, 4.52, -43.49).add(shift);
      target.set(4.03, 1.05, -43.32).add(shift);
    } else {
      eye.set(plan.main.x, 5.6, plan.main.z + 2.3);
      target.set(plan.main.x, 0.8, plan.main.z);
    }
    if (entering) {
      const approach = ease((t - 0.76) / 3.29),
        turn = ease((t - 3.02) / 1.33),
        rise = ease((t - 5.3) / 2.36);
      eye.set(
        0.21 + 0.25 * approach - 2.29 * ease((t - 3.05) / 1.3),
        1.61 + 0.61 * turn,
        5.51 - 6.68 * approach - 1.11 * turn,
      );
      target.set(0.2 + 3.8 * turn, 1.24 + 0.38 * turn, -0.27 - 2.8 * approach + 1.36 * turn);
      eye.lerp(aerial, rise);
      target.lerp(overview, rise);
      fov = 55 - 8 * turn - 3 * rise;
      point.x = 0.46 - 0.46 * turn;
      point.z = 2.35 - 5.22 * ease((t - 0.36) / 3.45);
      point.yaw = PI - turn * 1.52;
      sit = 0;
      stride = ease((t - 0.35) / 0.48) * (1 - ease((t - 3.24) / 0.54));
      once("door", 0.3, t);
      once("rise", 5.2, t);
    } else if (above) {
      eye.copy(aerial);
      target.copy(overview);
      fov = 44;
      point.x = 0;
      point.z = -2.87;
      point.yaw = PI;
      sit = 0;
    } else if (walking && u < 11.6) {
      // Two match cuts move the tracking shot along the empty centre aisle.
      const z = u < 2.6 ? -2.87 - 1.68 * u : u < 5 ? -19.2 - (u - 2.6) * 1.68 : Math.max(-43.32, -38.22 - (u - 5) * 1.68);
      const turn = ease((u - 7.5) / 0.83),
        enter = ease((u - 8) / 2.07),
        settle = ease((u - 10) / 0.68);
      // Pass the chair back along its right edge, then reverse slightly onto the seat.
      const side = ease((u - 8.77) / 0.61) * (1 - ease((u - 9.71) / 0.44));
      point.x = (chair.x + 0.242) * enter - 0.242 * settle;
      point.z = z + 0.54 * side;
      point.yaw = PI - (turn * PI) / 2;
      stride = 1 - ease((u - 9.75) / 0.37);
      sit = settle;
      arrive = Math.sin(ease((u - 8.3) / 3.2) * PI);
      eye.set(-0.26, 1.77, z + 2.64);
      target.set(0, 1.22, z - 0.57);
      const pan = ease((u - 7.41) / 2.06),
        pull = ease((u - 9.5) / 2.1);
      eye.lerp(new T.Vector3(-0.69, 1.91, -43.15), pan).lerp(new T.Vector3(0.93, 3.39, -44.19), pull);
      target.lerp(new T.Vector3(4.03, 1.09, -43.32), pan);
      fov = 59 - 10 * pull;
      once("sit", 10, u);
    } else if (walking) {
      eye.set(0.93, 3.39, -44.19);
      target.set(4.03, 1.09, -43.32);
      fov = 49;
    }
    // A footfall each time the stride passes through the middle of its swing.
    if (stride > 0.5) {
      const step = Math.floor((9 * clock) / PI);
      if (step !== lastStep) onCue("step");
      lastStep = step;
    }
    if (mode === "arrival" && !arrived && (!walkable || u > WALK)) {
      arrived = true;
      onArrived();
    }
    if (easeIn && mode === "table" && t < 1.1) {
      const k = ease(t / 1.1);
      eye.lerpVectors(fromEye, eye, k);
      target.lerpVectors(fromTarget, target, k);
      fov = fromFov + (fov - fromFov) * k;
    }
    cast.animate(clock, true, point, sit, stride, arrive);

    camera.position.copy(eye);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.lookAt(target);
    camera.updateMatrixWorld();
    // The look from above is over: its labels go with it.
    if (wasAbove && !above) project({ points: {}, width, height, run, aerial: false });
    wasAbove = above;
    const seated = mode === "table" || (walking && u >= 11.6);
    if ((above || seated) && (changed || !previousView.equals(camera.matrixWorld))) {
      previousView.copy(camera.matrixWorld);
      const points: Record<string, Pin> = {};
      function pin(id: string, x: number, y: number, z: number) {
        const v = new T.Vector3(x, y, z).project(camera);
        if (v.z < 1 && v.z > -1) points[id] = { x: (width * (1 + v.x)) / 2, y: (height * (1 - v.y)) / 2 };
      }
      pin("room", plan.main.x, 1.06, plan.main.z);
      pin("door", 0, 1.75, -2.87);
      plan.main.seats.forEach((s, i) => pin(plan.circle.memberIds[i], s.x, 1.57, s.z));
      project({ points, width, height, run, aerial: above });
    }
  }
  return {
    root,
    frame,
    cleanup() {
      sun.dispose();
      dispose(root);
    },
  };
}
export default function Scene(props: Props) {
  const { scene, camera } = useThree();
  const { plan, sign } = props;
  const world = useRef<ReturnType<typeof create> | null>(null);
  useLayoutEffect(() => {
    const obj = create(plan, sign, camera as T.PerspectiveCamera);
    world.current = obj;
    scene.add(obj.root);
    return () => {
      world.current = null;
      scene.remove(obj.root);
      obj.cleanup();
    };
  }, [scene, plan, camera, sign]);
  useFrame(({ size }, dt) => world.current?.frame(dt, props, size.width, size.height));
  return (
    <>
      <color attach="background" args={["#edeae3"]} />
      <hemisphereLight args={["#fffaf3", "#e3cfbb", 1.87]} />

      <directionalLight position={[4, 3, -7]} intensity={0.88} color="#dceeff" />
    </>
  );
}
