// Who is using the app. There are no accounts: the interview that created the
// member is their session, kept in a cookie. Server-only.
import { cookies } from "next/headers";
import { circleView } from "./interview";
import { allMembers, store } from "./store";
import type { Lang } from "./types";

export const SESSION_COOKIE = "orbit_session";

/** The Set-Cookie value that signs a browser in as the member an interview created. */
export const sessionCookie = (interviewId: string) => `${SESSION_COOKIE}=${interviewId}; Path=/; Max-Age=2592000; SameSite=Lax`;

/** The signed-in member with their circle, or null when the browser has no finished interview. */
export async function getSession(lang: Lang = "en") {
  const id = (await cookies()).get(SESSION_COOKIE)?.value;
  const interview = id ? store.interview(id) : null;
  if (!interview?.member) return null;
  // The card in the visitor's language when there is one, else as the interview built it.
  const me = allMembers(lang).find((m) => m.id === interview.memberId) ?? interview.member;
  const view = interview.circleId ? circleView(interview.circleId, lang) : null;
  return { interview, me, view: view && view.circle.memberIds.includes(me.id) ? view : null };
}
