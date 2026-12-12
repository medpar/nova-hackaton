"use client";

// The people in the member's circle: who they are at a glance, why Orbit matched
// them, and a chat with each one. "Draft with Claude" writes the first message from the
// match; the member edits it and sends it.
import {
  BookOpen,
  Briefcase,
  CalendarCheck,
  CalendarPlus,
  ChevronDown,
  Compass,
  FileText,
  GraduationCap,
  Handshake,
  KeyRound,
  Lightbulb,
  MapPin,
  Megaphone,
  MessagesSquare,
  Puzzle,
  SendHorizontal,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  UserSearch,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { CalendarEvent, ChatMessage, Guest, Lang, Member } from "@/lib/types";
import { cx, plain } from "../style";
import { Avatar, Button, Spinner } from "../ui";
import { first, GET, GIVE, type AppCopy, type Tie } from "./circle";

type Props = {
  t: AppCopy["members"];
  lang: Lang;
  /** Times are only drawn in the browser, where the member's time zone is known. */
  mounted: boolean;
  others: Member[];
  ties: Tie[];
  /** The guest for the open seat, once invited. */
  guest: Guest | null;
  onGuest: () => void;
  messages: ChatMessage[];
  events: CalendarEvent[];
  selected: string;
  onSelect: (id: string) => void;
  onSend: (to: string, text: string) => Promise<void>;
  onDraft: (to: string) => Promise<string>;
  onBook: (to: string) => void;
  onCalendar: () => void;
  /** Names of the kinds of need and offer, in the page's language. */
  kinds: Record<string, string>;
};

const fill = (text: string, name: string) => text.replace("{{name}}", first(name));

function Composer({ t, to, onSend, onDraft }: { t: AppCopy["members"]; to: Member; onSend: Props["onSend"]; onDraft: Props["onDraft"] }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<"draft" | "send" | null>(null);
  const [error, setError] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const typing = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => void (typing.current && clearInterval(typing.current)), []);
  // The box grows with what is in it, up to a few lines.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(168, el.scrollHeight)}px`;
  }, [text]);

  const draft = async () => {
    setBusy("draft");
    setError(false);
    try {
      const full = await onDraft(to.id);
      // Claude's draft is written into the box a few characters at a time.
      let shown = 0;
      typing.current = setInterval(() => {
        shown = Math.min(full.length, shown + 4);
        setText(full.slice(0, shown));
        if (shown >= full.length && typing.current) {
          clearInterval(typing.current);
          typing.current = null;
          setBusy(null);
          box.current?.focus();
        }
      }, 16);
    } catch {
      setError(true);
      setBusy(null);
    }
  };
  const send = async () => {
    const clean = text.trim();
    if (!clean || busy) return;
    setBusy("send");
    setError(false);
    try {
      await onSend(to.id, clean);
      setText("");
    } catch {
      setError(true);
    }
    setBusy(null);
  };
  return (
    <div className="border-t border-line p-4">
      {error && <p className="mb-2 text-[13px] text-danger">{t.error}</p>}
      <div className="rounded-2xl border border-line-strong bg-white p-2 transition-colors focus-within:border-ink">
        <textarea
          ref={box}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send();
            }
          }}
          readOnly={busy === "draft"}
          placeholder={busy === "draft" ? t.drafting : fill(t.placeholder, to.name)}
          className="block w-full resize-none bg-transparent px-2 py-1.5 text-[15px] leading-relaxed outline-none placeholder:text-faint"
        />
        <div className="mt-1 flex items-center justify-between">
          <button
            type="button"
            onClick={draft}
            disabled={busy != null}
            className="flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-nova-deep transition-colors hover:bg-nova-wash disabled:opacity-60"
          >
            {busy === "draft" ? <Spinner /> : <Sparkles size={15} />}
            {busy === "draft" ? t.drafting : t.draft}
          </button>
          <button
            type="button"
            onClick={send}
            disabled={!text.trim() || busy != null}
            aria-label={t.send}
            className="grid size-8 place-items-center rounded-full bg-ink text-white transition-opacity disabled:opacity-25"
          >
            <SendHorizontal size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function Members({ t, lang, mounted, others, ties, guest, onGuest, messages, events, selected, onSelect, onSend, onDraft, onBook, onCalendar, kinds }: Props) {
  const them = others.find((m) => m.id === selected) ?? others[0];
  const thread = messages.filter((m) => m.to === them?.id);
  const end = useRef<HTMLDivElement>(null);
  // Braces on purpose: newer browsers return a promise from scrollIntoView, and an effect may only return a clean-up.
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [thread.length, them?.id]);
  if (!them) return null;
  const give = ties.find((x) => x.role === "give" && x.to.id === them.id);
  const get = ties.find((x) => x.role === "get" && x.from.id === them.id);
  const booked = events.find((e) => e.kind === "one_to_one" && e.withId === them.id);
  const hour = (at: string) => new Date(at).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const day = (at: string) => new Date(at).toLocaleDateString(lang, { weekday: "short", day: "numeric", month: "short" });
  return (
    <div className="flex h-full gap-5 p-6">
      {/* who is in the circle */}
      <ul className="w-64 shrink-0 space-y-1">
        {others.map((m) => {
          const gives = ties.some((x) => x.role === "give" && x.to.id === m.id);
          const gets = ties.some((x) => x.role === "get" && x.from.id === m.id);
          return (
            <li key={m.id}>
              <button
                onClick={() => onSelect(m.id)}
                aria-current={m.id === them.id}
                className={cx("flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition-colors", m.id === them.id ? "bg-white shadow-float" : "hover:bg-fog")}
              >
                <Avatar id={m.id} name={m.name} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{m.name}</span>
                  <span className="block truncate text-[13px] text-dim">{m.role}</span>
                </span>
                <span className="flex gap-1">
                  {gives && <i className="size-2 rounded-full" style={{ background: GIVE }} />}
                  {gets && <i className="size-2 rounded-full" style={{ background: GET }} />}
                </span>
              </button>
            </li>
          );
        })}
        {guest && (
          <li>
            <button onClick={onGuest} className="flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition-colors hover:bg-fog">
              <Avatar id={guest.profile.profileId} name={guest.profile.name} size={40} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{guest.profile.name}</span>
                <span className="block truncate text-[13px] text-amber">
                  {t.guest} · {t.invited}
                </span>
              </span>
            </button>
          </li>
        )}
      </ul>

      {/* the chat with the selected member */}
      <section className="flex min-w-0 flex-1 flex-col rounded-3xl bg-white shadow-float">
        <header className="flex items-center gap-3 border-b border-line px-5 py-3.5">
          <Avatar id={them.id} name={them.name} size={36} />
          <p className="min-w-0 flex-1 truncate font-medium">{them.name}</p>
          {booked ? (
            <Button size="sm" variant="secondary" onClick={onCalendar}>
              <CalendarCheck size={15} />
              {mounted ? `${day(booked.start)} · ${hour(booked.start)}` : t.booked}
            </Button>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => onBook(them.id)}>
              <CalendarPlus size={15} />
              {t.book}
            </Button>
          )}
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {thread.length === 0 ? (
            <p className="grid h-full place-items-center text-sm text-faint">{t.empty}</p>
          ) : (
            <ol className="flex min-h-full flex-col justify-end gap-2">
              {thread.map((m) => (
                <li key={m.id} className="ml-auto max-w-[78%] animate-rise">
                  <p className="whitespace-pre-wrap rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-[15px] leading-relaxed text-white">{m.text}</p>
                  <p className="mt-1 text-right text-[11px] text-faint">
                    {mounted && hour(m.at)} · {t.sent}
                  </p>
                </li>
              ))}
            </ol>
          )}
          <div ref={end} />
        </div>
        <Composer key={them.id} t={t} to={them} onSend={onSend} onDraft={onDraft} />
      </section>

      <Profile key={them.id} t={t} them={them} give={give} get={get} kinds={kinds} />
    </div>
  );
}

