// Writes the Spanish version of Orbit's derived data into data/es/, so the app
// reads the same cards, circles and guests in either language. Resumable:
// finished items are kept unless --force is passed.
//
//   npm run translate                      members, circles and guests
//   npm run translate -- members [--limit 16] [--force] [--model claude-haiku-5-5]
//   npm run translate -- circles
//   npm run translate -- guests
import path from "node:path";
import { z } from "zod";
import { structured, usageReport } from "../src/lib/claude";
import { DATA_DIR, kit, readJson, store, writeJson } from "../src/lib/store";
import type { Circle, Guest, Member } from "../src/lib/types";

const args = process.argv.slice(2);
const step = args[0] && !args[0].startsWith("--") ? args[0] : "all";
const flag = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? (args[i + 1] ?? "true") : undefined;
};
const MODEL = flag("model") ?? "claude-haiku-5-5";
const LIMIT = flag("limit") ? Number(flag("limit")) : Infinity;
const FORCE = args.includes("--force");
const CONCURRENCY = Number(flag("concurrency") ?? 6);
const ES = (name: string) => path.join(DATA_DIR, "es", name);

const SYSTEM = `You translate short product texts from English into Spanish for Orbit, a product that places professionals in circles of 3 to 5 where everyone gives something and receives something. The people described are Spanish professionals; many of these texts were first derived from Spanish survey answers.

Rules:
- Castilian Spanish as written in Spain today. Plain, specific, natural. It must not read as a translation.
- Keep the meaning, the detail and roughly the length. Do not add or drop facts.
- Keep exactly as written: people's names, company names, ids in parentheses such as (E032), the names Orbit, Claude, Nova, Nova House and Nova Recruiter.
- Glossary: circle = círculo; profile (a member's give/get card) = perfil; open seat = asiento libre; guest = invitado; brief = guion; first meeting = primera reunión; interview = entrevista; member = miembro; need = necesidad; favour = favor.
- Spanish marks gender where English does not. Take each person's gender from their first name and from their Spanish job title when it is given ("Arquitecta", "Directora"), and make adjectives and nouns agree.
- No em dashes, no exclamation marks, sentence case.
- Return every list with the same number of items, in the same order.`;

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

const MemberOut = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      headline: z.string(),
      situation: z.string(),
      needs: z.array(z.string()),
      offers: z.array(z.string()),
      wants_to_meet: z.string(),
    }),
  ),
});

async function members() {
  const source = store.members();
  const done = new Map<string, Member>(FORCE ? [] : readJson<Member[]>(ES("members.json"), []).map((m) => [m.id, m]));
  // The role is already in Spanish in the survey itself.
  const roles = new Map(kit.respuestas().map((r) => [String(r.id), String(r.rol_actual)]));
  const todo = source.filter((m) => !done.has(m.id)).slice(0, LIMIT);
  const batches: Member[][] = [];
  for (let i = 0; i < todo.length; i += 4) batches.push(todo.slice(i, i + 4));
  console.log(`members: ${done.size} done, ${todo.length} to translate in ${batches.length} calls`);
  const save = () => writeJson(ES("members.json"), source.filter((m) => done.has(m.id)).map((m) => done.get(m.id)!));
  const failed = await pool(batches, CONCURRENCY, async (batch) => {
    const out = await structured({
      model: MODEL,
      system: SYSTEM,
      cache: true,
      maxTokens: 16000,
      schema: MemberOut,
      user: `Translate these member cards. Return one item per card with the same id. "name" and "job_title_in_spanish" are context only: they tell you the person's gender.\n\n${JSON.stringify(
        batch.map((m) => ({ id: m.id, name: m.name, job_title_in_spanish: roles.get(m.id) ?? "", headline: m.headline, situation: m.situation, needs: m.needs.map((n) => n.text), offers: m.offers.map((o) => o.text), wants_to_meet: m.wantsToMeet })),
        null,
        1,
      )}`,
    });
    for (const m of batch) {
      const t = out.items.find((x) => x.id === m.id);
      if (!t || t.needs.length !== m.needs.length || t.offers.length !== m.offers.length) throw new Error(`${m.id}: translation did not line up`);
      done.set(m.id, {
        ...m,
        role: roles.get(m.id) || m.role,
        headline: t.headline,
        situation: t.situation,
        needs: m.needs.map((n, i) => ({ ...n, text: t.needs[i] })),
        offers: m.offers.map((o, i) => ({ ...o, text: t.offers[i] })),
        wantsToMeet: t.wants_to_meet,
      });
    }
    save();
  });
  save();
  console.log(`members: ${done.size} of ${source.length} in data/es/members.json${failed ? `, ${failed} calls failed (run again)` : ""}`);
}

