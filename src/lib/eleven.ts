// ElevenLabs Agents: compose the interviewer's prompt from the interview
// format, create or update the agent, and mint per-call credentials.
// With ELEVENLABS_API_KEY set it uses the REST API; without it, it shells out
// to the `elevenlabs` CLI that is already signed in on this machine.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { store } from "./store";
import type { AgentConfig, InterviewFormat, Lang } from "./types";

const run = promisify(execFile);
const API = "https://api.elevenlabs.io";

function key() {
  return store.settings().elevenlabsApiKey || process.env.ELEVENLABS_API_KEY || "";
}

export class ElevenError extends Error {}

async function cli(args: string[]): Promise<Record<string, unknown>> {
  try {
    const { stdout } = await run("elevenlabs", [...args, "--format", "json"], { maxBuffer: 20 * 1024 * 1024, timeout: 60_000 });
    const out = JSON.parse(stdout);
    if (out?.error) throw new ElevenError(`ElevenLabs: ${out.error.message ?? JSON.stringify(out.error)}`);
    return out;
  } catch (err) {
    if (err instanceof ElevenError) throw err;
    const e = err as { code?: string; stdout?: string; stderr?: string; message: string };
    if (e.code === "ENOENT") throw new ElevenError("The elevenlabs CLI is not installed. Add an ElevenLabs API key in Admin, Settings.");
    let detail = e.stderr || e.stdout || e.message;
    try {
      const parsed = JSON.parse(e.stdout || e.stderr || "");
      detail = parsed?.error?.message ?? parsed?.detail?.message ?? detail;
    } catch {}
    throw new ElevenError(`ElevenLabs: ${String(detail).slice(0, 1500)}`);
  }
}

