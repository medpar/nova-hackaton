"use client";

// The circle's first meeting, shown as a Google Meet call inside the dashboard.
// Claude takes part the way it does in Claude Meetings: its own tile, microphone
// muted, mediating by writing in the call's chat. Nothing connects anywhere: the
// chat plays a short script, one message every couple of seconds: Claude gives
// each member the floor, they answer with what they bring, and my turn comes last.
import {
  Captions,
  Hand,
  Info,
  LockKeyhole,
  MessageSquareText,
  Mic,
  MicOff,
  MonitorUp,
  MoreVertical,
  PhoneOff,
  SendHorizontal,
  Shapes,
  Smile,
  Users,
  Video,
  VideoOff,
  X,
  type LucideIcon,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ClaudeMark } from "../claude-mark";
import { cx, plain } from "../style";
import { Avatar } from "../ui";

export type MeetingProps = {
  me: { id: string; name: string };
  /** Everyone at the table, me included (3 to 6 people). */
  members: { id: string; name: string; role: string; needs: { id: string; kind: string }[]; offers: { id: string; kind: string }[] }[];
  /** The circle: its links say who gives what to whom, its open needs what nobody covers yet. */
  circle: { id: string; name: string; links: { from: string; to: string; offerId: string }[]; openNeeds: { memberId: string; needId: string }[] };
  /** Names of the kinds of need and offer, in the page's language. */
  kinds: Record<string, string>;
  /** Interface text for the current language. */
  t: Record<string, string>;
  onLeave: () => void;
};

/** One message of the script: who writes it (a member's id, or nobody for Claude), the text, and who has the floor. */
type Line = { who?: string; text: string; floor?: string };
/** One chat message: a line of the script by index, something I typed, or Claude's answer to it. */
type Entry = { at: string; line: number | null; text: string; noted?: boolean };

const GAP = 10;
const PACE = 2300;
const CLAUDE_GREY = "#262624"; // the dark grey of Claude's own apps
const SOLID = "bg-[#3C4043] text-white hover:bg-[#4A4E52]";
const RED = "bg-[#EA4335] text-white hover:bg-[#D93025]";
const BARE = "text-white hover:bg-white/10";

const hhmm = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
const everySecond = (tick: () => void) => {
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);
};
const entry = (line: number | null, text = ""): Entry => ({ at: hhmm(), line, text });
const firstName = (name: string) => plain(name).trim().split(/\s+/)[0];
const named = (text: string, name: string) => String(text ?? "").replace("{{name}}", firstName(name));
const fill = (text: string, values: Record<string, string>) => String(text ?? "").replace(/{{(\w+)}}/g, (_, k: string) => values[k] ?? "");
/** A kind's name inside a sentence: "Insider knowledge" reads "insider knowledge", "CV review" stays. */
const inline = (label: string) => (/^[A-ZÁÉÍÓÚ][a-záéíóúñ]/.test(label) ? label[0].toLowerCase() + label.slice(1) : label);

/** The grid fills the stage, so the tiles end level with the chat beside them; the column count keeps them closest to 4:3. */
function fit(n: number, w: number, h: number) {
  let best = { w: 0, h: 0, cols: 1 };
  let off = Infinity;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const tw = Math.floor((w - GAP * (cols - 1)) / cols);
    const th = Math.floor((h - GAP * (rows - 1)) / rows);
    const d = tw > 0 && th > 0 ? Math.abs(Math.log(tw / th / 1.3)) : Infinity;
    if (d < off) {
      off = d;
      best = { w: tw, h: th, cols };
    }
  }
  return best;
}

