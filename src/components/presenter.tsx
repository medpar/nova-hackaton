"use client";

// The stage view. One full-screen frame per click, in large type for a
// projector: how Claude placed the newcomer, the house, the table, each link
// of the circle, the open seat filled through Nova Recruiter, and Claude
// mediating the first meeting. Arrows, PageDown or Space move on; Esc leaves.
import { ArrowRight, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import type { Circle, Guest, Lang, Link, Member } from "@/lib/types";
import { CircleDiagram } from "./circle-diagram";
import { kindName, storyLinks } from "./circle-showcase";
import { Orb } from "./orb";
import { cx, plain } from "./style";
import { Avatar, Button, Dialog, Wordmark } from "./ui";

export type Candidate = { id: string; name: string; title: string; location: string; match: number | null };

export type PresentCopy = {
  steps: string[];
  hint: string;
  empty: string;
  close: string;
  match_title: string;
  match_needs: string;
  match_offers: string;
  match_links: string;
  match_room: string;
  house_title: string;
  house_sub: string;
  house_complete: string;
  house_open: string;
  house_you: string;
  table_title: string;
  table_open: string;
  circle_eyebrow: string;
  why: string;
  guest_title_0: string;
  guest_title_1: string;
  guest_title_2: string;
  guest_need: string;
  guest_source: string;
  guest_profiles: string;
  guest_saved: string;
  guest_why: string;
  guest_invite: string;
  guest_read: string;
  meet_title: string;
  meet_sub: string;
  meet_agenda: string;
  meet_line: string;
  gives: string;
  gets: string;
  open_seat: string;
  mockup: string;
};

type Props = {
  lang: Lang;
  me: Member | null;
  circle: Circle | null;
  members: Member[];
  guest: Guest | null;
  candidates: Candidate[];
  searchTotal: number | null;
  numbers: { members: number; offers: number; judged: number; circles: number; complete: number };
  copy: PresentCopy;
  kinds: Record<string, string>;
  notes: { mockup: string; invite: string };
  back: string;
  /** stage: the short run for the 5-minute pitch. full: every frame, for questions. open: the house before the interview. */
  mode: "stage" | "full" | "open";
};

type Frame = { step: "match" | "house" | "table" | "circle" | "guest" | "meet"; i: number };

// Where room C38 sits in public/present/house.jpg, as a share of the picture.
const ROOM_SPOT = { x: 82.1, y: 36 };

const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{\{(\w+)\}\}/g, (_, k) => String(vars[k] ?? ""));
const first = (name: string) => name.split(" ")[0];
const ease = [0.22, 1, 0.36, 1] as const;

/** The loop read as a chain: start from the member the open seat gives to and follow who gives next. */
function chain(story: Link[], start?: string | null): Link[] {
  if (!start) return story;
  const out: Link[] = [];
  let at = start;
  while (true) {
    const next = story.find((l) => l.from === at && !out.includes(l));
    if (!next) break;
    out.push(next);
    at = next.to;
  }
  return [...out, ...story.filter((l) => !out.includes(l))];
}

