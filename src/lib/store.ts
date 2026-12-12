// File-backed store. Derived data that ships with the repo lives in data/;
// runtime state (interviews, key overrides, OAuth tokens) lives in data/local/
// which is git-ignored. Server-only.
import fs from "node:fs";
import path from "node:path";
import type {
  AgentConfig,
  Circle,
  DemoConfig,
  Guest,
  Interview,
  InterviewFormat,
  Link,
  Member,
  Settings,
} from "./types";

const ROOT = process.cwd();
export const DATA_DIR = path.join(ROOT, "data");
export const LOCAL_DIR = path.join(DATA_DIR, "local");
export const KIT_DIR = path.join(ROOT, "kit_hackathon_networking", "json");

export function readJson<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return fallback;
  }
}

export function writeJson(file: string, value: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2) + "\n");
  fs.renameSync(tmp, file);
}

const data = (name: string) => path.join(DATA_DIR, name);
const local = (name: string) => path.join(LOCAL_DIR, name);

// ---- the organisers' kit (read-only) ----
export type KitRow = Record<string, string | number>;
export const kit = {
  respuestas: () => readJson<KitRow[]>(path.join(KIT_DIR, "respuestas.json"), []),
  historial: () => readJson<KitRow[]>(path.join(KIT_DIR, "historial_laboral.json"), []),
  empresas: () => readJson<KitRow[]>(path.join(KIT_DIR, "empresas.json"), []),
  relaciones: () => readJson<KitRow[]>(path.join(KIT_DIR, "relaciones.json"), []),
  cuestionario: () => readJson<KitRow[]>(path.join(KIT_DIR, "cuestionario.json"), []),
};

// ---- derived data ----
export const DEFAULT_SETTINGS: Settings = {
  anthropicApiKey: "",
  elevenlabsApiKey: "",
  models: {
    live: "claude-haiku-5-5",
    profile: "claude-haiku-5-5",
    judge: "claude-haiku-5-5",
    writer: "claude-haiku-5-5",
  },
  matching: { minScore: 3, minSize: 3, maxSize: 5, restarts: 300, preferStrangers: true },
  houseUrl: "/house",
};

export const DEFAULT_AGENT: AgentConfig = {
  agentId: "",
  mode: "demo",
  llm: "claude-sonnet-5-5",
  voiceId: "kdmDKE6EkgrWrrykO9Qt",
  voiceName: "Alexandra",
  ttsModel: "eleven_v4_turbo",
  stability: 0.45,
  similarity: 0.8,
  speed: 1.0,
  turnEagerness: "normal",
  turnTimeout: 7,
  maxDurationSeconds: 600,
  lastPushedAt: null,
};

export const store = {
  members: () => readJson<Member[]>(data("members.json"), []),
  saveMembers: (v: Member[]) => writeJson(data("members.json"), v),

  links: () => readJson<Link[]>(data("links.json"), []),
  saveLinks: (v: Link[]) => writeJson(data("links.json"), v),

  circles: () => readJson<Circle[]>(data("circles.json"), []),
  saveCircles: (v: Circle[]) => writeJson(data("circles.json"), v),

  guests: () => readJson<Guest[]>(data("guests.json"), []),
  saveGuests: (v: Guest[]) => writeJson(data("guests.json"), v),

  format: () => readJson<InterviewFormat | null>(data("interview-format.json"), null),
  saveFormat: (v: InterviewFormat) => writeJson(data("interview-format.json"), v),

  agent: () => ({ ...DEFAULT_AGENT, ...readJson<Partial<AgentConfig>>(data("agent.json"), {}) }),
  saveAgent: (v: AgentConfig) => writeJson(data("agent.json"), v),

  demo: () => readJson<DemoConfig | null>(data("demo.json"), null),
  saveDemo: (v: DemoConfig) => writeJson(data("demo.json"), v),

  copy: () => readJson<Record<string, unknown>>(data("copy.json"), {}),

  // runtime, git-ignored
  settings: (): Settings => {
    const s = readJson<Partial<Settings>>(local("settings.json"), {});
    return {
      ...DEFAULT_SETTINGS,
      ...s,
      models: { ...DEFAULT_SETTINGS.models, ...(s.models ?? {}) },
      matching: { ...DEFAULT_SETTINGS.matching, ...(s.matching ?? {}) },
    };
  },
  saveSettings: (v: Settings) => writeJson(local("settings.json"), v),

  interviews: () => readJson<Interview[]>(local("interviews.json"), []),
  saveInterviews: (v: Interview[]) => writeJson(local("interviews.json"), v),
  interview: (id: string) => store.interviews().find((i) => i.id === id) ?? null,
  upsertInterview: (iv: Interview) => {
    const all = store.interviews().filter((i) => i.id !== iv.id);
    all.unshift(iv);
    store.saveInterviews(all);
  },

  /** Members who joined through an interview (R201+). */
  newMembers: () => readJson<Member[]>(local("new-members.json"), []),
  saveNewMembers: (v: Member[]) => writeJson(local("new-members.json"), v),

  /** Circle changes made at runtime (a new member joining), layered over circles.json. */
  circleOverrides: () => readJson<Record<string, Circle>>(local("circle-overrides.json"), {}),
  saveCircleOverrides: (v: Record<string, Circle>) => writeJson(local("circle-overrides.json"), v),
};

/** All members, dataset first, then interviewees. */
export function allMembers(): Member[] {
  return [...store.members(), ...store.newMembers()];
}

/** Circles with runtime changes applied. */
export function liveCircles(): Circle[] {
  const overrides = store.circleOverrides();
  return store.circles().map((c) => overrides[c.id] ?? c);
}

/** Pairs who already know each other (from `relaciones`), as "a|b" with a < b. */
export function acquaintedPairs(): Set<string> {
  const s = new Set<string>();
  for (const r of kit.relaciones()) {
    const a = String(r.persona_a);
    const b = String(r.persona_b);
    s.add(a < b ? `${a}|${b}` : `${b}|${a}`);
  }
  return s;
}
