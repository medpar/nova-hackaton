// File-backed store. Derived data that ships with the repo lives in data/
// (English) and data/es/ (the same files in Spanish); runtime state
// (interviews, key overrides, OAuth tokens) lives in data/local/, which is
// git-ignored. Server-only.
//
// On Vercel the deployment's files are read-only, so runtime state is written
// to a temp folder and mirrored in Vercel's Runtime Cache: `ready()` pulls it
// in at the start of a request and `persist()` pushes what the request wrote.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type {
  AgentConfig,
  Circle,
  DemoConfig,
  Guest,
  Interview,
  InterviewFormat,
  Lang,
  Link,
  Member,
  Settings,
  Workspace,
} from "./types";

const ROOT = process.cwd();
export const ON_VERCEL = Boolean(process.env.VERCEL);
export const DATA_DIR = path.join(ROOT, "data");
export const LOCAL_DIR = ON_VERCEL ? path.join(os.tmpdir(), "orbit-local") : path.join(DATA_DIR, "local");
export const KIT_DIR = path.join(ROOT, "kit_hackathon_networking", "json");

/** Files written during this request that still have to reach the Runtime Cache. */
const dirty = new Set<string>();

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
  if (ON_VERCEL && path.dirname(file) === LOCAL_DIR) dirty.add(path.basename(file));
}

// Derived data. On Vercel an edit made in Admin cannot change the deployed file,
// so it is kept next to the runtime state and read in its place.
const flat = (name: string) => `data__${name.replace(/\//g, "__")}`;
const data = (name: string) => {
  if (ON_VERCEL) {
    const edited = path.join(LOCAL_DIR, flat(name));
    if (fs.existsSync(edited)) return edited;
  }
  return path.join(DATA_DIR, name);
};
const dataOut = (name: string) => (ON_VERCEL ? path.join(LOCAL_DIR, flat(name)) : path.join(DATA_DIR, name));
const local = (name: string) => path.join(LOCAL_DIR, name);
/** The Spanish version of a derived file when there is one, else the English file. */
const localized = (name: string, lang: Lang) => {
  if (lang !== "en") {
    const file = data(`${lang}/${name}`);
    if (fs.existsSync(file)) return file;
  }
  return data(name);
};

// The English files are the source of truth for who is where. The Spanish files
// only lend their text, and only while they still describe the same thing, so an
// edit or a new solve in Admin never shows stale Spanish.
function membersIn(lang: Lang): Member[] {
  const en = readJson<Member[]>(data("members.json"), []);
  if (lang === "en") return en;
  const t = new Map(readJson<Member[]>(data(`${lang}/members.json`), []).map((m) => [m.id, m]));
  return en.map((m) => {
    const x = t.get(m.id);
    if (!x || x.needs.length !== m.needs.length || x.offers.length !== m.offers.length) return m;
    return {
      ...m,
      role: x.role,
      headline: x.headline,
      situation: x.situation,
      wantsToMeet: x.wantsToMeet,
      needs: m.needs.map((n, i) => ({ ...n, text: x.needs[i].text })),
      offers: m.offers.map((o, i) => ({ ...o, text: x.offers[i].text })),
    };
  });
}

function circlesIn(lang: Lang): Circle[] {
  const en = readJson<Circle[]>(data("circles.json"), []);
  if (lang === "en") return en;
  const t = new Map(readJson<Circle[]>(data(`${lang}/circles.json`), []).map((c) => [c.id, c]));
  return en.map((c) => {
    const x = t.get(c.id);
    if (!x || x.memberIds.join() !== c.memberIds.join() || x.links.length !== c.links.length || x.openNeeds.length !== c.openNeeds.length) return c;
    return {
      ...c,
      name: x.name,
      summary: x.summary,
      meeting: c.meeting && x.meeting ? x.meeting : c.meeting,
      briefs: x.briefs,
      openNeeds: c.openNeeds.map((o, i) => ({ ...o, text: x.openNeeds[i].text })),
      links: c.links.map((l, i) => ({ ...l, reason: x.links[i].reason })),
    };
  });
}

function guestsIn(lang: Lang): Guest[] {
  const en = readJson<Guest[]>(data("guests.json"), []);
  if (lang === "en") return en;
  const t = readJson<Guest[]>(data(`${lang}/guests.json`), []);
  return en.map((g) => {
    const x = t.find((y) => y.circleId === g.circleId && y.profile.profileId === g.profile.profileId);
    return x ? { ...g, needText: x.needText, reason: x.reason, couldGive: x.couldGive, invitation: x.invitation } : g;
  });
}
/** Runtime files that hold text are kept once per language. */
const perLang = (name: string, lang: Lang) => local(lang === "en" ? `${name}.json` : `${name}.${lang}.json`);

// ---- runtime state on Vercel ----
const CACHE_TTL = 60 * 60 * 24 * 30;
const cacheKey = (name: string) => `orbit:v1:${name}`;
const INDEX_KEY = "orbit:v1:index";
const synced: Record<string, string> = {};

async function runtimeCache() {
  const { getCache } = await import("@vercel/functions");
  return getCache();
}

/** Brings this instance's runtime files up to date. Call at the start of a request. No-op off Vercel. */
export async function ready() {
  if (!ON_VERCEL) return;
  try {
    const cache = await runtimeCache();
    const index = ((await cache.get(INDEX_KEY)) as Record<string, string> | null) ?? {};
    fs.mkdirSync(LOCAL_DIR, { recursive: true });
    await Promise.all(
      Object.entries(index).map(async ([name, version]) => {
        if (synced[name] === version || dirty.has(name)) return;
        const value = await cache.get(cacheKey(name));
        if (value == null) return;
        fs.writeFileSync(path.join(LOCAL_DIR, name), JSON.stringify(value));
        synced[name] = version;
      }),
    );
  } catch {
    // Without the cache the instance still works on its own temp files.
  }
}

