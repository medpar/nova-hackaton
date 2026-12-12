import { getLang } from "@/lib/lang";
import { ready, store } from "@/lib/store";
import { House } from "@/components/house3d/House";
import type copy from "../../../data/copy.json";

export const dynamic = "force-dynamic";

export default async function House3DPage() {
  const lang = await getLang();
  await ready();
  const demo = store.demo(lang);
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
