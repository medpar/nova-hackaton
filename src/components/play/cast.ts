import * as T from "three";
import { Batch, PI, pose } from "../house3d/geometry";
import { appearance, figure, STRIDE, type Drive, type Look, type Motion } from "../house3d/figures";
import { MILAN, standing, type Plan, type Spot } from "../house3d/plan";
import { presenter } from "../house3d/presenter";
import { seat } from "../house3d/building";

// Everyone in the playable house: the circles that are in, people on their feet, a few who walk about,
// the guest for the open seat, and the player. Unlike the arrival, each person here has their own drive,
// so they can turn to look at the player, wave, stop to let them pass, or walk off somewhere.

export type Kind = "circle" | "seated" | "standing" | "walker" | "guest";
export type Npc = {
  id: string;
  name: string;
  role: string;
  kind: Kind;
  /** The circle they sit with, if any. */
  circleId?: string;
  at: Spot;
  drive: Drive;
  seated: boolean;
  /** A walk to follow, as points on the floor; ping-pong unless loop. */
  route?: { pts: [number, number][]; i: number; dir: 1 | -1; loop: boolean; wait: number };
  speed: number;
  /** Seconds left in a wave. */
  wave: number;
  /** Seconds left in a hop (a laugh, a cheer). */
  hop: number;
  met: boolean;
  look: number;
  move: Motion;
  /** The body turns to face the player while they talk. */
  homeYaw: number;
};

// Distinct silhouettes for the four people the demo's circle shows together (as in the arrival).
const known: Record<string, Partial<Look>> = {
  R040: { cut: "wave", hair: "#613d2b", glasses: "#241c1a", top: "#496875", outfit: "shirt", beard: false },
  R176: { cut: "crop", top: "#b76a38", beard: true, glasses: "" },
  R016: { cut: "curls", hair: "#ae6131", top: "#ece0c0", glasses: "#7a3b2e", outfit: "hoodie", beard: false },
  R017: { cut: "bob", hair: "#45221b", top: "#92382d", outfit: "jacket", glasses: "" },
};
const visitorLook: Partial<Look> = { skin: "#e0a273", hair: "#2a1d19", cut: "crop", beard: true, glasses: "#241c1a", mouth: "smile", outfit: "jacket", top: "#2f3540", pants: "#4b6082", shoes: "#22262e", extra: "none" };

/** Walks that stay clear of every table: down the aisle, across the dining room, along the pavement. */
const ROUTES: [number, number][][] = [
  [
    [0.55, -7.2],
    [0.55, -31.5],
  ],
  [
    [-0.25, -30.8],
    [-0.25, -7.6],
  ],
  [
    [0.3, -38.1],
    [11.2, -38.1],
  ],
  [
    [-13.5, 1.7],
    [13.5, 1.7],
  ],
];
/** The guest's stroll while he waits to be invited. */
const WANDER: [number, number][] = [
  [-0.85, -9.5],
  [-0.85, -29.5],
];
/** From the aisle into Milan by its door, and round to the open seat. */
function intoMilan(spot: Spot): [number, number][] {
  return [
    [0.6, -39.6],
    [0.95, -43.3],
    [2.15, -43.32],
    [2.55, -42.7],
    [2.6, -41.9],
    [spot.x, spot.z],
  ];
}

