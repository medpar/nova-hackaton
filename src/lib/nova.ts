// Live client for the Nova Recruiter MCP server (OAuth, streamable HTTP).
// Only search and profile tools are used: nothing is sent and no outreach
// credits are spent. Tokens stay in data/local/, which is git-ignored.
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { auth, type OAuthClientProvider } from "@modelcontextprotocol/sdk/client/auth.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { OAuthClientInformationMixed, OAuthClientMetadata, OAuthTokens } from "@modelcontextprotocol/sdk/shared/auth.js";
import { z } from "zod";
import { structured } from "./claude";
import { allMembers, liveCircles, LOCAL_DIR, readJson, store, writeJson } from "./store";
import type { Guest, GuestProfile } from "./types";

export const NOVA_MCP_URL = "https://staging-parallax.preview.novatalent.com/recruiter/mcp";
const STATE_FILE = path.join(LOCAL_DIR, "nova-oauth.json");

type OAuthState = {
  client?: OAuthClientInformationMixed;
  tokens?: OAuthTokens;
  verifier?: string;
  pendingUrl?: string;
};

const state = () => readJson<OAuthState>(STATE_FILE, {});
const patch = (p: Partial<OAuthState>) => writeJson(STATE_FILE, { ...state(), ...p });

function provider(origin: string): OAuthClientProvider {
  return {
    get redirectUrl() {
      return `${origin}/api/nova/callback`;
    },
    get clientMetadata(): OAuthClientMetadata {
      return {
        client_name: "Orbit (hackathon demo)",
        redirect_uris: [`${origin}/api/nova/callback`],
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
      };
    },
    clientInformation: () => state().client,
    saveClientInformation: (client) => patch({ client }),
    tokens: () => state().tokens,
    saveTokens: (tokens) => patch({ tokens }),
    redirectToAuthorization: (url) => patch({ pendingUrl: url.toString() }),
    saveCodeVerifier: (verifier) => patch({ verifier }),
    codeVerifier: () => state().verifier ?? "",
  };
}

export class NovaError extends Error {}

/** Starts sign-in. Returns the URL a human must open to click Allow, or null when already signed in. */
export async function novaConnect(origin: string): Promise<string | null> {
  patch({ pendingUrl: undefined });
  const result = await auth(provider(origin), { serverUrl: NOVA_MCP_URL });
  if (result === "AUTHORIZED") return null;
  const url = state().pendingUrl;
  if (!url) throw new NovaError("Nova Recruiter did not return a sign-in address.");
  return url;
}

export async function novaFinish(origin: string, code: string) {
  const result = await auth(provider(origin), { serverUrl: NOVA_MCP_URL, authorizationCode: code });
  if (result !== "AUTHORIZED") throw new NovaError("Nova Recruiter sign-in did not complete.");
  patch({ pendingUrl: undefined });
}

export function novaDisconnect() {
  writeJson(STATE_FILE, {});
}

async function withClient<T>(origin: string, fn: (client: Client) => Promise<T>): Promise<T> {
  if (!state().tokens) throw new NovaError("Nova Recruiter is not connected. Connect it first.");
  const transport = new StreamableHTTPClientTransport(new URL(NOVA_MCP_URL), { authProvider: provider(origin) });
  const client = new Client({ name: "orbit", version: "0.1.0" });
  try {
    await client.connect(transport);
    return await fn(client);
  } catch (err) {
    if (err instanceof NovaError) throw err;
    const message = err instanceof Error ? err.message : String(err);
    if (/unauthor/i.test(message)) throw new NovaError("Nova Recruiter sign-in has expired. Connect it again.");
    throw new NovaError(`Nova Recruiter: ${message}`);
  } finally {
    await client.close().catch(() => {});
  }
}

// Tools Orbit may call. Everything else on the server (messages, campaigns,
// contact reveal) is deliberately unreachable from here.
const ALLOWED = new Set(["agent_search_criteria", "search_update", "search_execute", "search_results", "profile_details", "credits_get"]);

