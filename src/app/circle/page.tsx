import type { Metadata } from "next";
import { CircleResult } from "@/components/circle-result";
import { circleView } from "@/lib/interview";
import { allMembers, liveCircles, store } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your circle" };

/** /circle?interview=iv_…, ?member=R201 or ?id=C38 */
export default async function CirclePage({ searchParams }: PageProps<"/circle">) {
  const q = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const interview = one(q.interview) ? store.interview(one(q.interview)!) : null;
  let memberId = interview?.memberId ?? one(q.member) ?? null;
  let id = interview ? interview.circleId : (one(q.id) ?? null);
  if (!id && memberId && !interview) id = liveCircles().find((c) => c.memberIds.includes(memberId!))?.id ?? null;
  const view = id ? circleView(id) : null;
  if (memberId && view && !view.circle.memberIds.includes(memberId)) memberId = null;
  const me = interview?.member ?? (memberId ? (allMembers().find((m) => m.id === memberId) ?? null) : null);
  const copy = (store.copy() as { result_ui: Record<string, string> }).result_ui;
  return <CircleResult circle={view?.circle ?? null} members={view?.members ?? []} guests={view?.guests ?? []} me={me} copy={copy} houseUrl={store.settings().houseUrl} />;
}
