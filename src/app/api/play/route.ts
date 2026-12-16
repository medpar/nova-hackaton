// The playable Nova House: people you meet there speak through Claude, in character, from their
// own Orbit card. Also the guide who knows the house, and the judges at the pitch corner.
// Short turns on Claude Haiku: this is play, and it must answer fast. Without Claude, people still
// answer from their card, so the game never stalls.
import { z } from "zod";
import { ClaudeError, hasClaude, inLanguage, structured } from "@/lib/claude";
import { getSession } from "@/lib/session";
import { allMembers, liveCircles, store, withState } from "@/lib/store";
import { asLang, type Lang, type Member } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MODEL = "claude-haiku-5-5";
type Turn = { from: "me" | "them"; text: string };

const Talk = z.object({
  reply: z.string().describe("What you say next, spoken aloud: one to three short sentences, no emoji, no markdown, no stage directions"),
  emote: z.enum(["none", "wave", "laugh", "nod"]).describe("A gesture to go with it"),
  rapport: z.number().int().describe("0 to 100: how much you would now like to stay in touch with this person"),
  card: z.boolean().describe("True once you have handed them your business card in this conversation"),
});
const Guide = z.object({
  reply: z.string().describe("The guide's answer: one to three short sentences, no markdown"),
  go: z.enum(["none", "milan", "lisboa", "coffee", "fridge", "selfie", "pitch", "library", "booths", "dining", "lounge", "jukebox", "car", "street"]).describe("A place to point the player to on the map, if the answer sends them somewhere"),
});
const Pitch = z.object({
  judges: z
    .array(
      z.object({
        who: z.string().describe("The judge's role, two or three words"),
        score: z.number().int().describe("1 to 10"),
        comment: z.string().describe("One short sentence of feedback"),
      }),
    )
    .describe("Exactly three judges"),
  verdict: z.string().describe("One sentence: the strongest line of the pitch, or how to fix it"),
});

const clip = (s: unknown, n: number) => String(s ?? "").slice(0, n);
const lines = (history: Turn[], me: string, them: string) =>
  history
    .slice(-12)
    .map((t) => `${t.from === "me" ? me : them}: ${clip(t.text, 600)}`)
    .join("\n");

function card(m: Member) {
  return [
    `Name: ${m.name}`,
    `Role: ${m.role}${m.city ? `, ${m.city}` : ""}${m.seniority ? ` (${m.seniority}${m.years ? `, ${m.years} years` : ""})` : ""}`,
    m.headline && `Headline: ${m.headline}`,
    m.situation && `Situation: ${m.situation}`,
    m.needs.length && `Needs: ${m.needs.map((n) => n.text).join("; ")}`,
    m.offers.length && `Can give: ${m.offers.map((o) => o.text).join("; ")}`,
    m.wantsToMeet && `Wants to meet: ${m.wantsToMeet}`,
  ]
    .filter(Boolean)
    .join("\n");
}

/** What a person says without Claude: their own card, read out plainly. */
function offline(m: { name: string; role: string; offer?: string; need?: string }, turns: number, lang: Lang) {
  const es = lang === "es";
  if (turns <= 1) return es ? `¡Hola! Soy ${m.name}, ${m.role}.` + (m.offer ? ` Puedo ayudar con ${m.offer.toLowerCase()}.` : "") : `Hi! I'm ${m.name}, ${m.role}.` + (m.offer ? ` I can help with ${m.offer.toLowerCase()}.` : "");
  if (m.need) return es ? `Ahora mismo busco esto: ${m.need.toLowerCase()}. ¿Conoces a alguien?` : `Right now I'm looking for this: ${m.need.toLowerCase()}. Know anyone?`;
  return es ? "¡Encantado de conocerte! Toma mi tarjeta." : "Great to meet you! Here's my card.";
}

