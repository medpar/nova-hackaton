// Typed fallback: Claude plays the interviewer directly, with the same prompt
// the voice agent uses. Used when the voice service cannot be reached.
import { z } from "zod";
import { ClaudeError, structured } from "@/lib/claude";
import { composePrompt } from "@/lib/eleven";
import { store, withState } from "@/lib/store";
import { asLang, type TranscriptTurn } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Reply = z.object({
  reply: z.string().describe("What the interviewer says next, plain text, no audio tags"),
  interview_complete: z.boolean().describe("True only when this reply is the closing message"),
});

export const POST = withState(async (req: Request) => {
  const body = (await req.json()) as { transcript: TranscriptTurn[]; lang?: string };
  const { transcript } = body;
  const lang = asLang(body.lang);
  const format = store.format(lang);
  if (!format) return Response.json({ error: "There is no interview format yet." }, { status: 400 });
  const system = `${composePrompt(format, store.agent().mode, lang)}

# This conversation
You are in typed chat, not on a call. Write your next turn as plain text with no audio tags. You cannot call end_call here: when every stage is captured, reply with the closing message and set interview_complete to true.`;
  const lines = transcript.map((t) => `${t.role === "agent" ? format.agent_name : "Person"}: ${t.text}`).join("\n");
  try {
    const out = await structured({
      model: store.settings().models.live,
      system,
      user: `Conversation so far:\n${lines}\n\nWrite ${format.agent_name}'s next turn.`,
      schema: Reply,
      cache: true,
      maxTokens: 1500,
    });
    return Response.json(out);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong.";
    return Response.json({ error: message }, { status: err instanceof ClaudeError ? 502 : 500 });
  }
});
