// Link judging (Claude reads a need against every offer in the community),
// the circle solver (plain code) and the writing around a circle (Claude).
import { z } from "zod";
import { inLanguage, structured } from "./claude";
import type { Brief, Circle, Lang, Link, Meeting, Member, OpenNeed, Settings } from "./types";

// ---------- judging ----------

/** Stable text listing every offer, so it can sit in a cached prompt prefix. */
export function offersCatalog(members: Member[]): string {
  return members
    .map((m) => {
      const head = `${m.id} | ${m.name} | ${m.role} | ${m.seniority || "n/a"} | ${m.city}`;
      const offers = m.offers.map((o) => `  ${m.id}/${o.id} [${o.kind}] ${o.text}`).join("\n");
      return `${head}\n${offers}`;
    })
    .join("\n");
}

const JUDGE_RULES = `You are the matching judge for Orbit, a product that places professionals in circles of 3 to 5 where everyone gives something and receives something. You are given one member's need. Decide which offers in the catalog would truly meet it in a 30-minute conversation.

Be strict. Sharing a broad category is not a match: "mentoring" does not meet every need for a mentor. The giver's actual experience must fit the needer's situation: the field, the transition they want to make, the company they want to reach (company ids such as E032 must be the same id), the city when local presence matters, the seniority gap when the need is for someone further along.

Scores:
5 = specific fit: has made the same transition, has been inside the named company, hires for that role, or works in exactly that niche.
4 = strong fit: same field and the right kind of experience, missing one specific.
3 = plausible but generic.
Do not return anything below 3. Never match a member to themself. Return at most 6 matches, best first. An empty list is a fine answer.

For each match write one reason of at most 22 words: why this offer meets this need, in the third person with first names, concrete, no hype, no em dashes.`;

export function judgeSystem(catalog: string) {
  return `${JUDGE_RULES}\n\nOFFERS CATALOG\nEach member is one header line (id | name | role | seniority | city) followed by their offers as id/offerId [kind] text.\n\n${catalog}`;
}

const JudgeSchema = z.object({
  matches: z.array(
    z.object({
      offer: z.string().describe("The offer reference exactly as in the catalog, for example R015/o1"),
      score: z.number().describe("3, 4 or 5"),
      reason: z.string(),
    }),
  ),
});

export async function judgeNeed(opts: {
  system: string;
  needer: Member;
  needId: string;
  model: string;
  validRefs: Set<string>;
  lang?: Lang;
}): Promise<Link[]> {
  const need = opts.needer.needs.find((n) => n.id === opts.needId);
  if (!need) return [];
  const m = opts.needer;
  const user = `NEED ${m.id}/${need.id} [${need.kind}]: ${need.text}

About ${m.name} (${m.id}): ${m.role}, ${m.seniority || "n/a"}, ${m.city}. ${m.headline}. ${m.situation}
They want to meet: ${m.wantsToMeet}${inLanguage(opts.lang)}`;
  const out = await structured({ model: opts.model, system: opts.system, user, schema: JudgeSchema, cache: true, maxTokens: 3000 });
  const links: Link[] = [];
  for (const match of out.matches) {
    const ref = match.offer.trim();
    if (!opts.validRefs.has(ref)) continue;
    const [from, offerId] = ref.split("/");
    if (from === m.id) continue;
    const score = Math.max(3, Math.min(5, Math.round(match.score)));
    links.push({ from, to: m.id, offerId, needId: need.id, score, reason: match.reason.trim() });
  }
  return links;
}

// ---------- solver ----------

export type SolveStats = {
  links: number;
  usableLinks: number;
  cyclesFound: number;
  circles: number;
  complete: number;
  open: number;
  membersInCircles: number;
  membersInComplete: number;
  unplaced: number;
};

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Draft = { memberIds: string[]; links: Link[]; status: "complete" | "open"; openNeeds: OpenNeed[] };

/**
 * Forms circles from judged links.
 * Complete circle: a directed cycle of minSize..maxSize members, so everyone gives and receives.
 * Open circle: a chain where the first member receives from nobody yet; an outside guest can close it.
 */