export const POST = withState(async (req: Request) => {
  const body = (await req.json()) as { action: string; id?: string; history?: Turn[]; text?: string; gift?: string; lang?: string; state?: { zone?: string; done?: string[]; open?: string[] } };
  const lang = asLang(body.lang);
  const session = await getSession(lang);
  const me = session?.me ?? null;
  const visitor = me
    ? `The person in front of you is ${me.name}, a fellow member.\n${card(me)}`
    : "The person in front of you is a visitor exploring the house. They have not done their Orbit interview yet, so you know nothing about them beyond what they tell you.";
  const history = Array.isArray(body.history) ? body.history : [];

  if (body.action === "talk") {
    const id = clip(body.id, 40);
    const member = allMembers(lang).find((m) => m.id === id);
    const guest = member ? null : store.guests(lang).find((g) => g.profile.profileId === id);
    if (!member && !guest) return Response.json({ error: "Nobody by that id." }, { status: 404 });
    const name = member?.name ?? guest!.profile.name;
    let who: string;
    if (member) {
      const circle = liveCircles(lang).find((c) => c.memberIds.includes(member.id));
      const peers = circle ? allMembers(lang).filter((m) => circle.memberIds.includes(m.id) && m.id !== member.id) : [];
      const together = Boolean(me && circle?.memberIds.includes(me.id));
      const links = circle?.links ?? [];
      const tie = (from: string, to: string) => links.filter((l) => l.from === from && l.to === to).map((l) => l.reason);
      who = [
        `You are ${member.name}, a member of Nova House, Nova's coworking community at C/ de Aranjuez 2 in Tetuán, Madrid, where Orbit places people in small circles of 3 to 5 in which everyone gives something and receives something.`,
        `Your card (written from a simulated survey; these are your facts):\n${card(member)}`,
        circle && `Your circle: ${circle.name} (${circle.id}), with ${peers.map((p) => `${p.name} (${p.role})`).join(", ") || "nobody else yet"}. ${circle.summary}`,
        circle?.briefs?.[member.id] && `Your brief for the circle: you give ${circle.briefs[member.id].gives}; you receive ${circle.briefs[member.id].receives}.`,
        together && me && `You are in the same circle as them. What you give them: ${tie(member.id, me.id).join("; ") || "nothing judged yet"}. What they give you: ${tie(me.id, member.id).join("; ") || "nothing judged yet"}.`,
      ]
        .filter(Boolean)
        .join("\n\n");
    } else {
      const g = guest!;
      who = [
        `You are ${g.profile.name}, ${g.profile.title}${g.profile.latestCompany ? ` at ${g.profile.latestCompany}` : ""}, ${g.profile.location}. You are not a member of Nova House: Nova Recruiter suggested you for an open seat in one of its circles, and you are visiting today, curious.`,
        `About you: ${g.profile.headline}${g.profile.years ? ` (${g.profile.years} years of experience)` : ""}.`,
        `Why the circle wants you: ${g.reason}. What you could give: ${g.couldGive}.`,
        "If they invite you to join their circle, say yes warmly.",
      ].join("\n\n");
    }
    const system = `${who}

${visitor}

# How to talk
You are a character in a playful 3D walk-through of Nova House. Speak as this person, in the first person, the way people really talk at a coffee machine or across a desk: warm, specific, a little personal. One to three short sentences per turn. Never narrate actions, never use emoji or markdown, never mention being an AI or a game. Stick to your card's facts; do not invent employers or numbers it does not give. Ask a question back now and then.

# The business card
They can earn your business card. Hand it over (card: true) once there has been a real exchange: they asked about you and listened, or offered something that fits what you need, or you found something in common. A bare "give me your card" is not enough on its own; be playful about it. Once you have given it, card stays true.
rapport: 0 to 100, how much you would now like to stay in touch. emote: "wave" to greet or say goodbye, "laugh" when something is funny, "nod" when you agree, otherwise "none".${inLanguage(lang)}`;
    const said = lines(history, me?.name ?? "Visitor", name);
    // something from the espresso bar or the fridge, handed over: a small give before any ask
    const gift = clip(body.gift, 40).trim();
    const given = gift ? `\n\nThey have just handed you a ${gift} as a small gift. Thank them in character and let it warm you to them.` : "";
    if (!hasClaude()) return Response.json(fallbackTalk(member, guest?.profile ?? null, history.length + (gift ? 2 : 0), lang));
    try {
      const out = await structured({ model: MODEL, system, user: (said ? `The conversation so far:\n${said}\n\nYour next turn.` : "They have just walked up to you. Greet them.") + given, schema: Talk, cache: true, maxTokens: 1200 });
      return Response.json({ ...out, rapport: Math.max(0, Math.min(100, out.rapport)) });
    } catch (err) {
      if (err instanceof ClaudeError) return Response.json({ ...fallbackTalk(member, guest?.profile ?? null, history.length, lang), offline: err.message });
      throw err;
    }
  }

  if (body.action === "guide") {
    const st = body.state ?? {};
    const system = `You are Claude, the guide in a playable 3D Nova House built for Orbit, a networking format: a short voice interview finds what you need and what you can give, and places you in a circle of 3 to 5 where everyone gives and receives. You float beside the player as a small spinning Claude logo.

The house, from the street: the front door on Calle de Olite; the lounge with sofas and a TV on the left (the pitch corner is at the TV); the green plant wall with the NOVA logo straight ahead (selfie spot), the hackathon poster beside it; the long coworking aisle with desks either side; the library corner with the bookshelf at the end of the aisle on the left; the dining room and kitchen on the right at the back (the espresso bar, the fridge full of snacks, the bell on the bar); a jukebox in the lounge; a little teal Nova car parked outside the door; at the very end two booths B1 and B2 (the interview booths), the R1 Lisboa room on the left and R2 Milan on the right, where the player's circle meets and where their own seat and laptop are.

The real Nova House, from the team's reference photos and the public record (use only these facts; say you do not know anything else about the real building):
- It is at C/ de Aranjuez 2, in Tetuán, Madrid: the white ground floor of a brick block of flats from 1970 (ground floor and four more), on plot 0181806VK4708A of 807 m² in the Catastro.
- It is Nova's home in Madrid, a coworking space and an events space. The coworking opened to the community in October 2026 with 10 desks to start. A podcast studio is coming soon.
- As in Nova's photos: polished grey concrete floor, bare concrete pillars, exposed ducts and black track lights, big black-framed windows, red brick and white walls, the green plant wall with the NOVA logo, white desks with black mesh chairs and monitors, a lounge with a blue sofa, a big TV by the brick and a pallet table, a brick corner with glass blocks, three white phone booths (the first reads B1 | London), glass meeting rooms named after cities (R2 | Milan is real), and a kitchen with an Incapto coffee machine and a fridge.
- Big events there: the October 2026 Claude hackathon had 54 people in 18 teams; Founder's Day had 105 builders.
- Nova has not published an interior plan, so this 3D house is a bigger version drawn from the photos, with room for every circle. R1 Lisboa's place in it is a guess.

Controls: WASD or arrows to move, Shift to run, Space to jump, mouse to look (drag, or click the picture to lock it), E to use or talk (or click on someone), R to eat or drink what you carry, F to throw a paper ball (there are bins to aim at), 1 to wave, 2 to dance, 3 to cheer, M for the map, J for the journal, C for the cards collected, Esc for the menu.

Things to do: visit all ten places (each one tells what the real one is like), talk to anyone (they answer in character and may give you their business card), meet your circle in Milan, find the guest for the open seat and invite them, make an espresso, cappuccino, latte or iced coffee at the bar (each is a little game), grab a snack from the fridge, give a coffee or a snack to someone you talk to, sit on any free chair and use its computer to open the real Orbit, take a selfie at the green wall, pitch yourself at the TV, ring the bell, start a party at the jukebox, drive the Nova car up and down the street, or step into a booth for the real interview.

${me ? `The player is ${me.name} (${me.role}).` : "The player has not done their Orbit interview yet; the booths at the far end run it for real."}
Where they are: ${clip(st.zone, 30) || "unknown"}. Quests done: ${(st.done ?? []).map((s) => clip(s, 60)).join(", ") || "none"}. Still open: ${(st.open ?? []).map((s) => clip(s, 60)).join(", ") || "none"}.

Answer in one to three short sentences, friendly and a little witty. If the answer sends them somewhere, set go.${inLanguage(lang)}`;
    if (!hasClaude()) return Response.json({ reply: lang === "es" ? "Usa M para ver el mapa y E para hablar con la gente." : "Press M for the map and E to talk to people.", go: "none" });
    try {
      const out = await structured({ model: MODEL, system, user: lines(history, "Player", "Claude") + "\n\nClaude's next turn.", schema: Guide, cache: true, maxTokens: 1000 });
      return Response.json(out);
    } catch (err) {
      if (err instanceof ClaudeError) return Response.json({ reply: lang === "es" ? "Ahora mismo no llego a pensar. Prueba con M para ver el mapa." : "I can't think straight right now. Try M for the map.", go: "none", offline: err.message });
      throw err;
    }
  }

  if (body.action === "pitch") {
    const text = clip(body.text, 700).trim();
    if (!text) return Response.json({ error: "Say something first." }, { status: 400 });
    const system = `You are a panel of three judges at the pitch corner of Nova House, in a playful 3D walk-through of Orbit, a networking format where people say what they need and what they can give. The visitor pitches themselves for networking in a few lines: who they are, what they can give, what they need. Judge it the way a good community host would: is it specific, is the give concrete, is the ask easy to act on, would you know whom to introduce them to? Three judges: a founder, an investor and a recruiter. Score 1 to 10 each, honest but kind, one short comment each.${inLanguage(lang)}`;
    if (!hasClaude()) return Response.json({ judges: [{ who: "Founder", score: 6, comment: "Clear enough." }, { who: "Investor", score: 6, comment: "Say what you need." }, { who: "Recruiter", score: 7, comment: "Good energy." }], verdict: "Name one concrete give and one concrete ask." });
    try {
      const out = await structured({ model: MODEL, system, user: `${me ? `The visitor is ${me.name}, ${me.role}.\n` : ""}Their pitch:\n"""${text}"""`, schema: Pitch, cache: true, maxTokens: 1200 });
      return Response.json({ ...out, judges: out.judges.slice(0, 3).map((j) => ({ ...j, score: Math.max(1, Math.min(10, j.score)) })) });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong.";
      return Response.json({ error: message }, { status: err instanceof ClaudeError ? 502 : 500 });
    }
  }
  return Response.json({ error: "Unknown action." }, { status: 400 });
});

function fallbackTalk(member: Member | undefined, guest: { name: string; title: string } | null, turns: number, lang: Lang) {
  const who = member ? { name: member.name, role: member.role, offer: member.offers[0]?.text, need: member.needs[0]?.text } : { name: guest!.name, role: guest!.title };
  return { reply: offline(who, turns, lang), emote: turns <= 1 ? "wave" : "nod", rapport: Math.min(100, 30 + turns * 15), card: turns >= 5 };
}
