import type { Metadata } from "next";
import path from "node:path";
import { Presenter, type Candidate, type PresentCopy } from "@/components/presenter";
import { circleView } from "@/lib/interview";
import { getLang } from "@/lib/lang";
import { allMembers, DATA_DIR, liveCircles, readJson, ready, store } from "@/lib/store";
import type { Circle, Guest, Member } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Orbit" };

type Stats = { links: number; usableLinks: number; circles: number; complete: number; open: number; members: number };
type SavedSearch = {
  data: { profileId: string; fullName: string; title: string; location: string; matchPercentage: number }[];
  totalCount: number;
};

/**
 * The stage view: one full-screen step per click. /present?interview=iv_…,
 * ?member=R201 or nothing (the demo member). Default is the short run for the
 * pitch; ?full=1 shows every frame (for questions); ?open=1 is the house
 * before the interview, and moving on from it opens /interview.
 */
export default async function PresentPage({ searchParams }: PageProps<"/present">) {
  const q = await searchParams;
  const lang = await getLang();
  await ready();
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const demo = store.demo(lang);
  const interview = one(q.interview) ? store.interview(one(q.interview)!) : null;
  const memberId = interview?.memberId ?? one(q.member) ?? demo?.memberId ?? null;

  let circle: Circle | null = null;
  let members: Member[] = [];
  let guests: Guest[] = [];
  const id = interview?.circleId ?? (memberId ? liveCircles(lang).find((c) => c.memberIds.includes(memberId))?.id : null);
  const view = id ? circleView(id, lang) : null;
  if (view) {
    ({ circle, members, guests } = view);
  } else if (demo && memberId === demo.memberId) {
    // Before the stage interview: the prepared room with the demo member seated.
    const base = circleView(demo.pinnedCircleId, lang);
    if (base) {
      const me = { ...demo.member, id: demo.memberId, name: demo.name };
      circle = {
        ...base.circle,
        ...(demo.circle ?? {}),
        memberIds: [...base.circle.memberIds, me.id],
        links: [...base.circle.links, ...demo.links],
      };
      members = [...base.members, me];
      guests = base.guests;
    }
  }
  const me = members.find((m) => m.id === memberId) ?? (memberId ? allMembers(lang).find((m) => m.id === memberId) : null) ?? null;

  const guest = guests[0] ?? null;
  const searchId = guest?.profile.novaUrl?.match(/searches\/(\d+)/)?.[1];
  const saved = searchId ? readJson<SavedSearch | null>(path.join(DATA_DIR, "nova", `search-${searchId}.json`), null) : null;
  const candidates: Candidate[] = (saved?.data ?? []).slice(0, 5).map((p) => ({
    id: p.profileId,
    name: p.fullName,
    title: p.title,
    location: p.location,
    match: p.matchPercentage,
  }));
  if (guest && !candidates.some((c) => c.id === guest.profile.profileId)) {
    candidates.splice(4, 1, {
      id: guest.profile.profileId,
      name: guest.profile.name,
      title: guest.profile.title,
      location: guest.profile.location,
      match: guest.profile.matchPercentage,
    });
  }
  candidates.sort((a, b) => (b.match ?? 0) - (a.match ?? 0));

  const dataset = store.members(lang);
  const stats = readJson<Stats | null>(path.join(DATA_DIR, "stats.json"), null);
  const all = store.copy(lang) as { present: PresentCopy; kind_labels: Record<string, string>; result_ui: Record<string, string> };

  return (
    <Presenter
      lang={lang}
      me={me}
      circle={circle}
      members={members}
      guest={guest}
      candidates={candidates}
      searchTotal={saved?.totalCount ?? guest?.search?.total ?? null}
      numbers={{
        members: dataset.length,
        offers: dataset.reduce((s, m) => s + m.offers.length, 0),
        judged: stats?.links ?? 0,
        circles: liveCircles(lang).length,
        complete: liveCircles(lang).filter((c) => c.status === "complete").length,
      }}
      copy={all.present}
      kinds={all.kind_labels}
      notes={{ mockup: all.result_ui.mockup_note, invite: all.result_ui.invite_note }}
      back={interview ? `/circle?interview=${interview.id}&view=page` : memberId ? `/circle?member=${memberId}&view=page` : "/"}
      mode={one(q.open) ? "open" : one(q.full) ? "full" : "stage"}
    />
  );
}