export function solve(
  members: Member[],
  links: Link[],
  opts: Settings["matching"],
  acquainted: Set<string> = new Set(),
  seed = 7,
): { drafts: Draft[]; stats: SolveStats } {
  const byId = new Map(members.map((m) => [m.id, m]));
  // Best link per ordered pair.
  const best = new Map<string, Link>();
  for (const l of links) {
    if (l.score < opts.minScore || !byId.has(l.from) || !byId.has(l.to)) continue;
    const k = `${l.from}>${l.to}`;
    const cur = best.get(k);
    if (!cur || l.score > cur.score) best.set(k, l);
  }
  const out = new Map<string, string[]>();
  for (const l of best.values()) {
    if (!out.has(l.from)) out.set(l.from, []);
    out.get(l.from)!.push(l.to);
  }
  const edge = (a: string, b: string) => best.get(`${a}>${b}`);
  const stranger = (a: string, b: string) => !acquainted.has(a < b ? `${a}|${b}` : `${b}|${a}`);

  // Enumerate simple cycles, each once (the smallest id starts it).
  const cycles: { ids: string[]; score: number }[] = [];
  const LIMIT = 400_000;
  const ids = [...byId.keys()].sort();
  const sizeBonus: Record<number, number> = { 3: 0, 4: 0.12, 5: 0.06 };
  for (const start of ids) {
    const path = [start];
    const seen = new Set(path);
    const walk = (cur: string) => {
      if (cycles.length >= LIMIT) return;
      for (const nxt of out.get(cur) ?? []) {
        if (nxt === start) {
          if (path.length >= opts.minSize) {
            let s = 0;
            let strangers = 0;
            for (let i = 0; i < path.length; i++) {
              const a = path[i];
              const b = path[(i + 1) % path.length];
              s += edge(a, b)!.score;
              if (stranger(a, b)) strangers++;
            }
            const score =
              s / path.length + (opts.preferStrangers ? 0.2 * (strangers / path.length) : 0) + (sizeBonus[path.length] ?? 0);
            cycles.push({ ids: [...path], score });
          }
          continue;
        }
        if (nxt < start || seen.has(nxt) || path.length >= opts.maxSize) continue;
        path.push(nxt);
        seen.add(nxt);
        walk(nxt);
        path.pop();
        seen.delete(nxt);
      }
    };
    walk(start);
  }

  // Randomised greedy packing of disjoint cycles; keep the run that places most people.
  const rand = rng(seed);
  let bestPick: typeof cycles = [];
  let bestCovered = -1;
  let bestScore = -1;
  const runs = Math.max(1, opts.restarts);
  for (let r = 0; r < runs; r++) {
    const noise = r === 0 ? 0 : 0.9;
    const order = cycles
      .map((c) => ({ c, k: c.score + noise * rand() }))
      .sort((a, b) => b.k - a.k);
    const used = new Set<string>();
    const pick: typeof cycles = [];
    for (const { c } of order) {
      if (c.ids.some((id) => used.has(id))) continue;
      pick.push(c);
      for (const id of c.ids) used.add(id);
    }
    const total = pick.reduce((s, c) => s + c.score, 0);
    if (used.size > bestCovered || (used.size === bestCovered && total > bestScore)) {
      bestCovered = used.size;
      bestScore = total;
      bestPick = pick;
    }
  }

  const placed = new Set<string>();
  const drafts: Draft[] = [];
  const innerLinks = (group: string[]) => {
    const ls: Link[] = [];
    for (const a of group) for (const b of group) if (a !== b) {
      const l = edge(a, b);
      if (l) ls.push(l);
    }
    return ls;
  };
  for (const c of bestPick) {
    for (const id of c.ids) placed.add(id);
    drafts.push({ memberIds: c.ids, links: innerLinks(c.ids), status: "complete", openNeeds: [] });
  }

  // Open circles from who is left: chains of minSize..maxSize-1 (a guest can take the last seat).
  // A chain of two would be a pair, which is the one-to-one Orbit replaces, so it is not a circle.
  const chains: { ids: string[]; score: number }[] = [];
  const free = ids.filter((id) => !placed.has(id));
  const freeSet = new Set(free);
  const minChain = Math.max(3, opts.minSize);
  const maxChain = Math.max(minChain, opts.maxSize - 1);
  for (const start of free) {
    const path = [start];
    const seen = new Set(path);
    const walk = (cur: string) => {
      if (chains.length >= LIMIT) return;
      if (path.length >= minChain) {
        let s = 0;
        for (let i = 0; i < path.length - 1; i++) s += edge(path[i], path[i + 1])!.score;
        chains.push({ ids: [...path], score: s / (path.length - 1) + path.length * 0.6 });
      }
      if (path.length >= maxChain) return;
      for (const nxt of out.get(cur) ?? []) {
        if (!freeSet.has(nxt) || seen.has(nxt)) continue;
        path.push(nxt);
        seen.add(nxt);
        walk(nxt);
        path.pop();
        seen.delete(nxt);
      }
    };
    walk(start);
  }
  chains.sort((a, b) => b.score - a.score);
  const asDraft = (memberIds: string[], previous: OpenNeed[] = []): Draft => {
    const links = innerLinks(memberIds);
    const complete = isComplete(memberIds, links);
    return { memberIds, links, status: complete ? "complete" : "open", openNeeds: complete ? [] : openNeedsOf(memberIds, links, byId, previous) };
  };
  for (const c of chains) {
    if (c.ids.some((id) => placed.has(id))) continue;
    const draft = asDraft(c.ids);
    // A chain where someone only swaps with one neighbour hides a pair inside it.
    if (draft.memberIds.some((id) => swapOnly(id, draft.memberIds, draft.links))) continue;
    for (const id of c.ids) placed.add(id);
    drafts.push(draft);
  }

  // Whoever is still free joins a circle where they close it, sit on a loop of three or more,
  // or give to someone who receives nothing yet. Repeat while someone finds a place.
  const judged = [...best.values()];
  for (let moved = true; moved; ) {
    moved = false;
    for (const id of ids) {
      if (placed.has(id)) continue;
      const p = chooseRoom(byId.get(id)!, drafts, judged.filter((l) => l.to === id), judged.filter((l) => l.from === id), byId, {
        maxSize: opts.maxSize,
        allowWait: false,
      });
      if (!p) continue;
      // Keep the links that justify the place, so a link back from the person they give to cannot turn it into a swap.
      drafts[p.index] = { memberIds: p.memberIds, links: p.links, status: p.status, openNeeds: p.openNeeds };
      placed.add(id);
      moved = true;
    }
  }

  const complete = drafts.filter((d) => d.status === "complete");
  const stats: SolveStats = {
    links: links.length,
    usableLinks: best.size,
    cyclesFound: cycles.length,
    circles: drafts.length,
    complete: complete.length,
    open: drafts.length - complete.length,
    membersInCircles: placed.size,
    membersInComplete: complete.reduce((s, d) => s + d.memberIds.length, 0),
    unplaced: ids.length - placed.size,
  };
  return { drafts, stats };
}

