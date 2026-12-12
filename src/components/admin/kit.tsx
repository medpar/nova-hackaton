"use client";

// Shared pieces of the admin dashboard: the data context and small layout parts.
import { Plus, X } from "lucide-react";
import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import type { SolveStats } from "@/lib/matching";
import { NEED_KINDS, OFFER_KINDS } from "@/lib/types";
import type { AgentConfig, Circle, DemoConfig, Guest, Interview, InterviewFormat, Member, Settings } from "@/lib/types";
import { cx } from "../style";
import { Field, Input, Select, Textarea } from "../ui";

export type KeyInfo = { set: boolean; source: "admin" | "env" | "none"; masked: string };
export type AdminData = {
  settings: { models: Settings["models"]; matching: Settings["matching"]; skipButton: boolean; anthropicKey: KeyInfo; elevenKey: KeyInfo };
  models: { id: string; label: string; in: number; out: number }[];
  usage: { model: string; calls: number; input: number; output: number; cacheRead: number; cacheWrite: number; cost: number | null }[];
  format: InterviewFormat | null;
  agent: AgentConfig;
  prompt: string;
  voices: { id: string; name: string; note: string }[];
  members: Member[];
  circles: Circle[];
  linkCount: number;
  stats: (SolveStats & { members: number; computedAt: string }) | null;
  interviews: Interview[];
  demo: DemoConfig | null;
  guests: Guest[];
};

export type AdminCopy = { sections: { id: string; label: string; description: string }[] } & Record<string, unknown>;

export type AdminCtxValue = {
  data: AdminData;
  copy: Record<string, string>;
  busy: string | null;
  /** Runs an admin action; resolves with the response (which carries the fresh bundle). */
  act: <T = AdminData>(body: Record<string, unknown>, opts?: { toast?: string; quiet?: boolean }) => Promise<T | null>;
  reload: () => Promise<void>;
  go: (section: string) => void;
};
export const AdminCtx = createContext<AdminCtxValue | null>(null);
export const useAdmin = () => useContext(AdminCtx)!;

export function Panel({ title, hint, actions, children, className }: { title?: string; hint?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx("rounded-2xl border border-line bg-white", className)}>
      {(title || actions) && (
        <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
          <div className="min-w-0">
            {title && <h2 className="text-[15px] font-semibold">{title}</h2>}
            {hint && <p className="mt-0.5 max-w-[75ch] text-[13px] leading-snug text-dim">{hint}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div>
      <dd className="tabular text-[28px] font-semibold leading-none tracking-[-0.03em]">{value}</dd>
      <dt className="mt-1.5 text-[13px] text-dim">{label}</dt>
    </div>
  );
}

export function Dot({ ok }: { ok: boolean }) {
  return <span className={cx("inline-block size-2 shrink-0 rounded-full", ok ? "bg-nova" : "bg-amber")} aria-label={ok ? "Ready" : "Needs attention"} />;
}

export const when = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "never";

export const money = (n: number) => (n < 0.01 ? "under $0.01" : `$${n.toFixed(2)}`);

/** A textarea that edits a list, one item per line. */
export function Lines({ value, onChange, rows = 3, placeholder }: { value: string[]; onChange: (v: string[]) => void; rows?: number; placeholder?: string }) {
  return <Textarea rows={rows} placeholder={placeholder} value={value.join("\n")} onChange={(e) => onChange(e.target.value.split("\n"))} onBlur={() => onChange(value.map((v) => v.trim()).filter(Boolean))} />;
}

export function Range({ label, hint, value, min, max, step, onChange }: { label: string; hint?: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  return (
    <Field label={`${label}: ${value}`} hint={hint}>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-9 w-full accent-[var(--color-ink)]" />
    </Field>
  );
}

/** A list of survey-style key/value pairs, empty values left out. */
export function KeyValues({ row }: { row: Record<string, unknown> }) {
  const entries = Object.entries(row).filter(([, v]) => v !== "" && v != null);
  return (
    <dl className="divide-y divide-line text-[13px]">
      {entries.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[minmax(0,220px)_1fr] gap-4 py-1.5">
          <dt className="truncate font-mono text-[12px] text-dim" title={k}>
            {k}
          </dt>
          <dd className="break-words">{String(v)}</dd>
        </div>
      ))}
    </dl>
  );
}

type Item = { id: string; text: string; kind: string };

function ItemList<T extends Item>({ title, items, kinds, prefix, onChange }: { title: string; items: T[]; kinds: readonly string[]; prefix: string; onChange: (items: T[]) => void }) {
  const add = () => {
    let i = 1;
    while (items.some((it) => it.id === `${prefix}${i}`)) i++;
    onChange([...items, { id: `${prefix}${i}`, text: "", kind: kinds[kinds.length - 1] } as T]);
  };
  return (
    <div>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">{title}</h3>
        <button type="button" onClick={add} className="flex items-center gap-1 text-[13px] font-medium text-dim hover:text-ink">
          <Plus className="size-3.5" /> Add
        </button>
      </div>
      <ul className="mt-2 space-y-2">
        {items.map((it, i) => (
          <li key={it.id} className="grid grid-cols-[1fr_180px_auto] items-start gap-2">
            <Textarea rows={2} value={it.text} onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} />
            <Select value={it.kind} onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, kind: e.target.value } : x)))}>
              {kinds.map((k) => (
                <option key={k} value={k}>
                  {k.replace(/_/g, " ")}
                </option>
              ))}
            </Select>
            <button type="button" aria-label={`Remove ${title.toLowerCase()} ${i + 1}`} onClick={() => onChange(items.filter((_, j) => j !== i))} className="grid size-10 place-items-center rounded-lg text-dim hover:bg-fog hover:text-ink">
              <X className="size-4" />
            </button>
          </li>
        ))}
        {items.length === 0 && <li className="text-[13px] text-dim">None yet.</li>}
      </ul>
    </div>
  );
}

/** Edits a give/get card. Links are judged again the next time matching runs. */
export function MemberEditor({ member, onChange }: { member: Member; onChange: (m: Member) => void }) {
  const text = (key: "name" | "role" | "city" | "area" | "headline" | "situation" | "wantsToMeet", label: string, rows?: number) => (
    <Field label={label}>
      {rows ? (
        <Textarea rows={rows} value={member[key]} onChange={(e) => onChange({ ...member, [key]: e.target.value })} />
      ) : (
        <Input value={member[key]} onChange={(e) => onChange({ ...member, [key]: e.target.value })} />
      )}
    </Field>
  );
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        {text("name", "Name")}
        {text("role", "Role")}
        {text("city", "City")}
        {text("area", "Area")}
      </div>
      {text("headline", "Headline", 2)}
      {text("situation", "Situation", 2)}
      <ItemList title="Needs" items={member.needs} kinds={NEED_KINDS} prefix="n" onChange={(needs) => onChange({ ...member, needs })} />
      <ItemList title="Can give" items={member.offers} kinds={OFFER_KINDS} prefix="o" onChange={(offers) => onChange({ ...member, offers })} />
      {text("wantsToMeet", "Wants to meet", 2)}
    </div>
  );
}
