"use client";

// Orbit once you are in: your circle around its table, the people in it, your
// calendar and the circle's meeting. A new member first sees themselves walk
// into Nova House; the 3D then settles into the Circle section and stays there.
import { CalendarDays, LogOut, Orbit as OrbitIcon, Users, Video, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { DEMO_DAY, FIRST_MEETING, type CalendarEvent, type Circle, type Guest, type Lang, type Member, type Workspace } from "@/lib/types";
import { CircleDiagram } from "../circle-diagram";
import type { Copy } from "../house3d/plan";
import type { Stage, View } from "../house3d/Scene";
import { LangSwitch } from "../lang-switch";
import { playArrive } from "../sfx";
import { cx } from "../style";
import { Avatar, Wordmark } from "../ui";
import { Calendar } from "./calendar";
import { AerialOverlay, CirclePanel, first, TableOverlay, ties as readTies, ViewSwitch, type AppCopy, type Filter } from "./circle";
import { GuestDialog, type Candidate } from "./guest";
import { MeetingRoom } from "./meeting";
import { Members } from "./members";
import { Table3D } from "./stage";

type Section = "circle" | "members" | "calendar" | "meeting";

export type AppProps = {
  lang: Lang;
  t: AppCopy;
  signs: Copy["house3d"]["signs"];
  kinds: Record<string, string>;
  me: Member;
  circle: Circle | null;
  /** Everyone at the table, the member included. */
  members: Member[];
  guest: Guest | null;
  candidates: Candidate[];
  workspace: Workspace;
  numbers: { members: number; circles: number };
  /** The interview behind this session, and whether its arrival has already played. */
  sessionId: string;
  arrived: boolean;
};

const NAV: [Section, LucideIcon][] = [
  ["circle", OrbitIcon],
  ["members", Users],
  ["calendar", CalendarDays],
  ["meeting", Video],
];
const SLIDE = 900; // ms the 3D takes to settle from full screen into its place

const subscribe = () => () => {};
/** False on the server and during hydration, so nothing that depends on the browser's clock is drawn too early. */
const useMounted = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

export function WorkspaceApp({ lang, t, signs, kinds, me, circle, members, guest, candidates, workspace, numbers, sessionId, arrived: wasHere }: AppProps) {
  const mounted = useMounted();
  const router = useRouter();
  const [section, setSection] = useState<Section>("circle");
  const [ws, setWs] = useState(workspace);
  const [arrived, setArrived] = useState(wasHere || !circle);
  const [settling, setSettling] = useState(false);
  const [stage, setStage] = useState<Stage>({ mode: wasHere ? "table" : "arrival", run: 1 });
  const [view, setView] = useState<View>();
  const [flat, setFlat] = useState(false); // no WebGL on this device: the table can only be drawn in 2D
  const [filter, setFilter] = useState<Filter>("mine");
  const [active, setActive] = useState<number | null>(null);
  const [selected, setSelected] = useState(members.find((m) => m.id !== me.id)?.id ?? "");
  const [guestOpen, setGuestOpen] = useState(false);
  // Pointing at an exchange picks it at once; leaving lets go a moment later, so crossing the gap
  // between two tags or two rows does not blink.
  const letGo = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pick = useCallback((i: number | null) => {
    clearTimeout(letGo.current);
    if (i === null) letGo.current = setTimeout(() => setActive(null), 70);
    else setActive(i);
  }, []);

  // ---- where the 3D sits once the arrival is over: over the Circle section's empty frame ----
  const slot = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<{ left: number; top: number; width: number; height: number }>();
  useLayoutEffect(() => {
    const el = slot.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setFrame({ left: r.left, top: r.top, width: r.width, height: r.height });
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [section]);

  const land = useCallback(() => {
    setArrived((was) => {
      if (!was) {
        playArrive();
        document.cookie = `orbit_arrived=${sessionId}; path=/; max-age=2592000; samesite=lax`;
        // With reduced motion the 3D is in its place at once, so there is nothing to wait for.
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          setSettling(true);
          setTimeout(() => setSettling(false), SLIDE + 100);
        }
        setStage((s) => ({ mode: "table", run: s.run + 1 }));
      }
      return true;
    });
  }, [sessionId]);
  const fail = useCallback(() => {
    setFlat(true);
    land();
  }, [land]);

  // ---- the member's own state, kept on the server ----
  const call = useCallback(
    async <T,>(body: Record<string, unknown>): Promise<T> => {
      const res = await fetch("/api/me", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...body, lang }) });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error ?? "Something went wrong.");
      if (out.workspace) setWs(out.workspace);
      return out as T;
    },
    [lang],
  );
  const others = useMemo(() => members.filter((m) => m.id !== me.id), [members, me.id]);
  const links = useMemo(() => readTies(circle?.links ?? [], members, me.id, kinds), [circle, members, me.id, kinds]);
  // The two people of the exchange pointed at; the 3D dims the room around them.
  const lit = useMemo(() => {
    const tie = active === null ? undefined : links.find((x) => x.i === active && (filter === "all" || x.role !== "other"));
    return tie ? [tie.link.from, tie.link.to] : null;
  }, [active, links, filter]);
  const invited = Boolean(guest && ws.invitedGuest === guest.profile.profileId);
  const needy = guest ? members.find((m) => m.id === guest.forMemberId) : undefined;
  const title = useCallback(
    (e: CalendarEvent) => e.title || (e.id === FIRST_MEETING ? t.events.first_meeting : e.id === DEMO_DAY ? t.events.demo_day : ""),
    [t.events],
  );
  const events = useMemo(() => ws.events.map((e) => ({ ...e, title: title(e) })), [ws.events, title]);
  const meeting = events.find((e) => e.kind === "circle");

  const book = (to: string) => {
    const them = others.find((m) => m.id === to);
    if (!them) return;
    // The day after tomorrow at 10:00, or the next free hour after that.
    const at = new Date();
    at.setDate(at.getDate() + 2);
    at.setHours(10, 0, 0, 0);
    while (ws.events.some((e) => new Date(e.start).getTime() === at.getTime())) at.setHours(at.getHours() + 1);
    void call({ action: "event_add", event: { title: t.members.one_to_one.replace("{{name}}", first(them.name)), start: at.toISOString(), minutes: 30, kind: "one_to_one", withId: to } });
  };
  const when = (iso: string) => {
    const d = new Date(iso);
    const days = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86_400_000);
    const day = days === 0 ? t.time.today : days === 1 ? t.time.tomorrow : d.toLocaleDateString(lang, { weekday: "short", day: "numeric", month: "short" });
    return `${day} · ${d.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}`;
  };
  const signOut = () => {
    document.cookie = "orbit_session=; path=/; max-age=0";
    router.push("/");
  };
  const open = (id: string) => {
    setSelected(id);
    setSection("members");
  };

  const overlay = view && view.run === stage.run ? view : null;
  // Until the 3D is drawn at its frame's size, the places it reports belong to the full-screen picture.
  const fits = overlay && frame ? Math.abs(overlay.width - frame.width) < 2 && Math.abs(overlay.height - frame.height) < 2 : true;
  // The diagram is a view the member picks; without WebGL it is the only one.
  const diagram = flat || filter === "diagram";
  const showStage = Boolean(circle) && !flat && (!arrived || (section === "circle" && filter !== "diagram"));
  const seat = guest && needy ? { member: needy, text: guest.needText, guest, invited } : null;

  return (
    <div className="fixed inset-0 flex bg-mist text-ink">
      <aside className="flex w-[232px] shrink-0 flex-col border-r border-line bg-white px-3 py-5">
        <Wordmark className="px-3 text-lg" />
        <nav className="mt-8 space-y-1">
          {NAV.map(([id, Icon]) =>
            circle || id === "circle" || id === "calendar" ? (
              <button
                key={id}
                onClick={() => setSection(id)}
                aria-current={section === id ? "page" : undefined}
                className={cx(
                  "flex h-10 w-full items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition-colors duration-150",
                  section === id ? "bg-fog text-ink" : "text-dim hover:bg-mist hover:text-ink",
                )}
              >
                <Icon size={18} strokeWidth={section === id ? 2.2 : 1.8} />
                {t.nav[id]}
              </button>
            ) : null,
          )}
        </nav>
        <div className="mt-auto">
          <LangSwitch lang={lang} label={t.nav.language} className="px-2" />
          <div className="mt-3 flex items-center gap-2.5 rounded-2xl bg-mist p-2.5">
            <Avatar id={me.id} name={me.name} size={36} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{me.name}</p>
              <p className="truncate text-xs text-dim">{me.role}</p>
            </div>
            <button onClick={signOut} title={t.nav.sign_out} aria-label={t.nav.sign_out} className="grid size-8 shrink-0 place-items-center rounded-full text-dim transition-colors hover:bg-fog hover:text-ink">
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      <main className="relative min-w-0 flex-1">
        {section === "circle" &&
          (circle ? (
            <section className="flex h-full flex-col gap-5 p-6">
              <header className="flex items-center justify-between gap-6">
                <div className="min-w-0">
                  <h1 className="truncate text-2xl font-semibold tracking-tight">{circle.name}</h1>
                  <p className="mt-0.5 text-sm text-dim">
                    {circle.id} · {t.circle.people.replace("{{n}}", String(members.length))}
                  </p>
                </div>
                {meeting && (
                  <button onClick={() => setSection("meeting")} className="flex shrink-0 items-center gap-3 rounded-full bg-white py-1.5 pl-4 pr-1.5 text-sm shadow-float transition-transform hover:scale-[1.02]">
                    <Video size={16} className="text-nova-deep" />
                    <span className="font-medium">{t.circle.first_meeting}</span>
                    {mounted && <span className="text-dim">{when(meeting.start)}</span>}
                    <span className="rounded-full bg-ink px-3.5 py-1.5 font-medium text-white">{t.circle.join}</span>
                  </button>
                )}
              </header>
              <div className="flex min-h-0 flex-1 gap-5">
                <div ref={slot} className="relative min-w-0 flex-1 overflow-hidden rounded-3xl bg-[#edeae3]">
                  {diagram && (
                    <div className="grid size-full place-items-center bg-white">
                      {!flat && <ViewSwitch value={filter} onChange={setFilter} t={t.circle} />}
                      <CircleDiagram
                        members={members}
                        links={circle.links}
                        highlightId={me.id}
                        guest={invited && guest ? { name: guest.profile.name, toMemberId: guest.forMemberId } : null}
                        openFor={guest && !invited ? guest.forMemberId : null}
                        openLabel={t.circle.open_seat}
                        selected={active}
                        onSelect={setActive}
                        size={520}
                      />
                    </div>
                  )}
                </div>
                <aside className="w-[340px] shrink-0 overflow-y-auto rounded-3xl bg-white p-3.5 shadow-float">
                  <CirclePanel t={t.circle} ties={links} active={active} onActive={pick} onMember={open} reasons={diagram} seat={seat} onGuest={() => setGuestOpen(true)} />
                </aside>
              </div>
            </section>
          ) : (
            <div className="grid h-full place-items-center p-6 text-center">
              <div className="max-w-sm">
                <p className="text-xl font-semibold tracking-tight">{t.circle.empty_title}</p>
                <p className="mt-2 leading-relaxed text-dim">{t.circle.empty_body}</p>
              </div>
            </div>
          ))}
        {section === "members" && (
          <Members
            t={t.members}
            lang={lang}
            mounted={mounted}
            others={others}
            ties={links}
            guest={invited ? guest : null}
            onGuest={() => setGuestOpen(true)}
            messages={ws.messages}
            events={ws.events}
            selected={selected}
            onSelect={setSelected}
            onSend={async (to, text) => void (await call({ action: "message", to, text }))}
            onDraft={async (to) => (await call<{ text: string }>({ action: "draft", to })).text}
            onBook={book}
            onCalendar={() => setSection("calendar")}
            kinds={kinds}
          />
        )}
        {section === "calendar" && (
          <div className="h-full p-6">
            <Calendar
              events={events}
              members={others}
              lang={lang}
              t={t.calendar}
              onAdd={(event) => void call({ action: "event_add", event })}
              onUpdate={(id, patch) => void call({ action: "event_update", id, patch })}
              onDelete={(id) => void call({ action: "event_delete", id })}
              onJoin={() => setSection("meeting")}
            />
          </div>
        )}
        {section === "meeting" && circle && (
          <div className="h-full p-4">
            <MeetingRoom me={me} members={members} circle={circle} kinds={kinds} t={t.meeting} onLeave={() => setSection("circle")} />
          </div>
        )}
      </main>

      {/* The 3D: the whole screen while the member arrives, then the Circle section's frame. */}
      {circle && !flat && (
        <div
          className={cx("fixed z-40 overflow-hidden bg-[#edeae3]", settling && "transition-[left,top,width,height,border-radius] ease-[cubic-bezier(0.65,0,0.35,1)]")}
          style={{
            ...(arrived ? (frame ?? { left: 0, top: 0, width: 0, height: 0 }) : { left: 0, top: 0, width: "100vw", height: "100dvh" }),
            borderRadius: arrived ? 24 : 0,
            transitionDuration: `${SLIDE}ms`,
            visibility: showStage && (!arrived || frame) ? "visible" : "hidden",
          }}
        >
          <Table3D lang={lang} memberId={me.id} circleId={circle.id} signs={signs} stage={stage} guestIn={invited} lit={lit} paused={!showStage} loading={t.arrival.loading} onView={setView} onArrived={land} onFail={fail} />
          {overlay?.aerial && <AerialOverlay numbers={numbers} t={t.arrival} />}
          {/* The names and tags wait until the 3D has stopped sliding into its place and is drawn at that size. */}
          {overlay && !overlay.aerial && arrived && !settling && fits && (
            <TableOverlay
              view={overlay}
              ties={links}
              members={members}
              meId={me.id}
              filter={filter}
              onFilter={setFilter}
              active={active}
              onActive={pick}
              onMember={open}
              seat={guest ? { memberId: guest.forMemberId, guest, invited } : null}
              onGuest={() => setGuestOpen(true)}
              t={t.circle}
            />
          )}
          {!arrived && (
            <>
              <Wordmark className="absolute left-6 top-6 rounded-full bg-white/95 px-5 py-3 shadow-float" />
              <button onClick={land} className="absolute bottom-6 right-6 rounded-full bg-white/90 px-4 py-2 text-sm font-medium text-dim shadow-float transition-colors hover:text-ink">
                {t.arrival.skip}
              </button>
            </>
          )}
        </div>
      )}

      {guest && needy && (
        <GuestDialog
          t={t.guest}
          lang={lang}
          open={guestOpen}
          onClose={() => setGuestOpen(false)}
          guest={guest}
          member={needy}
          candidates={candidates}
          invited={invited}
          onInvite={async (invite) => void (await call({ action: "invite_guest", profileId: invite ? guest.profile.profileId : null }))}
        />
      )}
    </div>
  );
}
