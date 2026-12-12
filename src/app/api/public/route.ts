import path from "node:path";
import { DATA_DIR, readJson, store, withState } from "@/lib/store";
import { asLang } from "@/lib/types";

export const dynamic = "force-dynamic";

/** What the interview screen needs before a call starts. No secrets. */
export const GET = withState(async (req: Request) => {
  const lang = asLang(new URL(req.url).searchParams.get("lang"));
  const format = store.format(lang);
  const agent = store.agent(lang);
  const demo = store.demo(lang);
  const stages = (format?.stages ?? []).filter((s) => agent.mode === "full" || s.demo).map((s) => ({ id: s.id, title: s.title, ask: s.ask }));
  return Response.json({
    copy: store.copy(lang),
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
});
