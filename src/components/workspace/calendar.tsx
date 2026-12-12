"use client";

// The member's week: the circle's meeting, their 1:1s and events at Nova House on one
// hour grid. The parent owns the list; this draws it and reports changes through the callbacks.
import { ChevronLeft, ChevronRight, MapPin, Plus, Video, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { CalendarEvent, Lang } from "@/lib/types";
import { cx } from "../style";
import { Avatar, Button, Input, Segmented, Select } from "../ui";

export type CalendarProps = {
  events: CalendarEvent[];
  /** The other members of the circle, for 1:1s. */
  members: { id: string; name: string }[];
  lang: Lang;
  /** Interface text for the current language. */
  t: Record<string, string>;
  onAdd: (event: Omit<CalendarEvent, "id">) => void;
  onUpdate: (id: string, patch: Partial<CalendarEvent>) => void;
  onDelete: (id: string) => void;
  /** Open the meeting room for a circle meeting. */
  onJoin: (id: string) => void;
};

const DAY_START = 8 * 60; // minutes from midnight; the grid runs 08:00 to 22:00
const SPAN = 14 * 60;
const HOUR_PX = 56; // the least an hour gets; rows stretch to fill a taller screen
const HOURS = Array.from({ length: SPAN / 60 }, (_, i) => DAY_START + i * 60);
const STARTS = Array.from({ length: SPAN / 30 }, (_, i) => DAY_START + i * 30);
const LENGTHS = [30, 45, 60];
const POP_W = 320;
const COLS = "grid grid-cols-[56px_repeat(7,minmax(0,1fr))]";
const ICON = "grid size-8 shrink-0 place-items-center rounded-full text-dim transition-colors duration-150 hover:bg-fog hover:text-ink";
const BLOCK: Record<CalendarEvent["kind"], string> = {
  circle: "bg-nova-deep text-white",
  one_to_one: "border border-line-strong bg-white pl-3 text-ink before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-ink",
  house: "bg-amber-wash text-amber",
};
const DOT: Record<CalendarEvent["kind"], string> = { circle: "bg-nova-deep", one_to_one: "bg-ink", house: "bg-amber" };

/** A slot: index in the visible days, start in minutes from midnight, length in minutes. */
type When = { day: number; start: number; minutes: number };
type Pos = { left: number; top?: number; bottom?: number };
type Pop = { pos: Pos; id: string } | { pos: Pos; when: When };
type Placed = { ev: CalendarEvent; start: number; end: number; col: number; cols: number };

// The current minute as an external store: null on the server, so nothing that depends on
// the clock or the time zone is drawn before the browser has it.
const tick = (cb: () => void) => {
  const id = setInterval(cb, 15_000);
  return () => clearInterval(id);
};
const thisMinute = () => Math.floor(Date.now() / 60_000);
const noMinute = () => null;

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const minuteOf = (d: Date) => d.getHours() * 60 + d.getMinutes();
const snap = (m: number) => Math.min(Math.max(Math.floor(m / 30) * 30, DAY_START), DAY_START + SPAN - 30);
const pct = (minutes: number) => `${(minutes / SPAN) * 100}%`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const first = (name?: string) => (name ?? "").trim().split(/\s+/)[0];
const fill = (text: string | undefined, key: string, value: string) => (text ?? "").replace(`{{${key}}}`, value);
/** A local day and a minute of it, as the ISO string the parent stores. */
const toIso = (day: Date, minutes: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes).toISOString();

function formats(lang: Lang) {
  const locale = lang === "es" ? "es-ES" : "en-GB";
  const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const month = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" });
  const day = new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short" });
  const date = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" });
  return {
    weekday: new Intl.DateTimeFormat(locale, { weekday: "short" }),
    month: (from: Date, to: Date) => cap(month.formatRange(from, to)),
    day: (d: Date) => cap(day.format(d)),
    date: (d: Date) => cap(date.format(d)),
    clock: (minutes: number) => time.format(new Date(2000, 0, 1, 0, minutes)),
    // Joined by hand: formatRange drops the leading zero in Spanish, and the grid's labels keep it.
    range: (ev: CalendarEvent) => `${time.format(new Date(ev.start))}–${time.format(new Date(Date.parse(ev.start) + ev.minutes * 60_000))}`,
  };
}
type Formats = ReturnType<typeof formats>;

/** One day's events with a column each, so the ones that overlap sit side by side. */
function layout(day: CalendarEvent[]): Placed[] {
  const sorted: Placed[] = day
    .map((ev) => {
      const start = Math.min(Math.max(minuteOf(new Date(ev.start)), DAY_START), DAY_START + SPAN - 30);
      return { ev, start, end: Math.min(start + Math.max(ev.minutes, 30), DAY_START + SPAN), col: 0, cols: 1 };
    })
    .sort((a, b) => a.start - b.start || b.end - a.end);
  let group: Placed[] = [];
  let groupEnd = 0;
  const close = () => {
    const cols = Math.max(0, ...group.map((p) => p.col)) + 1;
    for (const p of group) p.cols = cols;
    group = [];
  };
  for (const p of sorted) {
    if (p.start >= groupEnd) close();
    const taken = new Set(group.filter((q) => q.end > p.start).map((q) => q.col));
    while (taken.has(p.col)) p.col++;
    group.push(p);
    groupEnd = Math.max(groupEnd, p.end);
  }
  close();
  return sorted;
}

/** Where a popover goes: beside the clicked element (under the header button), kept inside the calendar. */
function place(el: HTMLElement, under = false): Pos {
  const r = el.getBoundingClientRect();
  const b = (el.closest("[data-calendar]") ?? document.body).getBoundingClientRect();
  const x = under ? r.right - POP_W : r.right + 8 + POP_W <= b.right ? r.right + 8 : r.left - 8 - POP_W;
  const left = Math.max(8, Math.min(x - b.left, b.width - POP_W - 8));
  if (under) return { left, top: r.bottom + 8 - b.top };
  // In the lower half the popover grows upwards from the element's bottom edge.
  return r.top + r.bottom > b.top + b.bottom ? { left, bottom: Math.max(8, b.bottom - r.bottom) } : { left, top: Math.max(8, r.top - b.top) };
}

export function Calendar({ events, members, lang, t, onAdd, onUpdate, onDelete, onJoin }: CalendarProps) {
  const minute = useSyncExternalStore<number | null>(tick, thisMinute, noMinute);
  const [week, setWeek] = useState(0); // weeks away from the rolling week that starts today
  const [pop, setPop] = useState<Pop | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const scrolled = useRef(false);
  const f = useMemo(() => formats(lang), [lang]);

  const now = minute == null ? null : new Date(minute * 60_000);
  const today = now ? new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() : null;
  const nowMin = now ? minuteOf(now) : 0;
  const days = useMemo(() => (today == null ? [] : Array.from({ length: 7 }, (_, i) => addDays(new Date(today), week * 7 + i))), [today, week]);
  const placed = useMemo(() => days.map((d) => layout(events.filter((e) => sameDay(new Date(e.start), d)))), [days, events]);
  const draft = pop && "when" in pop ? pop.when : null;
  const selected = pop && "id" in pop ? events.find((e) => e.id === pop.id) : undefined;
  const open = pop !== null;
  const close = () => setPop(null);
  // The header button proposes the next half hour, or tomorrow morning once today's grid has run out.
  const next: When = week === 0 && nowMin + 30 < DAY_START + SPAN ? { day: 0, start: snap(nowMin + 30), minutes: 30 } : { day: week === 0 ? 1 : 0, start: 9 * 60, minutes: 30 };

  // Once the clock is known, bring the current hour (or an earlier first event) into view.
  useEffect(() => {
    const el = scroller.current;
    if (!el || scrolled.current || !days.length) return;
    scrolled.current = true;
    const from = Math.min(nowMin, ...placed.flat().map((p) => p.start)) - 30;
    el.scrollTop = ((from - DAY_START) / SPAN) * (el.scrollHeight - 56);
  }, [days, placed, nowMin]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPop(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div data-calendar className="relative flex h-full w-full flex-col overflow-hidden bg-white text-ink">
      <header className="flex h-14 shrink-0 items-center gap-1 px-4">
        <h2 className="mr-3 text-lg font-semibold tracking-tight">{days.length ? f.month(days[0], days[6]) : " "}</h2>
        <Button variant="secondary" size="sm" onClick={() => setWeek(0)}>{t.today}</Button>
        <button type="button" aria-label={t.previous} onClick={() => setWeek((w) => w - 1)} className={ICON}><ChevronLeft className="size-4" /></button>
        <button type="button" aria-label={t.next} onClick={() => setWeek((w) => w + 1)} className={ICON}><ChevronRight className="size-4" /></button>
        <Button size="sm" className="ml-auto" disabled={!days.length} onClick={(e) => setPop({ pos: place(e.currentTarget, true), when: next })}>
          <Plus className="size-4" />
          {t.new_event}
        </Button>
      </header>

      <div ref={scroller} className="scroll-quiet isolate flex min-h-0 flex-1 flex-col overflow-y-auto border-t border-line">
        <div className={cx(COLS, "sticky top-0 z-10 min-h-11 shrink-0 border-b border-line bg-white")}>
          <span />
          {days.map((d) => (
            <div key={d.getTime()} aria-current={d.getTime() === today ? "date" : undefined} className="flex h-11 items-center justify-center gap-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wide text-faint">{f.weekday.format(d)}</span>
              <span className={cx("tabular grid size-6 place-items-center rounded-full text-[13px] font-medium", d.getTime() === today && "bg-ink text-white")}>{d.getDate()}</span>
            </div>
          ))}
        </div>

        <div className={cx(COLS, "flex-1")} style={{ minHeight: (SPAN / 60) * HOUR_PX + 12 }}>
          <div className="flex flex-col pt-3">
            <div className="relative flex-1">
              {HOURS.map((m) => (
                <span key={m} className="tabular absolute right-2 -translate-y-1/2 text-[11px] text-faint" style={{ top: pct(m - DAY_START) }}>{f.clock(m)}</span>
              ))}
            </div>
          </div>
          {days.map((d, i) => (
            <div key={d.getTime()} className="flex flex-col border-l border-line pt-3">
              <div className="relative flex-1">
                {/* Half-hour slots; the ones on the hour draw the grid's lines. They stay out of the tab order: the header button is the keyboard's way in. */}
                <div className="absolute inset-0 grid grid-rows-[repeat(28,minmax(0,1fr))]">
                  {STARTS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      tabIndex={-1}
                      aria-label={`${t.new_event}, ${f.day(d)}, ${f.clock(m)}`}
                      onClick={(e) => setPop({ pos: place(e.currentTarget), when: { day: i, start: m, minutes: 30 } })}
                      className={cx("transition-colors duration-100 hover:bg-fog", m % 60 === 0 && "border-t border-line")}
                    />
                  ))}
                </div>
                {draft?.day === i && (
                  <div className="pointer-events-none absolute inset-x-0.5 z-[1] rounded-[10px] border border-dashed border-nova bg-nova-wash" style={{ top: pct(draft.start - DAY_START), height: `calc(${pct(draft.minutes)} - 2px)` }} />
                )}
                {placed[i].map(({ ev, start, end, col, cols }) => {
                  const who = first(members.find((m) => m.id === ev.withId)?.name);
                  const short = end - start < 45; // one line: the title, then the start if the block has the column to itself
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      aria-label={`${ev.title}, ${f.day(d)}, ${f.range(ev)}`}
                      onClick={(e) => setPop({ pos: place(e.currentTarget), id: ev.id })}
                      className={cx(
                        "absolute z-[1] flex overflow-hidden rounded-[10px] px-2 py-1 text-left text-[12px] leading-4 transition-shadow duration-150 hover:shadow-float",
                        short ? "items-center gap-1.5" : "flex-col",
                        BLOCK[ev.kind],
                        ev.rsvp === "no" && "opacity-45",
                      )}
                      style={{ top: pct(start - DAY_START), height: `calc(${pct(end - start)} - 2px)`, left: `calc(${(col / cols) * 100}% + 2px)`, width: `calc(${100 / cols}% - 4px)` }}
                    >
                      <span className={cx("min-w-0 truncate text-[13px] font-medium", ev.rsvp === "no" && "line-through")}>{ev.title}</span>
                      {(!short || cols === 1) && (
                        <span className="tabular shrink-0 truncate opacity-80">
                          {short ? f.clock(minuteOf(new Date(ev.start))) : f.range(ev)}
                          {!short && who && !ev.title.includes(who) && ` · ${who}`}
                        </span>
                      )}
                    </button>
                  );
                })}
                {d.getTime() === today && nowMin >= DAY_START && nowMin <= DAY_START + SPAN && (
                  <div className="pointer-events-none absolute inset-x-0 z-[2] h-px bg-nova" style={{ top: pct(nowMin - DAY_START) }}>
                    <span className="absolute -left-1 -top-[3px] size-[7px] rounded-full bg-nova" />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {pop && (draft || selected) && (
        <>
          <div aria-hidden className="fixed inset-0 z-20" onClick={close} />
          <div role="dialog" aria-label={selected ? selected.title : t.new_event} className="absolute z-30 animate-rise rounded-2xl border border-line bg-white p-4 shadow-pop" style={{ ...pop.pos, width: POP_W }}>
            {selected ? (
              <Details ev={selected} days={days} members={members} f={f} t={t} onUpdate={onUpdate} onDelete={onDelete} onJoin={onJoin} onClose={close} />
            ) : (
              draft && <Create when={draft} onWhen={(when) => setPop({ pos: pop.pos, when })} days={days} members={members} f={f} t={t} onAdd={onAdd} onClose={close} />
            )}
          </div>
        </>
      )}
    </div>
  );
}

type Shared = { days: Date[]; members: CalendarProps["members"]; f: Formats; t: Record<string, string>; onClose: () => void };

/** Day, start and length: the same three selects for a new event and for a reschedule. */
function WhenFields({ value, onChange, lengths, days, f, t }: { value: When; onChange: (v: When) => void; lengths: number[] } & Pick<Shared, "days" | "f" | "t">) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <Select aria-label={t.day} className="col-span-2" value={value.day} onChange={(e) => onChange({ ...value, day: Number(e.target.value) })}>
        {days.map((d, i) => <option key={i} value={i}>{f.day(d)}</option>)}
      </Select>
      <Select aria-label={t.starts} value={value.start} onChange={(e) => onChange({ ...value, start: Number(e.target.value) })}>
        {STARTS.map((m) => <option key={m} value={m}>{f.clock(m)}</option>)}
      </Select>
      <Select aria-label={t.length} value={value.minutes} onChange={(e) => onChange({ ...value, minutes: Number(e.target.value) })}>
        {lengths.map((n) => <option key={n} value={n}>{fill(t.minutes, "n", String(n))}</option>)}
      </Select>
    </div>
  );
}

function Create({ when, onWhen, days, members, f, t, onAdd, onClose }: Shared & { when: When; onWhen: (v: When) => void; onAdd: CalendarProps["onAdd"] }) {
  const [title, setTitle] = useState("");
  const [withId, setWithId] = useState("");
  const auto = (id: string) => fill(t.one_to_one_title, "name", first(members.find((m) => m.id === id)?.name));
  const pick = (id: string) => {
    // An empty title, or one this form wrote, follows the chosen member.
    if (!title.trim() || title === auto(withId)) setTitle(id ? auto(id) : "");
    setWithId(id);
  };
  const save = () => {
    if (!title.trim()) return;
    // With nobody chosen it is a personal event: still a one_to_one, without a withId.
    onAdd({ title: title.trim(), start: toIso(days[when.day], when.start), minutes: when.minutes, kind: "one_to_one", ...(withId ? { withId } : {}) });
    onClose();
  };
  return (
    <form className="space-y-2" onSubmit={(e) => (e.preventDefault(), save())}>
      <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t.title_placeholder} aria-label={t.title_placeholder} />
      <WhenFields value={when} onChange={onWhen} lengths={LENGTHS} days={days} f={f} t={t} />
      <Select aria-label={t.with} value={withId} onChange={(e) => pick(e.target.value)}>
        <option value="">{t.with_nobody}</option>
        {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
      </Select>
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>{t.cancel}</Button>
        <Button type="submit" size="sm" disabled={!title.trim()}>{t.save}</Button>
      </div>
    </form>
  );
}

function Details({ ev, days, members, f, t, onUpdate, onDelete, onJoin, onClose }: Shared & { ev: CalendarEvent } & Pick<CalendarProps, "onUpdate" | "onDelete" | "onJoin">) {
  const [when, setWhen] = useState<When | null>(null); // set while rescheduling
  const start = new Date(ev.start);
  const other = members.find((m) => m.id === ev.withId);
  const lengths = LENGTHS.includes(ev.minutes) ? LENGTHS : [...LENGTHS, ev.minutes].sort((a, b) => a - b);
  const done = (act: () => void) => () => {
    act();
    onClose();
  };
  return (
    <>
      <div className="flex items-start gap-2.5">
        <span aria-hidden className={cx("mt-[5px] size-2.5 shrink-0 rounded-full", DOT[ev.kind])} />
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-semibold leading-5 tracking-tight">{ev.title}</h3>
          <p className="tabular mt-1 text-[13px] leading-5 text-dim">{f.date(start)}<br />{f.range(ev)}</p>
        </div>
        <button type="button" autoFocus aria-label={t.close} onClick={onClose} className={cx(ICON, "-mr-1.5 -mt-1.5")}><X className="size-4" /></button>
      </div>
      {other && (
        <p className="mt-3 flex items-center gap-2 text-[13px] font-medium"><Avatar id={other.id} name={other.name} size={22} />{other.name}</p>
      )}
      {ev.place && (
        <p className="mt-3 flex items-center gap-2 text-[13px] text-dim"><MapPin className="size-4 shrink-0 text-faint" />{ev.place}</p>
      )}
      {when ? (
        <div className="mt-4 space-y-2">
          <WhenFields value={when} onChange={setWhen} lengths={lengths} days={days} f={f} t={t} />
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="ghost" size="sm" onClick={() => setWhen(null)}>{t.cancel}</Button>
            <Button size="sm" onClick={done(() => onUpdate(ev.id, { start: toIso(days[when.day], when.start), minutes: when.minutes }))}>{t.save}</Button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          {ev.kind === "circle" && (
            <Button size="sm" className="w-full" onClick={done(() => onJoin(ev.id))}><Video className="size-4" />{t.join}</Button>
          )}
          {ev.kind !== "one_to_one" && (
            <Segmented size="sm" value={ev.rsvp ?? ""} onChange={(v) => v && onUpdate(ev.id, { rsvp: v })} options={[{ value: "yes", label: t.going }, { value: "no", label: t.not_going }]} />
          )}
          {ev.kind !== "house" && (
            <Button variant={ev.kind === "circle" ? "ghost" : "secondary"} size="sm" onClick={() => setWhen({ day: Math.max(0, days.findIndex((d) => sameDay(d, start))), start: snap(minuteOf(start)), minutes: ev.minutes })}>
              {t.reschedule}
            </Button>
          )}
          {ev.kind === "one_to_one" && (
            <button type="button" onClick={done(() => onDelete(ev.id))} className="h-8 rounded-full px-3.5 text-[13px] font-medium text-danger transition-colors duration-150 hover:bg-danger-wash">{t.delete}</button>
          )}
        </div>
      )}
    </>
  );
}