// One icon per kind of need or offer, so a profile reads at a glance.
const ICONS: Record<string, LucideIcon> = {
  mentoring: GraduationCap,
  mentor: GraduationCap,
  introductions: Handshake,
  cv_review: FileText,
  interview_prep: MessagesSquare,
  work: Briefcase,
  investment_advice: TrendingUp,
  investment: TrendingUp,
  insider_knowledge: Lightbulb,
  insider_access: KeyRound,
  hiring: UserSearch,
  talent: UserSearch,
  career_switch_guide: Compass,
  clients: Target,
  partners: Puzzle,
  cofounder: Users,
  peer_learning: BookOpen,
  local_community: MapPin,
  visibility: Megaphone,
};

type Fact = { key: string; icon: LucideIcon; label: string; over?: string; text: string; color: string; tint: string };

/** Who they are, at a glance: a few chips, then one icon row per exchange, need and offer. A row opens to its sentence. */
function Profile({ t, them, give, get, kinds }: { t: AppCopy["members"]; them: Member; give?: Tie; get?: Tie; kinds: Record<string, string> }) {
  const [open, setOpen] = useState<string | null>(null);
  const row = (key: string, kind: string, text: string, color: string, tint: string, over?: string): Fact => ({ key, icon: ICONS[kind] ?? Sparkles, label: kinds[kind] ?? kind, over, text, color, tint });
  const kindOf = (x: Tie) => x.from.offers.find((o) => o.id === x.link.offerId)?.kind ?? "other";
  const groups: [string, Fact[]][] = [
    [
      "",
      [
        ...(give ? [row("give", kindOf(give), give.link.reason, GIVE, "#e3f4f1", fill(t.you_give, them.name))] : []),
        ...(get ? [row("get", kindOf(get), get.link.reason, GET, "#e9ebfb", fill(t.you_get, them.name))] : []),
      ],
    ],
    [t.needs, them.needs.map((x) => row(x.id, x.kind, x.text, "#b26a00", "#fdf1dc"))],
    [t.offers, them.offers.map((x) => row(x.id, x.kind, x.text, "#087f77", "#e3f4f1"))],
  ];
  const chip = "inline-flex h-7 items-center gap-1.5 rounded-full bg-fog px-2.5 text-[13px] text-dim";
  return (
    <aside className="w-[320px] shrink-0 overflow-y-auto rounded-3xl bg-white p-5 shadow-float">
      <div className="flex flex-col items-center text-center">
        <Avatar id={them.id} name={them.name} size={64} />
        <p className="mt-3 text-lg font-semibold tracking-tight">{them.name}</p>
        <p className="line-clamp-2 text-sm text-dim">{them.role}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          <span className={chip}>
            <MapPin size={13} />
            {them.city}
          </span>
          {them.years != null && (
            <span className={chip}>
              <Briefcase size={13} />
              {t.years.replace("{{n}}", String(them.years))}
            </span>
          )}
          {them.tags.slice(0, 2).map((tag) => (
            <span key={tag} className={chip}>
              {tag}
            </span>
          ))}
        </div>
      </div>
      {groups.map(([title, facts]) =>
        facts.length ? (
          <section key={title} className="mt-5">
            {title && <h3 className="mb-1 px-1.5 text-xs font-semibold uppercase tracking-wide text-faint">{title}</h3>}
            <ul>
              {facts.map((f) => (
                <li key={f.key}>
                  <button
                    onClick={() => setOpen(open === f.key ? null : f.key)}
                    aria-expanded={open === f.key}
                    className="flex w-full items-center gap-3 rounded-xl p-1.5 text-left transition-colors hover:bg-fog"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl" style={{ background: f.tint, color: f.color }}>
                      <f.icon size={17} />
                    </span>
                    <span className="min-w-0 flex-1">
                      {f.over && (
                        <span className="block truncate text-xs font-medium" style={{ color: f.color }}>
                          {f.over}
                        </span>
                      )}
                      <span className="block truncate text-[15px] font-medium">{f.label}</span>
                    </span>
                    <ChevronDown size={15} className={cx("shrink-0 text-faint transition-transform duration-200", open === f.key && "rotate-180")} />
                  </button>
                  {open === f.key && <p className="animate-fade pb-2 pl-[3.375rem] pr-2 text-[13px] leading-relaxed text-dim">{plain(f.text)}</p>}
                </li>
              ))}
            </ul>
          </section>
        ) : null,
      )}
    </aside>
  );
}
