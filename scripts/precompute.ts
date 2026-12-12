// Builds Orbit's derived data from the organisers' kit. Never writes under
// kit_hackathon_networking/. Each step is resumable: finished items are kept.
//
//   npm run precompute -- cards   [--model claude-haiku-5-5] [--limit 5] [--force]
//   npm run precompute -- links   [--model ...] [--limit 5] [--force]
//   npm run precompute -- solve
//   npm run precompute -- write   [--model ...] [--limit 5] [--force]
//   npm run precompute -- all
//   npm run precompute -- stats
import path from "node:path";
import { cardFromDatasetRow } from "../src/lib/cards";
import { usageReport } from "../src/lib/claude";
import { draftToCircle, judgeNeed, judgeSystem, offersCatalog, solve, writeCircle } from "../src/lib/matching";
import { acquaintedPairs, DATA_DIR, kit, readJson, store, writeJson, type KitRow } from "../src/lib/store";
import type { Link, Member } from "../src/lib/types";

const args = process.argv.slice(2);
const step = args[0] ?? "stats";
const flag = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] ?? "true" : undefined;
};
const MODEL = flag("model") ?? "claude-haiku-5-5";
const LIMIT = flag("limit") ? Number(flag("limit")) : Infinity;
const FORCE = args.includes("--force");
const CONCURRENCY = Number(flag("concurrency") ?? 6);

async function pool<T>(items: T[], n: number, fn: (item: T, i: number) => Promise<void>) {
  let next = 0;
  let failed = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        try {
          await fn(items[i], i);
        } catch (err) {
          failed++;
          console.error(`  ! item ${i}: ${(err as Error).message}`);
        }
      }
    }),
  );
  return failed;
}

async function cards() {
  const rows = kit.respuestas();
  const history = kit.historial();
  const byPerson = new Map<string, KitRow[]>();
  for (const h of history) {
    const id = String(h.persona_id);
    if (!byPerson.has(id)) byPerson.set(id, []);
    byPerson.get(id)!.push(h);
  }
  const done = new Map<string, Member>(FORCE ? [] : store.members().map((m) => [m.id, m]));
  const todo = rows.filter((r) => !done.has(String(r.id))).slice(0, LIMIT);
  console.log(`cards: ${done.size} done, ${todo.length} to do, model ${MODEL}`);
  let n = 0;
  const save = () => store.saveMembers([...done.values()].sort((a, b) => a.id.localeCompare(b.id)));
  const failed = await pool(todo, CONCURRENCY, async (row) => {
    const m = await cardFromDatasetRow(row, byPerson.get(String(row.id)) ?? [], MODEL);
    done.set(m.id, m);
    if (++n % 10 === 0) {
      save();
      console.log(`  ${n}/${todo.length}`);
    }
  });
  save();
  console.log(`cards: ${done.size} members saved, ${failed} failed`);
}

const RAW_LINKS = path.join(DATA_DIR, "links-judged.json");

async function links() {
  const members = store.members();
  if (members.length === 0) throw new Error("No members yet. Run the cards step first.");
  const system = judgeSystem(offersCatalog(members));
  const validRefs = new Set(members.flatMap((m) => m.offers.map((o) => `${m.id}/${o.id}`)));
  // need ref -> links (kept even when empty, so a re-run skips it)
  const judged: Record<string, Link[]> = FORCE ? {} : readJson(RAW_LINKS, {});
  const todo = members
    .flatMap((m) => m.needs.map((n) => ({ m, needId: n.id, ref: `${m.id}/${n.id}` })))
    .filter((t) => !(t.ref in judged))
    .slice(0, LIMIT);
  console.log(`links: ${Object.keys(judged).length} needs judged, ${todo.length} to do, model ${MODEL}`);
  let n = 0;
  const save = () => {
    writeJson(RAW_LINKS, judged);
    store.saveLinks(Object.values(judged).flat());
  };
  // The first call writes the prompt cache; run it alone so the rest read it.
  const [first, ...rest] = todo;
  const run = async (t: (typeof todo)[number]) => {
    judged[t.ref] = await judgeNeed({ system, needer: t.m, needId: t.needId, model: MODEL, validRefs });
    if (++n % 20 === 0) {
      save();
      console.log(`  ${n}/${todo.length}`);
    }
  };
  let failed = 0;
  if (first) failed += await pool([first], 1, run);
  failed += await pool(rest, CONCURRENCY, run);
  save();
  console.log(`links: ${store.links().length} links saved, ${failed} failed`);
}

function solveStep() {
  const members = store.members();
  const settings = store.settings();
  const { drafts, stats } = solve(members, store.links(), settings.matching, acquaintedPairs());
  // Keep written text for circles whose membership did not change.
  const previous = new Map(store.circles().map((c) => [c.memberIds.join(","), c]));
  const circles = drafts.map((d, i) => {
    const c = draftToCircle(d, i);
    const old = previous.get(c.memberIds.join(","));
    return old ? { ...c, name: old.name, summary: old.summary, meeting: old.meeting, briefs: old.briefs } : c;
  });
  store.saveCircles(circles);
  writeJson(path.join(DATA_DIR, "stats.json"), { ...stats, members: members.length, computedAt: new Date().toISOString() });
  console.log("solve:", stats);
}

async function write() {
  const members = new Map(store.members().map((m) => [m.id, m]));
  const circles = store.circles();
  const todo = circles.filter((c) => FORCE || !c.summary).slice(0, LIMIT);
  console.log(`write: ${circles.length - todo.length} done, ${todo.length} to do, model ${MODEL}`);
  let n = 0;
  const failed = await pool(todo, CONCURRENCY, async (c) => {
    const w = await writeCircle({ ...c, members, model: MODEL });
    Object.assign(c, { name: w.name, summary: w.summary, meeting: w.meeting, briefs: w.briefs });
    if (++n % 10 === 0) {
      store.saveCircles(circles);
      console.log(`  ${n}/${todo.length}`);
    }
  });
  store.saveCircles(circles);
  console.log(`write: done, ${failed} failed`);
}

function stats() {
  console.log("members:", store.members().length);
  console.log("links:", store.links().length);
  const circles = store.circles();
  console.log("circles:", circles.length, "complete:", circles.filter((c) => c.status === "complete").length);
  console.log("stats.json:", readJson(path.join(DATA_DIR, "stats.json"), null));
  console.table(usageReport());
}

async function main() {
  if (step === "cards") await cards();
  else if (step === "links") await links();
  else if (step === "solve") solveStep();
  else if (step === "write") await write();
  else if (step === "all") {
    await cards();
    await links();
    solveStep();
    await write();
  } else if (step !== "stats") throw new Error(`Unknown step: ${step}`);
  stats();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
