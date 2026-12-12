"use client";

// Admin sections about the community: members, circles, matching, and guests from Nova Recruiter.
import { X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { SolveStats } from "@/lib/matching";
import type { Circle, Guest, Link as GiveLink, Member, Settings } from "@/lib/types";
import { CircleDiagram } from "../circle-diagram";
import { buttonClass, cx, plain } from "../style";
import { Avatar, Button, Dialog, Field, Input, Segmented, Select, Spinner, Switch, Textarea, useToast } from "../ui";
import { Dot, KeyValues, Lines, MemberEditor, Panel, Stat, useAdmin, when } from "./kit";

// ---------- members ----------

type MemberDetail = { row: Record<string, unknown> | null; history: Record<string, unknown>[]; links: GiveLink[] };

export function MembersSection() {
  const { data, act, busy } = useAdmin();
  const [q, setQ] = useState("");
  const [show, setShow] = useState<"all" | "interview" | "unplaced">("all");
  const [edit, setEdit] = useState<Member | null>(null);
  const [detail, setDetail] = useState<MemberDetail | null>(null);
  const circleOf = useMemo(() => {
    const map = new Map<string, Circle>();
    for (const c of data.circles) for (const id of c.memberIds) map.set(id, c);
    return map;
  }, [data.circles]);
  const names = useMemo(() => new Map(data.members.map((m) => [m.id, m.name])), [data.members]);
  const needle = q.trim().toLowerCase();
  const rows = data.members.filter(
    (m) =>
      (show === "all" || (show === "interview" ? m.source === "interview" : !circleOf.has(m.id))) &&
      (!needle || `${m.id} ${m.name} ${m.role} ${m.city} ${m.area} ${m.headline}`.toLowerCase().includes(needle)),
  );
  const editId = edit?.id;
  useEffect(() => {
    if (!editId) return;
    let live = true;
    setDetail(null);
    fetch(`/api/admin?member=${editId}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => live && setDetail(d))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [editId]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Input className="h-10 max-w-xs" placeholder="Search by name, role, city or id" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search members" />
        <Segmented
          size="sm"
          value={show}
          onChange={setShow}
          options={[
            { value: "all", label: `All ${data.members.length}` },
            { value: "interview", label: "From interviews" },
            { value: "unplaced", label: "Not in a circle" },
          ]}
        />
        <span className="text-dim">{rows.length} shown</span>
      </div>
      <div className="overflow-hidden rounded-2xl border border-line">
        <table className="w-full text-left">
          <thead className="bg-mist text-[13px] text-dim">
            <tr>
              {["Member", "Role", "City", "Needs", "Gives", "Circle"].map((h) => (
                <th key={h} className="px-4 py-2.5 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((m) => (
              <tr key={m.id} onClick={() => setEdit(m)} className="cursor-pointer transition-colors hover:bg-mist">
                <td className="px-4 py-2">
                  <span className="flex items-center gap-2.5">
                    <Avatar id={m.id} name={m.name} size={28} />
                    <span className="font-medium">{m.name}</span>
                    <span className="tabular text-[12px] text-faint">{m.id}</span>
                  </span>
                </td>
                <td className="max-w-[260px] truncate px-4 py-2 text-dim">{m.role}</td>
                <td className="px-4 py-2 text-dim">{m.city}</td>
                <td className="tabular px-4 py-2">{m.needs.length}</td>
                <td className="tabular px-4 py-2">{m.offers.length}</td>
                <td className="max-w-[220px] truncate px-4 py-2 text-dim">{circleOf.get(m.id)?.name ?? "None"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="px-4 py-6 text-dim">Nobody matches that search.</p>}
      </div>

      <Dialog open={Boolean(edit)} onClose={() => setEdit(null)} title={edit ? `${edit.name}, ${edit.id}` : ""} wide>
        {edit && (
          <div className="max-h-[70vh] space-y-7 overflow-y-auto pr-2">
            <MemberEditor member={edit} onChange={setEdit} />
            {!detail ? (
              <Spinner />
            ) : (
              <>
                {detail.links.length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium">Judged links</h3>
                    <ul className="mt-2 space-y-1.5 text-[13px]">
                      {detail.links.map((l, i) => (
                        <li key={i} className="text-dim">
                          <span className="font-medium text-ink">
                            {l.from === edit.id ? `Gives ${names.get(l.to) ?? l.to}` : `Receives from ${names.get(l.from) ?? l.from}`}
                          </span>{" "}
                          (score {l.score}): {l.reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {detail.history.length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium">Work history from the dataset</h3>
                    <ul className="mt-2 space-y-1 text-[13px]">
                      {detail.history.map((h, i) => (
                        <li key={i}>
                          <span className="font-medium">{String(h.puesto)}</span>, {String(h.empresa)} ({String(h.empresa_id)}), {String(h.inicio)} to {h.actual === "Sí" ? "today" : String(h.fin)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {detail.row && (
                  <div>
                    <h3 className="mb-2 text-sm font-medium">Survey row</h3>
                    <KeyValues row={detail.row} />
                  </div>
                )}
              </>
            )}
          </div>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setEdit(null)}>
            Close
          </Button>
          <Button
            busy={busy === "member"}
            onClick={async () => {
              if (edit && (await act({ action: "member", member: edit }))) setEdit(null);
            }}
          >
            Save card
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

// ---------- circles ----------

export function CirclesSection() {
  const { data, act, busy } = useAdmin();
  const [show, setShow] = useState<"all" | "complete" | "open">("all");
  const [openId, setOpenId] = useState<string>(data.demo?.pinnedCircleId ?? data.circles[0]?.id ?? "");
  const list = data.circles.filter((c) => show === "all" || c.status === show);
  const saved = data.circles.find((c) => c.id === openId) ?? list[0];
  return (
    <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
      <div className="self-start">
        <Segmented
          size="sm"
          value={show}
          onChange={setShow}
          options={[
            { value: "all", label: `All ${data.circles.length}` },
            { value: "complete", label: "Complete" },
            { value: "open", label: "Open seat" },
          ]}
        />
        <ul className="mt-3 max-h-[calc(100dvh-220px)] space-y-0.5 overflow-y-auto pr-1">
          {list.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => setOpenId(c.id)} className={cx("w-full rounded-xl px-3.5 py-2 text-left transition-colors", c.id === saved?.id ? "bg-fog" : "hover:bg-mist")}>
                <span className="block truncate font-medium">{c.name || c.id}</span>
                <span className="block text-[13px] text-dim">
                  Room {c.room}, {c.memberIds.length} members{c.status === "open" ? ", one seat open" : ""}
                  {data.guests.some((g) => g.circleId === c.id) ? ", guest found" : ""}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {saved ? <CircleEditor key={saved.id + JSON.stringify(saved.memberIds)} saved={saved} busy={busy} act={act} /> : <Panel>No circles yet. Run matching first.</Panel>}
    </div>
  );
}

function CircleEditor({ saved, busy, act }: { saved: Circle; busy: string | null; act: ReturnType<typeof useAdmin>["act"] }) {
  const { data } = useAdmin();
  const [c, setC] = useState<Circle>(saved);
  const [briefOf, setBriefOf] = useState(saved.memberIds[0]);
  const byId = useMemo(() => new Map(data.members.map((m) => [m.id, m])), [data.members]);
  const people = c.memberIds.map((id) => byId.get(id)).filter((m): m is Member => Boolean(m));
  const placed = useMemo(() => new Set(data.circles.flatMap((x) => x.memberIds)), [data.circles]);
  const free = data.members.filter((m) => !placed.has(m.id) && !c.memberIds.includes(m.id));
  const guest = data.guests.find((g) => g.circleId === c.id);
  const dirty = JSON.stringify(c) !== JSON.stringify(saved);
  const item = (m: string, id: string, kind: "offers" | "needs") => plain(byId.get(m)?.[kind].find((x) => x.id === id)?.text) || id;
  const removeMember = (id: string) => {
    const briefs = { ...c.briefs };
    delete briefs[id];
    setC({ ...c, memberIds: c.memberIds.filter((x) => x !== id), links: c.links.filter((l) => l.from !== id && l.to !== id), openNeeds: c.openNeeds.filter((n) => n.memberId !== id), briefs });
    if (briefOf === id) setBriefOf(c.memberIds.find((x) => x !== id) ?? "");
  };
  const brief = c.briefs[briefOf] ?? { gives: "", receives: "", settle: "" };
  const setBrief = (patch: Partial<typeof brief>) => setC({ ...c, briefs: { ...c.briefs, [briefOf]: { ...brief, ...patch } } });
  return (
    <div className="space-y-6">
      <Panel
        title={`${c.id}, room ${c.room}`}
        hint={`${c.status === "complete" ? "Complete: everyone gives and receives." : "Open: one member receives nothing yet."}${dirty ? " You have changes that are not saved." : ""}`}
        actions={
          <>
            <Link href={`/circle?id=${c.id}`} className={buttonClass("secondary", "sm")}>
              Open the room
            </Link>
            <Button size="sm" variant="secondary" busy={busy === "circle_rewrite"} onClick={() => act({ action: "circle_rewrite", id: c.id }, { toast: "Claude rewrote the summary, meeting and briefs." })}>
              Rewrite with Claude
            </Button>
            <Button size="sm" disabled={!dirty} busy={busy === "circle"} onClick={() => act({ action: "circle", circle: c })}>
              Save
            </Button>
          </>
        }
      >
        <div className="grid gap-8 xl:grid-cols-[300px_1fr]">
          <div className="mx-auto w-full max-w-[300px]">
            <CircleDiagram members={people} links={c.links} guest={guest ? { name: guest.profile.name, toMemberId: guest.forMemberId } : null} compact animate={false} size={300} />
          </div>
          <div className="space-y-4">
            <Field label="Name">
              <Input value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} />
            </Field>
            <Field label="Summary">
              <Textarea rows={5} value={c.summary} onChange={(e) => setC({ ...c, summary: e.target.value })} />
            </Field>
          </div>
        </div>
      </Panel>

      <Panel title="Members" hint="Removing a member also removes their links. The circle's status is worked out again when you save.">
        <ul className="divide-y divide-line">
          {people.map((m) => (
            <li key={m.id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
              <Avatar id={m.id} name={m.name} size={30} />
              <span className="font-medium">{m.name}</span>
              <span className="flex-1 truncate text-dim">{m.role}</span>
              <button type="button" onClick={() => removeMember(m.id)} className="text-[13px] font-medium text-dim hover:text-danger">
                Remove
              </button>
            </li>
          ))}
        </ul>
        {free.length > 0 && (
          <div className="mt-4 max-w-sm">
            <Select
              value=""
              aria-label="Add a member who is not in a circle"
              onChange={(e) => e.target.value && setC({ ...c, memberIds: [...c.memberIds, e.target.value] })}
            >
              <option value="">Add a member who is not in a circle</option>
              {free.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}, {m.role}
                </option>
              ))}
            </Select>
          </div>
        )}
      </Panel>

      <Panel title="Links" hint="Each link is one member's offer meeting another member's need, with the judge's reason.">
        <ul className="divide-y divide-line">
          {c.links.map((l, i) => (
            <li key={i} className="grid grid-cols-[1fr_auto] gap-3 py-3 first:pt-0 last:pb-0">
              <div>
                <p className="font-medium">
                  {byId.get(l.from)?.name ?? l.from} gives {byId.get(l.to)?.name ?? l.to} <span className="tabular font-normal text-dim">score {l.score} of 5</span>
                </p>
                <p className="mt-0.5 text-[13px] text-dim">
                  {item(l.from, l.offerId, "offers")} <span className="text-faint">meets</span> {item(l.to, l.needId, "needs")}
                </p>
                <Textarea className="mt-2" rows={2} value={l.reason} onChange={(e) => setC({ ...c, links: c.links.map((x, j) => (j === i ? { ...x, reason: e.target.value } : x)) })} />
              </div>
              <button type="button" aria-label="Remove this link" onClick={() => setC({ ...c, links: c.links.filter((_, j) => j !== i) })} className="grid size-9 place-items-center rounded-lg text-dim hover:bg-fog hover:text-ink">
                <X className="size-4" />
              </button>
            </li>
          ))}
          {c.links.length === 0 && <li className="text-dim">No links.</li>}
        </ul>
        {c.openNeeds.map((n) => (
          <p key={n.memberId + n.needId} className="mt-4 rounded-xl bg-amber-wash px-4 py-3 text-[13px]">
            <span className="font-medium">Open need of {byId.get(n.memberId)?.name ?? n.memberId}:</span> {plain(n.text)}
          </p>
        ))}
      </Panel>

      <Panel title="First meeting and briefs">
        <div className="grid gap-6 xl:grid-cols-2">
          <div className="space-y-4">
            <Field label="Meeting title">
              <Input value={c.meeting?.title ?? ""} onChange={(e) => setC({ ...c, meeting: { title: e.target.value, agenda: c.meeting?.agenda ?? [] } })} />
            </Field>
            <Field label="Agenda" hint="One item per line.">
              <Lines rows={4} value={c.meeting?.agenda ?? []} onChange={(agenda) => setC({ ...c, meeting: { title: c.meeting?.title ?? "", agenda } })} />
            </Field>
          </div>
          <div className="space-y-4">
            <Field label="Brief for">
              <Select value={briefOf} onChange={(e) => setBriefOf(e.target.value)}>
                {people.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Gives">
              <Textarea rows={3} value={brief.gives} onChange={(e) => setBrief({ gives: e.target.value })} />
            </Field>
            <Field label="Receives">
              <Textarea rows={3} value={brief.receives} onChange={(e) => setBrief({ receives: e.target.value })} />
            </Field>
            <Field label="To settle in the call">
              <Textarea rows={2} value={brief.settle} onChange={(e) => setBrief({ settle: e.target.value })} />
            </Field>
          </div>
        </div>
      </Panel>
    </div>
  );
}

// ---------- matching ----------

export function MatchingSection() {
  const { data, act, busy, copy } = useAdmin();
  const toast = useToast();
  const [m, setM] = useState<Settings["matching"]>(data.settings.matching);
  const [preview, setPreview] = useState<SolveStats | null>(null);
  const [confirm, setConfirm] = useState(false);
  const s = data.stats;
  const set = (patch: Partial<Settings["matching"]>) => {
    setM({ ...m, ...patch });
    setPreview(null);
  };
  const num = (key: "minScore" | "minSize" | "maxSize" | "restarts", label: string, hint: string, min: number, max: number) => (
    <Field label={label} hint={hint}>
      <Input type="number" min={min} max={max} value={m[key]} onChange={(e) => set({ [key]: Math.min(max, Math.max(min, Number(e.target.value) || min)) })} />
    </Field>
  );
  const compare: [string, keyof SolveStats][] = [
    ["Links strong enough to use", "usableLinks"],
    ["Circles", "circles"],
    ["Complete circles", "complete"],
    ["Circles with an open seat", "open"],
    ["Members in a circle", "membersInCircles"],
    ["Members in a complete circle", "membersInComplete"],
    ["Members not placed", "unplaced"],
  ];
  return (
    <div className="space-y-6">
      <Panel title="Now in the house" hint={s ? `Built ${when(s.computedAt)} from ${data.linkCount} links Claude judged between ${s.members} members.` : "Matching has not run yet."}>
        {s && (
          <dl className="grid grid-cols-2 gap-x-8 gap-y-6 md:grid-cols-4">
            <Stat value={s.complete} label="complete circles" />
            <Stat value={s.open} label="circles with an open seat" />
            <Stat value={`${s.membersInCircles} of ${s.members}`} label="members placed" />
            <Stat value={s.unplaced} label="members not placed" />
          </dl>
        )}
      </Panel>

      <Panel
        title="Rules"
        hint="A complete circle is a loop: every member gives to one and receives from another. An open circle is a chain waiting for one outside guest."
        actions={
          <>
            <Button
              size="sm"
              variant="secondary"
              busy={busy === "matching_preview"}
              onClick={async () => {
                const out = await act<{ preview: SolveStats }>({ action: "matching_preview", matching: m }, { quiet: true });
                if (out?.preview) setPreview(out.preview);
              }}
            >
              Preview
            </Button>
            <Button size="sm" busy={busy === "matching_apply"} onClick={() => setConfirm(true)}>
              {copy.run_matching_action}
            </Button>
          </>
        }
      >
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {num("minScore", "Weakest link to use", "Judge score from 1 to 5.", 1, 5)}
          {num("minSize", "Smallest circle", "Members.", 2, 5)}
          {num("maxSize", "Largest circle", "Members.", 3, 6)}
          {num("restarts", "Search attempts", "More attempts find more circles, slowly.", 20, 2000)}
        </div>
        <div className="mt-5">
          <Switch checked={m.preferStrangers} onChange={(preferStrangers) => set({ preferStrangers })} label="Prefer circles of people who do not know each other yet" />
        </div>
      </Panel>

      {preview && s && (
        <Panel title="Preview with these rules" hint="Nothing has changed yet.">
          <table className="w-full max-w-xl text-left">
            <thead className="text-[13px] text-dim">
              <tr>
                <th className="pb-2 font-medium" />
                <th className="pb-2 text-right font-medium">Now</th>
                <th className="pb-2 text-right font-medium">With these rules</th>
              </tr>
            </thead>
            <tbody className="tabular divide-y divide-line">
              {compare.map(([label, key]) => (
                <tr key={key}>
                  <td className="py-2">{label}</td>
                  <td className="py-2 text-right text-dim">{s[key]}</td>
                  <td className={cx("py-2 text-right font-medium", preview[key] !== s[key] && "text-nova-deep")}>{preview[key]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      )}

      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Rebuild every circle?">
        <p className="text-dim">
          Circles are formed again from the judged links. Circles whose members stay the same keep their text; Claude writes the summary, meeting and briefs for new ones. Rooms are renumbered, so check the pinned demo room afterwards.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirm(false)}>
            Cancel
          </Button>
          <Button
            onClick={async () => {
              setConfirm(false);
              const out = await act<{ result: { written: number; failed: number; demoMoved: boolean } }>({ action: "matching_apply", matching: m }, { quiet: true });
              if (!out) return;
              setPreview(null);
              const r = out.result;
              toast(`Circles rebuilt. Claude wrote ${r.written} new ${r.written === 1 ? "room" : "rooms"}${r.failed ? `, ${r.failed} failed` : ""}.${r.demoMoved ? " The demo room changed: pin it again." : ""}`, r.failed || r.demoMoved ? "error" : "ok");
            }}
          >
            Rebuild circles
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

// ---------- Nova Recruiter ----------

type NovaStatus = { connected: boolean; credits: unknown; tools: number; error?: string };

export function RecruiterSection() {
  const { data, act, reload, copy } = useAdmin();
  const toast = useToast();
  const [status, setStatus] = useState<NovaStatus | null>(null);
  const [signIn, setSignIn] = useState("");
  const [working, setWorking] = useState<string | null>(null);
  const [draft, setDraft] = useState<Guest | null>(null);
  const byId = useMemo(() => new Map(data.members.map((m) => [m.id, m])), [data.members]);

  const check = useCallback(async () => {
    try {
      setStatus(await fetch("/api/nova", { cache: "no-store" }).then((r) => r.json()));
    } catch {
      setStatus({ connected: false, credits: null, tools: 0, error: "Orbit could not reach its own server." });
    }
  }, []);
  useEffect(() => {
    void check();
  }, [check]);

  const nova = async (body: Record<string, unknown>) => {
    const res = await fetch("/api/nova", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out.error ?? "Nova Recruiter did not answer.");
    return out;
  };
  const connect = async () => {
    setWorking("connect");
    try {
      const out = await nova({ action: "connect" });
      if (out.url) setSignIn(out.url);
      else await check();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not start the sign-in.", "error");
    } finally {
      setWorking(null);
    }
  };
  const search = async (circleId: string) => {
    setWorking(circleId);
    try {
      await nova({ action: "find_guest", circleId });
      await reload();
      toast("Guest found. The invitation is a draft and was not sent.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "The search failed.", "error");
    } finally {
      setWorking(null);
    }
  };

  const open = data.circles.filter((c) => c.status === "open");
  const pinned = data.demo?.pinnedCircleId;
  const ordered = [...open].sort((a, b) => Number(b.id === pinned) - Number(a.id === pinned) || Number(data.guests.some((g) => g.circleId === b.id)) - Number(data.guests.some((g) => g.circleId === a.id)));
  const credits = status?.credits && typeof status.credits === "object" ? Object.entries(status.credits as Record<string, unknown>).filter(([, v]) => typeof v === "number") : [];

  return (
    <div className="space-y-6">
      <Panel
        title={status == null ? "Checking the connection" : status.connected ? "Connected to Nova Recruiter" : "Not connected"}
        hint={
          status?.connected
            ? `Orbit speaks to Nova Recruiter's MCP server with ${status.tools} tools available and uses six of them: it writes a search, runs it and reads profiles. It never sends a message or spends outreach credits.${credits.length ? ` ${credits.map(([k, v]) => `${k}: ${v}`).join(", ")}.` : ""}`
            : (status?.error ?? "Connect once with a Nova Recruiter staging account. You sign in and allow access yourself; Orbit only receives the token.")
        }
        actions={
          status?.connected ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={async () => {
                await nova({ action: "disconnect" }).catch(() => {});
                await check();
              }}
            >
              Disconnect
            </Button>
          ) : (
            <Button size="sm" busy={working === "connect"} disabled={status == null} onClick={connect}>
              {copy.connect_recruiter_action}
            </Button>
          )
        }
      >
        {signIn && !status?.connected ? (
          <p>
            <a href={signIn} className="font-medium underline decoration-line-strong underline-offset-4 hover:decoration-ink">
              Continue on Nova Recruiter
            </a>
            <span className="text-dim">, sign in and allow access. You come back here when it is done.</span>
          </p>
        ) : (
          <div className="flex items-center gap-2.5 text-dim">
            {status == null ? <Spinner /> : <Dot ok={status.connected} />}
            {status == null ? "Asking Nova Recruiter" : status.connected ? "Ready to search from this dashboard." : "Guests already found stay available without a connection."}
          </div>
        )}
      </Panel>

      <Panel title="Open seats" hint={`${open.length} circles have a member whose need nobody inside can meet. ${data.guests.length} ${data.guests.length === 1 ? "has" : "have"} a guest.`}>
        {working && working !== "connect" && (
          <p className="mb-4 flex items-center gap-2.5 rounded-xl bg-mist px-4 py-3">
            <Spinner /> {copy.search_running}
          </p>
        )}
        <ul className="divide-y divide-line">
          {ordered.map((c) => {
            const need = c.openNeeds[0];
            const guest = data.guests.find((g) => g.circleId === c.id);
            return (
              <li key={c.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 max-w-[70ch]">
                    <p className="font-medium">
                      {c.name}
                      {c.id === pinned && <span className="font-normal text-nova-deep"> (demo room)</span>}
                    </p>
                    {need && (
                      <p className="mt-0.5 text-[13px] text-dim">
                        {byId.get(need.memberId)?.name ?? need.memberId} needs: {plain(need.text)}
                      </p>
                    )}
                  </div>
                  {!guest && (
                    <Button size="sm" variant="secondary" disabled={!status?.connected || Boolean(working)} busy={working === c.id} onClick={() => search(c.id)}>
                      {copy.run_search_action}
                    </Button>
                  )}
                </div>
                {guest && (
                  <div className="mt-3 rounded-xl border border-line p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">
                          {guest.profile.name}, {guest.profile.title}
                        </p>
                        <p className="text-[13px] text-dim">
                          {[guest.profile.latestCompany, guest.profile.location, guest.profile.years ? `${guest.profile.years} years of experience` : ""].filter(Boolean).join(", ")}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="secondary" onClick={() => setDraft(guest)}>
                          Edit the draft
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => act({ action: "guest_delete", circleId: c.id }, { toast: "Guest removed." })}>
                          Remove
                        </Button>
                      </div>
                    </div>
                    <p className="mt-2 max-w-[75ch]">{guest.reason}</p>
                    <p className="mt-2 text-[13px] text-dim">
                      Search on {when(guest.search.ranAt)}, {guest.search.total ?? "unknown"} profiles found, {guest.search.live ? "run from this dashboard" : "run from a signed-in Claude Code session"}: {guest.search.query}
                    </p>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {open.length === 0 && <p className="text-dim">Every circle is complete.</p>}
        {data.guests.length === 0 && open.length > 0 && <p className="mt-4 text-dim">{copy.empty_guests}</p>}
      </Panel>

      <Dialog open={Boolean(draft)} onClose={() => setDraft(null)} title={draft ? `Guest for ${data.circles.find((c) => c.id === draft.circleId)?.name ?? draft.circleId}` : ""} wide>
        {draft && (
          <div className="space-y-4">
            <Field label="Why this person">
              <Textarea rows={2} value={draft.reason} onChange={(e) => setDraft({ ...draft, reason: e.target.value })} />
            </Field>
            <Field label="What they could give">
              <Textarea rows={2} value={draft.couldGive} onChange={(e) => setDraft({ ...draft, couldGive: e.target.value })} />
            </Field>
            <Field label="Invitation draft" hint="A draft for a person to review. Orbit never sends it.">
              <Textarea rows={9} value={draft.invitation} onChange={(e) => setDraft({ ...draft, invitation: e.target.value })} />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDraft(null)}>
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  if (await act({ action: "guest", guest: draft })) setDraft(null);
                }}
              >
                Save draft
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
