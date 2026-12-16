"use client";

// The game's dialogs: talking to people and to the guide, the espresso bar and its four little games,
// the fridge, the pitch corner, the laptop with the real app inside, the selfie wall, the journal,
// the cards collected, the map and the pause menu.
import { Camera, ChevronLeft, ChevronRight, Download, Loader2, Send, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Lang } from "@/lib/types";
import type { Plan } from "../house3d/plan";
import { cx } from "../style";
import type { Npc } from "./cast";
import { fill, type PlayCopy } from "./game";
import { BUILDING, LABEL, PLOT, TRAVEL, type Credit } from "./places";
import { playBrew, playClink, playFail, playFridge, playPop, playPour, playShutter, playSteam } from "./sounds";
import { DRINKS, FOODS, type Item, type Snapshot, type World, type Zone } from "./world";

export type App = "dashboard" | "interview" | "deck" | "home";
export type Quality = "perfect" | "good" | "bad";
type Turn = { from: "me" | "them"; text: string };
const post = async <R,>(body: unknown): Promise<R> => {
  const r = await fetch("/api/play", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`play ${r.status}`);
  return r.json() as Promise<R>;
};
export const ICON: Record<Item, string> = { espresso: "☕", cappuccino: "☁️", latte: "🤍", iced: "🧊", bocadillo: "🥖", tortilla: "🍳", apple: "🍎", yogurt: "🥣", juice: "🧃", gazpacho: "🍅" };

/** A card at the side or in the middle of the screen; the house stays visible behind it. */
function Sheet({ title, sub, onClose, children, wide, side }: { title: ReactNode; sub?: ReactNode; onClose: () => void; children: ReactNode; wide?: boolean; side?: boolean }) {
  return (
    <div className={cx("absolute inset-0 flex p-4", side ? "items-end justify-end sm:items-center sm:pr-6" : "items-center justify-center bg-black/30")} onPointerDown={(e) => e.target === e.currentTarget && !side && onClose()}>
      <section className={cx("flex max-h-[calc(100dvh-2rem)] w-full animate-rise flex-col rounded-[26px] bg-white/97 shadow-pop backdrop-blur", wide ? "max-w-3xl" : "max-w-md")}>
        <header className="flex items-start justify-between gap-4 px-6 pb-2 pt-5">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            {sub && <div className="mt-0.5 text-sm text-dim">{sub}</div>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 grid size-9 shrink-0 place-items-center rounded-full text-dim hover:bg-fog hover:text-ink">
            <X className="size-[18px]" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">{children}</div>
      </section>
    </div>
  );
}

const pill = "rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white transition-[opacity,transform] hover:bg-black/85 active:scale-[0.97] disabled:opacity-50";
const ghost = "rounded-full border border-line-strong px-4 py-2 text-sm font-medium transition-colors hover:bg-fog";

// ---------------------------------------------------------------- talking

export function ChatPanel(p: {
  t: PlayCopy;
  lang: Lang;
  npc?: Npc;
  guide?: { zone: string; done: string[]; open: string[] };
  badge?: string | null;
  hasCard?: boolean;
  canInvite?: boolean;
  /** The name of what the player carries, to hand over. */
  gift?: string | null;
  onGift?: () => void;
  onInvite?: () => void;
  onReply: (text: string, emote?: string) => void;
  onCard?: () => void;
  onTalked?: () => void;
  onGo?: (place: string) => void;
  onClose: () => void;
}) {
  const { t, lang, npc } = p;
  const [turns, setTurns] = useState<Turn[]>(() => (npc ? [] : [{ from: "them", text: t.guide.hello }]));
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [rapport, setRapport] = useState(0);
  const [offline, setOffline] = useState(false);
  const [card, setCard] = useState(Boolean(p.hasCard));
  const log = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);

  async function say(history: Turn[], gift?: string) {
    setBusy(true);
    try {
      if (npc) {
        const out = await post<{ reply: string; emote: string; rapport: number; card: boolean; offline?: string }>({ action: "talk", id: npc.id, history, lang, gift });
        setTurns([...history, { from: "them", text: out.reply }]);
        setRapport(out.rapport);
        if (out.offline) setOffline(true);
        p.onReply(out.reply, out.emote);
        if (history.some((x) => x.from === "me")) p.onTalked?.();
        if (out.card && !card) {
          setCard(true);
          p.onCard?.();
        }
      } else {
        const out = await post<{ reply: string; go: string; offline?: string }>({ action: "guide", history, lang, state: p.guide });
        setTurns([...history, { from: "them", text: out.reply }]);
        if (out.offline) setOffline(true);
        p.onReply(out.reply);
        if (out.go && out.go !== "none") p.onGo?.(out.go);
      }
    } catch {
      setOffline(true);
      setTurns([...history, { from: "them", text: lang === "es" ? "Perdona, no te he oído bien." : "Sorry, I didn't catch that." }]);
    } finally {
      setBusy(false);
      requestAnimationFrame(() => field.current?.focus());
    }
  }

  // they speak first
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (npc) void say([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" });
  }, [turns, busy]);

  function send(text: string) {
    const clean = text.trim().slice(0, 400);
    if (!clean || busy) return;
    setDraft("");
    const next = [...turns, { from: "me" as const, text: clean }].slice(-16);
    setTurns(next);
    void say(next);
  }
  function give() {
    if (!p.gift || busy) return;
    const next = [...turns, { from: "me" as const, text: fill(t.chat.gift_line, { item: p.gift }) }].slice(-16);
    setTurns(next);
    const gift = p.gift;
    p.onGift?.();
    void say(next, gift);
  }

  const suggest = npc ? t.chat.suggest : t.guide.suggest;
  return (
    <Sheet
      side
      onClose={p.onClose}
      title={
        <span className="flex items-center gap-2">
          {npc ? npc.name : t.guide.name}
          {p.badge && <span className="rounded-full bg-nova-wash px-2 py-0.5 text-[11px] font-semibold text-nova-deep">{p.badge}</span>}
        </span>
      }
      sub={npc ? npc.role : t.guide.role}
    >
      {npc && (
        <div className="mb-3 flex items-center gap-3 text-xs text-dim">
          <span>{t.chat.rapport}</span>
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-fog">
            <span className="block h-full rounded-full bg-nova transition-[width] duration-700" style={{ width: `${rapport}%` }} />
          </span>
          {card && <span className="font-medium text-nova-deep">{t.chat.got_card}</span>}
        </div>
      )}
      <div ref={log} className="max-h-[38dvh] min-h-32 space-y-2 overflow-y-auto pr-1">
        {turns.map((x, i) => (
          <p key={i} className={cx("w-fit max-w-[85%] animate-rise rounded-2xl px-3.5 py-2 text-[14px] leading-snug", x.from === "me" ? "ml-auto bg-ink text-white" : "bg-fog")}>
            {x.text}
          </p>
        ))}
        {busy && (
          <p className="flex w-fit items-center gap-1 rounded-2xl bg-fog px-3.5 py-2.5">
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-1.5 animate-pulse rounded-full bg-dim" style={{ animationDelay: `${i * 160}ms` }} />
            ))}
          </p>
        )}
      </div>
      {offline && <p className="mt-2 text-xs text-faint">{t.chat.offline}</p>}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {npc && p.gift && (
          <button type="button" disabled={busy} onClick={give} className="rounded-full bg-amber-wash px-3 py-1.5 text-[12.5px] font-semibold text-amber transition-[filter] hover:brightness-95 disabled:opacity-50">
            {fill(t.chat.gift, { item: p.gift })}
          </button>
        )}
        {suggest.map((s) => (
          <button key={s} type="button" disabled={busy} onClick={() => send(s)} className="rounded-full bg-nova-wash px-3 py-1.5 text-[12.5px] font-medium text-nova-deep transition-colors hover:bg-nova/20 disabled:opacity-50">
            {s}
          </button>
        ))}
      </div>
      <form
        className="mt-3 flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <input
          ref={field}
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t.chat.placeholder}
          maxLength={400}
          className="h-11 min-w-0 flex-1 rounded-full border border-line-strong bg-white px-4 text-[14px] outline-none focus:border-nova"
        />
        <button type="submit" disabled={busy || !draft.trim()} aria-label={t.chat.send} className="grid size-11 place-items-center rounded-full bg-ink text-white disabled:opacity-40">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        </button>
      </form>
      <div className="mt-3 flex items-center justify-between">
        {p.onInvite && npc?.kind === "guest" ? (
          <button type="button" disabled={!p.canInvite} onClick={p.onInvite} className={cx(pill, "bg-nova hover:bg-nova-deep")}>
            {p.canInvite ? t.chat.invite : t.chat.invited}
          </button>
        ) : (
          <span />
        )}
        <button type="button" onClick={p.onClose} className={ghost}>
          {t.chat.close}
        </button>
      </div>
    </Sheet>
  );
}

