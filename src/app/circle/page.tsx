import type { Metadata } from "next";
import { CircleResult } from "@/components/circle-result";
import { circleView } from "@/lib/interview";
import { getLang } from "@/lib/lang";
import { allMembers, liveCircles, ready, store } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Orbit" };

/** /circle?interview=iv_…, ?member=R201 or ?id=C38 */
export default async function CirclePage({ searchParams }: PageProps<"/circle">) {
  const q = await searchParams;
  const lang = await getLang();
  await ready();
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const interview = one(q.interview) ? store.interview(one(q.interview)!) : null;
  let memberId = interview?.memberId ?? one(q.member) ?? null;
  let id = interview ? interview.circleId : (one(q.id) ?? null);
  if (!id && memberId && !interview) id = liveCircles(lang).find((c) => c.memberIds.includes(memberId!))?.id ?? null;
  const view = id ? circleView(id, lang) : null;
  if (memberId && view && !view.circle.memberIds.includes(memberId)) memberId = null;
  // The card in the visitor's language when there is one, else as the interview built it.
  const me = (memberId ? allMembers(lang).find((m) => m.id === memberId) : null) ?? interview?.member ?? null;
  const copy = store.copy(lang) as { result_ui: Record<string, string>; circle: Record<string, string>; kind_labels: Record<string, string>; interview_ui: Record<string, string> };
  return (
    <CircleResult
      circle={view?.circle ?? null}
      members={view?.members ?? []}
      guests={view?.guests ?? []}
      me={me}
      copy={{ ...copy.result_ui, close: copy.interview_ui.close, you: copy.interview_ui.you }}
      circleCopy={copy.circle}
      kinds={copy.kind_labels}
      lang={lang}
      houseUrl={store.settings().houseUrl}
    />
  );
}
