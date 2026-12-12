// Checks the matching without calling Claude, on the links Claude already judged
// (data/links.json). Two tests:
//   1. The solver on all 200: circles, how many are complete, and whether any
//      group is a pair (the one-to-one Orbit replaces).
//   2. Live placement, leave-one-out: each seated member is taken out of their
//      circle and placed again as if they had just done the interview, with the
//      links Claude judged for them. The old rule and the new chooseRoom are
//      scored on the same input.
// Usage: npx tsx scripts/matching-check.ts
import { chooseRoom, isComplete, onRing, openNeedsOf, solve, swapOnly, type Room } from "../src/lib/matching";
import { acquaintedPairs, store } from "../src/lib/store";
import type { Circle, Link, Member } from "../src/lib/types";

const members = store.members();
const byId = new Map(members.map((m) => [m.id, m]));
const settings = store.settings().matching;
const judged = store.links().filter((l) => l.score >= settings.minScore);
const circles = store.circles();
const pct = (n: number, d: number) => `${n} of ${d}`;

function describe(label: string, groups: { memberIds: string[]; links: Link[] }[]) {
  const seated = groups.flatMap((g) => g.memberIds);
  const complete = groups.filter((g) => isComplete(g.memberIds, g.links));
  const pairs = groups.filter((g) => g.memberIds.length < 3);
  const ring = seated.filter((id) => onRing(id, groups.find((g) => g.memberIds.includes(id))!.memberIds, groups.find((g) => g.memberIds.includes(id))!.links));
  const swaps = seated.filter((id) => {
    const g = groups.find((x) => x.memberIds.includes(id))!;
    return swapOnly(id, g.memberIds, g.links);
  });
  console.log(`\n${label}`);
  console.log(`  circles ${groups.length} · complete ${complete.length} · groups of two ${pairs.length}`);
  console.log(`  seated ${pct(seated.length, members.length)} · in a complete circle ${complete.reduce((s, g) => s + g.memberIds.length, 0)}`);
  console.log(`  on a loop of three or more ${pct(ring.length, seated.length)} · tied to one person only ${swaps.length}`);
}

// ---------- 1. the solver ----------
describe("Solver, current data/circles.json", circles);
const { drafts } = solve(members, judged, settings, acquaintedPairs());
describe("Solver, new code on the same links", drafts);
const labels = drafts.filter((d) => d.openNeeds.some((o) => d.links.some((l) => l.to === o.memberId)));
console.log(`  open seats labelled on someone who already receives: ${labels.length}`);

// ---------- 2. live placement, leave-one-out ----------
type Out = { placed: boolean; ring: boolean; swap: boolean; complete: boolean; tier: string };

function without(id: string): Room[] {
  return circles.map((c) => {
    if (!c.memberIds.includes(id)) return c;
    const memberIds = c.memberIds.filter((m) => m !== id);
    const links = c.links.filter((l) => l.from !== id && l.to !== id);
    const complete = isComplete(memberIds, links);
    return { memberIds, links, status: complete ? "complete" : "open", openNeeds: complete ? [] : openNeedsOf(memberIds, links, byId) };
  });
}

/** The rule placeByJudging used until now. */
function oldRule(me: Member, rooms: Room[], incoming: Link[], outgoing: Link[]): Out {
  const open = new Set(rooms.filter((r) => r.status === "open").flatMap((r) => r.memberIds));
  const gave = outgoing.filter((l) => open.has(l.to));
  let best: { room: Room; links: Link[]; score: number } | null = null;
  for (const room of rooms) {
    if (room.memberIds.length >= settings.maxSize) continue;
    const inside = new Set(room.memberIds);
    const gives = gave.filter((l) => inside.has(l.to));
    const gets = incoming.filter((l) => inside.has(l.from));
    if (!gives.length || !gets.length) continue;
    const top = (ls: Link[]) => Math.max(...ls.map((l) => l.score));
    const score = top(gives) + top(gets) + (room.status === "open" ? 1.5 : 0) + (gives.some((l) => room.openNeeds.some((o) => o.memberId === l.to)) ? 2 : 0);
    if (!best || score > best.score) best = { room, links: [...gives, ...gets], score };
  }
  let tier = "both";
  if (!best) {
    for (const room of rooms) {
      if (room.memberIds.length >= settings.maxSize) continue;
      const gives = gave.filter((l) => room.memberIds.includes(l.to));
      if (!gives.length) continue;
      const s = Math.max(...gives.map((l) => l.score));
      if (!best || s > best.score) best = { room, links: [gives.sort((a, b) => b.score - a.score)[0]], score: s };
    }
    tier = "gives only";
  }
  if (!best) return { placed: false, ring: false, swap: false, complete: false, tier: "none" };
  const ids = [...best.room.memberIds, me.id];
  const links = [...best.room.links, ...best.links];
  return { placed: true, ring: onRing(me.id, ids, links), swap: swapOnly(me.id, ids, links), complete: isComplete(ids, links), tier };
}

function newRule(me: Member, rooms: Room[], incoming: Link[], outgoing: Link[]): Out {
  const p = chooseRoom(me, rooms, incoming, outgoing, byId, { maxSize: settings.maxSize, allowWait: true });
  if (!p) return { placed: false, ring: false, swap: false, complete: false, tier: "none" };
  return { placed: true, ring: onRing(me.id, p.memberIds, p.links), swap: swapOnly(me.id, p.memberIds, p.links), complete: p.status === "complete", tier: p.tier };
}

const seatedIds = circles.flatMap((c: Circle) => c.memberIds).filter((id) => byId.has(id));
for (const [label, rule] of [
  ["Live placement, old rule", oldRule],
  ["Live placement, new chooseRoom", newRule],
] as const) {
  const outs = seatedIds.map((id) => {
    const rooms = without(id);
    return rule(byId.get(id)!, rooms, judged.filter((l) => l.to === id), judged.filter((l) => l.from === id));
  });
  const placed = outs.filter((o) => o.placed);
  const tiers = new Map<string, number>();
  for (const o of outs) tiers.set(o.tier, (tiers.get(o.tier) ?? 0) + 1);
  console.log(`\n${label} (${seatedIds.length} members, each placed again)`);
  console.log(`  placed ${pct(placed.length, outs.length)} · room complete after joining ${placed.filter((o) => o.complete).length}`);
  console.log(`  on a loop of three or more ${placed.filter((o) => o.ring).length} · tied to one person only ${placed.filter((o) => o.swap).length}`);
  console.log(`  how: ${[...tiers].map(([k, v]) => `${k} ${v}`).join(" · ")}`);
}