// ---------------------------------------------------------------- the espresso bar

type Drink = (typeof DRINKS)[number];
/** Pick a drink, play its game, carry it off. */
export function CoffeePanel({ t, holding, onMade, onClose }: { t: PlayCopy; holding: string | null; onMade: (drink: Drink, q: Quality) => void; onClose: () => void }) {
  const [drink, setDrink] = useState<Drink | null>(null);
  const [result, setResult] = useState<Quality | null>(null);
  return (
    <Sheet title={t.coffee.title} sub={!drink ? t.coffee.choose : t.coffee.games[drink]} onClose={onClose}>
      {holding ? (
        <p className="mt-2 rounded-2xl bg-amber-wash px-4 py-3 text-sm text-amber">{fill(t.fridge.full, { name: holding })}</p>
      ) : !drink ? (
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {DRINKS.map((d) => (
            <button key={d} type="button" onClick={() => setDrink(d)} className="group rounded-2xl border border-line bg-white p-4 text-left transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-float">
              <span className="block text-3xl transition-transform group-hover:scale-110">{ICON[d]}</span>
              <span className="mt-2 block font-semibold capitalize">{t.items[d]}</span>
            </button>
          ))}
        </div>
      ) : result ? (
        <div className="mt-2 text-center">
          <div className="text-5xl">{ICON[drink]}</div>
          <p className={cx("mt-3 text-2xl font-semibold", result === "perfect" ? "text-nova-deep" : result === "good" ? "text-ink" : "text-amber")}>{t.coffee[result]}</p>
          <p className="mt-1 text-sm capitalize text-dim">{t.items[drink]}</p>
          <div className="mt-5 flex justify-center gap-2">
            <button
              type="button"
              className={ghost}
              onClick={() => {
                setResult(null);
                setDrink(null);
              }}
            >
              {t.coffee.again}
            </button>
            <button
              type="button"
              autoFocus
              className={pill}
              onClick={() => {
                onMade(drink, result);
                onClose();
              }}
            >
              {t.coffee.done}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3">
          {drink === "espresso" && <Espresso t={t} onDone={setResult} />}
          {drink === "cappuccino" && <Steam t={t} onDone={setResult} />}
          {drink === "latte" && <Heart t={t} onDone={setResult} />}
          {drink === "iced" && <Ice t={t} onDone={setResult} />}
          <button type="button" className="mt-4 text-sm text-dim hover:text-ink" onClick={() => setDrink(null)}>
            ← {t.coffee.back}
          </button>
        </div>
      )}
    </Sheet>
  );
}

