// Proves the demo path against a running server (npm run dev, then npm run smoke):
// pages answer, the saved interview goes through the real pipeline, the demo member lands
// in the pinned room with links in both directions, the guest is there, and the state is reset.
// No Claude call: the saved interview uses the prepared profile.
const base = process.argv[2] ?? "http://localhost:3000";

let failed = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "pass" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failed++;
}
const post = async (path: string, body: unknown) => {
  const res = await fetch(base + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return { status: res.status, json: await res.json().catch(() => ({})) };
};
const get = async (path: string) => (await fetch(base + path)).json();

async function main() {
  for (const page of ["/", "/interview", "/house", "/admin", "/circle?id=C01"]) {
    const res = await fetch(base + page);
    check(`page ${page}`, res.status === 200, String(res.status));
  }

  const admin = await get("/api/admin");
  const demo = admin.demo;
  check("dataset members", admin.members.filter((m: { source: string }) => m.source === "dataset").length === 200);
  check("circles are built", admin.circles.length > 0, `${admin.circles.length} circles`);
  check("demo profile is pinned", Boolean(demo?.enabled && admin.circles.some((c: { id: string }) => c.id === demo.pinnedCircleId)), demo?.pinnedCircleId);
  check("Claude key is set", admin.settings.anthropicKey.set);
  check("voice agent is on ElevenLabs", Boolean(admin.agent.agentId));
  if (!demo) return;

  await post("/api/admin", { action: "demo_reset" });
  const cred = await post("/api/interview", { action: "credential", kind: "voice" });
  check("ElevenLabs gives a call token", cred.status === 200, cred.json.error ?? "");

  const credEs = await post("/api/interview", { action: "credential", kind: "voice", lang: "es" });
  check("the Spanish agent gives a call token", credEs.status === 200, credEs.json.error ?? "");

  const stranger = await post("/api/interview", { action: "start", name: "Somebody Else", channel: "text" });
  check("only the demo's name takes the demo seat", Boolean(stranger.json.memberId) && stranger.json.memberId !== demo.memberId, stranger.json.memberId);
  if (stranger.json.id) await post("/api/admin", { action: "interview_delete", id: stranger.json.id });

  const started = await post("/api/interview", { action: "start", name: demo.name, channel: "replay" });
  check("interview starts", started.status === 200 && Boolean(started.json.id));
  const saved = await post("/api/interview", { action: "replay" });
  const finished = await post("/api/interview", { action: "finish", id: started.json.id, transcript: saved.json.transcript, replay: true });
  check("interview finishes in the pinned room", finished.json.circleId === demo.pinnedCircleId, finished.json.error ?? finished.json.circleId);

  const arrival = await fetch(`${base}/house-3d?interview=${started.json.id}`);
  check("finished interview opens the 3D house", arrival.status === 200 && new URL(arrival.url).pathname === "/house-3d", new URL(arrival.url).pathname);

  const room = await get(`/api/circle?interview=${started.json.id}`);
  const links: { from: string; to: string }[] = room.circle?.links ?? [];
  check("demo member gives", links.some((l) => l.from === demo.memberId));
  check("demo member receives", links.some((l) => l.to === demo.memberId));
  check("room has text and briefs", Boolean(room.circle?.summary && room.circle?.briefs?.[demo.memberId]));
  check("guest from Nova Recruiter waits for the room", (room.guests ?? []).length > 0, room.guests?.[0]?.profile?.name ?? "none");

  const roomEs = await get(`/api/circle?interview=${started.json.id}&lang=es`);
  check(
    "the room reads in Spanish too",
    Boolean(roomEs.circle?.summary) && roomEs.circle.summary !== room.circle?.summary && (roomEs.circle.memberIds ?? []).includes(demo.memberId),
    roomEs.circle?.name ?? "",
  );

  const house = await get("/api/house");
  check("house shows the newcomer", house.newcomer?.joined === true && house.newcomer?.circleId === demo.pinnedCircleId);

  await post("/api/admin", { action: "demo_reset" });
  const after = await get("/api/admin");
  check("demo is reset", !after.members.some((m: { id: string }) => m.id === demo.memberId));

  console.log(failed ? `\n${failed} checks failed` : "\nDemo path works");
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(`FAIL  ${err.message ?? err}. Is the server running at ${base}?`);
  process.exit(1);
});
