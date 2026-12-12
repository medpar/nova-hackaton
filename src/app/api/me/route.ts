// The signed-in member's own actions: chat with their circle, keep their
// calendar, invite the guest for the open seat. Nothing here leaves Orbit:
// messages and invitations are stored, never sent.
import { z } from "zod";
import { ClaudeError, hasClaude, inLanguage, structured } from "@/lib/claude";
import { getSession } from "@/lib/session";
import { store, withState } from "@/lib/store";
import { asLang, type CalendarEvent, type Lang, type Member } from "@/lib/types";
import { newId, workspaceFor } from "@/lib/workspace";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Body = { lang?: string } & (
  | { action: "message"; to: string; text: string }
  | { action: "draft"; to: string }
  | { action: "event_add"; event: Omit<CalendarEvent, "id"> }
  | { action: "event_update"; id: string; patch: Partial<CalendarEvent> }
  | { action: "event_delete"; id: string }
  | { action: "invite_guest"; profileId: string | null }
);

const card = (m: Member) =>
  `${m.name}, ${m.role}, ${m.city}. ${m.headline}\nNeeds: ${m.needs.map((n) => n.text).join(" | ")}\nOffers: ${m.offers.map((o) => o.text).join(" | ")}`;

/** The first message one member sends another, written from why Orbit matched them. */
async function draft(me: Member, them: Member, reasons: { gives: string[]; gets: string[] }, lang: Lang): Promise<string> {
  const first = them.name.split(" ")[0];
  const fallback =
    lang === "es"
      ? `Hola ${first}, Orbit nos ha puesto en el mismo círculo. ${reasons.gets[0] ?? reasons.gives[0] ?? ""} ¿Tienes 20 minutos esta semana?`
      : `Hi ${first}, Orbit put us in the same circle. ${reasons.gets[0] ?? reasons.gives[0] ?? ""} Do you have 20 minutes this week?`;
  if (!hasClaude()) return fallback;
  try {
    const out = await structured({
      model: store.settings().models.writer,
      system: `You write the first chat message one member of a small professional circle sends to another inside Orbit, a networking app where every member both gives and receives help.

Write as the sender, in the first person, to one person. Under 55 words, two or three sentences, plain text. Say the one concrete thing the sender can do for them or wants from them, taken from the match reasons, and end with one easy next step (a short call this week). No greeting beyond their first name, no flattery, no exclamation marks, no emojis, no sign-off. Never invent facts that are not in the cards or the reasons. ${inLanguage(lang)}`,
      user: `Sender:\n${card(me)}\n\nRecipient:\n${card(them)}\n\nWhy Orbit matched them:\n${[...reasons.gives.map((r) => `The sender helps the recipient: ${r}`), ...reasons.gets.map((r) => `The recipient helps the sender: ${r}`)].join("\n") || "They sit in the same circle."}`,
      schema: z.object({ message: z.string() }),
      maxTokens: 1200,
    });
    return out.message.trim() || fallback;
  } catch (err) {
    if (err instanceof ClaudeError) return fallback;
    throw err;
  }
}

export const POST = withState(async (req: Request) => {
  const body = (await req.json()) as Body;
  const lang = asLang(body.lang);
  const session = await getSession(lang);
  if (!session) return Response.json({ error: "Not signed in." }, { status: 401 });
  const { me, view } = session;
  const ws = workspaceFor(me.id, Boolean(view));
  const peers = (view?.members ?? []).filter((m) => m.id !== me.id);
  const save = () => {
    store.saveWorkspace(me.id, ws);
    return Response.json({ workspace: ws });
  };

  switch (body.action) {
    case "message": {
      const text = String(body.text ?? "").trim().slice(0, 2000);
      if (!text || !peers.some((m) => m.id === body.to)) return Response.json({ error: "Nobody to send that to." }, { status: 400 });
      ws.messages.push({ id: newId("msg"), from: me.id, to: body.to, text, at: new Date().toISOString() });
      return save();
    }
    case "draft": {
      const them = peers.find((m) => m.id === body.to);
      if (!them || !view) return Response.json({ error: "Nobody to write to." }, { status: 400 });
      const links = view.circle.links;
      const text = await draft(
        me,
        them,
        {
          gives: links.filter((l) => l.from === me.id && l.to === them.id).map((l) => l.reason),
          gets: links.filter((l) => l.from === them.id && l.to === me.id).map((l) => l.reason),
        },
        lang,
      );
      return Response.json({ text });
    }
    case "event_add": {
      const e = body.event;
      if (!e?.start || Number.isNaN(new Date(e.start).getTime())) return Response.json({ error: "That event has no time." }, { status: 400 });
      ws.events.push({
        id: newId("ev"),
        title: String(e.title ?? "").trim().slice(0, 120),
        start: new Date(e.start).toISOString(),
        minutes: Math.min(480, Math.max(15, Number(e.minutes) || 30)),
        kind: e.kind === "house" ? "house" : "one_to_one",
        withId: peers.some((m) => m.id === e.withId) ? e.withId : undefined,
        place: e.place,
        rsvp: "yes",
      });
      return save();
    }
    case "event_update": {
      const event = ws.events.find((x) => x.id === body.id);
      if (!event) return Response.json({ error: "That event is gone." }, { status: 404 });
      const p = body.patch ?? {};
      if (typeof p.title === "string") event.title = p.title.trim().slice(0, 120);
      if (p.start && !Number.isNaN(new Date(p.start).getTime())) event.start = new Date(p.start).toISOString();
      if (p.minutes) event.minutes = Math.min(480, Math.max(15, Number(p.minutes)));
      if (p.rsvp === "yes" || p.rsvp === "no" || p.rsvp === null) event.rsvp = p.rsvp;
      return save();
    }
    case "event_delete": {
      // The circle's meeting and the house's events can be declined, not removed.
      ws.events = ws.events.filter((x) => x.id !== body.id || x.kind !== "one_to_one");
      return save();
    }
    case "invite_guest": {
      const guest = view?.guests[0];
      ws.invitedGuest = body.profileId && guest?.profile.profileId === body.profileId ? body.profileId : null;
      return save();
    }
    default:
      return Response.json({ error: "Unknown action." }, { status: 400 });
  }
});