async function call(client: Client, name: string, args: Record<string, unknown>): Promise<Record<string, unknown>> {
  if (!ALLOWED.has(name)) throw new NovaError(`Orbit does not call ${name}.`);
  const res = await client.callTool({ name, arguments: args }, undefined, { timeout: 240_000, resetTimeoutOnProgress: true });
  const blocks = (res.content ?? []) as { type: string; text?: string }[];
  const text = blocks.filter((b) => b.type === "text").map((b) => b.text ?? "").join("\n");
  if (res.isError) throw new NovaError(`${name} failed: ${text.slice(0, 300)}`);
  if (res.structuredContent && typeof res.structuredContent === "object") return res.structuredContent as Record<string, unknown>;
  try {
    return JSON.parse(text);
  } catch {
    return { text };
  }
}

export async function novaStatus(origin: string) {
  if (!state().tokens) return { connected: false as const, credits: null, tools: 0 };
  try {
    return await withClient(origin, async (client) => {
      const tools = await client.listTools();
      let credits: unknown = null;
      try {
        credits = await call(client, "credits_get", {});
      } catch {}
      return { connected: true as const, credits, tools: tools.tools.length };
    });
  } catch (err) {
    return { connected: false as const, credits: null, tools: 0, error: err instanceof Error ? err.message : String(err) };
  }
}

// ---------- guest search ----------

const QuerySchema = z.object({
  search: z.string().describe("One or two sentences describing the ideal outside person, as a recruiter would brief a sourcer"),
});

const PickSchema = z.object({
  profileId: z.string().describe("The profileId of the chosen result, exactly as given"),
  reason: z.string().describe("Why this person fits the circle, one sentence, at most 28 words"),
  could_give: z.string().describe("What they could give the member in need, one sentence"),
  invitation: z.string().describe("The invitation draft, 70 to 110 words"),
});

type Row = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));

function toProfile(r: Row): GuestProfile {
  const latest = (r.latestExperience ?? {}) as Row;
  return {
    profileId: str(r.profileId),
    name: str(r.fullName),
    title: str(r.title) || str(latest.title),
    headline: str(r.headline),
    location: str(r.location),
    years: typeof r.totalYearsOfExperience === "number" ? r.totalYearsOfExperience : null,
    latestCompany: str(latest.companyName ?? latest.company),
    novaUrl: str(r.novaUrl),
    matchPercentage: typeof r.matchPercentage === "number" ? r.matchPercentage : null,
  };
}

function findRows(out: Record<string, unknown>): Row[] {
  for (const key of ["results", "profiles", "items", "data"]) {
    const v = out[key];
    if (Array.isArray(v)) return v as Row[];
  }
  return Array.isArray(out) ? (out as Row[]) : [];
}

export type GuestSearchStep = "writing" | "criteria" | "searching" | "choosing" | "done";

function openSeat(circleId: string) {
  const circle = liveCircles().find((c) => c.id === circleId);
  if (!circle) throw new NovaError("That circle does not exist.");
  const members = allMembers();
  const open = circle.openNeeds[0];
  if (!open) throw new NovaError("That circle has no open need.");
  const needer = members.find((m) => m.id === open.memberId);
  if (!needer) throw new NovaError("The member with the open need was not found.");
  const people = circle.memberIds.map((id) => members.find((m) => m.id === id)).filter((m): m is NonNullable<typeof m> => Boolean(m));
  return { circle, open, needer, people };
}

/** Step 1: Claude turns the unmet need into a search a recruiter would run. */
export async function writeGuestSearch(circleId: string): Promise<string> {
  const { open, needer } = openSeat(circleId);
  const { search } = await structured({
    model: store.settings().models.judge,
    system: `You brief a talent search for Orbit, a product that places professionals in small circles where everyone gives something and receives something. One member's need has no giver inside the community, so Orbit looks for one outside professional who could give it in a 30-minute conversation. Write the search as plain language for a recruiter search engine: the role or background the person has, the field, the experience that makes them able to help, and Spain as the location unless the need is clearly international. Describe the helper, not the member in need. No names.`,
    user: `Member in need: ${needer.role}, ${needer.city}. ${needer.headline}\nNeed: ${open.text}`,
    schema: QuerySchema,
    maxTokens: 1000,
  });
  return search;
}

