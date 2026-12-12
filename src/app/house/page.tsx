import type { Metadata } from "next";
import { HouseFloor } from "@/components/house-floor";
import { allMembers, liveCircles, store } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Nova House" };

export default function HousePage() {
  const members = allMembers();
  const circles = liveCircles();
  const placed = new Set(circles.flatMap((c) => c.memberIds));
  const demo = store.demo();
  const newcomer = demo && members.some((m) => m.id === demo.memberId) ? demo.memberId : null;
  return (
    <HouseFloor
      circles={circles}
      members={members.map((m) => ({ id: m.id, name: m.name, role: m.role }))}
      guests={store.guests()}
      unplaced={members.filter((m) => !placed.has(m.id)).map((m) => m.id)}
      newcomerId={newcomer}
    />
  );
}
