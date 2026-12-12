import { redirect } from "next/navigation";
import { getLang } from "@/lib/lang";
import { ready, store } from "@/lib/store";
import { House } from "@/components/house3d/House";
import type copy from "../../../data/copy.json";

export const dynamic = "force-dynamic";

/** /house-3d, or /house-3d?interview=iv_… straight after an interview: the arrival plays by itself up to the exchanges. */
export default async function House3DPage({ searchParams }: PageProps<"/house-3d">) {
  const q = await searchParams;
  const lang = await getLang();
  await ready();
  const demo = store.demo(lang);
  const interviewId = Array.isArray(q.interview) ? q.interview[0] : q.interview;
  if (interviewId) {
    // The 3D house only knows how to seat the demo member in the prepared room.
    const iv = store.interview(interviewId);
    if (!iv || !demo || iv.memberId !== demo.memberId || iv.circleId !== demo.pinnedCircleId) {
      redirect(`/circle?interview=${encodeURIComponent(interviewId)}`);
    }
  }
  const { house3d, result_ui, kind_labels } = store.copy(lang) as typeof copy;
  const text = { ...house3d[lang], kinds: kind_labels };
  if (!demo) return <a href="/house">{text.fallback}</a>;
  const { member, links, circle, memberId, pinnedCircleId, name } = demo;
  return (
    <House
      lang={lang}
      copy={{ house3d: text, result_ui }}
      demo={{ member, links, circle, memberId, pinnedCircleId, name }}
    />
  );
}
