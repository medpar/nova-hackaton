// The path a new person takes: interview -> survey row + card -> circle.
// Every model step has a prepared fallback so the stage demo cannot stall.
import { z } from "zod";
import { extractFromTranscript, memberFromExtraction } from "./cards";
import { hasClaude, inLanguage, structured } from "./claude";
import { chooseRoom, isComplete, judgeNeed, judgeSystem, offersCatalog, writeCircle } from "./matching";
import { allMembers, liveCircles, store } from "./store";
import { workspaceFor } from "./workspace";
import { LANGS, type Circle, type DemoConfig, type Interview, type Lang, type Link, type Member, type SurveyRow, type TranscriptTurn } from "./types";

/**
 * The stage run: while the demo is on, whoever is interviewed takes the demo seat and
 * lands in the prepared room, whatever name they type, so a slip on stage cannot send
 * them elsewhere. With the demo off, each person is a new member and is placed for real.
 */
function nextMemberId(): string {
  const demo = store.demo();
  if (demo?.enabled) return demo.memberId;
  const taken = new Set(allMembers().map((m) => m.id));
  let n = 201;
  if (demo) taken.add(demo.memberId);
  while (taken.has(`R${n}`)) n++;
  return `R${n}`;
}

export function startInterview(name: string, channel: Interview["channel"], lang: Lang = "en", id?: string): Interview {
  const iv: Interview = {
    id: id ?? `iv_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    memberId: nextMemberId(),
    lang,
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

/**
 * The interview the call started, or a new record under the same id when the server lost it
 * (a deploy or a demo reset during the call). While the demo is on that record is the demo
 * member's, so the stage run still ends on the prepared profile and room.
 */
function interviewOrAgain(id: string, name: string | undefined, lang: Lang, channel: Interview["channel"]): Interview {
  return store.interview(id) ?? startInterview(name ?? "", channel, lang, id);
}

function stageIds() {
  const format = store.format();
  const mode = store.agent().mode;
  return (format?.stages ?? []).filter((s) => mode === "full" || s.demo).map((s) => s.id);
}

/** Called after each turn while the call is running. Cheap model, partial output. */
export async function liveExtract(id: string, transcript: TranscriptTurn[], langOpt?: Lang, name?: string) {
  const iv = interviewOrAgain(id, name, langOpt ?? "en", "voice");
  const lang = langOpt ?? iv.lang ?? "en";
  const format = store.format(lang);
  const ex = await extractFromTranscript({
    transcript,
    stageIds: stageIds(),
    model: store.settings().models.live,
    final: false,
    agentName: format?.agent_name ?? "Interviewer",
    lang,
  });
  const { member, row } = memberFromExtraction(iv.memberId, ex, iv.note, lang);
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
async function judgeOffers(member: Member, candidates: { ref: string; text: string; owner: Member }[], model: string, lang: Lang): Promise<Link[]> {
  if (candidates.length === 0 || member.offers.length === 0) return [];
  const system = `You are the matching judge for Orbit, a product that places professionals in circles of 3 to 5 where everyone gives something and receives something. A new member has joined. Decide which of the listed needs their offers would truly meet in a 30-minute conversation.

Be strict: the new member's actual experience must fit the needer's situation. Score 5 for a specific fit, 4 for a strong fit, 3 for plausible but generic; return nothing below 3 and at most 8 matches, best first.
For each match write one reason of at most 22 words, in the third person with first names, concrete, no hype, no em dashes.`;
  const user = `NEW MEMBER ${member.name}: ${member.role}, ${member.city}. ${member.headline}
Offers:
${member.offers.map((o) => `  ${o.id} [${o.kind}] ${o.text}`).join("\n")}

NEEDS
${candidates.map((c) => `  ${c.ref} | ${c.owner.name}, ${c.owner.role}, ${c.owner.city} | ${c.text}`).join("\n")}${inLanguage(lang)}`;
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

/**
 * Real placement. Claude judges both directions against the people who could
 * take the newcomer: who in a circle with a free seat can meet each of their
 * needs, and whose needs their offers meet (people who receive nothing yet
 * first). Then chooseRoom picks the room: one the newcomer completes, else one
 * where they sit on a loop of three or more, else one where they fill an open
 * need. Never a swap with a single person.
 */
async function placeByJudging(member: Member, lang: Lang): Promise<Circle | null> {
  const settings = store.settings();
  const everyone = allMembers(lang);
  const byId = new Map(everyone.map((m) => [m.id, m]));
  const rooms = liveCircles(lang).filter((c) => c.memberIds.length < settings.matching.maxSize && !c.memberIds.includes(member.id));
  const seated = rooms.flatMap((c) => c.memberIds).map((id) => byId.get(id)).filter((m): m is Member => Boolean(m));
  if (seated.length === 0) return null;

  // Who could meet each of the newcomer's needs, among the people in those rooms.
  const system = judgeSystem(offersCatalog(seated));
  const validRefs = new Set(seated.flatMap((m) => m.offers.map((o) => `${m.id}/${o.id}`)));
  const incoming = (
    await Promise.all(member.needs.map((n) => judgeNeed({ system, needer: member, needId: n.id, model: settings.models.judge, validRefs, lang })))
  ).flat();

  // Whose needs the newcomer could meet: people who receive nothing yet, then the rest of open rooms, then everyone else.
  const receives = (c: Circle, id: string) => c.links.some((l) => l.to === id && c.memberIds.includes(l.from));
  const rank = (c: Circle, id: string) => (!receives(c, id) ? 0 : c.status === "open" ? 1 : 2);
  const order = rooms
    .flatMap((c) => c.memberIds.map((id) => ({ id, r: rank(c, id) })))
    .sort((a, b) => a.r - b.r);
  const candidates: { ref: string; text: string; owner: Member }[] = [];
  for (const { id } of order) {
    const owner = byId.get(id);
    if (!owner) continue;
    for (const n of owner.needs) candidates.push({ ref: `${id}/${n.id}`, text: n.text, owner });
  }
  const outgoing = await judgeOffers(member, candidates.slice(0, 160), settings.models.judge, lang);

  const pick = chooseRoom(member, rooms, incoming, outgoing, byId, { maxSize: settings.matching.maxSize, allowWait: true });
  if (!pick) return null;
  const base = rooms[pick.index];
  const { memberIds, links, openNeeds, status } = pick;
  const members = new Map([...everyone, member].map((m) => [m.id, m]));
  let written: Pick<Circle, "name" | "summary" | "meeting" | "briefs"> = base;
  try {
    written = await writeCircle({ memberIds, links, openNeeds, status, members, model: settings.models.writer, lang });
    written.name = base.name || written.name;
  } catch {
    // Keep the circle's existing text; the new member's brief is filled from their links below.
  }
  const briefs = { ...written.briefs };
  if (!briefs[member.id]) {
    const g = pick.added.find((l) => l.from === member.id);
    const r = pick.added.find((l) => l.to === member.id);
    const es = lang === "es";
    briefs[member.id] = {
      gives: g ? `${es ? "Da a" : "Gives"} ${members.get(g.to)?.name}: ${member.offers.find((o) => o.id === g.offerId)?.text ?? ""}` : "",
      receives: r ? `${es ? "Recibe de" : "Receives from"} ${members.get(r.from)?.name}: ${members.get(r.from)?.offers.find((o) => o.id === r.offerId)?.text ?? ""}` : "",
      settle: es ? "Acordad el siguiente paso concreto con el que se va cada persona." : "Agree the one concrete next step each person leaves with.",
    };
  }
  return { ...base, memberIds, links, openNeeds, status, name: written.name, summary: written.summary, meeting: written.meeting, briefs };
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

function saveMember(member: Member, lang: Lang) {
  const others = store.newMembers(lang).filter((m) => m.id !== member.id);
  store.saveNewMembers([...others, member], lang);
}

function saveCircle(circle: Circle, lang: Lang) {
  const overrides = store.circleOverrides(lang);
  // A member can sit in one circle only: drop them from any earlier override.
  for (const [id, c] of Object.entries(overrides)) {
    if (id !== circle.id && circle.memberIds.some((m) => c.memberIds.includes(m) && !store.circles().find((x) => x.id === id)?.memberIds.includes(m))) {
      delete overrides[id];
    }
  }
  overrides[circle.id] = circle;
  store.saveCircleOverrides(overrides, lang);
}

/** The prepared room once the demo member has taken their seat. */
function joinPinned(base: Circle, demo: DemoConfig, member: Member): Circle {
  const memberIds = [...base.memberIds.filter((m) => m !== member.id), member.id];
  const joined = alignLinks(demo.links, demo.member, member);
  const links = [...base.links, ...joined];
  return {
    ...base,
    ...(demo.circle ?? {}),
    memberIds,
    links,
    openNeeds: base.openNeeds.filter((o) => !joined.some((l) => l.to === o.memberId && l.needId === o.needId)),
    status: isComplete(memberIds, links) ? "complete" : "open",
  };
}

export type FinishResult = { interview: Interview; member: Member; row: SurveyRow; circle: Circle | null; usedFallback: string[] };

/** End of the call: final profile, placement, persistence. */
export async function finishInterview(
  id: string,
  transcript: TranscriptTurn[],
  opts: { conversationId?: string | null; replay?: boolean; lang?: Lang; name?: string } = {},
): Promise<FinishResult> {
  const iv = interviewOrAgain(id, opts.name, opts.lang ?? "en", opts.replay ? "replay" : "voice");
  const lang = opts.lang ?? iv.lang ?? "en";
  const demo = store.demo(lang);
  const isDemo = Boolean(demo?.enabled && iv.memberId === demo.memberId);
  const format = store.format(lang);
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
        lang,
      });
      const built = memberFromExtraction(iv.memberId, ex, iv.note || (isDemo ? demo!.name : ""), lang);
      if (!built.member.name) built.member.name = built.row.nombre_ficticio = lang === "es" ? "Nuevo miembro" : "New member";
      if (built.member.needs.length > 0 && built.member.offers.length > 0) {
        member = built.member;
        row = built.row;
      }
    } catch {
      // fall through to the prepared profile
    }
  }

  if (!member || !row) {
    // Only the demo member may fall back to the prepared profile.
    if (!demo || !isDemo) throw new Error(lang === "es" ? "La entrevista fue demasiado corta para crear tu ficha." : "The interview was too short to build a card.");
    member = { ...demo.member, id: iv.memberId, name: iv.note || demo.member.name };
    row = { ...demo.row, id: iv.memberId };
    usedFallback.push("profile");
  }

  // The house is read in two languages, so the newcomer and their room are saved in both.
  let circle: Circle | null = null;
  const saved: { lang: Lang; member: Member; circle: Circle | null }[] = [];
  if (isDemo && demo) {
    // Prearranged room: the circle and the links were prepared for this profile.
    for (const l of LANGS) {
      const d = l === lang ? demo : (store.demo(l) ?? demo);
      const m = l === lang ? member : { ...d.member, id: member.id, name: member.name };
      const base = store.circles(l).find((c) => c.id === d.pinnedCircleId);
      saved.push({ lang: l, member: m, circle: base ? joinPinned(base, d, m) : null });
    }
    circle = saved.find((x) => x.lang === lang)?.circle ?? null;
  } else {
    if (hasClaude()) {
      try {
        circle = await placeByJudging(member, lang);
      } catch {
        usedFallback.push("placement");
      }
    }
    for (const l of LANGS) saved.push({ lang: l, member, circle });
  }

  for (const x of saved) {
    saveMember(x.member, x.lang);
    if (x.circle) saveCircle(x.circle, x.lang);
  }

  const done: Interview = {
    ...iv,
    lang,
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
  // A new arrival starts with an empty app: no chats, a fresh calendar, nobody invited.
  store.saveWorkspace(member.id, null);
  workspaceFor(member.id, Boolean(circle));
  return { interview: done, member, row, circle, usedFallback };
}

/** Takes a newcomer out of the house in every language: their interviews, their card and the room they changed. */
export function removeNewcomer(memberId: string) {
  store.saveInterviews(store.interviews().filter((i) => i.memberId !== memberId));
  store.saveWorkspace(memberId, null);
  for (const l of LANGS) {
    const members = store.newMembers(l);
    if (members.some((m) => m.id === memberId)) store.saveNewMembers(members.filter((m) => m.id !== memberId), l);
    const overrides = store.circleOverrides(l);
    let changed = false;
    for (const [id, c] of Object.entries(overrides)) {
      if (c.memberIds.includes(memberId)) {
        delete overrides[id];
        changed = true;
      }
    }
    if (changed) store.saveCircleOverrides(overrides, l);
  }
}

/** Removes everything the demo member left behind, so the stage run starts clean. */
export function resetDemo() {
  const demo = store.demo();
  if (!demo) return false;
  removeNewcomer(demo.memberId);
  return true;
}

/** Everything a room view needs: the circle, its people, and its guest if any. */
export function circleView(circleId: string, lang: Lang = "en") {
  const circle = liveCircles(lang).find((c) => c.id === circleId);
  if (!circle) return null;
  const members = allMembers(lang);
  const people = circle.memberIds.map((id) => members.find((m) => m.id === id)).filter((m): m is Member => Boolean(m));
  const guests = store.guests(lang).filter((g) => g.circleId === circleId);
  return { circle, members: people, guests };
}