export function MeetingRoom({ me, members, circle, kinds, t, onLeave }: MeetingProps) {
  const calm = useReducedMotion();
  const now = useSyncExternalStore(everySecond, hhmm, () => "");
  const [log, setLog] = useState<Entry[]>([]);
  const [draft, setDraft] = useState("");
  const [mic, setMic] = useState(true);
  const [camera, setCamera] = useState(false);
  const [chat, setChat] = useState(true);
  const [seen, setSeen] = useState(0);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const stage = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);

  // The script: Claude opens, each member says what they bring when Claude gives them the floor, and I go last.
  const byId = new Map(members.map((m) => [m.id, m]));
  const others = members.filter((m) => m.id !== me.id);
  const kind = (k?: string) => (k && k !== "other" && kinds[k] ? inline(kinds[k]) : "");
  const offer = (m: (typeof members)[number]) => {
    const given = circle.links
      .filter((l) => l.from === m.id && byId.has(l.to))
      .slice(0, 2)
      .map((l) => ({ to: firstName(byId.get(l.to)!.name), kind: kind(m.offers.find((o) => o.id === l.offerId)?.kind) }));
    const [a, b] = given;
    if (!a) return t.offer_none;
    if (b && a.kind && a.kind === b.kind) return fill(t.offer_same, { to: a.to, to2: b.to, kind: a.kind });
    if (b && a.kind && b.kind) return fill(t.offer_two, { to: a.to, kind: a.kind, to2: b.to, kind2: b.kind });
    if (b) return fill(t.offer_both, { to: a.to, to2: b.to });
    return a.kind ? fill(t.offer_one, a) : fill(t.offer_plain, a);
  };
  const script: Line[] = [{ text: t.join_notice }];
  others.forEach((m, i) => {
    script.push({ text: named(i ? (i % 2 ? t.next : t.next_2) : t.start, m.name), floor: m.id });
    script.push({ who: m.id, text: offer(m), floor: m.id });
    const open = circle.openNeeds.find((n) => n.memberId === m.id);
    const missing = open && kind(m.needs.find((n) => n.id === open.needId)?.kind);
    if (missing) {
      script.push({ who: m.id, text: fill(t.need_open, { kind: missing }), floor: m.id });
      script.push({ text: t.open_reply, floor: m.id });
    }
  });
  const helpers = [...new Set(circle.links.filter((l) => l.to === me.id && byId.has(l.from)).map((l) => firstName(byId.get(l.from)!.name)))];
  const who = helpers.length > 1 ? `${helpers.slice(0, -1).join(", ")} ${t.and} ${helpers[helpers.length - 1]}` : helpers[0];
  script.push({ text: fill(who ? t.your_turn : t.your_turn_plain, { name: firstName(me.name), from: who ?? "" }), floor: me.id });
  const lines = script.length;
  const step = log.filter((e) => e.line !== null).length;
  const speakerId = script[step - 1]?.floor;
  const speaker = members.find((m) => m.id === speakerId);
  const status = speaker ? named(t.status_turn, speaker.name) : t.status_idle;

  // The next line of the script, a few seconds after the last one. It stops after the last turn.
  useEffect(() => {
    if (step >= lines) return;
    const id = setTimeout(() => {
      const next = entry(step);
      setLog((l) => [...l, next]);
    }, step ? PACE : 900);
    return () => clearTimeout(id);
  }, [step, lines]);

  // Once the script is over, Claude answers what I write, once per message.
  const last = log[log.length - 1];
  const owed = step >= lines && last?.line === null && !last.noted;
  useEffect(() => {
    if (!owed) return;
    const id = setTimeout(() => setLog((l) => [...l, { ...entry(null), noted: true }]), 1100);
    return () => clearTimeout(id);
  }, [owed, log.length]);

  // The tiles are sized from the room the stage has, which changes when the chat opens.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Keep the newest message in view. Scrolls the list itself, never the page.
  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: calm ? "auto" : "smooth" });
  }, [log.length, chat, calm]);

  const size = fit(members.length + 1, box.w, box.h);
  const face = Math.max(40, Math.min(96, Math.round(size.h * 0.42)));
  const tile = { width: size.w, height: size.h };
  const unread = !chat && log.length > seen;
  const toggleChat = () => {
    setSeen(log.length);
    setChat((v) => !v);
  };
  const quiet: [string, LucideIcon][] = [[t.captions, Captions], [t.reactions, Smile], [t.present, MonitorUp], [t.hand, Hand], [t.more, MoreVertical]];

  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-3xl bg-[#202124] text-white">
      <div className="flex min-h-0 flex-1 gap-3 p-3 pb-0">
        {/* stage: one tile per member, cameras off, and Claude's */}
        <div ref={stage} className="grid min-w-0 flex-1 place-items-center overflow-hidden">
          {size.w > 0 && (
            <div className="flex flex-wrap content-center justify-center" style={{ gap: GAP, width: size.cols * size.w + (size.cols - 1) * GAP }}>
              {members.map((m) => {
                const mine = m.id === me.id;
                const live = m.id === speakerId && (!mine || mic);
                return (
                  <div
                    key={m.id}
                    title={plain(m.role)}
                    style={tile}
                    className={cx(
                      "relative grid place-items-center overflow-hidden rounded-xl bg-[#3C4043] outline-2 -outline-offset-2 transition-[outline-color] duration-300",
                      live ? "outline-[#8AB4F8]" : "outline-transparent",
                    )}
                  >
                    <Avatar id={m.id} name={plain(m.name)} size={face} />
                    <span className="absolute bottom-3 left-3.5 max-w-[80%] truncate text-sm font-medium text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.6)]">
                      {mine ? t.you : plain(m.name)}
                    </span>
                    {/* my own tile follows my microphone button: no badge while it is on */}
                    {(live || !mine || !mic) && <MicBadge live={live} />}
                  </div>
                );
              })}
              <div style={{ ...tile, background: CLAUDE_GREY }} className="relative grid place-items-center overflow-hidden rounded-xl ring-1 ring-inset ring-white/10">
                <div className="flex flex-col items-center gap-3 px-4 text-center">
                  <ClaudeMark size={face} />
                  <p key={status} className="animate-fade text-sm font-medium leading-snug text-[#F0EEE6]/80">
                    {status}
                  </p>
                </div>
                <span className="absolute bottom-3 left-3.5 text-sm font-medium text-white">{t.claude}</span>
                <MicBadge live={false} />
              </div>
            </div>
          )}
        </div>

        {/* in-call messages. Closed, it stays mounted but out of layout, so the draft is kept. */}
        <aside className={cx("w-[min(360px,46%)] shrink-0 flex-col overflow-hidden rounded-2xl bg-white text-[#202124]", chat ? "flex animate-fade" : "hidden")}>
          <header className="flex h-16 shrink-0 items-center justify-between pl-6 pr-3">
            <h2 className="text-lg">{t.chat_title}</h2>
            <button type="button" aria-label={t.close} title={t.close} onClick={toggleChat} className="grid size-10 place-items-center rounded-full text-[#5F6368] transition-colors hover:bg-black/5">
              <X className="size-5" />
            </button>
          </header>
          <p className="mx-4 shrink-0 rounded-lg bg-[#F1F3F4] px-3 py-2.5 text-center text-xs leading-snug text-[#5F6368]">{t.chat_hint}</p>
          <div ref={list} aria-live="polite" className="scroll-quiet min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {log.map((e, i) => {
              const line = e.line === null ? undefined : script[e.line];
              const author = line ? byId.get(line.who ?? "") : e.noted ? undefined : byId.get(me.id);
              return (
                <motion.div key={i} className="flex gap-2.5" initial={calm ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                  {author ? (
                    <Avatar id={author.id} name={plain(author.name)} size={28} />
                  ) : (
                    <span className="grid size-7 shrink-0 place-items-center rounded-full" style={{ background: CLAUDE_GREY }}>
                      <ClaudeMark size={16} />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-bold">
                      {!author ? t.claude : author.id === me.id ? t.you : plain(author.name)}
                      <span className="tabular ml-2 text-xs font-normal text-[#5F6368]">{e.at}</span>
                    </p>
                    <p className="mt-0.5 text-sm leading-snug text-[#3C4043] [overflow-wrap:anywhere]">{line ? line.text : e.noted ? t.noted : e.text}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>
          <form
            className="m-3 flex h-12 shrink-0 items-center rounded-full bg-[#F1F3F4] pl-5 pr-1"
            onSubmit={(ev) => {
              ev.preventDefault();
              if (!draft.trim()) return;
              const mine = entry(null, draft.trim());
              setLog((l) => [...l, mine]);
              setDraft("");
            }}
          >
            <input
              value={draft}
              onChange={(ev) => setDraft(ev.target.value)}
              placeholder={t.chat_placeholder}
              aria-label={t.chat_placeholder}
              className="min-w-0 flex-1 bg-transparent text-sm text-[#202124] placeholder:text-[#5F6368] focus:outline-none"
            />
            <button
              type="submit"
              aria-label={t.send}
              title={t.send}
              disabled={!draft.trim()}
              className="grid size-10 shrink-0 place-items-center rounded-full text-[#1A73E8] transition-colors hover:bg-black/5 disabled:text-[#9AA0A6] disabled:hover:bg-transparent"
            >
              <SendHorizontal className="size-5" />
            </button>
          </form>
        </aside>
      </div>

      {/* bottom bar: time and code, the call's controls, the side panels */}
      <footer className="flex h-20 shrink-0 items-center gap-3 px-5">
        <div className="flex min-w-0 flex-1 items-center gap-3 text-sm">
          <span className="tabular truncate">
            {now}
            <span className="mx-2 text-white/40">|</span>
            {`orb-${circle.id.toLowerCase()}-meet`}
          </span>
          <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-white/70">{t.preview}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          <Round label={t.mic} icon={mic ? Mic : MicOff} pressed={mic} onClick={() => setMic((v) => !v)} className={mic ? SOLID : RED} />
          <Round label={t.camera} icon={camera ? Video : VideoOff} pressed={camera} onClick={() => setCamera((v) => !v)} className={camera ? SOLID : RED} />
          {quiet.map(([label, icon], i) => (
            <Round key={i} label={label} icon={icon} className={SOLID} />
          ))}
          <Round label={t.leave} icon={PhoneOff} onClick={onLeave} className={cx("w-14", RED)} />
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-end gap-1">
          <Round label={t.details} icon={Info} className={BARE} />
          <Round label={t.people} icon={Users} className={BARE}>
            <span className="tabular absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#5F6368] px-1 text-[11px] font-medium">{members.length + 1}</span>
          </Round>
          <Round label={t.chat} icon={MessageSquareText} pressed={chat} onClick={toggleChat} className={chat ? "bg-[#8AB4F8]/20 text-[#8AB4F8]" : BARE}>
            {unread && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-[#8AB4F8]" />}
          </Round>
          <Round label={t.activities} icon={Shapes} className={BARE} />
          <Round label={t.host} icon={LockKeyhole} className={BARE} />
        </div>
      </footer>
    </div>
  );
}

/** A round button of the bottom bar. The label is both its tooltip and its accessible name. */
function Round({ label, icon: Icon, className, pressed, onClick, children }: { label: string; icon: LucideIcon; className: string; pressed?: boolean; onClick?: () => void; children?: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={cx("relative grid size-10 shrink-0 place-items-center rounded-full transition-[background-color,color,transform] duration-150 active:scale-95", className)}
    >
      <Icon className="size-5" />
      {children}
    </button>
  );
}

/** Top right of a tile: microphone off, or Meet's blue badge with three moving bars for whoever is speaking. */
function MicBadge({ live }: { live: boolean }) {
  if (!live) {
    return (
      <span aria-hidden className="absolute right-3 top-3 grid size-7 place-items-center rounded-full bg-[#202124]/70 text-white">
        <MicOff className="size-4" />
      </span>
    );
  }
  return (
    <span aria-hidden className="absolute right-3 top-3 flex size-7 items-center justify-center gap-[3px] rounded-full bg-[#1A73E8]">
      {[0, 1, 2].map((i) => (
        <span key={i} className={cx("w-[3px] rounded-full bg-white motion-safe:animate-wave", i === 1 ? "h-3.5" : "h-2")} style={{ animationDelay: `${i * -0.3}s` }} />
      ))}
    </span>
  );
}