async function rest(method: string, path: string, body?: unknown): Promise<Record<string, unknown>> {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { "xi-api-key": key(), "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new ElevenError(`ElevenLabs ${res.status}: ${text.slice(0, 400)}`);
  return text ? JSON.parse(text) : {};
}

// ---------- prompt ----------

const GUIDE = {
  en: {
    stage: "Stage",
    ask: "Ask",
    capture: "Capture before moving on",
    follow: "Follow-ups, only when needed",
    intro: (short: boolean, n: number) => `This is the ${short ? "short demo guide" : "full guide"}: ${n} stages, in this order. Your goal says what comes right after your first message.`,
    closing: "When every stage is captured, your whole last turn is exactly this line, with nothing before or after it. Then call end_call:",
    language: "",
  },
  es: {
    stage: "Fase",
    ask: "Pregunta",
    capture: "Recoge esto antes de seguir",
    follow: "Repreguntas, solo si hacen falta",
    intro: (short: boolean, n: number) => `Esta es la ${short ? "guía corta de la demo" : "guía completa"}: ${n} fases, en este orden. Tu objetivo explica qué viene justo después de tu primer mensaje.`,
    closing: "Cuando tengas todas las fases, tu último turno es exactamente esta frase, sin nada antes ni después. Después llama a end_call:",
    language: "Habla siempre en español de España (castellano peninsular), con naturalidad y tuteando. No cambies de idioma aunque la persona use palabras en inglés.",
  },
};

export function composePrompt(format: InterviewFormat, mode: AgentConfig["mode"], lang: Lang = "en"): string {
  const t = GUIDE[lang];
  const stages = format.stages.filter((s) => mode === "full" || s.demo);
  const guide = stages
    .map((s, i) => {
      const lines = [`## ${t.stage} ${i + 1}: ${s.title}`, `${t.ask}: "${s.ask}"`];
      if (s.listen_for.length) lines.push(`${t.capture}:\n${s.listen_for.map((x) => `- ${x}`).join("\n")}`);
      if (s.follow_ups.length) lines.push(`${t.follow}:\n${s.follow_ups.map((x) => `- ${x}`).join("\n")}`);
      return lines.join("\n");
    })
    .join("\n\n");
  const p = format.prompt_sections;
  return [
    `# Personality\n${p.personality}`,
    `# Environment\n${p.environment}`,
    `# Tone\n${p.tone}${t.language ? `\n${t.language}` : ""}`,
    `# Goal\n${p.goal}`,
    `# Guardrails\n${p.guardrails}`,
    `# Community context\n${p.community_context}`,
    `# Interview guide\n${t.intro(mode === "demo", stages.length)}\n\n${guide}`,
    `# Closing\n${t.closing}\n"${format.closing_message}"`,
  ].join("\n\n");
}

export function conversationConfig(format: InterviewFormat, a: AgentConfig, lang: Lang = "en") {
  const fillers = format.voice?.soft_timeout?.length ? format.voice.soft_timeout : ["Hmm…", "Right…", "Let me think…"];
  const keywords = format.voice?.asr_keywords ?? ["mentoring", "freelance", "founder"];
  return {
    agent: {
      first_message: format.first_message,
      language: lang,
      disable_first_message_interruptions: true,
      prompt: {
        prompt: composePrompt(format, a.mode, lang),
        llm: a.llm,
        // No thinking before each line: on a voice call the first token is what the person waits for.
        reasoning_effort: "none",
        ignore_default_personality: true,
        built_in_tools: {
          end_call: {
            type: "system",
            name: "end_call",
            description:
              "End the interview. Call this only after you have spoken the closing message, or when the person asks to stop. Say the closing line first.",
            params: { system_tool_type: "end_call" },
          },
        },
      },
    },
    asr: { provider: "scribe_realtime", quality: "high", keywords: ["Orbit", "Nova", format.agent_name, ...keywords] },
    // On stage the room talks too: other voices must not keep the person's turn open.
    vad: { background_voice_detection: true },
    tts: {
      model_id: a.ttsModel,
      voice_id: a.voiceId,
      stability: a.stability,
      similarity_boost: a.similarity,
      speed: a.speed,
      expressive_mode: true,
      text_normalisation_type: "elevenlabs",
    },
    turn: {
      turn_timeout: a.turnTimeout,
      turn_eagerness: a.turnEagerness,
      speculative_turn: true,
      // A quiet person is thinking, not gone: the call survives three minutes of silence.
      silence_end_call_timeout: 180,
      interruption_ignore_term_languages: [lang],
      merge_with_default_ignore_terms: true,
      soft_timeout_config: {
        timeout_seconds: 2,
        message: fillers[0],
        additional_soft_timeout_messages: fillers.slice(1),
        randomize_fillers: true,
        disable_until_first_user_message: true,
      },
    },
    conversation: {
      max_duration_seconds: a.maxDurationSeconds,
      text_only: false,
      client_events: [
        "audio",
        "interruption",
        "agent_response",
        "agent_response_correction",
        "user_transcript",
        "agent_chat_response_part",
        "vad_score",
      ],
    },
  };
}

function platformSettings() {
  return {
    auth: { enable_auth: true },
    overrides: { conversation_config_override: { conversation: { text_only: true } } },
  };
}

/** Creates the agent the first time, updates it afterwards. Returns the agent id. */
export async function pushAgent(lang: Lang = "en"): Promise<AgentConfig> {
  const format = store.format(lang);
  if (!format) throw new ElevenError("There is no interview format yet.");
  const a = store.agent(lang);
  const cfg = conversationConfig(format, a, lang);
  const name = `Orbit · ${format.agent_name} (screening interview${lang === "en" ? "" : `, ${lang.toUpperCase()}`})`;
  let agentId = a.agentId;
  if (key()) {
    if (agentId) await rest("PATCH", `/v1/convai/agents/${agentId}`, { name, conversation_config: cfg, platform_settings: platformSettings() });
    else agentId = String((await rest("POST", "/v1/convai/agents/create", { name, conversation_config: cfg, platform_settings: platformSettings() })).agent_id);
  } else {
    const common = ["--name", name, "--conversation-config", JSON.stringify(cfg), "--platform-settings", JSON.stringify(platformSettings())];
    if (agentId) await cli(["agents", "update", "--agent-id", agentId, ...common]);
    else agentId = String((await cli(["agents", "create", ...common])).agent_id);
  }
  const next = { ...a, agentId, lastPushedAt: new Date().toISOString() };
  // The other languages keep only what is theirs: the voice and the agent id.
  store.saveAgent(lang === "en" ? next : ({ agentId, voiceId: a.voiceId, voiceName: a.voiceName, lastPushedAt: next.lastPushedAt } as AgentConfig), lang);
  return next;
}

/** Short-lived credential for one call: a WebRTC token for voice, a signed URL for text. */
export async function callCredential(kind: "voice" | "text", lang: Lang = "en"): Promise<{ conversationToken?: string; signedUrl?: string }> {
  const { agentId } = store.agent(lang);
  if (!agentId) throw new ElevenError("The voice agent has not been created yet. Push it from Admin, Voice agent.");
  if (kind === "voice") {
    const out = key()
      ? await rest("GET", `/v1/convai/conversation/token?agent_id=${agentId}`)
      : await cli(["agents", "conversations", "get_webrtc_token", "--agent-id", agentId]);
    return { conversationToken: String(out.token) };
  }
  const out = key()
    ? await rest("GET", `/v1/convai/conversation/get-signed-url?agent_id=${agentId}`)
    : await cli(["agents", "conversations", "get_signed_url", "--agent-id", agentId]);
  return { signedUrl: String(out.signed_url) };
}

/** Voices ElevenLabs recommends for conversational agents (from their voice design guide). */
export const VOICES = [
  { id: "xd8j2LFPw16XKmJ5qeBK", name: "Courtney", note: "Middle-aged, casual, natural conversational tone" },
  { id: "g6xIsTj2HwM6VR4iXFCw", name: "Jessica Anne Bogart", note: "Mature, empathetic, conversational" },
  { id: "kdmDKE6EkgrWrrykO9Qt", name: "Alexandra", note: "Very realistic, young, chatty" },
  { id: "OYTbf65OHHFELVut7v2H", name: "Hope", note: "Bright and uplifting" },
  { id: "dj3G1R1ilKoFKhBnWOzG", name: "Eryn", note: "Friendly and relatable" },
  { id: "PT4nqlKZfc06VW1BuClj", name: "Angela", note: "Down to earth, a good listener" },
  { id: "56AoDkrOh6qfVPDXZ7Pt", name: "Cassidy", note: "Engaging and energetic" },
  { id: "L0Dsvb3SLTyegXwtm47J", name: "Archer", note: "Grounded British male" },
  { id: "1SM7GgM6IMuvQlz2BwM3", name: "Mark", note: "Relaxed and laid back" },
  { id: "MRt19tD6rMokUrV2rr6Z", name: "Carola", note: "Spanish from Spain, warm, like a chat between friends" },
  { id: "UOIqAnmS11Reiei1Ytkc", name: "Carolina", note: "Spanish from Spain, natural and clear" },
  { id: "ERYLdjEaddaiN9sDjaMX", name: "Gabriela Sainz", note: "Spanish from Spain" },
];
