// A member's own state inside the app: chats with their circle, their calendar
// and the guest they invited. Kept per member in data/local. Server-only.
import { store } from "./store";
import { DEMO_DAY, FIRST_MEETING, type CalendarEvent, type Workspace } from "./types";

const ZONE = "Europe/Madrid";

/** An ISO date-time for a wall-clock time at Nova House, `days` from now. */
function madrid(days: number, time: string, from = new Date()): string {
  const at = new Date(from.getTime() + days * 86_400_000);
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(at);
  const offset = new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, timeZoneName: "longOffset" }).format(at).match(/GMT([+-]\d{2}:\d{2})?/)?.[1] ?? "+00:00";
  return new Date(`${date}T${time}:00${offset}`).toISOString();
}

/** The member's workspace; a new member starts with the circle's first meeting and the day's event at the house. */
export function workspaceFor(memberId: string, hasCircle: boolean, save = true): Workspace {
  const saved = store.workspace(memberId);
  if (saved) return saved;
  const events: CalendarEvent[] = [];
  if (hasCircle) events.push({ id: FIRST_MEETING, title: "", start: madrid(1, "18:00"), minutes: 30, kind: "circle", rsvp: "yes" });
  const demoDay = new Date("2026-12-13T15:30:00+01:00");
  if (demoDay.getTime() > Date.now() - 86_400_000) events.push({ id: DEMO_DAY, title: "", start: demoDay.toISOString(), minutes: 90, kind: "house", place: "Nova House, Madrid", rsvp: "yes" });
  const fresh: Workspace = { messages: [], events, invitedGuest: null };
  // A page only reads; the interview and the member's own actions are what write.
  if (save) store.saveWorkspace(memberId, fresh);
  return fresh;
}

export const newId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
