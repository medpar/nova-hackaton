import path from "node:path";
import type { Metadata } from "next";
import { PlayGame } from "@/components/play/game";
import { getLang } from "@/lib/lang";
import { availablePhotos } from "@/lib/play-photos";
import { getSession } from "@/lib/session";
import { DATA_DIR, readJson, ready, store } from "@/lib/store";
import { workspaceFor } from "@/lib/workspace";
import type copy from "../../../data/copy.json";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Nova House · Play" };

/**
 * /play: Nova House as a game. Walk around, talk to the members (Claude plays them from their cards),
 * collect business cards, play, and sit at a laptop to open the real dashboard.
 * A member plays as themselves with their own circle in Milan; without a session one plays as a visitor,
 * and the demo's pinned circle meets in Milan. On a computer with the team's reference pack, each place
 * also shows its real photos.
 */
export default async function PlayPage() {
  const lang = await getLang();
  await ready();
  const session = await getSession(lang);
  const text = store.copy(lang) as typeof copy;
  const demo = store.demo(lang);
  const me = session?.me ?? null;
  const circleId = session?.view?.circle.id ?? demo?.pinnedCircleId ?? null;
  const guest = session?.view?.guests[0] ?? (circleId ? (store.guests(lang).find((g) => g.circleId === circleId) ?? null) : null);
  const invited = me && guest ? workspaceFor(me.id, Boolean(session?.view), false).invitedGuest === guest.profile.profileId : false;
  const stats = readJson<Record<string, number> | null>(path.join(DATA_DIR, "stats.json"), null);
  return (
    <PlayGame
      lang={lang}
      t={text.play}
      signs={text.house3d[lang].signs}
      me={me ? { id: me.id, name: me.name, role: me.role } : null}
      circleId={circleId}
      guest={guest ? { id: guest.profile.profileId, name: guest.profile.name } : null}
      invited={invited}
      stats={stats}
      photos={availablePhotos()}
    />
  );
}
