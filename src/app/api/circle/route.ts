import { circleView } from "@/lib/interview";
import { liveCircles, store } from "@/lib/store";

export const dynamic = "force-dynamic";

/** One room: /api/circle?id=C07, ?member=R201 or ?interview=iv_... */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  let id = q.get("id");
  let memberId = q.get("member");
  const interview = q.get("interview") ? store.interview(q.get("interview")!) : null;
  if (interview) {
    id = interview.circleId;
    memberId = interview.memberId;
  }
  if (!id && memberId) id = liveCircles().find((c) => c.memberIds.includes(memberId!))?.id ?? null;
  const view = id ? circleView(id) : null;
  return Response.json({
    interview: interview ? { id: interview.id, memberId: interview.memberId, status: interview.status, row: interview.row, member: interview.member } : null,
    memberId,
    ...(view ?? { circle: null, members: [], guests: [] }),
  });
}
