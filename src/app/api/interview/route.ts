import { ClaudeError } from "@/lib/claude";
import { callCredential, ElevenError } from "@/lib/eleven";
import { finishInterview, liveExtract, startInterview } from "@/lib/interview";
import { store, withState } from "@/lib/store";
import { asLang, type TranscriptTurn } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

type Body = { lang?: string } & (
  | { action: "start"; name?: string; channel?: "voice" | "text" | "replay" }
  | { action: "credential"; kind: "voice" | "text" }
  | { action: "extract"; id: string; transcript: TranscriptTurn[] }
  | { action: "finish"; id: string; transcript: TranscriptTurn[]; conversationId?: string | null; replay?: boolean }
  | { action: "replay" }
);

export const POST = withState(async (req: Request) => {
  const body = (await req.json()) as Body;
  const lang = asLang(body.lang);
  try {
    if (body.action === "start") {
      const iv = startInterview(body.name ?? "", body.channel ?? "voice", lang);
      return Response.json({ id: iv.id, memberId: iv.memberId });
    }
    if (body.action === "credential") {
      return Response.json(await callCredential(body.kind, lang));
    }
    if (body.action === "extract") {
      return Response.json(await liveExtract(body.id, body.transcript, body.lang ? lang : undefined));
    }
    if (body.action === "finish") {
      const out = await finishInterview(body.id, body.transcript, { conversationId: body.conversationId, replay: body.replay, lang: body.lang ? lang : undefined });
      return Response.json({ id: out.interview.id, member: out.member, circleId: out.circle?.id ?? null, usedFallback: out.usedFallback });
    }
    if (body.action === "replay") {
      // Fallback for the stage: the saved transcript and the prepared profile.
      const demo = store.demo(lang);
      if (!demo) return Response.json({ error: "No demo profile is prepared." }, { status: 400 });
      return Response.json({ transcript: demo.transcript, member: demo.member });
    }
    return Response.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    const known = err instanceof ClaudeError || err instanceof ElevenError;
    const message = err instanceof Error ? err.message : "Something went wrong.";
    return Response.json({ error: message }, { status: known ? 502 : 500 });
  }
});
