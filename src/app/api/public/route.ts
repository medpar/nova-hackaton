import path from "node:path";
import { DATA_DIR, readJson, store } from "@/lib/store";

export const dynamic = "force-dynamic";

/** What the interview screen needs before a call starts. No secrets. */
export async function GET() {
  const format = store.format();
  const agent = store.agent();
  const demo = store.demo();
  const stages = (format?.stages ?? []).filter((s) => agent.mode === "full" || s.demo).map((s) => ({ id: s.id, title: s.title, ask: s.ask }));
  return Response.json({
    copy: store.copy(),
    agent: {
      ready: Boolean(agent.agentId),
      name: format?.agent_name ?? "Orbit",
      firstMessage: format?.first_message ?? "",
      closingMessage: format?.closing_message ?? "",
      mode: agent.mode,
      voiceName: agent.voiceName,
    },
    stages,
    demo: demo ? { enabled: demo.enabled, name: demo.name, hasReplay: demo.transcript.length > 0 } : null,
    stats: readJson(path.join(DATA_DIR, "stats.json"), null),
    houseUrl: store.settings().houseUrl,
  });
}