export function Presenter(props: Props) {
  const { me, circle, members, guest, copy, back, mode } = props;
  const router = useRouter();
  const story = useMemo(() => {
    if (!circle) return [];
    return chain(storyLinks(members, circle.links, me?.id), guest?.forMemberId ?? circle.openNeeds[0]?.memberId);
  }, [circle, members, me, guest]);
  // The newcomer's own links: what they get first, then what they give.
  const mine = useMemo(() => {
    if (!circle || !me) return [];
    const best = new Map<string, Link>();
    for (const l of circle.links) {
      if (l.from !== me.id && l.to !== me.id) continue;
      const k = `${l.from}>${l.to}`;
      if (!best.has(k) || best.get(k)!.score < l.score) best.set(k, l);
    }
    const all = [...best.values()].sort((a, b) => b.score - a.score);
    return [...all.filter((l) => l.to === me.id), ...all.filter((l) => l.from === me.id)];
  }, [circle, me]);
  const focus = mode === "stage" ? mine : story;
  const drawn = useMemo(
    () => (mode === "stage" ? [...story, ...mine.filter((l) => !story.some((s) => s.from === l.from && s.to === l.to))] : story),
    [mode, story, mine],
  );

  const frames = useMemo<Frame[]>(() => {
    if (!circle) return [];
    if (mode === "open") return [{ step: "house", i: 0 }];
    if (mode === "stage")
      return [
        { step: "table", i: 0 },
        ...mine.map((_, i) => ({ step: "circle" as const, i })),
        ...(guest ? [{ step: "guest" as const, i: 2 }] : []),
        { step: "meet", i: 0 },
      ];
    return [
      { step: "match", i: 0 },
      { step: "house", i: 0 },
      { step: "table", i: 0 },
      ...story.map((_, i) => ({ step: "circle" as const, i })),
      ...(guest ? [0, 1, 2].map((i) => ({ step: "guest" as const, i })) : []),
      { step: "meet", i: 0 },
    ];
  }, [circle, story, mine, guest, mode]);

  const [at, setAt] = useState(0);
  const [invite, setInvite] = useState(false);
  const next = useCallback(() => {
    if (mode === "open") {
      // Remember for the rest of the run that the interview should hand over to this view.
      document.cookie = "orbit_stage=1; path=/; max-age=10800; samesite=lax";
      router.push("/interview");
      return;
    }
    setAt((a) => Math.min(a + 1, frames.length - 1));
  }, [frames.length, mode, router]);
  const prev = useCallback(() => setAt((a) => Math.max(a - 1, 0)), []);

  useEffect(() => {
    function press(e: KeyboardEvent) {
      if (invite || e.altKey || e.ctrlKey || e.metaKey) return;
      if (["ArrowRight", "PageDown", " ", "Enter"].includes(e.key)) {
        e.preventDefault();
        next();
      } else if (["ArrowLeft", "PageUp", "Backspace"].includes(e.key)) {
        e.preventDefault();
        prev();
      } else if (e.key === "Escape") router.push(back);
    }
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [next, prev, router, back, invite]);

  if (!circle || !me) {
    return (
      <main className="grid min-h-dvh place-items-center bg-white p-10 text-center">
        <p className="text-2xl text-dim">{copy.empty}</p>
      </main>
    );
  }

  const frame = frames[at];
  const stepNames = frames.map((f) => f.step).filter((s, i, all) => all.indexOf(s) === i);
  const allSteps: Frame["step"][] = ["match", "house", "table", "circle", "guest", "meet"];
  const dark = frame.step === "house" || frame.step === "table";

  return (
    <main
      className={cx("fixed inset-0 overflow-hidden select-none", frame.step === "house" ? "bg-[#eeebe5]" : "bg-white")}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("button,a,dialog")) next();
      }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={`${frame.step}-${frame.step === "guest" || frame.step === "circle" ? "x" : frame.i}`}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
        >
          {frame.step === "match" && <Match {...props} me={me} circle={circle} />}
          {frame.step === "house" && <House {...props} me={me} circle={circle} pin={mode !== "open"} />}
          {frame.step === "table" && <Table {...props} circle={circle} />}
          {frame.step === "circle" && <Loop {...props} me={me} drawn={drawn} focus={focus} i={frame.i} />}
          {frame.step === "guest" && guest && <Seat {...props} guest={guest} phase={frame.i} onInvite={() => setInvite(true)} />}
          {frame.step === "meet" && <Meeting {...props} me={me} circle={circle} story={story} />}
        </motion.div>
      </AnimatePresence>

      {/* Chrome: small, out of the way */}
      <div className={cx("pointer-events-none absolute top-6 left-8 z-20 text-lg", dark && "rounded-full bg-white/90 px-4 py-2")}>
        <Wordmark />
      </div>
      <nav className="absolute right-8 bottom-6 z-20 flex items-center gap-3" aria-label={copy.hint}>
        {stepNames.map((s) => {
          const firstAt = frames.findIndex((f) => f.step === s);
          const active = frame.step === s;
          return (
            <button
              key={s}
              type="button"
              onClick={() => setAt(firstAt)}
              className={cx(
                "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                active ? "bg-ink text-white" : "bg-white/80 text-dim hover:text-ink",
              )}
            >
              {copy.steps[allSteps.indexOf(s)]}
            </button>
          );
        })}
        <button type="button" onClick={next} aria-label={copy.hint} className="grid size-9 place-items-center rounded-full bg-nova-deep text-white">
          <ArrowRight className="size-4" />
        </button>
      </nav>

      {guest && (
        <Dialog open={invite} onClose={() => setInvite(false)} title={copy.guest_invite} wide>
          <p className="rounded-xl bg-amber-wash px-3.5 py-2.5 text-sm leading-relaxed text-amber">{props.notes.invite}</p>
          <p className="mt-4 max-h-[55vh] overflow-auto whitespace-pre-line rounded-2xl bg-fog p-5 text-[15px] leading-relaxed">{guest.invitation}</p>
          <div className="mt-6 flex justify-end">
            <Button variant="secondary" onClick={() => setInvite(false)}>
              {copy.close}
            </Button>
          </div>
        </Dialog>
      )}
    </main>
  );
}

