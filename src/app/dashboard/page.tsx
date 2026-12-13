import path from "node:path";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { WorkspaceApp } from "@/components/workspace/app";
import type { Candidate } from "@/components/workspace/guest";
import { getLang } from "@/lib/lang";
import { getSession } from "@/lib/session";
import { allMembers, DATA_DIR, liveCircles, readJson, ready, store } from "@/lib/store";
import { workspaceFor } from "@/lib/workspace";
import type copy from "../../../data/copy.json";

export const dynamic = "force-dynamic";

type SearchRow = { profileId: string; fullName: string; title: string; location: string; totalYearsOfExperience: number | null; matchPercentage: number | null };

/**
 * /dashboard: Orbit for a member. A finished interview is the session; without one
 * the visitor goes to the interview. The first visit plays the arrival at Nova House.
 */
export default async function DashboardPage() {
  const lang = await getLang();
  await ready();
  const session = await getSession(lang);
  if (!session) redirect("/interview");
  const { interview, me, view } = session;
  const text = store.copy(lang) as typeof copy;
  const guest = view?.guests[0] ?? null;

  // The people Nova Recruiter returned for the open seat, best match first, from the saved search.
  const searchId = guest?.profile.novaUrl?.match(/searches\/(\d+)/)?.[1];
  const rows = searchId ? (readJson<{ data: SearchRow[] } | null>(path.join(DATA_DIR, "nova", `search-${searchId}.json`), null)?.data ?? []) : [];
  const candidates: Candidate[] = rows
    .map((r) => ({ id: r.profileId, name: r.fullName, title: r.title, location: r.location, years: r.totalYearsOfExperience, match: r.matchPercentage }))
    .sort((a, b) => (b.match ?? 0) - (a.match ?? 0) || Number(b.id === guest?.profile.profileId) - Number(a.id === guest?.profile.profileId))
    .slice(0, 5);
  if (guest && !candidates.some((c) => c.id === guest.profile.profileId)) {
    const p = guest.profile;
    candidates.splice(4, 1, { id: p.profileId, name: p.name, title: p.title, location: p.location, years: p.years ?? null, match: p.matchPercentage ?? null });
  }

  return (
    <WorkspaceApp
      key={`${interview.id}-${lang}`}
      lang={lang}
      t={text.app}
      signs={text.house3d[lang].signs}
      kinds={text.kind_labels}
      me={me}
      circle={view?.circle ?? null}
      members={view?.members ?? [me]}
      guest={guest}
      candidates={candidates}
      workspace={workspaceFor(me.id, Boolean(view), false)}
      numbers={{ members: allMembers(lang).length, circles: liveCircles(lang).length }}
      sessionId={interview.id}
      arrived={(await cookies()).get("orbit_arrived")?.value === interview.id}
    />
  );
}