/** Every member gives to someone and receives from someone inside the circle. */
export function isComplete(memberIds: string[], links: Link[]): boolean {
  const inside = new Set(memberIds);
  const gives = new Set<string>();
  const gets = new Set<string>();
  for (const l of links) {
    if (inside.has(l.from) && inside.has(l.to)) {
      gives.add(l.from);
      gets.add(l.to);
    }
  }
  return memberIds.every((id) => gives.has(id) && gets.has(id));
}

// ---------- joining a circle ----------

export type Room = { memberIds: string[]; links: Link[]; openNeeds: OpenNeed[]; status: "complete" | "open" };
/** How a newcomer fits a room, best first. */
export type Tier = "closes" | "ring" | "fills" | "waits";
export type Placement = {
  index: number;
  tier: Tier;
  added: Link[];
  memberIds: string[];
  links: Link[];
  openNeeds: OpenNeed[];
  status: "complete" | "open";
  score: number;
};

/** True when `id` sits on a directed loop of at least three members inside the group. */
export function onRing(id: string, memberIds: string[], links: Link[]): boolean {
  const inside = new Set(memberIds);
  const out = new Map<string, string[]>();
  for (const l of links) if (inside.has(l.from) && inside.has(l.to)) out.set(l.from, [...(out.get(l.from) ?? []), l.to]);
  const path = new Set([id]);
  const walk = (cur: string): boolean => {
    for (const nxt of out.get(cur) ?? []) {
      if (nxt === id && path.size >= 3) return true;
      if (path.has(nxt)) continue;
      path.add(nxt);
      if (walk(nxt)) return true;
      path.delete(nxt);
    }
    return false;
  };
  return walk(id);
}

