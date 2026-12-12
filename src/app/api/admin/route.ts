// The admin dashboard's API: one bundle to read, named actions to change things.
// Local demo tool, no login (see docs/product.md); keys are never sent back in full.
import path from "node:path";
import { z } from "zod";
import { adminAllowed, adminDenied, adminLogin } from "@/lib/auth";
import { ClaudeError, hasClaude, MODELS, structured, usageReport } from "@/lib/claude";
import { composePrompt, ElevenError, pushAgent, VOICES } from "@/lib/eleven";
import { finishInterview, removeNewcomer, resetDemo } from "@/lib/interview";
import { draftToCircle, isComplete, solve, writeCircle } from "@/lib/matching";
import { acquaintedPairs, allMembers, DATA_DIR, kit, liveCircles, readJson, store, withState, writeJson } from "@/lib/store";
import { LANGS, type AgentConfig, type Circle, type DemoConfig, type Guest, type InterviewFormat, type Member, type Settings } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const STATS = path.join(DATA_DIR, "stats.json");

function keyInfo(override: string, env: string | undefined) {
  const value = override || env || "";
  return {
    set: value.length > 0,
    source: override ? ("admin" as const) : env ? ("env" as const) : ("none" as const),
    masked: value ? `${value.slice(0, 7)}…${value.slice(-4)}` : "",
  };
}

function bundle() {
  const settings = store.settings();
  const format = store.format();
  const agent = store.agent();
  return {
    settings: {
      models: settings.models,
      matching: settings.matching,
      skipButton: settings.skipButton,
      anthropicKey: keyInfo(settings.anthropicApiKey, process.env.ANTHROPIC_API_KEY),
      elevenKey: { ...keyInfo(settings.elevenlabsApiKey, process.env.ELEVENLABS_API_KEY), cli: true },
    },
    models: MODELS,
    usage: usageReport(),
    format,
    agent,
    prompt: format ? composePrompt(format, agent.mode) : "",
    voices: VOICES,
    members: allMembers(),
    circles: liveCircles(),
    linkCount: store.links().length,
    stats: readJson(STATS, null),
    interviews: store.interviews(),
    demo: store.demo(),
    guests: store.guests(),
  };
}

export const GET = withState(async (req: Request) => {
  if (!(await adminAllowed())) return adminDenied();
  const memberId = new URL(req.url).searchParams.get("member");
  if (memberId) {
    // The dataset behind one card: the survey row and the work history.
    const row = kit.respuestas().find((r) => String(r.id) === memberId) ?? store.interviews().find((i) => i.memberId === memberId)?.row ?? null;
    const history = kit.historial().filter((h) => String(h.persona_id) === memberId);
    const links = store.links().filter((l) => l.from === memberId || l.to === memberId);
    return Response.json({ row, history, links });
  }
  return Response.json(bundle());
});

type Body =
  | { action: "login"; password: string }
  | { action: "settings"; models?: Settings["models"]; matching?: Settings["matching"]; skipButton?: boolean }
  | { action: "key"; which: "anthropic" | "elevenlabs"; value: string }
  | { action: "key_test" }
  | { action: "format"; format: InterviewFormat }
  | { action: "agent"; agent: Partial<AgentConfig>; push?: boolean }
  | { action: "member"; member: Member }
  | { action: "circle"; circle: Circle }
  | { action: "circle_rewrite"; id: string }
  | { action: "matching_preview"; matching: Settings["matching"] }
  | { action: "matching_apply"; matching: Settings["matching"] }
  | { action: "interview_delete"; id: string }
  | { action: "interview_reprofile"; id: string }
  | { action: "demo"; demo: DemoConfig }
  | { action: "demo_reset" }
  | { action: "guest"; guest: Guest }
  | { action: "guest_delete"; circleId: string };

function saveCircle(circle: Circle) {
  const next = { ...circle, status: isComplete(circle.memberIds, circle.links) ? ("complete" as const) : ("open" as const) };
  const overrides = store.circleOverrides();
  if (overrides[next.id]) {
    overrides[next.id] = next;
    store.saveCircleOverrides(overrides);
  } else {
    store.saveCircles(store.circles().map((c) => (c.id === next.id ? next : c)));
  }
  return next;
}


