// One place for every Claude API call: key resolution, structured output,
// refusal handling and a local usage ledger so we can watch the credits.
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import path from "node:path";
import type { z } from "zod";
import { LOCAL_DIR, ON_VERCEL, readJson, store, writeJson } from "./store";
import type { Lang } from "./types";

export const MODELS = [
  { id: "claude-haiku-5-5", label: "Claude Haiku 5.5", in: 0.1, out: 0.5 },
  { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5", in: 2, out: 10 },
  { id: "claude-opus-5-5", label: "Claude Opus 5.5", in: 4, out: 20 },
] as const;

// Models that support the server-side refusal fallback.
const WITH_FALLBACK = new Set(["claude-opus-5-5", "claude-sonnet-5-5"]);

export function apiKey(): string {
  return store.settings().anthropicApiKey || process.env.ANTHROPIC_API_KEY || "";
}

export function hasClaude(): boolean {
  return apiKey().length > 0;
}

export function anthropic(): Anthropic {
  const key = apiKey();
  return key ? new Anthropic({ apiKey: key }) : new Anthropic();
}

type Usage = { calls: number; input: number; output: number; cacheRead: number; cacheWrite: number };
const USAGE_FILE = path.join(LOCAL_DIR, "usage.json");

function recordUsage(model: string, u: Anthropic.Usage | Anthropic.Beta.BetaUsage) {
  if (ON_VERCEL) return; // the ledger is a local convenience
  try {
    const ledger = readJson<Record<string, Usage>>(USAGE_FILE, {});
    const row = ledger[model] ?? { calls: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
    row.calls += 1;
    row.input += u.input_tokens ?? 0;
    row.output += u.output_tokens ?? 0;
    row.cacheRead += u.cache_read_input_tokens ?? 0;
    row.cacheWrite += u.cache_creation_input_tokens ?? 0;
    ledger[model] = row;
    writeJson(USAGE_FILE, ledger);
  } catch {
    // The ledger is a convenience; never fail a call over it.
  }
}

export function usageReport() {
  const ledger = readJson<Record<string, Usage>>(USAGE_FILE, {});
  return Object.entries(ledger).map(([model, u]) => {
    const price = MODELS.find((m) => m.id === model);
    const cost = price
      ? (u.input * price.in + u.cacheWrite * price.in * 1.25 + u.cacheRead * price.in * 0.1 + u.output * price.out) / 1e6
      : null;
    return { model, ...u, cost };
  });
}

export class ClaudeError extends Error {}

/** Appended to a request when the reader's language is not English. */
export function inLanguage(lang: Lang | undefined): string {
  return lang === "es"
    ? "\n\nWrite every text you produce in Spanish as written in Spain today: plain, natural, never a literal translation. Keep ids, references, field names and the survey's option values exactly as given."
    : "";
}

type Effort = "low" | "medium" | "high";

/**
 * One structured call. `system` is the stable part (cached when `cache` is set);
 * `user` is what changes per call.
 */
export async function structured<S extends z.ZodType>(opts: {
  model: string;
  system: string;
  user: string;
  schema: S;
  effort?: Effort;
  maxTokens?: number;
  cache?: boolean;
}): Promise<z.infer<S>> {
  const client = anthropic();
  const system: Anthropic.TextBlockParam[] = [
    { type: "text", text: opts.system, ...(opts.cache ? { cache_control: { type: "ephemeral" as const } } : {}) },
  ];
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: opts.user }];
  const max_tokens = opts.maxTokens ?? 8000;
  const effort = opts.effort ?? "low";

  try {
    if (WITH_FALLBACK.has(opts.model)) {
      const res = await client.beta.messages.parse({
        model: opts.model,
        max_tokens,
        system,
        messages,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort, format: betaZodOutputFormat(opts.schema) },
      });
      recordUsage(opts.model, res.usage);
      if (res.stop_reason === "refusal") throw new ClaudeError("Claude declined this request.");
      if (res.stop_reason === "max_tokens") throw new ClaudeError("Claude's answer was cut off (max_tokens).");
      if (res.parsed_output == null) throw new ClaudeError("Claude's answer did not match the expected shape.");
      return res.parsed_output as z.infer<S>;
    }
    const res = await client.messages.parse({
      model: opts.model,
      max_tokens,
      system,
      messages,
      output_config: { effort, format: zodOutputFormat(opts.schema) },
    });
    recordUsage(opts.model, res.usage);
    if (res.stop_reason === "refusal") throw new ClaudeError("Claude declined this request.");
    if (res.stop_reason === "max_tokens") throw new ClaudeError("Claude's answer was cut off (max_tokens).");
    if (res.parsed_output == null) throw new ClaudeError("Claude's answer did not match the expected shape.");
    return res.parsed_output as z.infer<S>;
  } catch (err) {
    if (err instanceof ClaudeError) throw err;
    if (err instanceof Anthropic.AuthenticationError) throw new ClaudeError("The Claude API key was rejected. Check it in Admin, Settings.");
    if (err instanceof Anthropic.RateLimitError) throw new ClaudeError("Claude rate limit reached. Try again in a moment.");
    if (err instanceof Anthropic.APIConnectionError) throw new ClaudeError("Could not reach the Claude API. Check the network.");
    if (err instanceof Anthropic.APIError) throw new ClaudeError(`Claude API error ${err.status}: ${err.message}`);
    throw err;
  }
}