/** A member whose only ties inside the group are a give-and-take with one person: a one-to-one inside a circle. */
export function swapOnly(id: string, memberIds: string[], links: Link[]): boolean {
  const inside = new Set(memberIds);
  const mine = links.filter((l) => inside.has(l.from) && inside.has(l.to) && (l.from === id || l.to === id));
  const others = new Set(mine.map((l) => (l.from === id ? l.to : l.from)));
  return others.size === 1 && mine.some((l) => l.from === id) && mine.some((l) => l.to === id);
}

/** The needs nobody inside meets yet: one per member who receives nothing, keeping a label that is still true. */
export function openNeedsOf(memberIds: string[], links: Link[], members: Map<string, Member>, previous: OpenNeed[] = []): OpenNeed[] {
  const inside = new Set(memberIds);
  const gets = new Set(links.filter((l) => inside.has(l.from) && inside.has(l.to)).map((l) => l.to));
  const out: OpenNeed[] = [];
  for (const id of memberIds) {
    if (gets.has(id)) continue;
    const kept = previous.find((o) => o.memberId === id);
    const need = members.get(id)?.needs[0];
    if (kept) out.push(kept);
    else if (need) out.push({ memberId: id, needId: need.id, text: need.text });
  }
  return out;
}

function strongestPerPair(links: Link[]): Link[] {
  const best = new Map<string, Link>();
  for (const l of links) {
    const k = `${l.from}>${l.to}`;
    if (!best.has(k) || best.get(k)!.score < l.score) best.set(k, l);
  }
  return [...best.values()];
}

/**
 * Where a newcomer joins, from the links Claude judged in both directions.
 * In order of preference:
 *   closes  the room becomes complete: everyone in it gives and receives;
 *   ring    the newcomer sits on a loop of three or more, giving to one member and receiving from another;
 *   fills   the newcomer gives to someone who receives nothing yet, and receives from someone else
 *           or leaves their own need as the room's open seat;
 *   waits   (live only) the newcomer gives, and their need becomes the room's open seat for a guest.
 * A swap with one person and nobody else is never a placement: that is the one-to-one Orbit replaces.
 */
export function chooseRoom(
  newcomer: Member,
  rooms: Room[],
  incoming: Link[],
  outgoing: Link[],
  members: Map<string, Member>,
  opts: { maxSize: number; allowWait: boolean },
): Placement | null {
  const all = new Map(members);
  all.set(newcomer.id, newcomer);
  const top = (ls: Link[]) => (ls.length ? Math.max(...ls.map((l) => l.score)) : 0);
  let best: Placement | null = null;
  for (let index = 0; index < rooms.length; index++) {
    const room = rooms[index];
    if (room.memberIds.length >= opts.maxSize || room.memberIds.includes(newcomer.id)) continue;
    const inside = new Set(room.memberIds);
    const gives = strongestPerPair(outgoing.filter((l) => l.from === newcomer.id && inside.has(l.to)));
    const gets = strongestPerPair(incoming.filter((l) => l.to === newcomer.id && inside.has(l.from)));
    if (gives.length === 0) continue;
    const memberIds = [...room.memberIds, newcomer.id];
    const receives = (id: string) => room.links.some((l) => l.to === id && inside.has(l.from));
    const needy = room.memberIds.filter((id) => !receives(id));
    const make = (tier: Tier, added: Link[], base: number): Placement => {
      const links = [...room.links, ...added];
      const status = isComplete(memberIds, links) ? "complete" : "open";
      const openNeeds = status === "complete" ? [] : openNeedsOf(memberIds, links, all, room.openNeeds);
      const served = needy.filter((id) => added.some((l) => l.to === id)).length;
      const score =
        base +
        top(added.filter((l) => l.from === newcomer.id)) +
        top(added.filter((l) => l.to === newcomer.id)) +
        2 * served +
        (room.status === "open" ? 1 : 0) +
        (memberIds.length >= 4 ? 0.5 : 0);
      return { index, tier, added, memberIds, links, openNeeds, status, score };
    };
    const options: Placement[] = [];
    if (gets.length) {
      const added = [...gives, ...gets];
      const links = [...room.links, ...added];
      if (onRing(newcomer.id, memberIds, links)) {
        const closes = isComplete(memberIds, links);
        options.push(make(closes ? "closes" : "ring", added, closes ? 1000 : 500));
      }
    }
    const fill = gives.filter((l) => needy.includes(l.to)).sort((a, b) => b.score - a.score)[0];
    if (fill) {
      const back = gets.filter((l) => l.from !== fill.to).sort((a, b) => b.score - a.score)[0];
      options.push(make("fills", back ? [fill, back] : [fill], 100));
    }
    if (opts.allowWait && options.length === 0) {
      const give = [...gives].sort((a, b) => b.score - a.score)[0];
      options.push(make("waits", [give], 10));
    }
    for (const p of options) if (!best || p.score > best.score) best = p;
  }
  return best;
}