// ---------- shared pieces ----------

function Headline({ children, sub, className }: { children: ReactNode; sub?: ReactNode; className?: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }} className={className}>
      <h1 className="text-[clamp(2.1rem,3.6vw,4rem)] leading-[1.05] font-semibold tracking-tight">{children}</h1>
      {sub && <p className="mt-4 max-w-[46ch] text-[clamp(1.1rem,1.6vw,1.6rem)] leading-snug text-dim">{sub}</p>}
    </motion.div>
  );
}

function Person({ m, size = 56, note }: { m: Pick<Member, "id" | "name" | "role" | "city">; size?: number; note?: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-4">
      <Avatar id={m.id} name={m.name} size={size} />
      <div className="min-w-0">
        <p className="truncate text-[clamp(1.2rem,1.7vw,1.7rem)] font-semibold">{m.name}</p>
        <p className="truncate text-[clamp(0.95rem,1.15vw,1.2rem)] text-dim">
          {m.role}
          {m.city ? ` · ${m.city}` : ""}
        </p>
        {note}
      </div>
    </div>
  );
}

const offerKind = (l: Link, byId: Map<string, Member>) => byId.get(l.from)?.offers.find((o) => o.id === l.offerId)?.kind;

// ---------- 1. placement ----------

function Match({ me, circle, members, numbers, copy, kinds }: Props & { me: Member; circle: Circle }) {
  const byId = new Map(members.map((m) => [m.id, m]));
  const mine = circle.links.filter((l) => l.from === me.id || l.to === me.id).sort((a, b) => b.score - a.score).slice(0, 4);
  const blocks: [string | number, string][] = [
    [me.needs.length, copy.match_needs],
    [numbers.offers, fill(copy.match_offers, { n: numbers.members })],
    [mine.length, copy.match_links],
  ];
  return (
    <div className="mx-auto flex h-full max-w-[1500px] flex-col justify-center px-[6vw] pb-16">
      <Headline>{fill(copy.match_title, { name: first(me.name) })}</Headline>
      <div className="mt-[5vh] grid grid-cols-3 gap-6">
        {blocks.map(([n, label], i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 + i * 0.45, duration: 0.5, ease }}
            className="border-l-2 border-nova pl-5"
          >
            <p className="tabular text-[clamp(2.6rem,4.6vw,5rem)] leading-none font-semibold">{n}</p>
            <p className="mt-2 text-[clamp(1rem,1.3vw,1.35rem)] text-dim">{label}</p>
          </motion.div>
        ))}
      </div>
      <div className="mt-[5vh] space-y-3">
        {mine.map((l, i) => {
          const from = byId.get(l.from);
          const to = byId.get(l.to);
          if (!from || !to) return null;
          return (
            <motion.div
              key={`${l.from}>${l.to}`}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1.8 + i * 0.35, duration: 0.45, ease }}
              className="grid grid-cols-[auto_1fr_auto] items-center gap-6 rounded-2xl bg-fog px-6 py-4"
            >
              <div className="flex items-center gap-2">
                <Avatar id={from.id} name={from.name} size={40} />
                <ArrowRight className="size-5 text-nova-deep" />
                <Avatar id={to.id} name={to.name} size={40} />
              </div>
              <p className="text-[clamp(1rem,1.25vw,1.3rem)] leading-snug">
                <b>
                  {first(from.name)} → {first(to.name)} · {kindName(offerKind(l, byId), kinds)}
                </b>{" "}
                <span className="text-dim">{plain(l.reason)}</span>
              </p>
              <p className="tabular text-[clamp(1rem,1.3vw,1.35rem)] font-semibold text-nova-deep">{l.score}/5</p>
            </motion.div>
          );
        })}
      </div>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.8 + mine.length * 0.35 + 0.3 }}
        className="mt-[4vh] text-[clamp(1.2rem,1.7vw,1.8rem)] font-semibold text-nova-deep"
      >
        {fill(copy.match_room, { id: circle.id, name: plain(circle.name) })}
      </motion.p>
    </div>
  );
}