const CircleOut = z.object({
  name: z.string(),
  summary: z.string(),
  meeting_title: z.string(),
  agenda: z.array(z.string()),
  briefs: z.array(z.object({ id: z.string(), gives: z.string(), receives: z.string(), settle: z.string() })),
  open_needs: z.array(z.string()),
  reasons: z.array(z.string()),
});

async function circles() {
  const source = store.circles();
  const done = new Map<string, Circle>(FORCE ? [] : readJson<Circle[]>(ES("circles.json"), []).map((c) => [c.id, c]));
  // A circle that changed in English since it was translated is translated again.
  for (const c of source) {
    const t = done.get(c.id);
    if (t && (t.memberIds.join() !== c.memberIds.join() || t.links.length !== c.links.length)) done.delete(c.id);
  }
  const todo = source.filter((c) => !done.has(c.id)).slice(0, LIMIT);
  const roles = new Map(kit.respuestas().map((r) => [String(r.id), `${r.nombre_ficticio}: ${r.rol_actual}`]));
  console.log(`circles: ${done.size} done, ${todo.length} to translate`);
  const save = () => writeJson(ES("circles.json"), source.filter((c) => done.has(c.id)).map((c) => done.get(c.id)!));
  const failed = await pool(todo, CONCURRENCY, async (c) => {
    const ids = Object.keys(c.briefs);
    const out = await structured({
      model: MODEL,
      system: SYSTEM,
      cache: true,
      maxTokens: 16000,
      schema: CircleOut,
      user: `Translate this circle's text. The people in it, with their Spanish job titles (context for gender only): ${c.memberIds.map((id) => roles.get(id) ?? id).join("; ")}.\n\n${JSON.stringify(
        {
          name: c.name,
          summary: c.summary,
          meeting_title: c.meeting?.title ?? "",
          agenda: c.meeting?.agenda ?? [],
          briefs: ids.map((id) => ({ id, ...c.briefs[id] })),
          open_needs: c.openNeeds.map((o) => o.text),
          reasons: c.links.map((l) => l.reason),
        },
        null,
        1,
      )}`,
    });
    if (out.reasons.length !== c.links.length || out.open_needs.length !== c.openNeeds.length || out.agenda.length !== (c.meeting?.agenda.length ?? 0)) {
      throw new Error(`${c.id}: translation did not line up`);
    }
    const briefs = { ...c.briefs };
    for (const id of ids) {
      const b = out.briefs.find((x) => x.id === id);
      if (!b) throw new Error(`${c.id}: brief for ${id} is missing`);
      briefs[id] = { gives: b.gives, receives: b.receives, settle: b.settle };
    }
    done.set(c.id, {
      ...c,
      name: out.name,
      summary: out.summary,
      meeting: c.meeting ? { title: out.meeting_title, agenda: out.agenda } : null,
      briefs,
      openNeeds: c.openNeeds.map((o, i) => ({ ...o, text: out.open_needs[i] })),
      links: c.links.map((l, i) => ({ ...l, reason: out.reasons[i] })),
    });
    save();
  });
  save();
  console.log(`circles: ${done.size} of ${source.length} in data/es/circles.json${failed ? `, ${failed} failed (run again)` : ""}`);
}

const GuestOut = z.object({ need_text: z.string(), reason: z.string(), could_give: z.string(), invitation: z.string() });

async function guests() {
  const source = store.guests();
  const out: Guest[] = [];
  for (const g of source) {
    const t = await structured({
      model: MODEL,
      system: SYSTEM,
      maxTokens: 3000,
      schema: GuestOut,
      user: `Translate this guest's text. The invitation is a short message to an outside professional: warm, direct, "tú".\n\n${JSON.stringify({ need_text: g.needText, reason: g.reason, could_give: g.couldGive, invitation: g.invitation }, null, 1)}`,
    });
    out.push({ ...g, needText: t.need_text, reason: t.reason, couldGive: t.could_give, invitation: t.invitation });
  }
  writeJson(ES("guests.json"), out);
  console.log(`guests: ${out.length} in data/es/guests.json`);
}

async function main() {
  if (step === "members" || step === "all") await members();
  if (step === "circles" || step === "all") await circles();
  if (step === "guests" || step === "all") await guests();
  for (const u of usageReport()) console.log(`  ${u.model}: ${u.calls} calls, ${u.input} in, ${u.output} out${u.cost != null ? `, about $${u.cost.toFixed(3)} so far in the ledger` : ""}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
