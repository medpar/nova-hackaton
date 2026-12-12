import type { Metadata } from "next";
import { HouseFloor } from "@/components/house-floor";
import { getLang } from "@/lib/lang";
import { allMembers, liveCircles, ready, store } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Nova House" };

export default async function HousePage() {
  const lang = await getLang();
  await ready();
  const members = allMembers(lang);
  const circles = liveCircles(lang);
  const placed = new Set(circles.flatMap((c) => c.memberIds));
  const demo = store.demo();
  const newcomer = demo && members.some((m) => m.id === demo.memberId) ? demo.memberId : null;
  return (
    <HouseFloor
      circles={circles}
      members={members.map((m) => ({ id: m.id, name: m.name, role: m.role }))}
      guests={store.guests(lang)}
      unplaced={members.filter((m) => !placed.has(m.id)).map((m) => m.id)}
      newcomerId={newcomer}
      copy={(store.copy(lang) as { house_ui: Record<string, string> }).house_ui}
      lang={lang}
    />
  );
}