/** Three pulls: stop the needle in the crema band, which narrows each time. */
function Espresso({ t, onDone }: { t: PlayCopy; onDone: (q: Quality) => void }) {
  const [shots, setShots] = useState<Quality[]>([]);
  const [pos, setPos] = useState(0);
  const pos$ = useRef(0);
  const n = shots.length;
  const band = [0.2, 0.15, 0.11][Math.min(n, 2)];
  const center = [0.62, 0.38, 0.7][Math.min(n, 2)];
  useEffect(() => {
    if (n >= 3) return;
    let raf = 0;
    const t0 = performance.now();
    const speed = 0.9 + n * 0.35;
    const tick = (now: number) => {
      const v = 0.5 - 0.5 * Math.cos(((now - t0) / 1000) * speed * Math.PI);
      pos$.current = v;
      setPos(v);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [n]);
  function pull() {
    if (n >= 3) return;
    const off = Math.abs(pos$.current - center);
    const r: Quality = off < band / 2 ? "perfect" : off < band ? "good" : "bad";
    if (r === "bad") playFail();
    else playBrew();
    const next = [...shots, r];
    setShots(next);
    if (next.length === 3) setTimeout(() => onDone(next.every((s) => s === "perfect") ? "perfect" : next.filter((s) => s === "bad").length >= 2 ? "bad" : "good"), 500);
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        pull();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <>
      <div className="relative h-14 overflow-hidden rounded-2xl bg-[#2b1d14]">
        <div className="absolute inset-y-0 bg-[#d9a066]/80" style={{ left: `${(center - band) * 100}%`, width: `${band * 200}%` }} />
        <div className="absolute inset-y-0 bg-[#f3d9a8]" style={{ left: `${(center - band / 2) * 100}%`, width: `${band * 100}%` }} />
        <div className="absolute inset-y-1 w-1.5 -translate-x-1/2 rounded-full bg-white shadow" style={{ left: `${pos * 100}%` }} />
      </div>
      <div className="mt-3 flex items-center gap-2">
        {[0, 1, 2].map((i) => (
          <span key={i} className={cx("flex-1 rounded-full py-1.5 text-center text-xs font-semibold", !shots[i] ? "bg-fog text-faint" : shots[i] === "perfect" ? "bg-nova text-white" : shots[i] === "good" ? "bg-amber-wash text-amber" : "bg-danger/10 text-danger")}>
            {shots[i] ? t.coffee[shots[i]] : "·"}
          </span>
        ))}
      </div>
      <div className="mt-4 flex justify-end">
        <button type="button" className={pill} onClick={pull} disabled={n >= 3}>
          {t.coffee.pull} · Space
        </button>
      </div>
    </>
  );
}

/** Steam the milk: hold to heat, let go to cool; three seconds in the sweet spot makes the foam. */
function Steam({ t, onDone }: { t: PlayCopy; onDone: (q: Quality) => void }) {
  const [view, setView] = useState({ temp: 20, foam: 0, burnt: false });
  const s = useRef({ temp: 20, foam: 0, over: false, burnt: false, hold: false, hiss: 0, done: false });
  useEffect(() => {
    let raf = 0,
      last = performance.now();
    const start = last;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = s.current;
      if (st.done) return;
      if (st.hold) {
        st.temp += (16 + st.temp * 0.12) * dt;
        if (now - st.hiss > 450) {
          playSteam();
          st.hiss = now;
        }
      } else st.temp = Math.max(20, st.temp - 7 * dt);
      if (st.temp >= 60 && st.temp <= 70) st.foam = Math.min(1, st.foam + dt / 3);
      if (st.temp > 74) st.over = true;
      if (st.temp > 82) st.burnt = true;
      if (st.burnt || st.foam >= 1 || now - start > 15000) {
        st.done = true;
        const q: Quality = st.burnt || st.foam < 1 ? "bad" : st.over ? "good" : "perfect";
        if (q === "bad") playFail();
        else playPop();
        setTimeout(() => onDone(q), 600);
      }
      setView({ temp: st.temp, foam: st.foam, burnt: st.burnt });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const down = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        s.current.hold = true;
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") s.current.hold = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // the gauge: 20 °C at the left, 90 °C at the right of a half circle
  const angle = (v: number) => Math.PI * (1 - (Math.min(90, Math.max(20, v)) - 20) / 70);
  const at = (v: number, r: number) => [100 + r * Math.cos(angle(v)), 100 - r * Math.sin(angle(v))];
  const arc = (a: number, b: number, r: number) => {
    const [x0, y0] = at(a, r),
      [x1, y1] = at(b, r);
    return `M ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}`;
  };
  const [nx, ny] = at(view.temp, 64);
  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 200 112" className="w-56 shrink-0">
        <path d={arc(20, 90, 80)} stroke="#ece8df" strokeWidth="16" fill="none" strokeLinecap="round" />
        <path d={arc(60, 70, 80)} stroke="#0eb0a4" strokeWidth="16" fill="none" />
        <path d={arc(74, 90, 80)} stroke="#f4c6bb" strokeWidth="16" fill="none" />
        <line x1="100" y1="100" x2={nx} y2={ny} stroke="#111" strokeWidth="4" strokeLinecap="round" />
        <circle cx="100" cy="100" r="7" fill="#111" />
        <text x="100" y="80" textAnchor="middle" fontSize="15" fontWeight="600" fill="#111">
          {Math.round(view.temp)}°
        </text>
      </svg>
      <div className="flex flex-1 flex-col items-center gap-3">
        <div className="relative h-24 w-16 overflow-hidden rounded-b-2xl rounded-t-md border-2 border-[#c9ced2] bg-[#f4f6f7]">
          <div className="absolute inset-x-0 bottom-0 bg-white" style={{ height: `${45 + view.foam * 45}%` }} />
        </div>
        <p className="text-xs text-dim">{view.burnt ? t.coffee.burnt : `${t.coffee.milk} ${Math.round(view.foam * 100)}%`}</p>
        <button type="button" className={cx(pill, "touch-none select-none")} onPointerDown={() => (s.current.hold = true)} onPointerUp={() => (s.current.hold = false)} onPointerLeave={() => (s.current.hold = false)}>
          {t.coffee.hold}
        </button>
      </div>
    </div>
  );
}

/** The outline to trace for latte art, on a 280 px cup. */
const CUP = 280;
const HEART: [number, number][] = Array.from({ length: 140 }, (_, i) => {
  const a = (i / 140) * Math.PI * 2;
  const x = 16 * Math.sin(a) ** 3,
    y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
  return [CUP / 2 + x * 6.2, CUP / 2 - 8 - y * 6.2];
});
/** Latte art: trace the heart in one stroke. Scored on how much of the line is covered and how close the pour stays. */
function Heart({ t, onDone }: { t: PlayCopy; onDone: (q: Quality) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pts = useRef<[number, number][]>([]);
  const drawing = useRef(false);
  const [score, setScore] = useState<number | null>(null);
  const paint = () => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    const S = CUP;
    c.clearRect(0, 0, S, S);
    const g = c.createRadialGradient(S / 2, S / 2, 20, S / 2, S / 2, S / 2);
    g.addColorStop(0, "#b67a4b");
    g.addColorStop(1, "#6e4428");
    c.fillStyle = g;
    c.beginPath();
    c.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2);
    c.fill();
    c.setLineDash([6, 7]);
    c.strokeStyle = "rgba(255,240,220,0.55)";
    c.lineWidth = 2;
    c.beginPath();
    HEART.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.stroke();
    c.setLineDash([]);
    c.strokeStyle = "#fbf3e4";
    c.lineWidth = 11;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    pts.current.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  };
  useEffect(() => {
    paint();
  });
  const at = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * CUP, ((e.clientY - r.top) / r.height) * CUP] as [number, number];
  };
  function finish() {
    if (!drawing.current) return;
    drawing.current = false;
    const drawn = pts.current;
    if (drawn.length < 12) {
      pts.current = [];
      paint();
      return;
    }
    const near = (a: [number, number], list: [number, number][]) => list.some(([x, y]) => (x - a[0]) ** 2 + (y - a[1]) ** 2 < 15 ** 2);
    const cover = HEART.filter((h) => near(h, drawn)).length / HEART.length;
    const keep = drawn.filter((d) => near(d, HEART)).length / drawn.length;
    const v = cover * 0.6 + keep * 0.4;
    setScore(Math.round(v * 100));
    const q: Quality = v >= 0.78 ? "perfect" : v >= 0.52 ? "good" : "bad";
    if (q === "bad") playFail();
    else playPop();
    setTimeout(() => onDone(q), 900);
  }
  return (
    <div className="flex flex-col items-center">
      <canvas
        ref={ref}
        width={CUP}
        height={CUP}
        className="w-[min(280px,70vw)] cursor-crosshair touch-none rounded-full shadow-float"
        onPointerDown={(e) => {
          if (score !== null) return;
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          drawing.current = true;
          pts.current = [at(e)];
          playPour();
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          pts.current.push(at(e));
          paint();
        }}
        onPointerUp={finish}
        onPointerCancel={finish}
      />
      <p className="mt-3 text-sm text-dim">{score === null ? t.coffee.pour : fill(t.coffee.score, { n: score })}</p>
    </div>
  );
}

