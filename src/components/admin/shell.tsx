"use client";

// The admin dashboard: everything behind Orbit that a user never sees.
import { Building2, CircleDot, Cog, Gauge, Mic, Network, PlayCircle, ScrollText, Search, Users } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { Settings } from "@/lib/types";
import { cx } from "../style";
import { Button, Field, Input, Select, Spinner, Switch, ToastProvider, useToast, Wordmark } from "../ui";
import { CirclesSection, MatchingSection, MembersSection, RecruiterSection } from "./community";
import { AgentSection, DemoSection, FormatSection, InterviewsSection } from "./interviews";
import { AdminCtx, Dot, money, Panel, Stat, useAdmin, when } from "./kit";
import type { AdminCopy, AdminCtxValue, AdminData, KeyInfo } from "./kit";

const ICONS: Record<string, typeof Gauge> = {
  overview: Gauge,
  interviews: ScrollText,
  format: CircleDot,
  agent: Mic,
  members: Users,
  circles: Network,
  matching: Building2,
  recruiter: Search,
  demo: PlayCircle,
  settings: Cog,
};

export function AdminApp({ copy }: { copy: AdminCopy }) {
  return (
    <ToastProvider>
      <Admin copy={copy} />
    </ToastProvider>
  );
}

function Admin({ copy }: { copy: AdminCopy }) {
  const toast = useToast();
  const router = useRouter();
  const params = useSearchParams();
  const section = params.get("tab") ?? "overview";
  const [data, setData] = useState<AdminData | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin", { cache: "no-store" });
      if (!res.ok) throw new Error("The admin data could not be loaded.");
      setData(await res.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  // Returning from Nova Recruiter's sign-in page.
  useEffect(() => {
    const nova = params.get("nova");
    if (!nova) return;
    toast(nova === "connected" ? "Nova Recruiter is connected." : nova, nova === "connected" ? "ok" : "error");
    router.replace("/admin?tab=recruiter");
  }, [params, router, toast]);

  const act: AdminCtxValue["act"] = useCallback(
    async (body, opts) => {
      setBusy(String(body.action));
      try {
        const res = await fetch("/api/admin", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
        const out = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(out.error ?? "Something went wrong.");
        if (out.members && out.circles) setData(out);
        if (!opts?.quiet) toast(opts?.toast ?? String(copy.saved_toast));
        return out;
      } catch (err) {
        toast(err instanceof Error ? err.message : "Something went wrong.", "error");
        return null;
      } finally {
        setBusy(null);
      }
    },
    [copy.saved_toast, toast],
  );

  const go = useCallback((s: string) => router.push(`/admin?tab=${s}`), [router]);
  const sections = copy.sections;
  const current = sections.find((s) => s.id === section) ?? sections[0];

  return (
    <div className="flex min-h-dvh bg-white text-[14px]">
      <aside className="sticky top-0 flex h-dvh w-[236px] shrink-0 flex-col border-r border-line bg-mist px-3 py-4">
        <Link href="/" className="px-2 text-lg" aria-label="Orbit home">
          <Wordmark />
        </Link>
        <nav className="mt-6 flex-1 space-y-0.5" aria-label="Admin sections">
          {sections.map((s) => {
            const Icon = ICONS[s.id] ?? Gauge;
            const on = s.id === current.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => go(s.id)}
                aria-current={on ? "page" : undefined}
                className={cx(
                  "flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left font-medium transition-colors duration-150",
                  on ? "bg-white text-ink shadow-[0_0_0_1px_rgb(0_0_0/0.08)]" : "text-dim hover:bg-black/[0.04] hover:text-ink",
                )}
              >
                <Icon className="size-4" strokeWidth={1.8} />
                {s.label}
              </button>
            );
          })}
        </nav>
        <div className="space-y-0.5 border-t border-line pt-3">
          {[
            ["/interview", "Open the interview"],
            ["/dashboard", "Open Nova House"],
          ].map(([href, label]) => (
            <Link key={href} href={href} className="flex h-9 items-center rounded-lg px-2.5 font-medium text-dim transition-colors hover:bg-black/[0.04] hover:text-ink">
              {label}
            </Link>
          ))}
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-[1120px] px-8 pb-24 pt-9">
          <h1 className="text-2xl font-semibold tracking-tight">{current.label}</h1>
          <p className="mt-1 text-[15px] text-dim">{current.description}</p>
          <div className="mt-8">
            {error ? (
              <p role="alert" className="rounded-xl bg-danger-wash px-4 py-3 text-danger">
                {error}
              </p>
            ) : !data ? (
              <div className="flex items-center gap-3 text-dim">
                <Spinner /> Loading
              </div>
            ) : (
              <AdminCtx.Provider value={{ data, copy: copy as unknown as Record<string, string>, busy, act, go, reload: load }}>
                {current.id === "overview" && <Overview />}
                {current.id === "interviews" && <InterviewsSection />}
                {current.id === "format" && <FormatSection />}
                {current.id === "agent" && <AgentSection />}
                {current.id === "members" && <MembersSection />}
                {current.id === "circles" && <CirclesSection />}
                {current.id === "matching" && <MatchingSection />}
                {current.id === "recruiter" && <RecruiterSection />}
                {current.id === "demo" && <DemoSection />}
                {current.id === "settings" && <SettingsSection />}
              </AdminCtx.Provider>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

// ---------- overview ----------

function Overview() {
  const { data, go, copy } = useAdmin();
  const s = data.stats;
  const spend = data.usage.reduce((sum, u) => sum + (u.cost ?? 0), 0);
  const demo = data.demo;
  const demoRoom = demo ? data.circles.find((c) => c.id === demo.pinnedCircleId) : null;
  const demoGuest = demo ? data.guests.find((g) => g.circleId === demo.pinnedCircleId) : null;
  const inHouse = demo ? data.members.some((m) => m.id === demo.memberId) : false;
  const checks: { ok: boolean; text: string; section: string }[] = [
    { ok: data.settings.anthropicKey.set, text: data.settings.anthropicKey.set ? "Claude API key is set" : "Claude API key is missing", section: "settings" },
    { ok: Boolean(data.agent.agentId), text: data.agent.agentId ? `Voice agent is live (${data.agent.voiceName}, ${data.agent.mode} guide)` : "Voice agent has not been pushed to ElevenLabs", section: "agent" },
    {
      ok: Boolean(demo?.enabled && demoRoom),
      text: demo?.enabled && demoRoom ? `Demo profile ${demo.name} is pinned to ${demoRoom.name}` : "No demo profile is pinned to a room",
      section: "demo",
    },
    { ok: !inHouse, text: inHouse ? "The demo member is already in the house: reset before going on stage" : "The demo member is outside the house, ready to walk in", section: "demo" },
    { ok: Boolean(demoGuest), text: demoGuest ? `Guest ${demoGuest.profile.name} waits in the lobby for the demo room` : "The demo room has no guest from Nova Recruiter", section: "recruiter" },
  ];
  return (
    <div className="space-y-6">
      <Panel>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-6 md:grid-cols-3 lg:grid-cols-6">
          <Stat value={data.members.length} label="members" />
          <Stat value={s ? `${s.complete}` : "0"} label="complete circles" />
          <Stat value={s ? `${s.open}` : "0"} label="circles with an open seat" />
          <Stat value={s ? `${s.membersInCircles} of ${s.members}` : "0"} label="dataset members placed" />
          <Stat value={data.interviews.length} label="interviews" />
          <Stat value={money(spend)} label="Claude spend on this machine" />
        </dl>
      </Panel>

      <Panel title="Ready for the stage" hint="What the five-minute demo needs, checked against the current data.">
        <ul className="divide-y divide-line">
          {checks.map((c) => (
            <li key={c.text} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
              <Dot ok={c.ok} />
              <span className="flex-1">{c.text}</span>
              <button type="button" onClick={() => go(c.section)} className="text-[13px] font-medium text-dim underline decoration-line-strong underline-offset-4 hover:text-ink">
                Open
              </button>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel
        title="Recent interviews"
        actions={
          <Button size="sm" variant="secondary" onClick={() => go("interviews")}>
            See all
          </Button>
        }
      >
        {data.interviews.length === 0 ? (
          <p className="text-dim">{copy.empty_interviews}</p>
        ) : (
          <ul className="divide-y divide-line">
            {data.interviews.slice(0, 5).map((iv) => (
              <li key={iv.id} className="flex items-center gap-4 py-2.5 first:pt-0 last:pb-0">
                <span className="w-40 truncate font-medium">{iv.member?.name ?? (iv.note || "Unnamed")}</span>
                <span className="w-16 text-dim">{iv.channel}</span>
                <span className="flex-1 truncate text-dim">{iv.member?.role ?? "No card yet"}</span>
                <span className="text-dim">{iv.circleId ? data.circles.find((c) => c.id === iv.circleId)?.name : iv.status}</span>
                <span className="tabular w-28 text-right text-dim">{when(iv.startedAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

// ---------- settings ----------

function SettingsSection() {
  const { data, act, busy, copy } = useAdmin();
  const [claudeKey, setClaudeKey] = useState("");
  const [elevenKey, setElevenKey] = useState("");
  const [models, setModels] = useState(data.settings.models);
  const tasks: [keyof Settings["models"], string, string][] = [
    ["live", "Live card during the call", "Runs after every answer; keep it fast."],
    ["profile", "Final card and survey row", "Runs once, when the call ends."],
    ["judge", "Link judging and placement", "Decides whether an offer truly meets a need."],
    ["writer", "Summaries, briefs and invitations", "Everything a member reads."],
  ];
  const price = (id: string) => {
    const m = data.models.find((x) => x.id === id);
    return m ? `$${m.in} in, $${m.out} out per million tokens` : "";
  };
  const keyRow = (which: "anthropic" | "elevenlabs", info: KeyInfo, value: string, set: (v: string) => void, extra?: ReactNode) => (
    <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
      <Field
        label={which === "anthropic" ? "Claude API key" : "ElevenLabs API key"}
        hint={
          info.set
            ? `In use: ${info.masked}, from ${info.source === "admin" ? "this dashboard" : ".env"}.`
            : which === "elevenlabs"
              ? "None set. Orbit uses the ElevenLabs CLI signed in on this machine."
              : "None set. Add one here or as ANTHROPIC_API_KEY in .env."
        }
      >
        <Input type="password" autoComplete="off" value={value} onChange={(e) => set(e.target.value)} placeholder={which === "anthropic" ? "sk-ant-…" : "Paste a key to use the REST API instead of the CLI"} />
      </Field>
      <div className="flex gap-2 md:pb-[26px]">
        <Button size="md" disabled={!value.trim()} busy={busy === "key"} onClick={async () => (await act({ action: "key", which, value })) && set("")}>
          Save key
        </Button>
        {info.source === "admin" && (
          <Button variant="secondary" onClick={() => act({ action: "key", which, value: "" }, { toast: "Key removed from this dashboard." })}>
            Remove
          </Button>
        )}
        {extra}
      </div>
    </div>
  );
  return (
    <div className="space-y-6">
      <Panel title="API keys" hint={copy.key_hint}>
        <div className="space-y-6">
          {keyRow(
            "anthropic",
            data.settings.anthropicKey,
            claudeKey,
            setClaudeKey,
            <Button
              variant="secondary"
              busy={busy === "key_test"}
              disabled={!data.settings.anthropicKey.set}
              onClick={async () => {
                const out = await act<{ ok?: boolean }>({ action: "key_test" }, { quiet: true });
                if (out?.ok) void act({ action: "settings" }, { toast: "The Claude key works." });
              }}
            >
              Test
            </Button>,
          )}
          {keyRow("elevenlabs", data.settings.elevenKey, elevenKey, setElevenKey)}
        </div>
      </Panel>

      <Panel
        title="Claude models"
        hint="One model per kind of work. Haiku keeps tests and rehearsals cheap; move a task to Sonnet or Opus for the stage if it needs it."
        actions={
          <Button size="sm" busy={busy === "settings"} onClick={() => act({ action: "settings", models })}>
            Save
          </Button>
        }
      >
        <div className="grid gap-5 md:grid-cols-2">
          {tasks.map(([key, label, hint]) => (
            <Field key={key} label={label} hint={`${hint} ${price(models[key])}`}>
              <Select value={models[key]} onChange={(e) => setModels({ ...models, [key]: e.target.value })}>
                {data.models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </Select>
            </Field>
          ))}
        </div>
      </Panel>

      <Panel title="Rehearsal" hint="Shortcuts for working on the product. Switch them off before the stage run.">
        <div className="flex items-center justify-between gap-6">
          <div>
            <p className="font-medium">“Skip the interview” button in the lobby</p>
            <p className="mt-1 text-[13px] text-dim">Uses the saved demo answers and goes straight to Nova House, without the call or the placement steps.</p>
          </div>
          <Switch
            checked={data.settings.skipButton}
            onChange={(skipButton) => act({ action: "settings", skipButton }, { toast: skipButton ? "The lobby shows the skip button." : "The skip button is hidden." })}
            label="Show the skip button in the lobby"
          />
        </div>
      </Panel>

      <Panel title="Claude usage on this machine" hint="Counted locally from every call Orbit makes. Costs are estimates from list prices.">
        {data.usage.length === 0 ? (
          <p className="text-dim">No calls yet.</p>
        ) : (
          <table className="w-full text-left">
            <thead className="text-[13px] text-dim">
              <tr>
                {["Model", "Calls", "Input", "Cached input", "Output", "Estimated cost"].map((h, i) => (
                  <th key={h} className={cx("pb-2 font-medium", i > 0 && "text-right")}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular divide-y divide-line">
              {data.usage.map((u) => (
                <tr key={u.model}>
                  <td className="py-2 font-medium">{data.models.find((m) => m.id === u.model)?.label ?? u.model}</td>
                  <td className="py-2 text-right">{u.calls.toLocaleString("en-GB")}</td>
                  <td className="py-2 text-right">{(u.input + u.cacheWrite).toLocaleString("en-GB")}</td>
                  <td className="py-2 text-right">{u.cacheRead.toLocaleString("en-GB")}</td>
                  <td className="py-2 text-right">{u.output.toLocaleString("en-GB")}</td>
                  <td className="py-2 text-right">{u.cost == null ? "unknown" : money(u.cost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </div>
  );
}
