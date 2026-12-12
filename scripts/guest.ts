// Guests for open circles, in batch (see docs/product.md, "How Nova Recruiter data gets in").
// The search itself runs on Nova Recruiter over MCP, from a signed-in Claude Code
// session or from the app's Admin (which runs all three steps itself).
//
//   npm run guest -- query C38                          Claude writes the search text for the circle's open need
//   npm run guest -- pick C38 results.json "<query>"    Claude reads the saved results, picks the guest, drafts the invitation
import fs from "node:fs";
import { pickGuest, writeGuestSearch } from "../src/lib/nova";

async function main() {
  const [step, circleId, file, query] = process.argv.slice(2);
  if (step === "query") {
    console.log(await writeGuestSearch(circleId));
    return;
  }
  if (step === "pick") {
    const raw = JSON.parse(fs.readFileSync(file, "utf8"));
    const rows = Array.isArray(raw) ? raw : (raw.data ?? raw.results ?? raw.profiles ?? raw.items ?? []);
    const guest = await pickGuest(circleId, rows, { query: query ?? "", total: typeof raw.totalCount === "number" ? raw.totalCount : null, live: false });
    console.log(JSON.stringify(guest, null, 1));
    return;
  }
  throw new Error("Usage: guest query <circle> | guest pick <circle> <results.json> <query>");
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
