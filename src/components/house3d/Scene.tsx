"use client";
import { useLayoutEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import * as T from "three";
import { people } from "./people";
import { building } from "./building";
import { dispose, PI } from "./geometry";
import { guestSpot } from "./plan";
import type { Copy, Plan, Density } from "./plan";

// auto: after an interview the arrival plays by itself (entrance, house, walk) and stops on the exchanges.
export type Stage = { step: number; run: number; density: Density; auto?: boolean };
export type Pin = { x: number; y: number };
export type View = { points: Record<string, Pin>; width: number; height: number; run: number };
type Props = {
  project: (view: View) => void;
  plan: Plan;
  sign: Copy["house3d"]["signs"];
  stage: Stage;
  advance: () => void;
};
const ease = (t: number) => {
  const a = T.MathUtils.clamp(t, 0, 1);
  return a * a * (3 - 2 * a);
};
function create(plan: Plan, sign: Props["sign"], camera: T.PerspectiveCamera, el: HTMLCanvasElement) {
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
  const controls = new OrbitControls(camera, el);
  controls.screenSpacePanning = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.15;
  controls.minPolarAngle = 0.13;
  controls.maxPolarAngle = 1.27;
  controls.minDistance = 4;
  controls.maxDistance = 108;
  controls.enabled = false;
  let lastRun = -1,
    t = 0,
    lastWidth = 0,
    lastHeight = 0,
    frames = 0,
    elapsed = 0;
  const previousView = new T.Matrix4();
  const target = new T.Vector3(),
    eye = new T.Vector3();
  const overview = new T.Vector3(4.0, 0, -23),
    aerial = new T.Vector3();
  function frame(dt: number, { stage, advance, project }: Props, width: number, height: number) {
    const { step, run, density } = stage;
    const reset = lastRun !== run;
    if (reset) {
      lastRun = run;
      t = 0;
    }
    t += Math.min(0.08, dt);
    const changed = reset || width !== lastWidth || height !== lastHeight;
    lastWidth = width;
    lastHeight = height;
    const aspect = width / height;
    const dist = Math.max(50, 80 / aspect);
    aerial.set(0.625, 0.776, 0.098).normalize().multiplyScalar(dist).add(overview);
    const map = step === 2 || step === 5;
    house.edge.visible = !map || (step === 2 && camera.position.x < 0);
    house.extra.visible = density === "full";
    house.high.visible = !map && step <= 3 && !(step === 1 && t > 5.46) && !(step === 3 && t > 9.5);
    house.outside.visible = !map && !(step === 1 && t > 5.6);
    house.glass.visible = step < 3 || step >= 5 || (step === 3 && t < 9.3);
    house.door.rotation.y = (-PI / 2) * (step === 1 ? ease((t - 0.35) / 1.22) : 1);
    const chair = plan.main.seats[plan.main.seats.length - 1];
    const point = { x: chair.x, z: chair.z, yaw: chair.yaw };
    let fov = 44,
      sit = 1,
      stride = 0,
      arrive = 0;
    if (step === 1) {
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
      if (t > 7.72) advance();
    } else if (map) {
      eye.copy(aerial);
      target.copy(overview);
    } else {
      eye.set(0.93, 3.39, -44.19);
      target.set(4.03, 1.09, -43.32);
      fov = 49;
    }
    if (step === 4) {
      eye.set(1.37, 4.52, -43.49);
      target.set(4.03, 1.05, -43.32);
      fov = 46;
    }
    if (step === 6) {
      eye.set(6.18, 2.47, -41.24);
      target.set(3.92, 1.03, -43.33);
      fov = 57;
    }
    if (step === 2) {
      point.x = 0;
      point.z = -2.87;
      point.yaw = PI;
      sit = 0;
    }
    if (step === 3 && t < 11.6) {
      // Two match cuts move the tracking shot along the empty centre aisle.
      const z = t < 2.6 ? -2.87 - 1.68 * t : t < 5 ? -19.2 - (t - 2.6) * 1.68 : Math.max(-43.32, -38.22 - (t - 5) * 1.68);
      const turn = ease((t - 7.5) / 0.83),
        enter = ease((t - 8) / 2.07),
        settle = ease((t - 10) / 0.68);
      // Pass the chair back along its right edge, then reverse slightly onto the seat.
      const side = ease((t - 8.77) / 0.61) * (1 - ease((t - 9.71) / 0.44));
      point.x = (chair.x + 0.242) * enter - 0.242 * settle;
      point.z = z + 0.54 * side;
      point.yaw = PI - (turn * PI) / 2;
      stride = 1 - ease((t - 9.75) / 0.37);
      sit = settle;
      arrive = Math.sin(ease((t - 8.3) / 3.2) * PI);
      eye.set(-0.26, 1.77, z + 2.64);
      target.set(0, 1.22, z - 0.57);
      const pan = ease((t - 7.41) / 2.06),
        pull = ease((t - 9.5) / 2.1);
      eye.lerp(new T.Vector3(-0.69, 1.91, -43.15), pan).lerp(new T.Vector3(0.93, 3.39, -44.19), pull);
      target.lerp(new T.Vector3(4.03, 1.09, -43.32), pan);
      fov = 59 - 10 * pull;
    }
    cast.animate(t, density === "full", point, sit, stride, arrive);
    if (stage.auto && ((step === 2 && t > 3) || (step === 3 && t > 12.4))) advance();

    if (changed && step === 2) {
      controls.enableDamping = false;
      controls.update();
      controls.enableDamping = true;
    }
    controls.enabled = step === 2;
    if (!controls.enabled || changed) {
      camera.position.copy(eye);
      camera.fov = fov;
      if (changed) {
        if (step === 4 || step === 6) {
          const shift = step === 4 ? Math.min(width * 0.305, 392) : Math.min(width * 0.38, 510);
          camera.setViewOffset(width, height, shift / 2, 0, width, height);
        } else camera.clearViewOffset();
      }
      camera.updateProjectionMatrix();
      camera.lookAt(target);
      controls.target.copy(target);
    }
    if (controls.enabled) {
      controls.update();
      const a = controls.target;
      const x = T.MathUtils.clamp(a.x, a.z > -6 ? -10 : -4, a.z < -41 ? 5 : a.z > -6 ? 4 : 16);
      const z = T.MathUtils.clamp(a.z, -45, -1);
      camera.position.x += x - a.x;
      camera.position.z += z - a.z;
      a.set(x, 0, z);
    }
    camera.updateMatrixWorld();
    if ((map || step === 4) && (changed || !previousView.equals(camera.matrixWorld))) {
      previousView.copy(camera.matrixWorld);
      const points: Record<string, Pin> = {};
      function pin(id: string, x: number, y: number, z: number) {
        const v = new T.Vector3(x, y, z).project(camera);
        if (v.z < 1 && v.z > -1) points[id] = { x: (width * (1 + v.x)) / 2, y: (height * (1 - v.y)) / 2 };
      }
      for (const p of plan.places) pin(p.room.id, p.x, 1.06, p.z);
      plan.main.seats.forEach((s, i) => pin(plan.circle.memberIds[i], s.x, 1.57, s.z));
      pin("guest", guestSpot[0], 1.62, guestSpot[1]);
      pin("presenter", 0, 1.75, -2.87);
      project({ points, width, height, run });
    }
    frames++;
    elapsed += dt;
    if (elapsed > 1) {
      const meter = document.getElementById("house-fps");
      if (meter) meter.textContent = String(Math.round(frames / elapsed));
      frames = 0;
      elapsed = 0;
    }
  }
  return {
    root,
    frame,
    cleanup() {
      controls.dispose();
      sun.dispose();
      dispose(root);
    },
  };
}
export default function Scene(props: Props) {
  const { gl, scene, camera } = useThree();
  const { plan, sign } = props;
  const world = useRef<ReturnType<typeof create> | null>(null);
  useLayoutEffect(() => {
    const obj = create(plan, sign, camera as T.PerspectiveCamera, gl.domElement);
    world.current = obj;
    scene.add(obj.root);
    return () => {
      world.current = null;
      scene.remove(obj.root);
      obj.cleanup();
    };
  }, [scene, gl, plan, camera, sign]);
  useFrame(({ size }, dt) => world.current?.frame(dt, props, size.width, size.height));
  return (
    <>
      <color attach="background" args={["#edeae3"]} />
      <hemisphereLight args={["#fffaf3", "#e3cfbb", 1.87]} />

      <directionalLight position={[4, 3, -7]} intensity={0.88} color="#dceeff" />
    </>
  );
}