// ---------- writing around a circle ----------

const CircleWriteSchema = z.object({
  name: z.string().describe("2 to 4 words naming what this circle is about, sentence case, no quotes"),
  summary: z.string().describe("2 or 3 sentences: who is here and how the giving goes round"),
  meeting_title: z.string(),
  agenda: z.array(z.string()).describe("3 items for a 30-minute first meeting, each at most 14 words"),
  briefs: z.array(
    z.object({
      member: z.string().describe("member id"),
      gives: z.string().describe("What they give and to whom, one sentence"),
      receives: z.string().describe("What they receive and from whom, one sentence; say what is still missing if nothing"),
      settle: z.string().describe("The one thing to settle in the call, one sentence"),
    }),
  ),
});

const WRITE_SYSTEM = `You write the material around one Orbit circle: a small group of professionals where each person gives something to one member and receives something from another, so nobody has to ask a favour. Claude will mediate their first 30-minute meeting and holds a brief for each member.

Write in plain English, warm and specific, using first names. No hype, no em dashes, no exclamation marks. Use only what the cards and links say.
If the circle is open, one member's need has no giver yet and Orbit is looking for an outside guest; say so plainly in the summary and in that member's brief.`;

export async function writeCircle(opts: {
  memberIds: string[];
  links: Link[];
  openNeeds: OpenNeed[];
  status: "complete" | "open";
  members: Map<string, Member>;
  model: string;
  lang?: Lang;
}): Promise<{ name: string; summary: string; meeting: Meeting; briefs: Record<string, Brief> }> {
  const people = opts.memberIds.map((id) => {
    const m = opts.members.get(id)!;
    return { id, name: m.name, role: m.role, city: m.city, headline: m.headline, needs: m.needs, offers: m.offers };
  });
  const links = opts.links.map((l) => {
    const from = opts.members.get(l.from)!;
    const to = opts.members.get(l.to)!;
    return {
      giver: `${from.name} (${l.from})`,
      receiver: `${to.name} (${l.to})`,
      offer: from.offers.find((o) => o.id === l.offerId)?.text,
      need: to.needs.find((n) => n.id === l.needId)?.text,
      reason: l.reason,
    };
  });
  const out = await structured({
    model: opts.model,
    system: WRITE_SYSTEM,
    user: JSON.stringify({ status: opts.status, members: people, links, open_needs: opts.openNeeds }, null, 1) + inLanguage(opts.lang),
    schema: CircleWriteSchema,
    cache: true,
    maxTokens: 4000,
  });
  const briefs: Record<string, Brief> = {};
  for (const b of out.briefs) {
    if (opts.memberIds.includes(b.member)) briefs[b.member] = { gives: b.gives, receives: b.receives, settle: b.settle };
  }
  return {
    name: out.name,
    summary: out.summary,
    meeting: { title: out.meeting_title, agenda: out.agenda.slice(0, 3) },
    briefs,
  };
}

export function draftToCircle(d: Draft, index: number): Circle {
  return {
    id: `C${String(index + 1).padStart(2, "0")}`,
    name: `Circle ${index + 1}`,
    room: index + 1,
    memberIds: d.memberIds,
    links: d.links,
    status: d.status,
    openNeeds: d.openNeeds,
    summary: "",
    meeting: null,
    briefs: {},
  };
}
