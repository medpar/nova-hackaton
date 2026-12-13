// Proves the demo path against a running server (npm run dev, then npm run smoke):
// pages answer, the saved interview goes through the real pipeline, the demo member lands
// in the pinned room with links in both directions, the finished interview signs them in to
// /dashboard, their chat, calendar and guest invitation are kept, and the state is reset.
// No Claude call: the saved interview uses the prepared profile.
const base = process.argv[2] ?? "http://localhost:3000";

let failed = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "pass" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) failed++;
}
const post = async (path: string, body: unknown, cookie = "") => {
  const res = await fetch(base + path, { method: "POST", headers: { "content-type": "application/json", cookie }, body: JSON.stringify(body) });
  return { status: res.status, json: await res.json().catch(() => ({})), cookie: (res.headers.get("set-cookie") ?? "").split(";")[0] };
};
const get = async (path: string) => (await fetch(base + path)).json();

async function main() {
  for (const page of ["/", "/interview", "/admin"]) {
    const res = await fetch(base + page);
    check(`page ${page}`, res.status === 200, String(res.status));
  }
  const visitor = await fetch(base + "/dashboard");
  check("/dashboard sends a visitor to the interview", new URL(visitor.url).pathname === "/interview", new URL(visitor.url).pathname);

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
  check("any name takes the demo seat", stranger.json.memberId === demo.memberId, stranger.json.memberId);
  if (stranger.json.id) await post("/api/admin", { action: "interview_delete", id: stranger.json.id });

  const started = await post("/api/interview", { action: "start", name: demo.name, channel: "replay" });
  check("interview starts", started.status === 200 && Boolean(started.json.id));
  const saved = await post("/api/interview", { action: "replay" });
  const finished = await post("/api/interview", { action: "finish", id: started.json.id, transcript: saved.json.transcript, replay: true });
  check("interview finishes in the pinned room", finished.json.circleId === demo.pinnedCircleId, finished.json.error ?? finished.json.circleId);

  const session = finished.cookie;
  const arrival = await fetch(`${base}/dashboard`, { headers: { cookie: session } });
  check("the finished interview signs the member in to /dashboard", session.startsWith("orbit_session=") && arrival.status === 200 && new URL(arrival.url).pathname === "/dashboard", new URL(arrival.url).pathname);

  type Room = { id: string; name: string; summary: string; memberIds: string[]; links: { from: string; to: string }[]; briefs: Record<string, unknown> };
  const house = await get("/api/house");
  const room: Room | undefined = house.rooms.find((r: Room) => r.id === demo.pinnedCircleId);
  const links = room?.links ?? [];
  check("demo member gives", links.some((l) => l.from === demo.memberId));
  check("demo member receives", links.some((l) => l.to === demo.memberId));
  check("room has text and briefs", Boolean(room?.summary && room?.briefs?.[demo.memberId]));
  const guest = house.lobby.find((g: { circleId: string }) => g.circleId === demo.pinnedCircleId);
  check("guest from Nova Recruiter waits for the room", Boolean(guest), guest?.profile?.name ?? "none");

  const roomEs: Room | undefined = (await get("/api/house?lang=es")).rooms.find((r: Room) => r.id === demo.pinnedCircleId);
  check("the room reads in Spanish too", Boolean(roomEs?.summary) && roomEs?.summary !== room?.summary && (roomEs?.memberIds ?? []).includes(demo.memberId), roomEs?.name ?? "");

  const peer = room?.memberIds.find((id) => id !== demo.memberId);
  const sent = await post("/api/me", { action: "message", to: peer, text: "Hello from the smoke check." }, session);
  check("a message to a circle member is kept", sent.json.workspace?.messages?.length === 1, sent.json.error ?? "");
  const booked = await post("/api/me", { action: "event_add", event: { title: "1:1", start: new Date(Date.now() + 172_800_000).toISOString(), minutes: 30, kind: "one_to_one", withId: peer } }, session);
  check("the calendar starts with the circle's meeting and takes a 1:1", booked.json.workspace?.events?.some((e: { kind: string }) => e.kind === "circle") && booked.json.workspace?.events?.some((e: { withId?: string }) => e.withId === peer), booked.json.error ?? "");
  const invited = await post("/api/me", { action: "invite_guest", profileId: guest?.profile?.profileId }, session);
  check("the guest invitation is kept", Boolean(guest) && invited.json.workspace?.invitedGuest === guest?.profile?.profileId, invited.json.error ?? "");
  const nobody = await post("/api/me", { action: "message", to: peer, text: "No session." });
  check("the member's actions need a session", nobody.status === 401, String(nobody.status));

  if (admin.settings.skipButton) {
    const skipped = await post("/api/interview", { action: "skip", name: demo.name });
    check("the skip button lands in the pinned room", skipped.json.circleId === demo.pinnedCircleId && skipped.cookie.startsWith("orbit_session="), skipped.json.error ?? skipped.json.circleId);
  }

  const full = await get("/api/house");
  check("house shows the newcomer", full.newcomer?.joined === true && full.newcomer?.circleId === demo.pinnedCircleId);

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
