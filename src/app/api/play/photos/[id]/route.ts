// GET /api/play/photos/:id: one real photo of Nova House, read from the team's reference pack on
// this computer (src/lib/play-photos.ts). 404 where the pack is not, so a deployment serves none.
import fs from "node:fs/promises";
import path from "node:path";
import { photoPath } from "@/lib/play-photos";

export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const file = photoPath(id);
  if (!file) return new Response("Not found", { status: 404 });
  const body = await fs.readFile(file);
  return new Response(new Uint8Array(body), {
    headers: { "content-type": TYPES[path.extname(file).toLowerCase()] ?? "application/octet-stream", "cache-control": "private, max-age=3600" },
  });
}
