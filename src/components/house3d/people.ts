import * as T from "three";
import { Batch, black, PI, teal, cream, pose, random } from "./geometry";
import { guestSpot, waiting, type Plan, type Spot } from "./plan";
import { presenter, type Look } from "./presenter";

function appearance(id: string) {
  let seed = 217;
  for (const ch of id) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  const rng = random(seed);
  rng();
  rng();
  const pick = <T>(xs: readonly T[]) => xs[Math.floor(rng() * xs.length)];
  const cut = pick(["crop", "wave", "bob", "bun", "curls", "cap", "wave", "bob"] as const);
  const look: Look = {
    skin: pick(["#f6c18a", "#df9560", "#cd7d4a", "#f2aa74", "#a55d38", "#f1b881", "#84472e"]),
    hair: pick(["#382119", "#231b1a", "#97562e", "#1e191a", "#633720", "#c38946", "#372321"]),
    cut,
    glasses: rng() < 0.27,
    beard: !["bob", "bun"].includes(cut) && rng() < 0.28,
    outfit: pick(["hoodie", "tee", "jacket", "shirt", "sweater", "hoodie"] as const),
    top: pick([
      "#984435",
      "#172b43",
      "#355e58",
      "#ece5d7",
      "#3f5136",
      "#b98650",
      "#d8d0bb",
      "#22252d",
      "#3e6486",
      "#742736",
      "#eeefed",
      "#48745e",
    ]),
    pants: pick(["#2e3441", "#4b6082", "#af9674", "#292829", "#687e94", "#44503c"]),
    shoes: pick(["#efeee7", "#1e222b", "#f9f4e3", "#815434"]),
  };
  // Distinct silhouettes for the four people seen together in the close-up.
  const cast: Record<string, Partial<Look>> = {
    R040: { cut: "wave", hair: "#613d2b", glasses: true, top: "#496875", outfit: "shirt" },
    R176: { cut: "crop", top: "#b76a38", beard: true, glasses: false },
    R016: { cut: "curls", hair: "#ae6131", top: "#ece0c0", glasses: true, outfit: "hoodie" },
    R017: { cut: "bob", hair: "#45221b", top: "#92382d", outfit: "jacket" },
  };
  return { look: { ...look, ...cast[id] }, phase: rng() * 2 * PI };
}
type Shape = Parameters<Batch["add"]>[0];
// Rig in local +Z, distances in metres. Only the joint matrices change per frame.
function figure(b: Batch, id: string, spot: Spot, seated: boolean, lead = false, guest = false) {
  const { look, phase } = appearance(id);
  const { skin, hair, cut, glasses, beard, top, outfit, pants, shoes } = lead
    ? presenter
    : guest
      ? { ...look, top: "#473d36", glasses: true, outfit: "jacket" }
      : look;
  const root = pose(),
    body = pose(),
    head = pose(),
    foot = pose();
  function part(bone: T.Matrix4) {
    return (
      shape: Shape,
      c: string,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      roll = 0,
      pitch = 0,
      yaw = 0,
    ) => b.add(shape, c, x, y, z, w, h, d, yaw, pitch, roll, bone);
  }
  const torso = part(body),
    face = part(head);
  part(foot)("shadow", "#ffffff", 0, 0.018, 0, 1.08, 0.88, 1, 0, -PI / 2);
  torso("round", pants, 0, 0.005, 0, 0.383, 0.172, 0.31);
  torso("head", top, 0, 0.209, 0, 0.445, 0.459, 0.339);
  torso("post", skin, 0, 0.437, 0, 0.164, 0.161, 0.164);
  if (outfit === "hoodie") {
    torso("ball", top, 0, 0.395, -0.122, 0.52, 0.217, 0.34);
    torso("round", top, 0, 0.099, 0.149, 0.27, 0.112, 0.067);
  }
  if (outfit === "jacket" || outfit === "shirt") {
    torso("round", cream, 0, 0.247, 0.165, 0.172, 0.345, 0.034);
    for (const s of [-1, 1]) torso("round", top, 0.129 * s, 0.223, 0.165, 0.123, 0.39, 0.066, 0.09 * s);
  }
  for (const s of [-1, 1]) {
    if (outfit === "sweater" || outfit === "shirt")
      torso("round", cream, 0.068 * s, 0.403, 0.155, 0.133, 0.085, 0.044, s * 0.52);
    torso("box", teal, 0.052 * s, 0.301, 0.204, 0.023, 0.255, 0.016, -s * 0.4);
  }
  torso("round", "#292b30", 0, 0.154, 0.208, 0.146, 0.11, 0.026);
  torso("box", lead ? "#37dcc2" : cream, 0, 0.154, 0.223, 0.129, 0.087, 0.013);
  torso("box", teal, -0.024, 0.164, 0.231, 0.054, 0.021, 0.005);
  // Replace this head assembly if a portrait is ever needed.
  face("head", skin, 0, 0, 0, 0.559, 0.522, 0.493);
  face("ball", skin, 0, -0.045, 0.243, 0.058, 0.045, 0.045);
  face("ball", "#52291f", 0, -0.092, 0.247, 0.097, 0.063, 0.022);
  face("ball", skin, 0, -0.068, 0.252, 0.106, 0.037, 0.023);
  face("ball", "#ee8764", 0, -0.111, 0.256, 0.052, 0.014, 0.013);
  for (const s of [-1, 1]) {
    face("ball", skin, s * 0.263, -0.024, 0, 0.102, 0.127, 0.1);
    face("ball", "#231a18", s * 0.103, -0.012, 0.242, 0.043, 0.066, 0.027);
    face("ball", cream, s * 0.098, 0.001, 0.256, 0.01, 0.014, 0.006);
    face("round", hair, s * 0.108, 0.063, 0.243, 0.079, 0.023, 0.019, -s * 0.135);
    if (glasses) {
      face("post", "#2b2423", s * 0.098, -0.007, 0.267, 0.172, 0.021, 0.172, 0, PI / 2);
      face("post", skin, s * 0.098, -0.007, 0.279, 0.143, 0.009, 0.143, 0, PI / 2);
      face("ball", black, s * 0.098, -0.01, 0.285, 0.042, 0.058, 0.016);
      face("box", black, s * 0.2, 0.018, 0.147, 0.022, 0.018, 0.265, 0, 0, 0.47 * s);
    }
    if (cut === "bun" || cut === "bob") face("post", "#eba947", s * 0.274, -0.09, 0.025, 0.048, 0.023, 0.048, 0, PI / 2);
  }
  if (glasses) face("box", black, 0, 0.001, 0.275, 0.04, 0.019, 0.016);
  if (beard) {
    face("head", hair, 0, -0.166, 0.021, 0.526, 0.202, 0.43);
    face("head", skin, 0, -0.102, 0.213, 0.229, 0.109, 0.064);
  }
  face("head", hair, 0, 0.063, -0.11, 0.591, 0.471, 0.371);
  face("head", hair, 0, 0.2, 0.011, 0.589, 0.241, 0.518);
  if (cut === "cap") {
    face("round", top, 0, 0.245, 0.023, 0.588, 0.21, 0.53);
    face("round", top, 0, 0.171, 0.221, 0.564, 0.05, 0.333);
  } else if (cut === "wave" || cut === "crop") {
    for (let i = 0; i < 4; i++)
      face(
        "ball",
        hair,
        -0.206 + i * 0.132,
        0.22 + 0.027 * Math.sin(i),
        0.171,
        0.213,
        cut === "wave" ? 0.249 : 0.148,
        0.218,
        0.476,
      );
  } else if (cut === "curls" || cut === "bun") {
    for (let i = 0; i < 11; i++)
      face(
        "ball",
        hair,
        0.224 * Math.sin(i * 2.39),
        0.225 + 0.064 * Math.sin(i),
        0.187 * Math.cos(i * 2.39),
        0.23,
        0.23,
        0.213,
      );
    if (cut === "bun") face("ball", hair, 0, 0.392, -0.144, 0.423, 0.361, 0.389);
  } else {
    face("head", hair, 0, 0.014, -0.131, 0.619, 0.605, 0.363);
    for (const s of [-1, 1]) face("head", hair, 0.252 * s, 0.043, 0.047, 0.124, 0.455, 0.303, s * 0.121);
    face("ball", hair, -0.093, 0.218, 0.208, 0.403, 0.155, 0.142, 0.29);
  }
  const sides = [-1, 1].map((s) => {
    const arm = pose(),
      thigh = pose(),
      shin = pose();
    const sleeve = part(arm),
      leg = part(shin);
    sleeve("head", top, 0, -0.103, 0, 0.143, 0.292, 0.155);
    sleeve("head", outfit === "tee" ? cream : top, 0, -0.299, 0.054, 0.133, 0.205, 0.149, 0, -0.35);
    sleeve("ball", skin, 0, -0.424, 0.1, 0.132, 0.146, 0.145);
    sleeve("ball", skin, -0.05 * s, -0.402, 0.132, 0.065, 0.074, 0.073);
    part(thigh)("round", pants, 0, -0.15, 0, 0.188, 0.384, 0.234);
    leg("round", pants, 0, -0.136, 0, 0.178, 0.349, 0.221);
    leg("round", shoes, 0, -0.303, 0.046, 0.183, 0.148, 0.305);
    leg("round", cream, 0, -0.352, 0.051, 0.193, 0.055, 0.315);
    return { s, arm, thigh, shin };
  });
  if (!seated && !lead && !guest && phase > 3.9) {
    const mug = part(sides[1].arm);
    mug("post", cream, 0.04, -0.43, 0.2, 0.125, 0.139, 0.125, 0, 0.78);
    mug("post", "#532f1a", 0.04, -0.382, 0.249, 0.1, 0.005, 0.1, 0, 0.78);
  }
  const tmp = new T.Matrix4(),
    euler = new T.Euler(0, 0, 0, "YXZ");
  function joint(bone: T.Matrix4, parent: T.Matrix4, x: number, y: number, z: number, pitch = 0, yaw = 0, roll = 0) {
    tmp.makeRotationFromEuler(euler.set(pitch, yaw, roll)).setPosition(x, y, z);
    bone.multiplyMatrices(parent, tmp);
  }
  function update(time: number, position = spot, sit = seated ? 1 : 0, stride = 0, greet = 0) {
    const pulse = time + phase,
      breath = Math.sin(2.4 * pulse),
      speak = Math.pow(Math.max(0, Math.sin(1.47 * pulse)), 3);
    const walk = Math.sin(9 * time) * stride;
    root.makeRotationY(position.yaw).setPosition(position.x, 0, position.z);
    joint(foot, root, 0, 0, 0);
    joint(body, root, 0, 0.704 - 0.161 * sit + 0.024 * Math.abs(walk) + 0.006 * breath, 0, 0.043 * sit);
    joint(
      head,
      body,
      0,
      0.665,
      0.026,
      0.065 * breath + 0.076 * speak * Math.sin(pulse * 8) - 0.115 * sit,
      0.28 * Math.sin(pulse * 1.41) + greet * 0.397,
      0.04 * breath,
    );
    for (const { s, arm, thigh, shin } of sides) {
      const swing = s * walk,
        gesture = s === 1 ? greet : 0;
      const coffee = !seated && !lead && !guest && phase > 3.9 && s === 1;
      joint(
        arm,
        body,
        0.228 * s,
        0.354,
        0,
        coffee ? -0.78 - 0.13 * speak : -0.12 - 0.59 * sit + 0.462 * swing - 0.74 * speak - 0.68 * gesture,
        0,
        s * (0.105 + speak * 0.21 + gesture * (1.68 + 0.21 * breath)),
      );
      joint(thigh, body, 0.099 * s, 0, 0, -1.08 * sit - 0.62 * swing);
      joint(shin, thigh, 0, -0.325, 0, 1.08 * sit + 0.52 * Math.max(0, -swing) + 0.065 * sit);
    }
  }
  update(0);
  return update;
}
export function people(plan: Plan) {
  const full = new Batch(),
    focus = new Batch(),
    hero = new Batch();
  const updates: { animate: ReturnType<typeof figure>; visible: boolean; main: boolean }[] = [];
  for (const p of plan.places) {
    const ids = p.featured ? plan.circle.memberIds.slice(0, -1) : p.room.memberIds;
    ids.forEach((id, i) => {
      if (id === plan.person.id || !p.seats[i]) return;
      updates.push({ animate: figure(p.focus ? focus : full, id, p.seats[i], true), visible: p.focus, main: p.featured });
    });
  }
  plan.waitingIds.forEach((id, i) => {
    const [x, z] = waiting[i] ?? [14 + (i % 4), -39 + Math.floor((i - 22) / 4)];
    const [a, c] = waiting[[2, 0, 1, 4, 5, 3, 7, 6, 9, 10, 8, 12, 13, 11, 15, 16, 14, 18, 19, 17, 21, 20][i]] ?? [15, -38];
    updates.push({ animate: figure(focus, id, { x, z, yaw: Math.atan2(a - x, c - z) }, false), visible: true, main: false });
  });
  if (plan.guest)
    updates.push({
      animate: figure(
        focus,
        plan.guest.profile.profileId,
        { x: guestSpot[0], z: guestSpot[1], yaw: 1.04 },
        false,
        false,
        true,
      ),
      visible: true,
      main: false,
    });
  const move = figure(hero, plan.person.id, { x: 0.45, z: 2, yaw: PI }, false, true);
  const group = new T.Group();
  group.add(full.finish(), focus.finish(), hero.finish());
  let previous = -1;
  function animate(time: number, dense: boolean, pos: Spot, sit: number, stride: number, arrive: number) {
    if (Math.abs(time - previous) >= 1 / 30 || full.group.visible !== dense) {
      for (const [i, p] of updates.entries())
        if (dense || p.visible)
          p.animate(
            time,
            undefined,
            undefined,
            0,
            p.main ? arrive : i % 19 === 1 ? Math.max(0, Math.sin(time * 1.35 + i)) : 0,
          );
      if (dense) full.update();
      focus.update();
      previous = time;
    }
    full.group.visible = dense;
    move(time, pos, sit, stride);
    hero.update();
  }
  return { group, animate };
}
