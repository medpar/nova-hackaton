"use client";

// Admin sections about the interview itself: past interviews, the format, the voice agent, the stage demo.
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { AgentConfig, DemoConfig, InterviewFormat, Stage } from "@/lib/types";
import { GiveGetCard } from "../give-get-card";
import { buttonClass, cx, plain } from "../style";
import { Button, Dialog, Field, Input, Segmented, Select, Switch, Textarea } from "../ui";
import { KeyValues, Lines, MemberEditor, Panel, Range, useAdmin, when } from "./kit";

// ---------- interviews ----------

export function InterviewsSection() {
  const { data, act, busy, copy } = useAdmin();
  const list = [...data.interviews].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const [openId, setOpenId] = useState<string | null>(list[0]?.id ?? null);
  const [confirm, setConfirm] = useState(false);
  const iv = list.find((i) => i.id === openId) ?? list[0] ?? null;

  if (!iv) {
    return (
      <Panel>
        <p className="text-dim">{copy.empty_interviews}</p>
        <Link href="/interview" className={cx(buttonClass("primary", "sm"), "mt-4")}>
          Start an interview
        </Link>
      </Panel>
    );
  }
  const circle = iv.circleId ? data.circles.find((c) => c.id === iv.circleId) : null;
  return (
    <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
      <ul className="space-y-1 self-start">
        {list.map((i) => (
          <li key={i.id}>
            <button
              type="button"
              onClick={() => setOpenId(i.id)}
              className={cx("w-full rounded-xl px-3.5 py-2.5 text-left transition-colors", i.id === iv.id ? "bg-fog" : "hover:bg-mist")}
            >
              <span className="block font-medium">{i.member?.name ?? (i.note || "Unnamed")}</span>
              <span className="block text-[13px] text-dim">
                {when(i.startedAt)}, {i.channel}, {i.status}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div className="space-y-6">
        <Panel
          title={iv.member?.name ?? "Interview"}
          hint={`${iv.transcript.length} turns by ${iv.channel}, started ${when(iv.startedAt)}. ${circle ? `Placed in ${circle.name}.` : iv.status === "failed" ? iv.note : "Not placed in a circle."}`}
          actions={
            <>
              {circle && (
                <Link href={`/circle?interview=${iv.id}`} className={buttonClass("secondary", "sm")}>
                  Open the room
                </Link>
              )}
              <Button size="sm" variant="secondary" busy={busy === "interview_reprofile"} onClick={() => act({ action: "interview_reprofile", id: iv.id }, { toast: "Card rebuilt from the transcript." })}>
                Rebuild the card
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirm(true)}>
                Delete
              </Button>
            </>
          }
        >
          <div className="grid gap-8 xl:grid-cols-2">
            <div>
              <h3 className="text-sm font-medium">Transcript</h3>
              <ol className="mt-3 max-h-[520px] space-y-2.5 overflow-y-auto pr-2">
                {iv.transcript.map((t, i) => (
                  <li key={i} className={cx("max-w-[88%] rounded-2xl px-3.5 py-2 leading-snug", t.role === "agent" ? "bg-fog" : "ml-auto bg-ink text-white")}>
                    {t.text}
                  </li>
                ))}
                {iv.transcript.length === 0 && <li className="text-dim">Nothing was said.</li>}
              </ol>
            </div>
            <GiveGetCard member={iv.member} needsLabel="Needs" givesLabel="Can give" empty="No card was built from this interview." />
          </div>
        </Panel>
        {iv.row && (
          <Panel title="Survey row" hint="The same columns as the organisers' respuestas table, filled from what was said.">
            <KeyValues row={iv.row} />
          </Panel>
        )}
      </div>

      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Delete this interview?">
        <p className="text-dim">The transcript and its survey row are removed. The member stays in their circle until the demo is reset.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirm(false)}>
            Keep it
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              setConfirm(false);
              await act({ action: "interview_delete", id: iv.id }, { toast: "Interview deleted." });
            }}
          >
            Delete interview
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

// ---------- format ----------

const SECTION_LABELS: [keyof InterviewFormat["prompt_sections"], string][] = [
  ["personality", "Personality"],
  ["environment", "Environment"],
  ["tone", "Tone"],
  ["goal", "Goal"],
  ["guardrails", "Guardrails"],
  ["community_context", "Community context"],
];

export function FormatSection() {
  const { data, act, busy, go } = useAdmin();
  const [f, setF] = useState<InterviewFormat | null>(data.format);
  const [open, setOpen] = useState<string | null>(null);
  if (!f) return <Panel>No interview format is saved in data/interview-format.json.</Panel>;
  const stage = (i: number, patch: Partial<Stage>) => setF({ ...f, stages: f.stages.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const demoCount = f.stages.filter((s) => s.demo).length;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-mist px-5 py-3">
        <p className="text-dim">Changes reach the voice agent when you push them from Voice agent. The typed interview uses them right away.</p>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => go("agent")}>
            Go to Voice agent
          </Button>
          <Button size="sm" busy={busy === "format"} onClick={() => act({ action: "format", format: f })}>
            Save format
          </Button>
        </div>
      </div>

      <Panel title="Opening and closing">
        <div className="grid gap-5 md:grid-cols-[200px_1fr]">
          <Field label="Interviewer name">
            <Input value={f.agent_name} onChange={(e) => setF({ ...f, agent_name: e.target.value })} />
          </Field>
          <Field label="First thing the interviewer says">
            <Textarea rows={2} value={f.first_message} onChange={(e) => setF({ ...f, first_message: e.target.value })} />
          </Field>
          <span />
          <Field label="Closing line">
            <Textarea rows={2} value={f.closing_message} onChange={(e) => setF({ ...f, closing_message: e.target.value })} />
          </Field>
        </div>
      </Panel>

      <Panel title="Stages" hint={`${f.stages.length} stages in the full interview, ${demoCount} in the short demo interview. Each stage fills columns of the survey row.`}>
        <ol className="divide-y divide-line">
          {f.stages.map((s, i) => (
            <li key={s.id} className="py-3 first:pt-0 last:pb-0">
              <button type="button" onClick={() => setOpen(open === s.id ? null : s.id)} aria-expanded={open === s.id} className="flex w-full items-center gap-3 text-left">
                <span className="tabular w-5 text-dim">{i + 1}</span>
                <span className="flex-1">
                  <span className="font-medium">{s.title}</span>
                  <span className="block truncate text-[13px] text-dim">{s.ask}</span>
                </span>
                {s.demo && <span className="text-[13px] text-nova-deep">In the demo</span>}
                <ChevronDown className={cx("size-4 text-dim transition-transform duration-200", open === s.id && "rotate-180")} />
              </button>
              {open === s.id && (
                <div className="mt-4 grid gap-4 pl-8 md:grid-cols-2">
                  <Field label="Stage title">
                    <Input value={s.title} onChange={(e) => stage(i, { title: e.target.value })} />
                  </Field>
                  <div className="flex items-end pb-2">
                    <Switch checked={s.demo} onChange={(v) => stage(i, { demo: v })} label="Ask this in the short demo interview" />
                  </div>
                  <Field label="Question" className="md:col-span-2">
                    <Textarea rows={2} value={s.ask} onChange={(e) => stage(i, { ask: e.target.value })} />
                  </Field>
                  <Field label="Follow-ups" hint="One per line. The interviewer uses one only when the answer is thin.">
                    <Lines rows={4} value={s.follow_ups} onChange={(v) => stage(i, { follow_ups: v })} />
                  </Field>
                  <Field label="Listen for" hint="One per line. What the card needs from this answer.">
                    <Lines rows={4} value={s.listen_for} onChange={(v) => stage(i, { listen_for: v })} />
                  </Field>
                  <Field label="Survey columns this stage fills" hint="Column names from respuestas, one per line." className="md:col-span-2">
                    <Lines rows={3} value={s.survey_columns} onChange={(v) => stage(i, { survey_columns: v })} />
                  </Field>
                </div>
              )}
            </li>
          ))}
        </ol>
      </Panel>

      <Panel title="How the interviewer behaves" hint="The six sections of the agent's system prompt.">
        <div className="space-y-5">
          {SECTION_LABELS.map(([key, label]) => (
            <Field key={key} label={label}>
              <Textarea rows={6} className="font-mono text-[13px] leading-relaxed" value={f.prompt_sections[key]} onChange={(e) => setF({ ...f, prompt_sections: { ...f.prompt_sections, [key]: e.target.value } })} />
            </Field>
          ))}
        </div>
      </Panel>
    </div>
  );
}

// ---------- voice agent ----------

export function AgentSection() {
  const { data, act, busy, copy } = useAdmin();
  const [a, setA] = useState<AgentConfig>(data.agent);
  const [showPrompt, setShowPrompt] = useState(false);
  const set = (patch: Partial<AgentConfig>) => setA({ ...a, ...patch });
  const dirty = JSON.stringify(a) !== JSON.stringify(data.agent);
  const save = (push: boolean) => act({ action: "agent", agent: a, push }, { toast: push ? copy.pushed_toast : undefined });
  return (
    <div className="space-y-6">
      <Panel
        title={a.agentId ? "Live on ElevenLabs" : "Not on ElevenLabs yet"}
        hint={a.agentId ? `Agent ${a.agentId}, last pushed ${when(a.lastPushedAt)}.${dirty ? " You have changes that are not saved." : ""}` : "Push once to create the agent."}
        actions={
          <>
            <Button size="sm" variant="secondary" disabled={!dirty} busy={busy === "agent"} onClick={() => save(false)}>
              Save
            </Button>
            <Button size="sm" busy={busy === "agent"} onClick={() => save(true)}>
              {copy.push_agent_action}
            </Button>
          </>
        }
      >
        <div className="grid gap-x-6 gap-y-5 md:grid-cols-2">
          <Field label="Interview length" hint="The demo guide asks only the stages marked for the demo.">
            <div>
              <Segmented
                value={a.mode}
                onChange={(mode) => set({ mode })}
                options={[
                  { value: "demo", label: "Short demo" },
                  { value: "full", label: "Full interview" },
                ]}
              />
            </div>
          </Field>
          <Field label="Voice" hint={data.voices.find((v) => v.id === a.voiceId)?.note}>
            <Select value={a.voiceId} onChange={(e) => set({ voiceId: e.target.value, voiceName: data.voices.find((v) => v.id === e.target.value)?.name ?? a.voiceName })}>
              {data.voices.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Model that runs the conversation" hint="Any LLM id ElevenLabs accepts for agents.">
            <Input value={a.llm} onChange={(e) => set({ llm: e.target.value })} />
          </Field>
          <Field label="Speech model">
            <Input value={a.ttsModel} onChange={(e) => set({ ttsModel: e.target.value })} />
          </Field>
          <Range label="Stability" hint="Lower is more expressive, higher is steadier." value={a.stability} min={0} max={1} step={0.05} onChange={(stability) => set({ stability })} />
          <Range label="Similarity" value={a.similarity} min={0} max={1} step={0.05} onChange={(similarity) => set({ similarity })} />
          <Range label="Speed" value={a.speed} min={0.7} max={1.2} step={0.05} onChange={(speed) => set({ speed })} />
          <Field label="How quickly it takes its turn">
            <Select value={a.turnEagerness} onChange={(e) => set({ turnEagerness: e.target.value as AgentConfig["turnEagerness"] })}>
              <option value="patient">Patient</option>
              <option value="normal">Normal</option>
              <option value="eager">Eager</option>
            </Select>
          </Field>
          <Field label="Seconds of silence before it speaks again">
            <Input type="number" min={1} max={30} value={a.turnTimeout} onChange={(e) => set({ turnTimeout: Number(e.target.value) })} />
          </Field>
          <Field label="Longest call, in seconds">
            <Input type="number" min={60} max={1800} step={30} value={a.maxDurationSeconds} onChange={(e) => set({ maxDurationSeconds: Number(e.target.value) })} />
          </Field>
        </div>
      </Panel>

      <Panel
        title="System prompt"
        hint={`Composed from the interview format for the ${data.agent.mode === "demo" ? "short demo" : "full"} interview, ${data.prompt.length.toLocaleString("en-GB")} characters.`}
        actions={
          <Button size="sm" variant="secondary" onClick={() => setShowPrompt(!showPrompt)}>
            {showPrompt ? "Hide" : "Show"}
          </Button>
        }
      >
        {showPrompt ? (
          <pre className="max-h-[560px] overflow-auto whitespace-pre-wrap rounded-xl bg-mist p-4 font-mono text-[12.5px] leading-relaxed">{data.prompt}</pre>
        ) : (
          <p className="text-dim">Edit it in Interview format, then push it here.</p>
        )}
      </Panel>
    </div>
  );
}

// ---------- demo ----------

export function DemoSection() {
  const { data, act, busy } = useAdmin();
  const [d, setD] = useState<DemoConfig | null>(data.demo);
  if (!d) return <Panel>No demo profile yet. Build one with npm run demo -- build.</Panel>;
  const byId = new Map([...data.members, d.member].map((m) => [m.id, m]));
  const inHouse = data.members.some((m) => m.id === d.memberId);
  const room = data.circles.find((c) => c.id === d.pinnedCircleId);
  const stageTitle = (id: string) => data.format?.stages.find((s) => s.id === id)?.title ?? id;
  const item = (m: string, id: string, kind: "offers" | "needs") => plain(byId.get(m)?.[kind].find((x) => x.id === id)?.text) || id;
  return (
    <div className="space-y-6">
      <Panel
        title={inHouse ? `${d.name} is in the house` : `${d.name} is outside, ready to walk in`}
        hint={
          inHouse
            ? "A rehearsal left the demo member in a room. Reset before the stage run so the interview places them again."
            : "The next interview that ends is placed in the pinned room, whatever the judge finds."
        }
        actions={
          <>
            <Link href="/interview" className={buttonClass("secondary", "sm")}>
              Open the interview
            </Link>
            <Button size="sm" variant={inHouse ? "primary" : "secondary"} busy={busy === "demo_reset"} onClick={() => act({ action: "demo_reset" }, { toast: "Demo reset. The room is as it was." })}>
              Reset the demo
            </Button>
            <Button size="sm" busy={busy === "demo"} onClick={() => act({ action: "demo", demo: d })}>
              Save
            </Button>
          </>
        }
      >
        <div className="grid gap-5 md:grid-cols-3">
          <div className="flex items-end pb-2">
            <Switch checked={d.enabled} onChange={(enabled) => setD({ ...d, enabled })} label="Pin the stage interview to a room" />
          </div>
          <Field label="Name on stage">
            <Input value={d.name} onChange={(e) => setD({ ...d, name: e.target.value, member: { ...d.member, name: e.target.value } })} />
          </Field>
          <Field label="Pinned room" hint={room ? `${room.memberIds.length} members, ${room.status === "open" ? "one seat open" : "complete"}` : "This room no longer exists."}>
            <Select value={d.pinnedCircleId} onChange={(e) => setD({ ...d, pinnedCircleId: e.target.value })}>
              {data.circles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id} {c.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Panel>

      <Panel title="What to say on stage" hint="Rehearsed answers, one per question of the short interview. Saying these leads the extraction to the card below.">
        <ol className="space-y-4">
          {d.rehearsedAnswers.map((r, i) => (
            <li key={r.stageId}>
              <Field label={`${i + 1}. ${stageTitle(r.stageId)}`}>
                <Textarea rows={2} value={r.answer} onChange={(e) => setD({ ...d, rehearsedAnswers: d.rehearsedAnswers.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)) })} />
              </Field>
            </li>
          ))}
        </ol>
      </Panel>

      <Panel title="The demo member's card" hint="Used when the saved interview is replayed, and as the fallback if live extraction fails.">
        <MemberEditor member={d.member} onChange={(member) => setD({ ...d, member })} />
      </Panel>

      <Panel title="Links the room gains" hint="Prepared with the judge's reasons. On stage they are matched to whatever the live card says.">
        <ul className="divide-y divide-line">
          {d.links.map((l, i) => (
            <li key={i} className="py-3 first:pt-0 last:pb-0">
              <p className="font-medium">
                {byId.get(l.from)?.name ?? l.from} gives {byId.get(l.to)?.name ?? l.to}
              </p>
              <p className="mt-0.5 text-dim">
                {item(l.from, l.offerId, "offers")} <span className="text-faint">meets</span> {item(l.to, l.needId, "needs")}
              </p>
              <Textarea className="mt-2" rows={2} value={l.reason} onChange={(e) => setD({ ...d, links: d.links.map((x, j) => (j === i ? { ...x, reason: e.target.value } : x)) })} />
            </li>
          ))}
        </ul>
      </Panel>

      {d.circle && (
        <Panel title="The room after the demo member joins">
          <div className="space-y-5">
            <Field label="Room name">
              <Input value={d.circle.name} onChange={(e) => setD({ ...d, circle: { ...d.circle!, name: e.target.value } })} />
            </Field>
            <Field label="Summary">
              <Textarea rows={4} value={d.circle.summary} onChange={(e) => setD({ ...d, circle: { ...d.circle!, summary: e.target.value } })} />
            </Field>
            <Field label="Meeting title">
              <Input value={d.circle.meeting.title} onChange={(e) => setD({ ...d, circle: { ...d.circle!, meeting: { ...d.circle!.meeting, title: e.target.value } } })} />
            </Field>
            <Field label="Agenda" hint="One item per line.">
              <Lines rows={3} value={d.circle.meeting.agenda} onChange={(agenda) => setD({ ...d, circle: { ...d.circle!, meeting: { ...d.circle!.meeting, agenda } } })} />
            </Field>
          </div>
        </Panel>
      )}

      <Panel title="Saved interview" hint="Played by “Play the saved interview” in the lobby when the microphone or the network fails on stage.">
        <ol className="max-h-[420px] space-y-2.5 overflow-y-auto pr-2">
          {d.transcript.map((t, i) => (
            <li key={i} className={cx("max-w-[80%] rounded-2xl px-3.5 py-2 leading-snug", t.role === "agent" ? "bg-fog" : "ml-auto bg-ink text-white")}>
              {t.text}
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  );
}