/** Catch the falling ice in the glass for twelve seconds. */
function Ice({ t, onDone }: { t: PlayCopy; onDone: (q: Quality) => void }) {
  const W = 300,
    H = 240,
    GW = 64;
  const [view, setView] = useState({ glass: W / 2, cubes: [] as { id: number; x: number; y: number }[], caught: 0, left: 12 });
  const s = useRef({ glass: W / 2, target: W / 2, cubes: [] as { id: number; x: number; y: number; v: number }[], caught: 0, next: 0, id: 0, done: false, keys: 0 });
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0,
      last = performance.now();
    const start = last;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = s.current;
      if (st.done) return;
      st.target = Math.max(GW / 2, Math.min(W - GW / 2, st.target + st.keys * 320 * dt));
      st.glass += (st.target - st.glass) * Math.min(1, dt * 14);
      if (now > st.next) {
        st.cubes.push({ id: st.id++, x: 14 + Math.random() * (W - 28), y: -16, v: 120 + Math.random() * 90 + (now - start) / 120 });
        st.next = now + 520 + Math.random() * 380;
      }
      for (const c of st.cubes) c.y += c.v * dt;
      st.cubes = st.cubes.filter((c) => {
        if (c.y > H - 66 && c.y < H - 40 && Math.abs(c.x - st.glass) < GW / 2) {
          st.caught++;
          playClink();
          return false;
        }
        return c.y < H + 10;
      });
      const left = Math.max(0, 12 - (now - start) / 1000);
      if (left <= 0) {
        st.done = true;
        const q: Quality = st.caught >= 8 ? "perfect" : st.caught >= 4 ? "good" : "bad";
        if (q === "bad") playFail();
        else playPop();
        setTimeout(() => onDone(q), 500);
      }
      setView({ glass: st.glass, cubes: st.cubes.map(({ id, x, y }) => ({ id, x, y })), caught: st.caught, left });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const key = (e: KeyboardEvent, on: boolean) => {
      const dir = e.code === "ArrowLeft" || e.code === "KeyA" ? -1 : e.code === "ArrowRight" || e.code === "KeyD" ? 1 : 0;
      if (!dir) return;
      e.preventDefault();
      if (on) s.current.keys = dir;
      else if (s.current.keys === dir) s.current.keys = 0;
    };
    const down = (e: KeyboardEvent) => key(e, true),
      up = (e: KeyboardEvent) => key(e, false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="flex flex-col items-center">
      <div
        ref={box}
        className="relative touch-none overflow-hidden rounded-2xl bg-gradient-to-b from-[#eaf6f8] to-[#d7ecef]"
        style={{ width: W, height: H }}
        onPointerMove={(e) => {
          const r = box.current!.getBoundingClientRect();
          s.current.target = Math.max(GW / 2, Math.min(W - GW / 2, e.clientX - r.left));
        }}
      >
        {view.cubes.map((c) => (
          <span key={c.id} className="absolute size-4 rounded-[4px] border border-white bg-white/80 shadow-sm" style={{ left: c.x - 8, top: c.y - 8, rotate: `${c.id * 37}deg` }} />
        ))}
        <div className="absolute bottom-2 overflow-hidden rounded-b-xl rounded-t-sm border-2 border-white/90 bg-white/40" style={{ left: view.glass - GW / 2, width: GW, height: 62 }}>
          <div className="absolute inset-x-0 bottom-0 bg-[#5a3422]" style={{ height: `${30 + Math.min(8, view.caught) * 6}%` }} />
        </div>
        <span className="absolute right-3 top-2 text-xs font-semibold tabular-nums text-dim">{Math.ceil(view.left)}s</span>
      </div>
      <p className="mt-3 text-sm text-dim">{fill(t.coffee.caught, { n: view.caught })}</p>
    </div>
  );
}