export function castFor(plan: Plan, opts: { walkers: string[]; guestIn: boolean }) {
  const still = new Batch(),
    moving = new Batch(),
    hero = new Batch();
  const npcs: Npc[] = [];
  const info = (id: string) => {
    const m = plan.members.get(id);
    return { name: m?.name ?? id, role: m?.role ?? "" };
  };
  const add = (id: string, spot: Spot, kind: Kind, extra: Partial<Npc> = {}, mug = false) => {
    const { look, phase } = appearance(id);
    const seated = kind === "circle" || kind === "seated";
    const at = { ...spot };
    const batch = kind === "walker" || kind === "guest" ? moving : still;
    const move = figure(batch, { ...look, ...known[id], ...(kind === "guest" ? visitorLook : {}) }, phase, at, seated, { mug });
    npcs.push({ id, ...info(id), kind, at, drive: { at }, seated, speed: 1.05, wave: 0, hop: 0, met: false, look: 0, move, homeYaw: spot.yaw, ...extra });
  };
  for (const p of plan.places) {
    if (!p.busy) continue;
    const ids = p.featured ? plan.circle.memberIds.slice(0, -1) : p.room.memberIds;
    ids.forEach((id, i) => {
      if (id !== plan.person.id && p.seats[i]) add(id, p.seats[i], p.featured ? "circle" : "seated", { circleId: p.room.id });
    });
  }
  plan.waitingIds.forEach((id, i) => add(id, standing[i], "standing", {}, i % 3 !== 1));
  opts.walkers.slice(0, ROUTES.length).forEach((id, i) => {
    const pts = ROUTES[i];
    const [x, z] = pts[0];
    add(id, { x, z, yaw: 0 }, "walker", { route: { pts, i: 1, dir: 1, loop: false, wait: 0 }, speed: i === 3 ? 1.25 : 1.0 });
  });
  if (plan.guest) {
    const g = plan.guest.profile;
    const start: Spot = opts.guestIn ? { ...plan.guestSpot } : { x: WANDER[0][0], z: WANDER[0][1], yaw: PI };
    add(g.profileId, start, "guest", {
      name: g.name,
      role: g.title,
      route: opts.guestIn ? undefined : { pts: WANDER, i: 1, dir: 1, loop: false, wait: 0 },
      speed: 0.85,
    });
  }

  // The player. Whatever they carry is drawn on its own, in the hand this figure holds up.
  const player: Drive & { at: Spot } = { at: { x: 0.5, z: 2.2, yaw: PI, y: 0 } };
  const moveHero = figure(hero, presenter, 0.4, player.at, false, { lead: true });
  // The player's chair in Milan, pulled in to the table.
  const chairSpot = plan.main.seats[plan.main.seats.length - 1];
  const chair = pose().makeRotationY(chairSpot.yaw).setPosition(chairSpot.x, 0, chairSpot.z);
  still.add("shadow", "#ffffff", chairSpot.x, 0.012, chairSpot.z, 1, 0.96, 1, 0, -PI / 2);
  seat(still, "#24282a", "meeting", 0, 0, 0, chair);

  const group = new T.Group();
  const heroGroup = hero.finish();
  group.add(still.finish(), moving.finish(), heroGroup);
  still.update();

  let lastStill = -1;
  const arrivals: Npc[] = [];
  const turnTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

  /** Moves a person along their walk. Returns metres covered. */
  function walk(n: Npc, dt: number, who: Spot) {
    const r = n.route;
    if (!r) return 0;
    if (r.wait > 0) {
      r.wait -= dt;
      return 0;
    }
    const [tx, tz] = r.pts[r.i];
    const dx = tx - n.at.x,
      dz = tz - n.at.z,
      dist = Math.hypot(dx, dz);
    if (dist < 0.12) {
      if (r.i === r.pts.length - 1 && !r.loop && r.dir === 1 && n.kind === "guest" && r.pts.length > 2) {
        // the guest has reached the open seat: he turns to the table and stays
        n.route = undefined;
        n.homeYaw = plan.guestSpot.yaw;
        n.at.yaw = plan.guestSpot.yaw;
        n.wave = 1.6;
        arrivals.push(n);
        return 0;
      }
      const next = r.i + r.dir;
      if (next < 0 || next >= r.pts.length) {
        if (r.loop) r.i = 0;
        else {
          r.dir = r.dir === 1 ? -1 : 1;
          r.i += r.dir;
          r.wait = 1.2 + Math.random() * 2;
        }
      } else r.i = next;
      return 0;
    }
    // stop for the player rather than walk through them
    const ax = Math.sin(n.at.yaw),
      az = Math.cos(n.at.yaw);
    const px = who.x - n.at.x,
      pz = who.z - n.at.z;
    const ahead = px * ax + pz * az,
      side = Math.abs(px * az - pz * ax);
    if (ahead > 0 && ahead < 1.0 && side < 0.55) return 0;
    const face = Math.atan2(dx, dz);
    n.at.yaw += turnTo(n.at.yaw, face) * (1 - Math.exp(-dt * 6));
    const step = Math.min(dist, n.speed * dt * Math.max(0.2, Math.cos(turnTo(n.at.yaw, face))));
    n.at.x += (dx / dist) * step;
    n.at.z += (dz / dist) * step;
    return step;
  }

  /**
   * One frame of everyone. who: where the player is. focus: the person the player is talking to.
   * cheer: seconds of celebration left (everyone waves and hops).
   */
  function update(time: number, dt: number, who: Spot, focus: string | null, cheer: number) {
    const stillDue = time - lastStill >= 1 / 24;
    for (const n of npcs) {
      const moves = n.kind === "walker" || n.kind === "guest";
      if (!moves && !stillDue) continue;
      const step = moves ? dt : time - Math.max(0, lastStill);
      const d = Math.hypot(who.x - n.at.x, who.z - n.at.z);
      const talking = focus === n.id;
      let covered = 0;
      if (moves && !talking) covered = walk(n, step, who);
      // walkers keep their gait from the distance covered; standing still they settle
      const drive = n.drive;
      drive.step = (drive.step ?? 0) + (2 * PI * covered) / STRIDE;
      const pace = covered / Math.max(1e-4, step) / 0.5;
      drive.walk = (drive.walk ?? 0) + (Math.min(1, pace) - (drive.walk ?? 0)) * (1 - Math.exp(-step * 9));
      drive.reach = 1;
      // they notice the player close by, and look at them; the one being talked to looks properly
      const want = talking ? 1 : d < 3.6 ? 0.85 * (1 - Math.max(0, d - 2) / 1.6) : 0;
      n.look += (want - n.look) * (1 - Math.exp(-step * 4));
      drive.watch = who;
      drive.attention = n.look;
      if (!n.met && d < 2.4) {
        n.met = true;
        n.wave = Math.max(n.wave, 1.4);
      }
      n.wave = Math.max(0, n.wave - step);
      n.hop = Math.max(0, n.hop - step);
      const party = cheer > 0 ? Math.max(0, Math.sin(time * 2.2 + n.at.x)) : 0;
      drive.greet = Math.max(n.wave > 0 ? Math.sin(Math.min(1, n.wave / 1.4) * PI) : 0, party);
      // standing people turn their whole body to whoever is talking to them
      if (!n.seated && (talking || (!moves && d < 1.8))) {
        const face = Math.atan2(who.x - n.at.x, who.z - n.at.z);
        n.at.yaw += turnTo(n.at.yaw, face) * (1 - Math.exp(-step * 5));
      } else if (!n.seated && !moves) n.at.yaw += turnTo(n.at.yaw, n.homeYaw) * (1 - Math.exp(-step * 2));
      const hop = n.hop > 0 ? Math.abs(Math.sin(n.hop * PI * 3)) * 0.18 : 0;
      n.at.y = n.seated ? 0 : hop + (cheer > 0 ? Math.abs(Math.sin(time * 6 + n.at.z)) * 0.12 * party : 0);
      n.move(time, drive);
    }
    if (stillDue) {
      still.update();
      lastStill = time;
    }
    moving.update();
  }

  /** The player's figure for this frame. */
  function pose3(time: number, drive: Drive) {
    moveHero(time, drive);
    hero.update();
  }

  /** Sends the guest from wherever he is to the open seat in Milan. */
  function inviteGuest() {
    const g = npcs.find((n) => n.kind === "guest");
    if (!g || !plan.guest) return;
    const path = intoMilan(plan.guestSpot);
    // join the path at its nearest point down the aisle
    g.route = { pts: [[g.at.x, Math.min(g.at.z, -8)], ...path], i: 0, dir: 1, loop: false, wait: 0.4 };
    g.speed = 1.25;
  }

  return { group, npcs, player, chairSpot, update, pose: pose3, hand: moveHero.hand!, heroGroup, inviteGuest, arrivals, milan: MILAN };
}
export type Cast = ReturnType<typeof castFor>;
