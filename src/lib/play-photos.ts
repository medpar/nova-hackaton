// The real photos of Nova House for /play. scripts/play-photos.ts copies them from the team's Drive
// reference pack into data/local/play-photos/, which is git-ignored and never deployed, so the game
// shows them only on a computer where someone ran that script. Elsewhere there are none, and the
// game hides them. The server never reads the Drive itself.
import fs from "node:fs";
import path from "node:path";
import { PHOTOS } from "@/components/play/places";
import { LOCAL_DIR } from "@/lib/store";

const DIR = path.join(LOCAL_DIR, "play-photos");
const BY_ID = new Map(Object.values(PHOTOS).flatMap((list) => list.map((p) => [p.id, p] as const)));

/** The copied file behind a photo id, if this computer has it. */
export function photoPath(id: string): string | null {
  const photo = BY_ID.get(id);
  if (!photo) return null;
  const file = path.join(DIR, photo.id + path.extname(photo.file).toLowerCase());
  return fs.existsSync(file) ? file : null;
}

/** The ids of the photos this computer can show. */
export function availablePhotos(): string[] {
  return [...BY_ID.keys()].filter((id) => photoPath(id) !== null);
}