// ---------------------------------------------------------------- the fridge

type Food = (typeof FOODS)[number];
export function FridgePanel({ t, holding, onTake, onClose }: { t: PlayCopy; holding: string | null; onTake: (item: Food) => void; onClose: () => void }) {
  useEffect(() => {
    playFridge();
  }, []);
  return (
    <div className="absolute inset-0 grid place-items-center bg-black/30 p-4" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="w-full max-w-sm animate-rise rounded-[30px] bg-[#e9edef] p-3 shadow-pop">
        <div className="rounded-[22px] bg-gradient-to-b from-[#f4fbff] to-[#dcecf5] p-5 shadow-[inset_0_0_30px_rgba(255,255,255,0.9)]">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">{t.fridge.title}</h2>
              <p className="text-sm text-dim">{t.fridge.body}</p>
            </div>
            <button type="button" onClick={onClose} aria-label={t.fridge.close} className="-mr-1 grid size-9 place-items-center rounded-full text-dim hover:bg-white/70">
              <X className="size-[18px]" />
            </button>
          </div>
          {holding && <p className="mt-3 rounded-2xl bg-amber-wash px-3 py-2 text-sm text-amber">{fill(t.fridge.full, { name: holding })}</p>}
          <div className="mt-4 grid grid-cols-3 gap-x-2">
            {FOODS.map((f, i) => (
              <div key={f} className={cx("flex flex-col items-center pb-2 pt-1", i < 3 && "mb-2 border-b-[5px] border-white")}>
                <button
                  type="button"
                  disabled={Boolean(holding)}
                  onClick={() => {
                    onTake(f);
                    onClose();
                  }}
                  className="group flex w-full flex-col items-center rounded-2xl px-1 py-2 transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-white/70 disabled:opacity-40 disabled:hover:translate-y-0"
                >
                  <span className="text-4xl drop-shadow-sm transition-transform group-hover:scale-110">{ICON[f]}</span>
                  <span className="mt-1 text-center text-[12px] font-medium capitalize leading-tight">{t.items[f]}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------- the pitch corner

type Verdict = { judges: { who: string; score: number; comment: string }[]; verdict: string };
export function PitchPanel({ t, lang, onScore, onClose }: { t: PlayCopy; lang: Lang; onScore: (avg: number) => void; onClose: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<Verdict | null>(null);
  const [error, setError] = useState(false);
  async function go() {
    if (!text.trim() || busy) return;
    setBusy(true);
    setError(false);
    try {
      const v = await post<Verdict>({ action: "pitch", text, lang });
      setOut(v);
      const avg = v.judges.reduce((s, j) => s + j.score, 0) / Math.max(1, v.judges.length);
      if (avg >= 7) playPop();
      onScore(avg);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  const avg = out ? out.judges.reduce((s, j) => s + j.score, 0) / Math.max(1, out.judges.length) : 0;
  return (
    <Sheet title={t.pitch.title} sub={t.pitch.body} onClose={onClose}>
      {!out ? (
        <>
          <textarea
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={700}
            rows={5}
            placeholder={t.pitch.placeholder}
            className="mt-3 w-full resize-none rounded-2xl border border-line-strong p-3.5 text-[14px] leading-relaxed outline-none focus:border-nova"
          />
          {error && <p className="mt-2 text-xs text-danger">{t.chat.offline}</p>}
          <div className="mt-4 flex justify-end">
            <button type="button" disabled={busy || !text.trim()} onClick={go} className={pill}>
              {busy ? t.pitch.judging : t.pitch.button}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {out.judges.map((j, i) => (
              <div key={i} className="animate-rise rounded-2xl bg-fog p-3.5" style={{ animationDelay: `${i * 140}ms` }}>
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium text-dim">{j.who}</span>
                  <span className={cx("text-2xl font-semibold tabular-nums", j.score >= 7 ? "text-nova-deep" : "text-ink")}>{j.score}</span>
                </div>
                <p className="mt-1.5 text-[13px] leading-snug">{j.comment}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 rounded-2xl bg-nova-wash px-4 py-3 text-sm text-nova-deep">
            <b className="font-semibold">
              {t.pitch.score} {avg.toFixed(1)}
            </b>{" "}
            · {out.verdict}
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className={ghost} onClick={() => setOut(null)}>
              {t.pitch.again}
            </button>
            <button type="button" className={pill} onClick={onClose}>
              {t.pitch.close}
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}

// ---------------------------------------------------------------- plain cards

export function TextPanel({ title, body, items, rows, close, onClose }: { title: string; body?: string; items?: string[]; rows?: [string, string][]; close: string; onClose: () => void }) {
  return (
    <Sheet title={title} onClose={onClose}>
      {body && <p className="mt-1 text-[14px] leading-relaxed text-dim">{body}</p>}
      {items && (
        <ul className="mt-4 space-y-2">
          {items.map((x) => (
            <li key={x} className="rounded-2xl bg-fog px-4 py-3 text-[14px] leading-snug">
              {x}
            </li>
          ))}
        </ul>
      )}
      {rows && (
        <dl className="mt-3 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2.5 text-[14px]">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt>
                <kbd className="rounded-lg border border-line-strong bg-fog px-2 py-1 font-mono text-[12px]">{k}</kbd>
              </dt>
              <dd className="text-dim">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <div className="mt-5 flex justify-end">
        <button type="button" autoFocus className={pill} onClick={onClose}>
          {close}
        </button>
      </div>
    </Sheet>
  );
}

// ---------------------------------------------------------------- the journal

export type PlaceNote = { id: Zone; name: string; note: string; seen: boolean; photos: number };
export function JournalPanel({ t, quests, places, onPhotos, xp, level, onClose }: { t: PlayCopy; quests: { id: string; text: string; done: boolean }[]; places: PlaceNote[]; onPhotos: (z: Zone) => void; xp: number; level: number; onClose: () => void }) {
  const open = quests.filter((q) => !q.done),
    done = quests.filter((q) => q.done);
  return (
    <Sheet title={t.journal.title} sub={fill(t.journal.xp, { xp, n: level })} onClose={onClose}>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-fog">
        <div className="h-full rounded-full bg-nova" style={{ width: `${((xp % 250) / 250) * 100}%` }} />
      </div>
      {open.length > 0 && <h3 className="mt-5 text-xs font-semibold uppercase tracking-[0.12em] text-faint">{t.journal.open}</h3>}
      <ul className="mt-2 space-y-1.5">
        {open.map((q, i) => (
          <li key={q.id} className={cx("flex items-start gap-3 rounded-2xl px-3.5 py-2.5 text-[14px]", i === 0 ? "bg-amber-wash" : "bg-fog")}>
            <span className={cx("mt-1 size-2.5 shrink-0 rotate-45 rounded-[2px]", i === 0 ? "bg-[#f0c24f]" : "border border-line-strong")} />
            {q.text}
          </li>
        ))}
      </ul>
      {done.length > 0 && <h3 className="mt-5 text-xs font-semibold uppercase tracking-[0.12em] text-faint">{t.journal.done}</h3>}
      <ul className="mt-2 space-y-1">
        {done.map((q) => (
          <li key={q.id} className="flex items-start gap-3 px-3.5 py-1.5 text-[14px] text-dim">
            <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-nova text-[10px] text-white">✓</span>
            <span className="line-through decoration-faint">{q.text}</span>
          </li>
        ))}
      </ul>
      <h3 className="mt-5 text-xs font-semibold uppercase tracking-[0.12em] text-faint">{fill(t.places.title, { n: places.filter((p) => p.seen).length, of: places.length })}</h3>
      <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
        {places.map((p) => (
          <li key={p.id} className={cx("rounded-2xl px-3.5 py-2.5", p.seen ? "bg-nova-wash" : "bg-fog")}>
            <p className={cx("flex items-center gap-2 text-[13.5px] font-semibold", !p.seen && "text-dim")}>
              <span className={cx("grid size-4 shrink-0 place-items-center rounded-full text-[10px]", p.seen ? "bg-nova text-white" : "border border-line-strong")}>{p.seen && "✓"}</span>
              {p.name}
            </p>
            <p className="mt-1 text-[12.5px] leading-snug text-dim">{p.seen ? p.note : t.places.unknown}</p>
            {p.photos > 0 && (
              <button type="button" onClick={() => onPhotos(p.id)} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[12px] font-medium shadow-[0_0_0_1px_var(--color-line)] transition-colors hover:bg-fog">
                <Camera className="size-3.5" />
                {fill(t.photos.open, { n: p.photos })}
              </button>
            )}
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

// ---------------------------------------------------------------- the real photos

/** The real photos of one place, from the team's reference pack on this computer. */
export function PhotoPanel({ t, name, shots, onClose }: { t: PlayCopy; name: string; shots: { id: string; credit: Credit }[]; onClose: () => void }) {
  const [i, setI] = useState(0);
  const step = (d: number) => setI((n) => (n + d + shots.length) % shots.length);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === "ArrowRight") setI((n) => (n + 1) % shots.length);
      else if (e.code === "ArrowLeft") setI((n) => (n - 1 + shots.length) % shots.length);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [shots.length]);
  const shot = shots[i];
  if (!shot) return null;
  const caption = (t.photos.captions as Record<string, string>)[shot.id] ?? name;
  return (
    <Sheet wide title={fill(t.photos.title, { place: name })} sub={t.photos.sub} onClose={onClose}>
      <figure className="mt-2">
        <div className="relative overflow-hidden rounded-2xl bg-[#101215]">
          {/* a photo served from this computer, not an asset of the app */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={shot.id} src={`/api/play/photos/${shot.id}`} alt={caption} className="aspect-[3/2] w-full animate-rise object-contain" />
          {shots.length > 1 && (
            <>
              <button type="button" onClick={() => step(-1)} aria-label={t.photos.prev} className="absolute left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-pop transition-transform hover:bg-white active:scale-95">
                <ChevronLeft className="size-5" />
              </button>
              <button type="button" onClick={() => step(1)} aria-label={t.photos.next} className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink shadow-pop transition-transform hover:bg-white active:scale-95">
                <ChevronRight className="size-5" />
              </button>
            </>
          )}
        </div>
        <figcaption className="mt-3 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[15px] font-semibold tracking-tight">{caption}</p>
            <p className={cx("mt-0.5 text-[12.5px]", shot.credit === "past" ? "text-amber" : "text-faint")}>{t.photos.credits[shot.credit]}</p>
          </div>
          {shots.length > 1 && <p className="shrink-0 pt-0.5 text-[12.5px] tabular-nums text-faint">{i + 1} / {shots.length}</p>}
        </figcaption>
      </figure>
      {shots.length > 1 && (
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {shots.map((s, n) => (
            <button key={s.id} type="button" onClick={() => setI(n)} aria-label={(t.photos.captions as Record<string, string>)[s.id] ?? name} className={cx("shrink-0 overflow-hidden rounded-xl transition-opacity", n === i ? "ring-2 ring-nova ring-offset-2" : "opacity-60 hover:opacity-100")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/play/photos/${s.id}`} alt="" className="h-14 w-20 object-cover" />
            </button>
          ))}
        </div>
      )}
    </Sheet>
  );
}

// ---------------------------------------------------------------- the pause menu

export type MenuPick = "map" | "journal" | "cards" | "controls" | "guide" | "exit";
export function PauseMenu({ t, onPick, onClose }: { t: PlayCopy; onPick: (what: MenuPick) => void; onClose: () => void }) {
  const items: [MenuPick, string, string][] = [
    ["map", t.menu.map, "M"],
    ["journal", t.menu.journal, "J"],
    ["cards", t.menu.cards, "C"],
    ["guide", t.menu.guide, "G"],
    ["controls", t.menu.controls, ""],
    ["exit", t.menu.exit, ""],
  ];
  return (
    <div className="absolute inset-0 grid place-items-center bg-[#0b0d10]/55 p-6 backdrop-blur-[3px]" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <nav className="w-full max-w-xs animate-rise">
        <p className="mb-5 text-center text-sm font-semibold uppercase tracking-[0.3em] text-white/60">{t.menu.title}</p>
        <button type="button" autoFocus onClick={onClose} className="mb-2 w-full rounded-2xl bg-white px-5 py-3.5 text-left text-[17px] font-semibold text-ink shadow-pop transition-transform hover:scale-[1.02] active:scale-[0.98]">
          {t.menu.resume}
        </button>
        {items.map(([id, label, key]) => (
          <button
            key={id}
            type="button"
            onClick={() => onPick(id)}
            className="mb-2 flex w-full items-center justify-between rounded-2xl bg-white/12 px-5 py-3 text-left text-[15px] font-medium text-white transition-[background-color,transform] hover:scale-[1.02] hover:bg-white/22 active:scale-[0.98]"
          >
            {label}
            {key && <kbd className="rounded-md bg-white/15 px-1.5 py-0.5 font-mono text-[11px] text-white/70">{key}</kbd>}
          </button>
        ))}
      </nav>
    </div>
  );
}

// ---------------------------------------------------------------- the laptop

const PAGES: Record<App, string> = { dashboard: "/dashboard", interview: "/interview", deck: "/deck", home: "/" };
export function Laptop({ t, app: first, onOpen, onClose }: { t: PlayCopy; app: App; onOpen: (app: App) => void; onClose: () => void }) {
  const [app, setApp] = useState<App>(first);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    onOpen(app);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app]);
  return (
    <div className="absolute inset-0 grid place-items-center bg-black/45 p-3 sm:p-8">
      <div className="flex h-full max-h-[880px] w-full max-w-[1400px] animate-rise flex-col overflow-hidden rounded-[22px] border-[10px] border-[#1d1d1f] bg-[#1d1d1f] shadow-pop">
        <div className="flex items-center gap-2 bg-[#2a2a2c] px-3 py-2 text-[13px] text-white/80">
          <span className="flex gap-1.5 pr-2">
            <button type="button" onClick={onClose} aria-label={t.laptop.close} className="size-3 rounded-full bg-[#ff5f57]" />
            <span className="size-3 rounded-full bg-[#febc2e]" />
            <span className="size-3 rounded-full bg-[#28c840]" />
          </span>
          <span className="font-semibold text-white">{t.laptop.title}</span>
          <span className="mx-2 h-4 w-px bg-white/15" />
          {(Object.keys(PAGES) as App[]).map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => {
                setLoaded(false);
                setApp(a);
              }}
              className={cx("rounded-md px-2.5 py-1 transition-colors", a === app ? "bg-white/15 text-white" : "hover:bg-white/10")}
            >
              {t.laptop.apps[a]}
            </button>
          ))}
          <span className="ml-auto hidden text-white/45 md:block">{t.laptop.hint}</span>
          <button type="button" onClick={onClose} className="ml-3 rounded-md bg-white/10 px-3 py-1 font-medium text-white hover:bg-white/20">
            {t.laptop.close}
          </button>
        </div>
        <div className="relative flex-1 bg-white">
          {!loaded && <Loader2 className="absolute left-1/2 top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 animate-spin text-dim" />}
          <iframe key={app} src={PAGES[app]} title={t.laptop.apps[app]} onLoad={() => setLoaded(true)} className="size-full border-0" allow="microphone; autoplay" />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the selfie wall

export function SelfiePanel({ t, onSnap, onClose }: { t: PlayCopy; onSnap: () => string; onClose: () => void }) {
  const [shot, setShot] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);
  function snap() {
    playShutter();
    setFlash(true);
    setTimeout(() => setFlash(false), 180);
    // wait a frame so the camera has settled in front of the player
    requestAnimationFrame(() => setShot(onSnap()));
  }
  return (
    <>
      {flash && <div className="pointer-events-none absolute inset-0 bg-white" />}
      <div className="absolute inset-x-0 bottom-6 flex justify-center px-4">
        {!shot ? (
          <div className="flex animate-rise items-center gap-3 rounded-full bg-white/95 p-2 pl-5 shadow-pop">
            <span className="text-sm font-medium">{t.selfie.title}</span>
            <button type="button" autoFocus onClick={snap} className={pill}>
              {t.selfie.snap}
            </button>
            <button type="button" onClick={onClose} className={ghost}>
              {t.selfie.close}
            </button>
          </div>
        ) : (
          <div className="animate-rise rounded-[20px] bg-white p-3 pb-4 shadow-pop">
            <div className="rotate-[-1.5deg] bg-white p-2 pb-8 shadow-float">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shot} alt={t.selfie.caption} className="block h-auto w-[min(70vw,420px)]" />
              <p className="mt-2 text-center font-[cursive] text-sm text-dim">{t.selfie.caption}</p>
            </div>
            <div className="mt-3 flex justify-center gap-2">
              <a href={shot} download="nova-house-selfie.png" className={cx(pill, "flex items-center gap-1.5")}>
                <Download className="size-4" /> {t.selfie.save}
              </a>
              <button type="button" onClick={() => setShot(null)} className={ghost}>
                {t.selfie.retake}
              </button>
              <button type="button" onClick={onClose} className={ghost}>
                {t.selfie.close}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- cards collected

export function CardsPanel({ t, ids, layout, guest, total, onClose }: { t: PlayCopy; ids: string[]; layout: Plan; guest: { id: string; name: string } | null; total: number; onClose: () => void }) {
  return (
    <Sheet title={t.cards.title} sub={fill(t.cards.count, { n: ids.length, of: total })} onClose={onClose} wide>
      {!ids.length && <p className="mt-2 rounded-2xl bg-fog px-4 py-6 text-center text-sm text-dim">{t.cards.empty}</p>}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {ids.map((id) => {
          const m = layout.members.get(id);
          const name = m?.name ?? (guest?.id === id ? guest.name : id);
          return (
            <article key={id} className="animate-rise rounded-2xl border border-line bg-white p-4 shadow-[0_1px_0_rgba(0,0,0,0.04)]">
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-nova-wash text-sm font-semibold text-nova-deep">
                  {name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join("")}
                </span>
                <div className="min-w-0">
                  <h3 className="truncate font-semibold">{name}</h3>
                  <p className="truncate text-xs text-dim">{m ? [m.role, m.city].filter(Boolean).join(" · ") : t.chat.guest}</p>
                </div>
              </div>
              {m?.offers?.[0] && (
                <p className="mt-3 text-[13px] leading-snug">
                  <span className="font-medium text-nova-deep">{t.cards.gives}: </span>
                  {m.offers[0].text}
                </p>
              )}
              {m?.needs?.[0] && (
                <p className="mt-1.5 text-[13px] leading-snug">
                  <span className="font-medium text-amber">{t.cards.needs}: </span>
                  {m.needs[0].text}
                </p>
              )}
            </article>
          );
        })}
      </div>
    </Sheet>
  );
}

// ---------------------------------------------------------------- the map

export function MapPanel({ t, world, snap, onGo, onClose }: { t: PlayCopy; world: World; snap: Snapshot; onGo: (x: number, z: number, face: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const b = world.bounds;
  const W = 300,
    H = Math.round((W * (b.z1 - b.z0)) / (b.x1 - b.x0));
  const px = (x: number) => ((x - b.x0) / (b.x1 - b.x0)) * W,
    pz = (z: number) => ((z - b.z0) / (b.z1 - b.z0)) * H;
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.clearRect(0, 0, W, H);
    c.drawImage(world.plan2d, 0, 0, W, H);
    for (const n of snap.npcs) {
      if (n.kind !== "circle" && n.kind !== "guest") continue;
      c.fillStyle = n.kind === "circle" ? "#0eb0a4" : "#e0a020";
      c.beginPath();
      c.arc(px(n.x), pz(n.z), 3.2, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = "#0f0f10";
    c.strokeStyle = "#fff";
    c.lineWidth = 2;
    c.beginPath();
    c.arc(px(snap.x), pz(snap.z), 5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world, snap]);
  return (
    <Sheet title={t.map.title} sub={t.map.hint} onClose={onClose} wide>
      <div className="mt-2 flex flex-col gap-5 sm:flex-row">
        <div className="relative mx-auto shrink-0" style={{ width: W, height: H }}>
          <canvas ref={ref} width={W} height={H} className="rounded-2xl bg-fog" style={{ width: W, height: H }} />
          {(Object.keys(TRAVEL) as Zone[]).map((z) => {
            const [x, zz, face] = TRAVEL[z];
            const [lx, lz] = LABEL[z] ?? [x, zz];
            return (
              <button
                key={z}
                type="button"
                onClick={() => onGo(x, zz, face)}
                className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-white/90 px-2 py-0.5 text-[10.5px] font-semibold shadow-float hover:bg-nova hover:text-white"
                style={{ left: px(lx), top: pz(lz) }}
              >
                {t.zones[z]}
              </button>
            );
          })}
        </div>
        <div className="flex-1">
        <ul className="grid content-start gap-1.5 text-sm">
          {(Object.keys(TRAVEL) as Zone[]).map((z) => (
            <li key={z}>
              <button type="button" onClick={() => onGo(TRAVEL[z][0], TRAVEL[z][1], TRAVEL[z][2])} className={cx("w-full rounded-xl px-3 py-2 text-left transition-colors hover:bg-fog", snap.zone === z && "bg-nova-wash font-medium text-nova-deep")}>
                {t.zones[z]}
                {snap.zone === z && <span className="text-nova-deep/70"> · {t.map.you}</span>}
              </button>
            </li>
          ))}
        </ul>
        <RealHouse t={t} />
        </div>
      </div>
    </Sheet>
  );
}

/** The real Nova House: Catastro's outline of the plot and the block, and what the photos confirm. */
function RealHouse({ t }: { t: PlayCopy }) {
  const path = (pts: [number, number][]) => `M${pts.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
  return (
    <section className="mt-4 rounded-2xl border border-line bg-paper p-3.5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-faint">{t.real.title}</p>
      <div className="mt-2 flex gap-3.5">
        <svg viewBox="-2 -2 39 41" className="h-28 w-[6.5rem] shrink-0" role="img" aria-label={t.real.title}>
          <path d={path(PLOT)} fill="#e6f4f2" stroke="#0eb0a4" strokeWidth={0.6} />
          <path d={path(BUILDING)} fill="#f6e7cf" fillOpacity={0.85} stroke="#b26a00" strokeWidth={0.5} strokeDasharray="1.6 0.8" />
          <path d="M33 -1.6 L34.4 2.6 L33 1.7 L31.6 2.6 Z" fill="#1b1d21" />
          <line x1={1} y1={38.4} x2={11} y2={38.4} stroke="#1b1d21" strokeWidth={0.7} />
          <text x={1} y={37} fontSize={2.6} fill="#5f646c">10 m</text>
        </svg>
        <div className="min-w-0 text-[12.5px] leading-snug">
          <p className="font-semibold text-ink">{t.real.address}</p>
          <ul className="mt-1 space-y-0.5 text-dim">
            {t.real.facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <p className="mt-1.5 flex items-center gap-3 text-[11px] text-faint">
            <span className="flex items-center gap-1"><span className="size-2 rounded-sm border border-nova bg-[#e6f4f2]" />{t.real.plot}</span>
            <span className="flex items-center gap-1"><span className="size-2 rounded-sm border border-dashed border-[#b26a00] bg-[#f6e7cf]" />{t.real.building}</span>
          </p>
        </div>
      </div>
      <p className="mt-2.5 text-[12px] leading-snug text-dim">{t.real.note}</p>
      <p className="mt-1 text-[11px] text-faint">{t.real.source}</p>
    </section>
  );
}