/** Step 3: Claude reads the profiles Nova Recruiter returned, picks the guest and drafts the invitation. */
export async function pickGuest(circleId: string, rows: Row[], search: { query: string; total: number | null; live: boolean }): Promise<Guest> {
  const { circle, open, needer, people } = openSeat(circleId);
  if (rows.length === 0) throw new NovaError("The search returned nobody. Try again with a broader need.");
  const candidates = rows.slice(0, 10).map((r) => {
    const p = toProfile(r);
    return { profileId: p.profileId, name: p.name, title: p.title, headline: p.headline, location: p.location, years: p.years, latest: r.latestExperience, education: r.latestEducation };
  });
  const pick = await structured({
    model: store.settings().models.writer,
    system: `You choose one outside guest for an Orbit circle and draft the invitation. Orbit places professionals in circles of 3 to 5 where everyone gives something and receives something. This circle is missing a giver for one member's need. You get search results from Nova Recruiter; read their careers and choose the one person who could best give what is missing.

The invitation is a draft a human will review; it is never sent automatically. Write it to the guest, first name only, in plain warm English: say which circle is waiting, that a member there needs what they know (be specific about what), that nobody is asking a favour because in a circle everyone also receives, and invite them to a 2-minute voice interview so Orbit can find who gives them what they need. No hype, no em dashes, no exclamation marks, no subject line, sign off as "The Orbit team".`,
    user: JSON.stringify(
      {
        circle: { name: circle.name, members: people.map((m) => ({ name: m.name, role: m.role })) },
        member_in_need: { name: needer.name, role: needer.role, need: open.text },
        candidates,
      },
      null,
      1,
    ),
    schema: PickSchema,
    maxTokens: 2500,
  });
  const chosen = rows.find((r) => str(r.profileId) === pick.profileId) ?? rows[0];
  const guest: Guest = {
    circleId,
    forMemberId: needer.id,
    needText: open.text,
    profile: toProfile(chosen),
    reason: pick.reason,
    couldGive: pick.could_give,
    invitation: pick.invitation,
    search: { ...search, ranAt: new Date().toISOString() },
  };
  store.saveGuests([...store.guests().filter((g) => g.circleId !== circleId), guest]);
  return guest;
}

/**
 * The whole run from inside the app: Claude writes the search, Nova Recruiter
 * runs it over MCP, Claude reads the results and picks the guest.
 */
export async function findGuest(origin: string, circleId: string, onStep?: (s: GuestSearchStep) => void): Promise<Guest> {
  const { circle } = openSeat(circleId);
  onStep?.("writing");
  const search = await writeGuestSearch(circleId);
  return withClient(origin, async (client) => {
    onStep?.("criteria");
    const drafted = await call(client, "agent_search_criteria", { message: search });
    const searchId = Number(drafted.searchId);
    const criteria = (drafted.searchCriteria ?? drafted.criteria ?? drafted.filter ?? {}) as Record<string, Record<string, unknown>>;
    if (!searchId) throw new NovaError("Nova Recruiter did not create a search.");
    // The agent's criteria need two fixes before they can be saved (see docs/mcp-tools.md).
    const general = { ...(criteria.general ?? {}) } as Record<string, unknown>;
    const title = str(general.searchName) || `Orbit guest for ${circle.name}`;
    delete general.searchName;
    if (Array.isArray(general.locations)) {
      general.locations = (general.locations as unknown[]).map((l) => (typeof l === "string" ? { value: l } : l));
    }
    await call(client, "search_update", {
      searchId,
      title: `Orbit · ${title}`.slice(0, 120),
      searchCriteria: {
        general,
        roles: criteria.roles ?? {},
        companies: criteria.companies ?? {},
        languages: criteria.languages ?? {},
        educations: criteria.educations ?? {},
      },
    });
    onStep?.("searching");
    const executed = await call(client, "search_execute", { searchId, limit: 10 });
    const rows = findRows(executed);
    const total = typeof executed.totalCount === "number" ? executed.totalCount : null;
    onStep?.("choosing");
    const guest = await pickGuest(circleId, rows, { query: search, total, live: true });
    onStep?.("done");
    return guest;
  });
}