// ---------- 2. the house ----------

function House({ me, circle, numbers, copy, pin }: Props & { me: Member; circle: Circle; pin: boolean }) {
  return (
    <div className="flex h-full flex-col px-[5vw] pt-[12vh] pb-[9vh]">
      <Headline sub={copy.house_sub}>{fill(copy.house_title, { members: numbers.members, circles: numbers.circles })}</Headline>
      <div className="relative mx-auto mt-[2vh] aspect-[1900/1000] max-h-full min-h-0 w-full max-w-[min(100%,calc((100vh-38vh)*1.9))] flex-1">
        <Image src="/present/house.jpg" alt="" fill priority sizes="100vw" className="object-contain" />
        {pin && (
        <motion.div
          className="absolute"
          style={{ left: `${ROOM_SPOT.x}%`, top: `${ROOM_SPOT.y}%` }}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.9, duration: 0.5, ease }}
        >
          <span className="absolute -top-8 -left-8 size-16 animate-ping rounded-full border-4 border-nova opacity-60" />
          <span className="absolute -top-8 -left-8 size-16 rounded-full border-4 border-nova bg-nova/15" />
          <span className="absolute top-10 left-1/2 -translate-x-1/2 rounded-full bg-nova-deep px-4 py-2 text-lg font-semibold whitespace-nowrap text-white shadow-pop">
            {fill(copy.house_you, { name: first(me.name), id: circle.id })}
          </span>
        </motion.div>
        )}
      </div>
      <div className="absolute top-[12vh] right-[5vw] flex gap-8 text-[clamp(1rem,1.2vw,1.25rem)]">
        <span>
          <b className="tabular text-[1.6em]">{numbers.complete}</b> <span className="text-dim">{copy.house_complete}</span>
        </span>
        <span>
          <b className="tabular text-[1.6em]">{numbers.circles - numbers.complete}</b> <span className="text-dim">{copy.house_open}</span>
        </span>
      </div>
    </div>
  );
}

// ---------- 3. the table ----------

