import path from "node:path";
import { allMembers, DATA_DIR, liveCircles, readJson, store, withState } from "@/lib/store";
import { asLang } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * Everything the playground (2D now, the 3D Nova House next) needs in one call:
 * every room with its members and links, the lobby guests, and who is unplaced.
 * English by default; add ?lang=es for the Spanish text.
 */
export const GET = withState(async (req: Request) => {
  const lang = asLang(new URL(req.url).searchParams.get("lang"));
  const members = allMembers(lang);
  const circles = liveCircles(lang);
  const placed = new Set(circles.flatMap((c) => c.memberIds));
  const demo = store.demo();
  return Response.json({
    stats: readJson(path.join(DATA_DIR, "stats.json"), null),
    members: members.map((m) => ({ id: m.id, name: m.name, role: m.role, city: m.city, headline: m.headline, needs: m.needs, offers: m.offers, source: m.source })),
    rooms: circles.map((c) => ({
      id: c.id,
      room: c.room,
      name: c.name,
      status: c.status,
      memberIds: c.memberIds,
      links: c.links,
      openNeeds: c.openNeeds,
      summary: c.summary,
      meeting: c.meeting,
      briefs: c.briefs,
    })),
    lobby: store.guests(lang),
    unplaced: members.filter((m) => !placed.has(m.id)).map((m) => m.id),
    newcomer: demo ? { memberId: demo.memberId, circleId: demo.pinnedCircleId, joined: members.some((m) => m.id === demo.memberId) } : null,
  });
});
