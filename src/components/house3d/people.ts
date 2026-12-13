import * as T from "three";
import { Batch, PI, pose } from "./geometry";
import { appearance, figure, type Drive, type Look, type Motion } from "./figures";
import { standing, type Plan, type Spot } from "./plan";
import { presenter } from "./presenter";
import { seat } from "./building";

// Distinct silhouettes for the four people the demo's circle shows together.
const cast: Record<string, Partial<Look>> = {
  R040: { cut: "wave", hair: "#613d2b", glasses: "#241c1a", top: "#496875", outfit: "shirt", beard: false },
  R176: { cut: "crop", top: "#b76a38", beard: true, glasses: "" },
  R016: { cut: "curls", hair: "#ae6131", top: "#ece0c0", glasses: "#7a3b2e", outfit: "hoodie", beard: false },
  R017: { cut: "bob", hair: "#45221b", top: "#92382d", outfit: "jacket", glasses: "" },
};

// The guest for the open seat is a man (Luis Z., a CFO): short dark hair, a beard, glasses, a dark jacket.
const visitor: Partial<Look> = { skin: "#e0a273", hair: "#2a1d19", cut: "crop", beard: true, glasses: "#241c1a", mouth: "smile", outfit: "jacket", top: "#2f3540", pants: "#4b6082", shoes: "#22262e", extra: "none" };

/** Everyone in the house: the circles that are in today, a few people on their feet, the guest, and the member with their chair. */
export function people(plan: Plan) {
  const crowd = new Batch(),
    hero = new Batch();
  const moves: { move: Motion; main: boolean; waves: boolean }[] = [];
  const add = (id: string, spot: Spot, seated: boolean, main = false, opts: { mug?: boolean } = {}, tweak: Partial<Look> = {}) => {
    const { look, phase } = appearance(id);
    moves.push({ move: figure(crowd, { ...look, ...cast[id], ...tweak }, phase, spot, seated, opts), main, waves: main ? moves.length % 2 === 0 : moves.length % 19 === 1 });
  };
  for (const p of plan.places) {
    if (!p.busy) continue;
    const ids = p.featured ? plan.circle.memberIds.slice(0, -1) : p.room.memberIds;
    ids.forEach((id, i) => {
      if (id !== plan.person.id && p.seats[i]) add(id, p.seats[i], true, p.featured);
    });
  }
  plan.waitingIds.forEach((id, i) => add(id, standing[i], false, false, { mug: i % 3 !== 1 }));
  const move = figure(hero, presenter, 0.4, { x: 0.3, z: 3.4, yaw: PI }, false, { lead: true });
  // The guest is not one of the crowd: they are out of the house until invited, then they walk in. Scene.tsx says where they are.
  const outside = plan.guest && appearance(plan.guest.profile.profileId);
  const visit = outside ? figure(hero, { ...outside.look, ...visitor }, outside.phase, plan.guestSpot, false) : null;
  // The member's own chair: it is turned out to meet them, and swivels in with them on it.
  const chair = pose();
  hero.add("shadow", "#ffffff", 0, 0.012, 0, 1, 0.96, 1, 0, -PI / 2, 0, chair);
  seat(hero, "#24282a", "meeting", 0, 0, 0, chair);
  const group = new T.Group();
  group.add(crowd.finish(), hero.finish());
  let previous = -1;
  const drive: Drive = {};
  /**
   * me: how the member moves. chairAt: where their chair is.
   * greet: how much their circle waves, 0 to 1. attention: how much it looks at whoever is coming in.
   * guest: how the guest moves. watch: who the circle looks at, the member unless said.
   */
  function animate(time: number, me: Drive, chairAt: Spot, greet: number, attention: number, guest: Drive, watch = me.at) {
    if (Math.abs(time - previous) >= 1 / 30) {
      drive.watch = watch;
      for (const [i, p] of moves.entries()) {
        drive.attention = p.main ? attention : 0;
        drive.greet = p.main ? (p.waves ? greet : 0) : p.waves ? Math.max(0, Math.sin(time * 1.35 + i)) : 0;
        p.move(time, drive);
      }
      crowd.update();
      previous = time;
    }
    chair.makeRotationY(chairAt.yaw).setPosition(chairAt.x, 0, chairAt.z);
    move(time, me);
    visit?.(time, guest);
    hero.update();
  }
  return { group, animate };
}