function Table({ circle, members, me, guest, copy }: Props & { circle: Circle }) {
  const others = members.filter((m) => m.id !== me?.id).length;
  const open = guest || circle.openNeeds.length > 0;
  return (
    <div className="relative h-full">
      <Image src="/present/table.jpg" alt="" fill priority sizes="100vw" className="object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-white via-white/70 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 px-[5vw] pb-[11vh]">
        <Headline>{fill(copy.table_title, { name: first(me?.name ?? ""), n: others })}</Headline>
        <div className="mt-[4vh] grid grid-cols-3 gap-x-8 gap-y-5">
          {members.map((m, i) => (
            <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 + i * 0.12, ease }}>
              <Person m={m} size={52} />
            </motion.div>
          ))}
          {open && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 + members.length * 0.12 }} className="flex items-center gap-4">
              <span className="grid size-[52px] place-items-center rounded-full border-2 border-dashed border-nova-deep text-2xl text-nova-deep">+</span>
              <span className="text-[clamp(1.2rem,1.7vw,1.7rem)] font-semibold text-nova-deep">{copy.table_open}</span>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- 4. the circle, one link at a time ----------

function Loop({ me, members, guest, drawn, focus, i, copy, kinds }: Props & { me: Member; drawn: Link[]; focus: Link[]; i: number }) {
  const byId = new Map(members.map((m) => [m.id, m]));
  const l = focus[i];
  const from = byId.get(l.from)!;
  const to = byId.get(l.to)!;
  const offer = from.offers.find((o) => o.id === l.offerId);
  const need = to.needs.find((n) => n.id === l.needId);
  return (
    <div className="mx-auto grid h-full max-w-[1600px] grid-cols-[1.05fr_1fr] items-center gap-[4vw] px-[5vw] pb-10">
      <CircleDiagram
        members={members}
        links={drawn}
        highlightId={me.id}
        guest={guest ? { name: guest.profile.name, toMemberId: guest.forMemberId } : null}
        guestLabel={copy.open_seat}
        selected={drawn.findIndex((d) => d.from === l.from && d.to === l.to)}
        onSelect={() => {}}
        animate={i === 0}
        size={380}
      />
      <AnimatePresence mode="wait">
        <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease }}>
          <p className="text-[clamp(0.95rem,1.1vw,1.15rem)] font-medium tracking-wide text-nova-deep uppercase">
            {fill(copy.circle_eyebrow, { i: i + 1, n: focus.length })}
          </p>
          <div className="mt-6 space-y-5">
            <Person m={from} size={64} />
            <div className="ml-8 flex items-center gap-4 border-l-2 border-nova py-2 pl-7">
              <ArrowRight className="size-6 shrink-0 text-nova-deep" />
              <p className="text-[clamp(1.3rem,2vw,2.1rem)] leading-tight font-semibold">
                {kindName(offer?.kind, kinds)}
                <span className="font-normal text-dim"> → {kindName(need?.kind, kinds)}</span>
              </p>
            </div>
            <Person m={to} size={64} />
          </div>
          <p className="mt-8 text-[clamp(0.95rem,1.1vw,1.15rem)] font-medium text-dim">{copy.why}</p>
          <p className="mt-2 max-w-[40ch] text-[clamp(1.25rem,1.75vw,1.85rem)] leading-snug">{plain(l.reason)}</p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ---------- 5. the open seat and Nova Recruiter ----------

