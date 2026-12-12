// The path a new person takes: interview -> survey row + card -> circle.
// Every model step has a prepared fallback so the stage demo cannot stall.
import { z } from "zod";
import { extractFromTranscript, memberFromExtraction } from "./cards";
import { hasClaude, structured } from "./claude";
import { isComplete, judgeNeed, judgeSystem, offersCatalog, writeCircle } from "./matching";
import { allMembers, liveCircles, store } from "./store";
import type { Circle, Interview, Link, Member, SurveyRow, TranscriptTurn } from "./types";

function nextMemberId(): string {
  const demo = store.demo();
  if (demo?.enabled) return demo.memberId;
  const taken = new Set(allMembers().map((m) => m.id));
  let n = 201;
  if (demo) taken.add(demo.memberId);
  while (taken.has(`R${n}`)) n++;
  return `R${n}`;
}

export function startInterview(name: string, channel: Interview["channel"]): Interview {
  const iv: Interview = {
    id: `iv_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    memberId: nextMemberId(),
    startedAt: new Date().toISOString(),
    endedAt: null,
    channel,
    conversationId: null,
    transcript: [],
    row: null,
    member: null,
    circleId: null,
    status: "live",
    note: name.trim(),
  };
  store.upsertInterview(iv);
  return iv;
}

function stageIds() {
  const format = store.format();
  const mode = store.agent().mode;
  return (format?.stages ?? []).filter((s) => mode === "full" || s.demo).map((s) => s.id);
}

/** Called after each turn while the call is running. Cheap model, partial output. */
export async function liveExtract(id: string, transcript: TranscriptTurn[]) {
  const iv = store.interview(id);
  if (!iv) throw new Error("Interview not found.");
  const format = store.format();
  const ex = await extractFromTranscript({
    transcript,
    stageIds: stageIds(),
    model: store.settings().models.live,
    final: false,
    agentName: format?.agent_name ?? "Interviewer",
  });
  const { member, row } = memberFromExtraction(iv.memberId, ex, iv.note || "You");
  return { member, row, covered: ex.covered_stages };
}

// ---------- placement ----------

const OfferJudgeSchema = z.object({
  matches: z.array(
    z.object({
      need: z.string().describe("The need reference exactly as listed, for example R015/n1"),
      offer: z.string().describe("Which of the new member's offers meets it, for example o1"),
      score: z.number().describe("3, 4 or 5"),
      reason: z.string(),
    }),
  ),
});

/** Which needs in the community can the new member's offers meet? */
async function judgeOffers(member: Member, candidates: { ref: string; text: string; owner: Member }[], model: string): Promise<Link[]> {
  if (candidates.length === 0 || member.offers.length === 0) return [];
  const system = `You are the matching judge for Orbit, a product that places professionals in circles of 3 to 5 where everyone gives something and receives something. A new member has joined. Decide which of the listed needs their offers would truly meet in a 30-minute conversation.

Be strict: the new member's actual experience must fit the needer's situation. Score 5 for a specific fit, 4 for a strong fit, 3 for plausible but generic; return nothing below 3 and at most 8 matches, best first.
For each match write one reason of at most 22 words, in the third person with first names, concrete, no hype, no em dashes.`;
  const user = `NEW MEMBER ${member.name}: ${member.role}, ${member.city}. ${member.headline}
Offers:
${member.offers.map((o) => `  ${o.id} [${o.kind}] ${o.text}`).join("\n")}

NEEDS
${candidates.map((c) => `  ${c.ref} | ${c.owner.name}, ${c.owner.role}, ${c.owner.city} | ${c.text}`).join("\n")}`;
  const out = await structured({ model, system, user, schema: OfferJudgeSchema, maxTokens: 3000 });
  const valid = new Set(candidates.map((c) => c.ref));
  const offerIds = new Set(member.offers.map((o) => o.id));
  return out.matches
    .filter((m) => valid.has(m.need.trim()) && offerIds.has(m.offer.trim()))
    .map((m) => {
      const [to, needId] = m.need.trim().split("/");
      return { from: member.id, to, offerId: m.offer.trim(), needId, score: Math.max(3, Math.min(5, Math.round(m.score))), reason: m.reason.trim() };
    });
}

/** Real placement: judge both directions, then pick the circle where the new member gives and receives most. */
async function placeByJudging(member: Member): Promise<Circle | null> {
  const settings = store.settings();
  const dataset = store.members();
  const circles = liveCircles().filter((c) => c.memberIds.length < settings.matching.maxSize && !c.memberIds.includes(member.id));
  const byId = new Map(dataset.map((m) => [m.id, m]));

  // Who can give the new member what they need.
  const system = judgeSystem(offersCatalog(dataset));
  const validRefs = new Set(dataset.flatMap((m) => m.offers.map((o) => `${m.id}/${o.id}`)));
  const incoming = (
    await Promise.all(member.needs.map((n) => judgeNeed({ system, needer: member, needId: n.id, model: settings.models.judge, validRefs })))
  ).flat();

  // What the new member can give: open needs first, then every need inside an open circle.
  const candidates: { ref: string; text: string; owner: Member }[] = [];
  const seen = new Set<string>();
  for (const c of circles.filter((x) => x.status === "open")) {
    for (const id of c.memberIds) {
      const owner = byId.get(id);
      if (!owner) continue;
      for (const n of owner.needs) {
        const ref = `${id}/${n.id}`;
        if (!seen.has(ref)) {
          seen.add(ref);
          candidates.push({ ref, text: n.text, owner });
        }
      }
    }
  }
  const outgoing = await judgeOffers(member, candidates.slice(0, 160), settings.models.judge);

  let best: { circle: Circle; links: Link[]; score: number } | null = null;
  for (const c of circles) {
    const inside = new Set(c.memberIds);
    const gives = outgoing.filter((l) => inside.has(l.to));
    const gets = incoming.filter((l) => inside.has(l.from));
    if (gives.length === 0 || gets.length === 0) continue;
    const top = (ls: Link[]) => Math.max(...ls.map((l) => l.score));
    const score = top(gives) + top(gets) + (c.status === "open" ? 1.5 : 0) + (gives.some((l) => c.openNeeds.some((o) => o.memberId === l.to && o.needId === l.needId)) ? 2 : 0);
    if (!best || score > best.score) {
      // Keep the strongest link per pair.
      const keep = new Map<string, Link>();
      for (const l of [...gives, ...gets]) {
        const k = `${l.from}>${l.to}`;
        if (!keep.has(k) || keep.get(k)!.score < l.score) keep.set(k, l);
      }
      best = { circle: c, links: [...keep.values()], score };
    }
  }
  if (!best) return null;

  const memberIds = [...best.circle.memberIds, member.id];
  const links = [...best.circle.links, ...best.links];
  const openNeeds = best.circle.openNeeds.filter((o) => !best!.links.some((l) => l.to === o.memberId && l.needId === o.needId));
  const status = isComplete(memberIds, links) ? "complete" : "open";
  const members = new Map([...dataset, member].map((m) => [m.id, m]));
  let written: Pick<Circle, "name" | "summary" | "meeting" | "briefs"> = best.circle;
  try {
    written = await writeCircle({ memberIds, links, openNeeds, status, members, model: settings.models.writer });
    written.name = best.circle.name || written.name;
  } catch {
    // Keep the circle's existing text; the new member's brief is filled from their links below.
  }
  const briefs = { ...written.briefs };
  if (!briefs[member.id]) {
    const g = best.links.find((l) => l.from === member.id);
    const r = best.links.find((l) => l.to === member.id);
    briefs[member.id] = {
      gives: g ? `Gives ${members.get(g.to)?.name}: ${member.offers.find((o) => o.id === g.offerId)?.text ?? ""}` : "",
      receives: r ? `Receives from ${members.get(r.from)?.name}: ${members.get(r.from)?.offers.find((o) => o.id === r.offerId)?.text ?? ""}` : "",
      settle: "Agree the one concrete next step each person leaves with.",
    };
  }
  return { ...best.circle, memberIds, links, openNeeds, status, name: written.name, summary: written.summary, meeting: written.meeting, briefs };
}

const words = (t: string) => new Set(t.toLowerCase().match(/[a-z]{4,}/g) ?? []);
function closest<T extends { id: string; text: string }>(items: T[], text: string): T | undefined {
  const want = words(text);
  let best: T | undefined;
  let bestScore = -1;
  for (const it of items) {
    let n = 0;
    for (const w of words(it.text)) if (want.has(w)) n++;
    if (n > bestScore) {
      bestScore = n;
      best = it;
    }
  }
  return best;
}

/**
 * The prepared links point at the prepared card's offers and needs. The card
 * built live from the call may number them differently, so each link is moved
 * to the live offer or need that says the same thing.
 */
function alignLinks(links: Link[], prepared: Member, live: Member): Link[] {
  return links.map((l) => {
    if (l.from === prepared.id) {
      const text = prepared.offers.find((o) => o.id === l.offerId)?.text ?? "";
      return { ...l, from: live.id, offerId: closest(live.offers, text)?.id ?? l.offerId };
    }
    if (l.to === prepared.id) {
      const text = prepared.needs.find((n) => n.id === l.needId)?.text ?? "";
      return { ...l, to: live.id, needId: closest(live.needs, text)?.id ?? l.needId };
    }
    return { ...l };
  });
}

function saveMember(member: Member) {
  const others = store.newMembers().filter((m) => m.id !== member.id);
  store.saveNewMembers([...others, member]);
}

function saveCircle(circle: Circle) {
  const overrides = store.circleOverrides();
  // A member can sit in one circle only: drop them from any earlier override.
  for (const [id, c] of Object.entries(overrides)) {
    if (id !== circle.id && circle.memberIds.some((m) => c.memberIds.includes(m) && !store.circles().find((x) => x.id === id)?.memberIds.includes(m))) {
      delete overrides[id];
    }
  }
  overrides[circle.id] = circle;
  store.saveCircleOverrides(overrides);
}

export type FinishResult = { interview: Interview; member: Member; row: SurveyRow; circle: Circle | null; usedFallback: string[] };

/** End of the call: final profile, placement, persistence. */
export async function finishInterview(
  id: string,
  transcript: TranscriptTurn[],
  opts: { conversationId?: string | null; replay?: boolean } = {},
): Promise<FinishResult> {
  const iv = store.interview(id);
  if (!iv) throw new Error("Interview not found.");
  const demo = store.demo();
  const isDemo = Boolean(demo?.enabled && iv.memberId === demo.memberId);
  const format = store.format();
  const usedFallback: string[] = [];

  let member: Member | null = null;
  let row: SurveyRow | null = null;
  const said = transcript.filter((t) => t.role === "user").map((t) => t.text).join(" ");

  if (!opts.replay && hasClaude() && said.trim().length > 40) {
    try {
      const ex = await extractFromTranscript({
        transcript,
        stageIds: stageIds(),
        model: store.settings().models.profile,
        final: true,
        agentName: format?.agent_name ?? "Interviewer",
      });
      const built = memberFromExtraction(iv.memberId, ex, iv.note || demo?.name || "New member");
      if (built.member.needs.length > 0 && built.member.offers.length > 0) {
        member = built.member;
        row = built.row;
      }
    } catch {
      // fall through to the prepared profile
    }
  }

  if (!member || !row) {
    if (!demo) throw new Error("The interview was too short to build a card, and no demo profile is prepared.");
    member = { ...demo.member, id: iv.memberId, name: iv.note || demo.member.name };
    row = { ...demo.row, id: iv.memberId };
    usedFallback.push("profile");
  }

  let circle: Circle | null = null;
  if (isDemo && demo) {
    // Prearranged room: the circle and the links were prepared for this profile.
    const base = store.circles().find((c) => c.id === demo.pinnedCircleId);
    if (base) {
      const memberIds = [...base.memberIds.filter((m) => m !== member!.id), member.id];
      const joined = alignLinks(demo.links, demo.member, member);
      const links = [...base.links, ...joined];
      circle = {
        ...base,
        ...(demo.circle ?? {}),
        memberIds,
        links,
        openNeeds: base.openNeeds.filter((o) => !joined.some((l) => l.to === o.memberId && l.needId === o.needId)),
        status: isComplete(memberIds, links) ? "complete" : "open",
      };
    }
  } else if (hasClaude()) {
    try {
      circle = await placeByJudging(member);
    } catch {
      usedFallback.push("placement");
    }
  }

  saveMember(member);
  if (circle) saveCircle(circle);

  const done: Interview = {
    ...iv,
    endedAt: new Date().toISOString(),
    conversationId: opts.conversationId ?? iv.conversationId,
    channel: opts.replay ? "replay" : iv.channel,
    transcript,
    row,
    member,
    circleId: circle?.id ?? null,
    status: circle ? "placed" : "profiled",
  };
  store.upsertInterview(done);
  return { interview: done, member, row, circle, usedFallback };
}

/** Everything a room view needs: the circle, its people, and its guest if any. */
export function circleView(circleId: string) {
  const circle = liveCircles().find((c) => c.id === circleId);
  if (!circle) return null;
  const members = allMembers();
  const people = circle.memberIds.map((id) => members.find((m) => m.id === id)).filter((m): m is Member => Boolean(m));
  const guests = store.guests().filter((g) => g.circleId === circleId);
  return { circle, members: people, guests };
}
