import { circleView } from "@/lib/interview";
import { liveCircles, store, withState } from "@/lib/store";
import { asLang } from "@/lib/types";

export const dynamic = "force-dynamic";

/** One room: /api/circle?id=C07, ?member=R201 or ?interview=iv_... */
export const GET = withState(async (req: Request) => {
  const q = new URL(req.url).searchParams;
  const lang = asLang(q.get("lang"));
  let id = q.get("id");
  let memberId = q.get("member");
  const interview = q.get("interview") ? store.interview(q.get("interview")!) : null;
  if (interview) {
    id = interview.circleId;
    memberId = interview.memberId;
  }
  if (!id && memberId) id = liveCircles(lang).find((c) => c.memberIds.includes(memberId!))?.id ?? null;
  const view = id ? circleView(id, lang) : null;
  return Response.json({
    interview: interview ? { id: interview.id, memberId: interview.memberId, status: interview.status, row: interview.row, member: interview.member } : null,
    memberId,
    ...(view ?? { circle: null, members: [], guests: [] }),
  });
});
