// Copies the real photos of Nova House that /play shows from the team's Drive reference pack into
// data/local/play-photos/ (git-ignored, and in .vercelignore), so the game server never reads the
// Drive itself. Run it on a computer with the pack:
//   npx tsx --env-file=.env scripts/play-photos.ts
// The pack is PLAY_PHOTOS_DIR, or the folder of that name in a Google Drive synced on this Mac.
// Which photo goes with which place is PHOTOS in src/components/play/places.ts.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PHOTOS } from "../src/components/play/places";

const PACK = "The Nova House (Madrid) | Referencias 3D Fable-Astra";
const OUT = path.join(process.cwd(), "data", "local", "play-photos");

function pack(): string | null {
  const set = process.env.PLAY_PHOTOS_DIR;
  if (set) return fs.existsSync(set) ? set : null;
  const cloud = path.join(os.homedir(), "Library", "CloudStorage");
  if (!fs.existsSync(cloud)) return null;
  for (const d of fs.readdirSync(cloud)) {
    const dir = path.join(cloud, d, "My Drive", PACK);
    if (d.startsWith("GoogleDrive-") && fs.existsSync(dir)) return dir;
  }
  return null;
}

const dir = pack();
if (!dir) {
  console.error(`No reference pack here. Set PLAY_PHOTOS_DIR to the folder "${PACK}".`);
  process.exit(1);
}
fs.mkdirSync(OUT, { recursive: true });
let copied = 0;
for (const [zone, list] of Object.entries(PHOTOS)) {
  for (const p of list ?? []) {
    const from = path.join(dir, p.file);
    if (!fs.existsSync(from)) {
      console.log(`missing  ${zone.padEnd(8)} ${p.file}`);
      continue;
    }
    fs.copyFileSync(from, path.join(OUT, p.id + path.extname(p.file).toLowerCase()));
    copied++;
    console.log(`copied   ${zone.padEnd(8)} ${p.id}`);
  }
}
console.log(`\n${copied} photos in data/local/play-photos/`);
