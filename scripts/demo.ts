// Builds data/demo.json, the prearranged stage run, from the draft Gemini wrote
// (data/demo-draft.json): the profile, what the speaker says, the room's links and text.
// The survey row comes from running the real extraction on the saved transcript.
//
//   npm run demo -- build [--circle C38]
//   npm run demo -- reset      forget the demo member so the stage run starts clean
import path from "node:path";
import { extractFromTranscript, memberFromExtraction } from "../src/lib/cards";
import { DATA_DIR, readJson, store } from "../src/lib/store";
import type { DemoConfig, Link, Member, TranscriptTurn } from "../src/lib/types";

type Draft = {
  member: Omit<Member, "id" | "source">;
  rehearsedAnswers: DemoConfig["rehearsedAnswers"];
  transcript: { role: "agent" | "user"; text: string }[];
  links: Link[];
  circle: NonNullable<DemoConfig["circle"]>;
};

async function build() {
  const i = process.argv.indexOf("--circle");
  const pinnedCircleId = i >= 0 ? process.argv[i + 1] : "C38";
  const draft = readJson<Draft | null>(path.join(DATA_DIR, "demo-draft.json"), null);
  if (!draft) throw new Error("data/demo-draft.json is missing.");
  const circle = store.circles().find((c) => c.id === pinnedCircleId);
  if (!circle) throw new Error(`Circle ${pinnedCircleId} does not exist.`);
  const format = store.format();
  const memberId = "R201";
  const transcript: TranscriptTurn[] = draft.transcript.map((t, n) => ({ ...t, at: n * 9000 }));
  const member: Member = { ...draft.member, id: memberId, source: "interview" };

  const ex = await extractFromTranscript({
    transcript,
    stageIds: (format?.stages ?? []).filter((s) => s.demo).map((s) => s.id),
    model: store.settings().models.profile,
    final: true,
    agentName: format?.agent_name ?? "Interviewer",
  });
  const built = memberFromExtraction(memberId, ex, member.name);
  console.log("card the real extraction builds from the saved transcript:");
  console.log(JSON.stringify({ needs: built.member.needs, offers: built.member.offers, covered: ex.covered_stages }, null, 1));

  const inside = new Set([...circle.memberIds, memberId]);
  for (const l of draft.links) if (!inside.has(l.from) || !inside.has(l.to)) throw new Error(`Link ${l.from}>${l.to} leaves the circle.`);
  for (const id of inside) if (!draft.circle.briefs[id]) console.warn(`  ! no brief for ${id}`);

  const demo: DemoConfig = {
    enabled: true,
    memberId,
    name: member.name,
    pinnedCircleId,
    member,
    row: { ...built.row, id: memberId },
    rehearsedAnswers: draft.rehearsedAnswers,
    links: draft.links,
    transcript,
    circle: draft.circle,
  };
  store.saveDemo(demo);
  console.log(`data/demo.json written: ${member.name} joins ${pinnedCircleId} (${circle.name}) with ${draft.links.length} links.`);
}

function reset() {
  const demo = store.demo();
  if (!demo) return console.log("No demo profile.");
  store.saveNewMembers(store.newMembers().filter((m) => m.id !== demo.memberId));
  store.saveInterviews(store.interviews().filter((iv) => iv.memberId !== demo.memberId));
  const overrides = store.circleOverrides();
  for (const [id, c] of Object.entries(overrides)) if (c.memberIds.includes(demo.memberId)) delete overrides[id];
  store.saveCircleOverrides(overrides);
  console.log(`Demo reset: ${demo.memberId} is out of the house.`);
}

const step = process.argv[2] ?? "build";
(step === "reset" ? Promise.resolve(reset()) : build()).catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