async function applyMatching(matching: Settings["matching"]) {
  const members = store.members();
  const { drafts, stats } = solve(members, store.links(), matching, acquaintedPairs());
  const previous = new Map(store.circles().map((c) => [c.memberIds.join(","), c]));
  const circles = drafts.map((d, i) => {
    const c = draftToCircle(d, i);
    const old = previous.get(c.memberIds.join(","));
    return old ? { ...c, name: old.name, summary: old.summary, meeting: old.meeting, briefs: old.briefs } : c;
  });
  // Claude writes the text for circles that are new; a few at a time.
  const byId = new Map(members.map((m) => [m.id, m]));
  const todo = circles.filter((c) => !c.summary);
  let failed = 0;
  let next = 0;
  if (hasClaude()) {
    const model = store.settings().models.writer;
    await Promise.all(
      Array.from({ length: Math.min(6, todo.length) }, async () => {
        while (next < todo.length) {
          const c = todo[next++];
          try {
            const w = await writeCircle({ ...c, members: byId, model });
            Object.assign(c, { name: w.name, summary: w.summary, meeting: w.meeting, briefs: w.briefs });
          } catch {
            failed++;
          }
        }
      }),
    );
  }
  store.saveCircles(circles);
  writeJson(STATS, { ...stats, members: members.length, computedAt: new Date().toISOString() });
  store.saveSettings({ ...store.settings(), matching });

  // Circle ids changed: follow each guest and the demo room by their members.
  const find = (memberId: string) => circles.find((c) => c.memberIds.includes(memberId))?.id;
  store.saveGuests(
    store
      .guests()
      .map((g) => ({ ...g, circleId: find(g.forMemberId) ?? "" }))
      .filter((g) => g.circleId),
  );
  store.saveCircleOverrides({});
  const demo = store.demo();
  let demoMoved = false;
  if (demo) {
    const old = [...previous.values()].find((c) => c.id === demo.pinnedCircleId);
    const same = old ? circles.find((c) => c.memberIds.join(",") === old.memberIds.join(",")) : null;
    if (same && same.id !== demo.pinnedCircleId) store.saveDemo({ ...demo, pinnedCircleId: same.id });
    else if (!same) demoMoved = true;
  }
  return { stats, written: todo.length - failed, failed, demoMoved };
}

export const POST = withState(async (req: Request) => {
  const body = (await req.json()) as Body;
  if (body.action === "login") {
    return (await adminLogin(String(body.password ?? ""))) ? Response.json({ ok: true }) : Response.json({ error: "That is not the password." }, { status: 401 });
  }
  if (!(await adminAllowed())) return adminDenied();
  try {
    switch (body.action) {
      case "settings": {
        const s = store.settings();
        store.saveSettings({
          ...s,
          models: { ...s.models, ...(body.models ?? {}) },
          matching: { ...s.matching, ...(body.matching ?? {}) },
          skipButton: body.skipButton ?? s.skipButton,
        });
        break;
      }
      case "key": {
        const s = store.settings();
        const value = body.value.trim();
        store.saveSettings(body.which === "anthropic" ? { ...s, anthropicApiKey: value } : { ...s, elevenlabsApiKey: value });
        break;
      }
      case "key_test": {
        const out = await structured({
          model: "claude-haiku-5-5",
          system: "Reply with ok set to true.",
          user: "ping",
          schema: z.object({ ok: z.boolean() }),
          maxTokens: 200,
        });
        return Response.json({ ok: out.ok === true, ...bundle() });
      }
      case "format":
        store.saveFormat(body.format);
        break;
      case "agent": {
        store.saveAgent({ ...store.agent(), ...body.agent });
        if (body.push) for (const lang of LANGS) await pushAgent(lang);
        break;
      }
      case "member": {
        const m = body.member;
        if (store.members().some((x) => x.id === m.id)) store.saveMembers(store.members().map((x) => (x.id === m.id ? m : x)));
        else store.saveNewMembers([...store.newMembers().filter((x) => x.id !== m.id), m]);
        break;
      }
      case "circle":
        saveCircle(body.circle);
        break;
      case "circle_rewrite": {
        const c = liveCircles().find((x) => x.id === body.id);
        if (!c) return Response.json({ error: "That circle does not exist." }, { status: 404 });
        const w = await writeCircle({ ...c, members: new Map(allMembers().map((m) => [m.id, m])), model: store.settings().models.writer });
        saveCircle({ ...c, name: w.name, summary: w.summary, meeting: w.meeting, briefs: w.briefs });
        break;
      }
      case "matching_preview": {
        const { stats } = solve(store.members(), store.links(), body.matching, acquaintedPairs());
        return Response.json({ preview: stats });
      }
      case "matching_apply": {
        const result = await applyMatching(body.matching);
        return Response.json({ result, ...bundle() });
      }
      case "interview_delete": {
        // Deleting an interview also takes the member it created out of the house.
        const iv = store.interview(body.id);
        const others = store.interviews().filter((i) => i.id !== body.id);
        if (iv && !others.some((i) => i.memberId === iv.memberId) && !store.members().some((m) => m.id === iv.memberId)) removeNewcomer(iv.memberId);
        else store.saveInterviews(others);
        break;
      }
      case "interview_reprofile": {
        const iv = store.interview(body.id);
        if (!iv) return Response.json({ error: "That interview does not exist." }, { status: 404 });
        await finishInterview(iv.id, iv.transcript, { conversationId: iv.conversationId });
        break;
      }
      case "demo":
        store.saveDemo(body.demo);
        break;
      case "demo_reset":
        resetDemo();
        break;
      case "guest":
        store.saveGuests([...store.guests().filter((g) => g.circleId !== body.guest.circleId), body.guest]);
        break;
      case "guest_delete":
        store.saveGuests(store.guests().filter((g) => g.circleId !== body.circleId));
        break;
      default:
        return Response.json({ error: "Unknown action." }, { status: 400 });
    }
    return Response.json(bundle());
  } catch (err) {
    const known = err instanceof ClaudeError || err instanceof ElevenError;
    const message = err instanceof Error ? err.message : "Something went wrong.";
    return Response.json({ error: message }, { status: known ? 502 : 500 });
  }
});