function Seat({ guest, members, candidates, searchTotal, copy, lang, phase, onInvite }: Props & { guest: Guest; phase: number; onInvite: () => void }) {
  const needer = members.find((m) => m.id === guest.forMemberId);
  const title = [copy.guest_title_0, copy.guest_title_1, fill(copy.guest_title_2, { name: first(guest.profile.name) })][phase];
  const date = new Date(guest.search.ranAt).toLocaleDateString(lang === "es" ? "es-ES" : "en-GB", { day: "numeric", month: "long" });
  const top = Math.max(...candidates.map((c) => c.match ?? 0), 1);
  return (
    <div className="mx-auto flex h-full max-w-[1650px] flex-col justify-center px-[5vw] pt-[9vh] pb-16">
      <AnimatePresence mode="wait">
        <motion.div key={phase} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, ease }}>
          <h1 className="text-[clamp(2.1rem,3.6vw,4rem)] leading-[1.05] font-semibold tracking-tight">{title}</h1>
        </motion.div>
      </AnimatePresence>
      <div className="mt-[5vh] grid grid-cols-[1fr_1.25fr_1fr] items-start gap-[2.5vw]">
        {/* The need */}
        <div className="rounded-3xl border border-line p-7">
          {needer && <Person m={needer} size={52} />}
          <p className="mt-5 text-[clamp(0.95rem,1.1vw,1.15rem)] font-medium text-dim">{fill(copy.guest_need, { name: first(needer?.name ?? "") })}</p>
          <p className="mt-2 text-[clamp(1.15rem,1.5vw,1.6rem)] leading-snug">{plain(guest.needText)}</p>
        </div>

        {/* The search */}
        <motion.div
          className="rounded-3xl bg-ink p-7 text-white"
          initial={false}
          animate={{ opacity: phase >= 1 ? 1 : 0.12 }}
          transition={{ duration: 0.4 }}
        >
          <p className="flex items-center gap-2 text-[clamp(1rem,1.2vw,1.25rem)] font-semibold">
            <Search className="size-5 text-nova" />
            {copy.guest_source}
          </p>
          <p className="mt-3 line-clamp-3 text-[clamp(0.85rem,0.95vw,1rem)] leading-snug text-white/60">{guest.search.query}</p>
          <p className="mt-5">
            <span className="tabular text-[clamp(2.2rem,3.4vw,3.6rem)] leading-none font-semibold">{searchTotal ?? "—"}</span>{" "}
            <span className="text-[clamp(1rem,1.2vw,1.25rem)] text-white/70">{copy.guest_profiles}</span>
          </p>
          <ul className="mt-5 space-y-2.5">
            {candidates.map((c, i) => {
              const chosen = c.id === guest.profile.profileId;
              return (
                <motion.li
                  key={c.id}
                  initial={false}
                  animate={{ opacity: phase === 2 && !chosen ? 0.25 : phase >= 1 ? 1 : 0 }}
                  transition={{ delay: phase === 1 ? 0.3 + i * 0.15 : 0, duration: 0.35 }}
                  className={cx("grid grid-cols-[1fr_auto] items-center gap-3 rounded-xl px-3 py-2", chosen && phase === 2 && "bg-nova-deep")}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[clamp(0.95rem,1.1vw,1.15rem)] font-medium">{c.name}</span>
                    <span className="block truncate text-[clamp(0.8rem,0.9vw,0.95rem)] text-white/60">{c.title}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="h-1.5 w-[5vw] overflow-hidden rounded-full bg-white/15">
                      <span className="block h-full rounded-full bg-nova" style={{ width: `${((c.match ?? 0) / top) * 100}%` }} />
                    </span>
                    <span className="tabular w-12 text-right text-[clamp(0.9rem,1vw,1.05rem)]">{c.match ?? "—"}%</span>
                  </span>
                </motion.li>
              );
            })}
          </ul>
          <p className="mt-5 text-[clamp(0.75rem,0.85vw,0.9rem)] text-white/50">{fill(copy.guest_saved, { date })}</p>
        </motion.div>

        {/* The guest */}
        <motion.div
          className="rounded-3xl border-2 border-nova bg-nova-wash p-7"
          initial={false}
          animate={{ opacity: phase >= 2 ? 1 : 0, x: phase >= 2 ? 0 : -16 }}
          transition={{ duration: 0.45, ease }}
        >
          <Person
            m={{ id: guest.profile.profileId, name: guest.profile.name, role: guest.profile.title, city: guest.profile.location }}
            size={52}
          />
          <p className="mt-5 text-[clamp(0.95rem,1.1vw,1.15rem)] font-medium text-nova-deep">{fill(copy.guest_why, { name: first(guest.profile.name) })}</p>
          <p className="mt-2 text-[clamp(1.1rem,1.4vw,1.5rem)] leading-snug">{plain(guest.reason)}</p>
          <button
            type="button"
            onClick={onInvite}
            className="mt-6 w-full rounded-2xl bg-white px-4 py-3 text-left text-[clamp(0.95rem,1.1vw,1.15rem)] font-medium text-nova-deep shadow-float"
          >
            {copy.guest_invite} · <span className="underline">{copy.guest_read}</span>
          </button>
        </motion.div>
      </div>
    </div>
  );
}