/** Pushes what this request wrote. Call at the end of a request. No-op off Vercel. */
export async function persist() {
  if (!ON_VERCEL || dirty.size === 0) return;
  const names = [...dirty];
  dirty.clear();
  try {
    const cache = await runtimeCache();
    const index = ((await cache.get(INDEX_KEY)) as Record<string, string> | null) ?? {};
    for (const name of names) {
      const version = `${Date.now()}.${Math.random().toString(36).slice(2, 8)}`;
      await cache.set(cacheKey(name), readJson<unknown>(path.join(LOCAL_DIR, name), null), { ttl: CACHE_TTL });
      index[name] = version;
      synced[name] = version;
    }
    await cache.set(INDEX_KEY, index, { ttl: CACHE_TTL });
  } catch {
    for (const name of names) dirty.add(name);
  }
}

/** Wraps a route handler so it sees current runtime state and saves what it writes. */
export function withState<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    await ready();
    try {
      return await handler(...args);
    } finally {
      await persist();
    }
  };
}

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
  skipButton: true,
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

function merge<T>(base: T, over: unknown): T {
  if (Array.isArray(base) || typeof base !== "object" || base == null) return (over ?? base) as T;
  if (typeof over !== "object" || over == null || Array.isArray(over)) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(over as Record<string, unknown>)) out[k] = k in out ? merge(out[k], v) : v;
  return out as T;
}

export const store = {
  members: (lang: Lang = "en") => membersIn(lang),
  saveMembers: (v: Member[]) => writeJson(dataOut("members.json"), v),

  links: () => readJson<Link[]>(data("links.json"), []),
  saveLinks: (v: Link[]) => writeJson(dataOut("links.json"), v),

  circles: (lang: Lang = "en") => circlesIn(lang),
  saveCircles: (v: Circle[]) => writeJson(dataOut("circles.json"), v),

  guests: (lang: Lang = "en") => guestsIn(lang),
  saveGuests: (v: Guest[]) => writeJson(dataOut("guests.json"), v),

  format: (lang: Lang = "en") => readJson<InterviewFormat | null>(localized("interview-format.json", lang), null),
  saveFormat: (v: InterviewFormat) => writeJson(dataOut("interview-format.json"), v),

  /** One voice agent per language: same settings, its own voice and agent id. */
  agent: (lang: Lang = "en"): AgentConfig => {
    const base = { ...DEFAULT_AGENT, ...readJson<Partial<AgentConfig>>(data("agent.json"), {}) };
    if (lang === "en") return base;
    return { ...base, agentId: "", lastPushedAt: null, ...readJson<Partial<AgentConfig>>(data(`agent.${lang}.json`), {}), mode: base.mode };
  },
  saveAgent: (v: AgentConfig, lang: Lang = "en") => writeJson(dataOut(lang === "en" ? "agent.json" : `agent.${lang}.json`), v),

  /** The stage run. Its switches and ids come from the English file; the Spanish file lends the text. */
  demo: (lang: Lang = "en"): DemoConfig | null => {
    const en = readJson<DemoConfig | null>(data("demo.json"), null);
    if (!en || lang === "en") return en;
    const x = readJson<DemoConfig | null>(localized("demo.json", lang), null);
    return x ? { ...x, enabled: en.enabled, memberId: en.memberId, name: en.name, pinnedCircleId: en.pinnedCircleId } : en;
  },
  saveDemo: (v: DemoConfig) => writeJson(dataOut("demo.json"), v),

  /** Interface text. Spanish falls back to English key by key. */
  copy: (lang: Lang = "en") => {
    const en = readJson<Record<string, unknown>>(data("copy.json"), {});
    return lang === "en" ? en : merge(en, readJson<Record<string, unknown>>(data(`copy.${lang}.json`), {}));
  },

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
  saveInterviews: (v: Interview[]) => writeJson(local("interviews.json"), v.slice(0, 200)),
  interview: (id: string) => store.interviews().find((i) => i.id === id) ?? null,
  upsertInterview: (iv: Interview) => {
    const all = store.interviews().filter((i) => i.id !== iv.id);
    all.unshift(iv);
    store.saveInterviews(all);
  },

  /** Members who joined through an interview (R201+). */
  newMembers: (lang: Lang = "en") => readJson<Member[]>(perLang("new-members", lang), []),
  saveNewMembers: (v: Member[], lang: Lang = "en") => writeJson(perLang("new-members", lang), v),

  /** Circle changes made at runtime (a new member joining), layered over circles.json. */
  circleOverrides: (lang: Lang = "en") => readJson<Record<string, Circle>>(perLang("circle-overrides", lang), {}),
  saveCircleOverrides: (v: Record<string, Circle>, lang: Lang = "en") => writeJson(perLang("circle-overrides", lang), v),

  /** What each member did in the app (chats, calendar, invited guest), by member id. */
  workspaces: () => readJson<Record<string, Workspace>>(local("workspaces.json"), {}),
  workspace: (memberId: string): Workspace | null => store.workspaces()[memberId] ?? null,
  saveWorkspace: (memberId: string, v: Workspace | null) => {
    const all = store.workspaces();
    if (v) all[memberId] = v;
    else delete all[memberId];
    writeJson(local("workspaces.json"), all);
  },
};

/** All members, dataset first, then interviewees. */
export function allMembers(lang: Lang = "en"): Member[] {
  return [...store.members(lang), ...store.newMembers(lang)];
}

/** Circles with runtime changes applied. */
export function liveCircles(lang: Lang = "en"): Circle[] {
  const overrides = store.circleOverrides(lang);
  return store.circles(lang).map((c) => overrides[c.id] ?? c);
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