// ---------- 6. Claude mediates the first meeting ----------

function Meeting({ me, circle, members, story, copy, kinds, notes }: Props & { me: Member; circle: Circle; story: Link[] }) {
  const byId = new Map(members.map((m) => [m.id, m]));
  const agenda = circle.meeting?.agenda ?? [];
  const settle = plain(circle.briefs[me.id]?.settle);
  const ring = members.length;
  return (
    <div className="mx-auto grid h-full max-w-[1650px] grid-cols-[1fr_1fr] items-center gap-[4vw] px-[5vw] pb-12">
      <div className="relative mx-auto aspect-square w-full max-w-[min(42vw,70vh)]">
        <div className="absolute inset-[18%] rounded-full border border-line" />
        <div className="absolute top-1/2 left-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center">
          <Orb state="speaking" className="size-[min(13vw,22vh)]" />
          <p className="mt-2 text-lg font-semibold">Claude</p>
        </div>
        {members.map((m, i) => {
          const a = -Math.PI / 2 + (i / ring) * Math.PI * 2;
          const x = 50 + 40 * Math.cos(a);
          const y = 50 + 40 * Math.sin(a);
          const give = story.find((l) => l.from === m.id);
          const get = story.find((l) => l.to === m.id);
          return (
            <motion.div
              key={m.id}
              className="absolute flex w-[13vw] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center"
              style={{ left: `${x}%`, top: `${y}%` }}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 + i * 0.15, ease }}
            >
              <Avatar id={m.id} name={m.name} size={52} ring={m.id === me.id} />
              <p className="mt-1 text-[clamp(0.95rem,1.1vw,1.15rem)] font-semibold">{first(m.name)}</p>
              <p className="text-[clamp(0.85rem,1vw,1.05rem)] leading-tight text-dim">
                {[
                  give && `${copy.gives} ${kindName(byId.get(give.from)?.offers.find((o) => o.id === give.offerId)?.kind, kinds).toLowerCase()}`,
                  get ? `${copy.gets} ${kindName(byId.get(get.to)?.needs.find((n) => n.id === get.needId)?.kind, kinds).toLowerCase()}` : copy.open_seat.toLowerCase(),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </motion.div>
          );
        })}
      </div>
      <div>
        <span className="rounded-full bg-amber-wash px-3 py-1 text-sm font-medium text-amber" title={notes.mockup}>
          {copy.mockup}
        </span>
        <Headline className="mt-5" sub={copy.meet_sub}>
          {copy.meet_title}
        </Headline>
        <p className="mt-[4vh] text-[clamp(0.95rem,1.1vw,1.15rem)] font-medium text-dim">{copy.meet_agenda}</p>
        <ol className="mt-3 space-y-3">
          {agenda.map((item, i) => (
            <motion.li
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1 + i * 0.3, ease }}
              className="flex gap-4 text-[clamp(1.1rem,1.4vw,1.5rem)] leading-snug"
            >
              <span className="tabular font-semibold text-nova-deep">{i + 1}</span>
              {plain(item)}
            </motion.li>
          ))}
        </ol>
        {settle && (
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2.2, ease }}
            className="mt-[4vh] rounded-3xl rounded-tl-md bg-fog px-6 py-5 text-[clamp(1.05rem,1.35vw,1.45rem)] leading-snug"
          >
            <b>{fill(copy.meet_line, { name: first(me.name) })}</b> {settle}
          </motion.p>
        )}
      </div>
    </div>
  );
}
