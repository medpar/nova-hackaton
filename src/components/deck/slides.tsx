// The five slides of the pitch deck, drawn on a 1920 × 1080 canvas with the product's own
// tokens. All text comes from data/deck.json; the people come from the dataset.
// Build classes (rise, fade, draw) and their delays only play when a slide is presented.
import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { initials, tint } from "@/components/style";
import { Wordmark } from "@/components/ui";

type Num = { value: string; label: string };
export type Seat = { id: string; name: string };
export type DeckCopy = {
  problem: { headline: string; support?: string; numbers: Num[]; footnote?: string };
  user: { member_id: string; headline: string; quote: string; attribution: string; needs_title: string; needs_line: string; gives_title: string; gives_line: string; footnote?: string };
  product: {
    headline: string;
    name_line: string;
    mechanism_line: string;
    arrows: { graham_to_mario: string; natalia_to_mario: string; mario_to_graham: string };
    guest_label: string;
    button: string;
    button_url: string;
    footnote?: string;
  };
  business: { headline: string; rows: { title: string; line: string }[]; legend_open: string; legend_complete: string; aside?: string; footnote?: string };
  next: { headline: string; caption: string; steps: string[]; closing_line: string; team_line: string; url: string };
};

const INK = "var(--color-ink)";
const NOVA = "var(--color-nova)";
const DEEP = "var(--color-nova-deep)";
const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
/** Delay of a build step, in milliseconds. */
const at = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

/** Keeps a hyphenated word in a headline on one line. */
const unbroken = (text: string) => text.replace(/-/g, "\u2011");

/* ------------------------------------------------------------------ shared */

function Frame({ n, total, note, end, children }: { n: number; total: number; note?: string; end?: ReactNode; children: ReactNode }) {
  return (
    <div className="absolute inset-0 bg-paper text-ink">
      {children}
      <footer className="absolute inset-x-[112px] bottom-[50px] flex items-center justify-between text-[22px] leading-none text-dim">
        <span className="flex items-center gap-12">
          <Wordmark className="text-[26px] text-ink" />
          {note && <span>{note}</span>}
        </span>
        <span className="flex items-center gap-12">
          {end}
          <span className="tabular text-faint">
            {n} / {total}
          </span>
        </span>
      </footer>
    </div>
  );
}

function Headline({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <h1 className={`rise absolute left-[112px] top-[84px] font-semibold leading-[1] tracking-[-0.045em] [text-wrap:balance] ${className}`} style={style}>
      {children}
    </h1>
  );
}

/** A count with its label: the count in ink, the rest quiet. "28 with an open seat" */
function Lead({ text }: { text: string }) {
  const m = text.match(/^(\d+(?: of \d+)?)\s+(.*)$/);
  if (!m) return <>{text}</>;
  return (
    <>
      <span className="tabular font-semibold text-ink">{m[1]}</span> {m[2]}
    </>
  );
}

/** A filled arrowhead whose tip sits at (x, y), pointing along `angle` (degrees). */
function Head({ x, y, angle, color, scale = 1, className, style }: { x: number; y: number; angle: number; color: string; scale?: number; className?: string; style?: CSSProperties }) {
  return <path d="M -17 -9.5 L 0 0 L -17 9.5 Z" transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`} fill={color} className={className} style={style} />;
}

/** A dot riding a path while the slide is presented; left out of the PDF. */
function Traveller({ d, color, dur = 3, begin = 0, r = 7 }: { d: string; color: string; dur?: number; begin?: number; r?: number }) {
  return (
    <circle r={r} fill={color} opacity={0} className="live motion-reduce:hidden">
      <animateMotion dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" path={d} calcMode="spline" keyTimes="0;1" keySplines="0.4 0 0.2 1" />
      <animate attributeName="opacity" dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" values="0;1;1;0" keyTimes="0;0.12;0.85;1" />
    </circle>
  );
}

function Canvas({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 1920 1080" className="absolute inset-0 h-full w-full" aria-hidden>
      {children}
    </svg>
  );
}

/** A screenshot of the running product in a plain hairline frame. */
function Shot({ src, alt, width, height, position = "top" }: { src: string; alt: string; width: number; height: number; position?: string }) {
  return (
    <div className="overflow-hidden rounded-[20px] border border-line-strong bg-white shadow-float" style={{ width, height }}>
      <Image src={src} alt={alt} width={width * 2} height={height * 2} unoptimized priority className="h-full w-full object-cover" style={{ objectPosition: position }} />
    </div>
  );
}

/* --------------------------------------------------------------- 1 problem */

export function ProblemSlide({ copy, n, total }: { copy: DeckCopy["problem"]; n: number; total: number }) {
  // One sentence per line, the second a beat after the first: the ask, then the silence.
  const lines = copy.headline.split(/(?<=\.)\s+/);
  return (
    <Frame n={n} total={total} note={copy.footnote}>
      <h1 className="absolute left-[106px] top-[132px] text-[184px] font-semibold leading-[0.97] tracking-[-0.052em]">
        {lines.map((line, i) => (
          <span key={line} className="rise block whitespace-nowrap" style={at(i * 900)}>
            {line}
          </span>
        ))}
      </h1>
      {copy.support && (
        <p className="rise absolute left-[112px] top-[548px] text-[44px] tracking-[-0.02em] text-dim" style={at(1700)}>
          {copy.support}
        </p>
      )}
      <div className="absolute inset-x-[112px] top-[752px] grid grid-cols-2 gap-x-12 border-t border-line-strong pt-10">
        {copy.numbers.map((num, i) => (
          <div key={num.value} className="rise" style={at(2300 + i * 220)}>
            <div className="tabular text-[80px] font-semibold leading-none tracking-[-0.045em]">{num.value}</div>
            <div className="mt-4 text-[28px] leading-snug text-dim">{num.label}</div>
          </div>
        ))}
      </div>
    </Frame>
  );
}

/* ------------------------------------------------------------------ 2 user */

export function UserSlide({ copy, person, n, total }: { copy: DeckCopy["user"]; person: Seat; n: number; total: number }) {
  const t = tint(person.id);
  return (
    <Frame n={n} total={total} note={copy.footnote}>
      <Headline className="max-w-[1500px] text-[76px]">{unbroken(copy.headline)}</Headline>
      <figure className="absolute left-[112px] top-[312px] w-[1560px]">
        <blockquote className="rise text-[88px] font-medium leading-[1.06] tracking-[-0.04em] text-dim [text-wrap:balance]" style={at(300)}>
          “{copy.quote}”
        </blockquote>
        <figcaption className="rise mt-9 flex items-center gap-5 text-[28px]" style={at(700)}>
          <span className="grid size-[68px] place-items-center rounded-full text-[25px] font-semibold" style={{ background: t.bg, color: t.fg }}>
            {initials(person.name)}
          </span>
          {copy.attribution}
        </figcaption>
      </figure>
      <div className="absolute inset-x-[112px] top-[720px] grid grid-cols-2 gap-x-12">
        <div className="rise border-t border-line-strong pt-7" style={at(1300)}>
          <div className="text-[26px] text-dim">{copy.needs_title}</div>
          <div className="mt-3 max-w-[760px] text-[40px] font-medium leading-[1.15] tracking-[-0.02em]">{unbroken(copy.needs_line)}</div>
        </div>
        <div className="rise border-t border-line-strong pt-7" style={at(1550)}>
          <div className="text-[26px] text-nova-deep">{copy.gives_title}</div>
          <div className="mt-3 max-w-[760px] text-[40px] font-medium leading-[1.15] tracking-[-0.02em]">{unbroken(copy.gives_line)}</div>
        </div>
      </div>
    </Frame>
  );
}

/* --------------------------------------------------------------- 3 product */

type Room = { vicente: Seat; raul: Seat; graham: Seat; natalia: Seat; newcomer: Seat; guest: Seat };

export function ProductSlide({ copy, room, n, total, print }: { copy: DeckCopy["product"]; room: Room; n: number; total: number; print: boolean }) {
  // The demo room as the product draws it: six seats on one orbit, clockwise from the guest.
  const C = { x: 1352, y: 536 };
  const R = 272;
  const r = 58;
  const seats = { guest: 240, vicente: 300, raul: 0, graham: 60, natalia: 120, newcomer: 180 } as const;
  const pos = (a: number, radius = R) => ({ x: C.x + radius * Math.cos(rad(a)), y: C.y + radius * Math.sin(rad(a)) });
  const gap = deg((r + 14) / R);
  /** Clockwise along the orbit from one seat to the next. */
  const arc = (from: number, to: number) => {
    const s = pos(from + gap);
    const end = to - gap * 1.25 + (to < from ? 360 : 0);
    const e = pos(end);
    return { d: `M ${s.x} ${s.y} A ${R} ${R} 0 0 1 ${e.x} ${e.y}`, tip: e, angle: end + 90 };
  };
  const giveArcs = [arc(seats.vicente, seats.raul), arc(seats.raul, seats.graham), arc(seats.graham, seats.natalia)];
  const toNewcomer = arc(seats.natalia, seats.newcomer);
  const fromGuest = arc(seats.guest, seats.vicente);

  // Two bowed chords between the newcomer and Graham, one each way.
  const m = pos(seats.newcomer);
  const g = pos(seats.graham);
  const len = Math.hypot(g.x - m.x, g.y - m.y);
  const u = { x: (g.x - m.x) / len, y: (g.y - m.y) / len };
  const up = { x: u.y, y: -u.x }; // towards the upper right
  const chord = (bow: number) => {
    const ctrl = { x: (m.x + g.x) / 2 + up.x * bow, y: (m.y + g.y) / 2 + up.y * bow };
    const off = (p: { x: number; y: number }, pad: number) => {
      const dx = ctrl.x - p.x;
      const dy = ctrl.y - p.y;
      const l = Math.hypot(dx, dy);
      return { x: p.x + (dx / l) * pad, y: p.y + (dy / l) * pad };
    };
    const a = off(m, r + 16);
    const b = off(g, r + 16);
    return { ctrl, a, b, ltr: `M ${a.x} ${a.y} Q ${ctrl.x} ${ctrl.y} ${b.x} ${b.y}`, rtl: `M ${b.x} ${b.y} Q ${ctrl.x} ${ctrl.y} ${a.x} ${a.y}` };
  };
  const upper = chord(58); // Graham gives the newcomer
  const lower = chord(-34); // the newcomer gives Graham
  const upperTip = deg(Math.atan2(upper.a.y - upper.ctrl.y, upper.a.x - upper.ctrl.x));
  const lowerTip = deg(Math.atan2(lower.b.y - lower.ctrl.y, lower.b.x - lower.ctrl.x));

  const node = (seat: Seat, a: number, delay: number, opts: { highlight?: boolean } = {}) => {
    const p = pos(a);
    const t = tint(seat.id);
    return (
      <g key={seat.id} className="fade" style={at(delay)}>
        {opts.highlight && <circle cx={p.x} cy={p.y} r={r + 9} fill="none" stroke={NOVA} strokeWidth={3} />}
        <circle cx={p.x} cy={p.y} r={r} fill={t.bg} />
        <text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize={34} fontWeight={600} fill={t.fg}>
          {initials(seat.name)}
        </text>
      </g>
    );
  };
  const name = (seat: Seat, a: number, place: "above" | "below" | "left" | "right", delay: number, sub?: string, color = INK) => {
    const p = pos(a);
    const x = place === "left" ? p.x - r - 22 : place === "right" ? p.x + r + 22 : p.x;
    const y = place === "above" ? p.y - r - (sub ? 56 : 26) : place === "below" ? p.y + r + 46 : p.y + (sub ? -6 : 9);
    const anchor = place === "left" ? "end" : place === "right" ? "start" : "middle";
    return (
      <g key={`${seat.id}-name`} className="fade" style={at(delay)}>
        <text x={x} y={y} textAnchor={anchor} fontSize={28} fontWeight={600} fill={color}>
          {seat.name}
        </text>
        {sub && (
          <text x={x} y={y + 34} textAnchor={anchor} fontSize={24} fill={color}>
            {sub}
          </text>
        )}
      </g>
    );
  };
  const guestAt = pos(seats.guest);

  return (
    <Frame n={n} total={total} note={copy.footnote}>
      <div className="absolute left-[112px] top-[84px] w-[760px]">
        <h1 className="rise text-[72px] font-semibold leading-[1] tracking-[-0.045em]">{unbroken(copy.headline)}</h1>
        <p className="rise mt-14 text-[40px] font-medium leading-[1.2] tracking-[-0.02em]" style={at(200)}>
          {copy.name_line}
        </p>
        <p className="rise mt-7 text-[40px] leading-[1.2] tracking-[-0.02em] text-dim" style={at(350)}>
          {copy.mechanism_line}
        </p>
      </div>
      <a
        href={copy.button_url}
        className="rise absolute bottom-[132px] left-[112px] inline-flex h-[76px] items-center whitespace-nowrap rounded-full bg-ink px-11 text-[28px] font-medium text-white transition-[background-color] duration-150 hover:bg-black/80"
        style={at(3200)}
      >
        {copy.button}
      </a>

      <Canvas>
        <defs>
          <path id="ride-upper" d={upper.ltr} />
          <path id="ride-lower" d={lower.ltr} />
        </defs>
        {/* the orbit the members sit on */}
        <circle cx={C.x} cy={C.y} r={R} fill="none" stroke="var(--color-line-strong)" strokeWidth={1.5} className="fade" style={at(500)} />

        {giveArcs.map((a, i) => (
          <g key={i} opacity={0.55}>
            <path d={a.d} pathLength={1} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" className="draw" style={at(1300 + i * 220)} />
            <Head x={a.tip.x} y={a.tip.y} angle={a.angle} color={INK} scale={0.9} className="fade" style={at(1800 + i * 220)} />
          </g>
        ))}

        {/* the newcomer's three links */}
        <path d={toNewcomer.d} pathLength={1} fill="none" stroke={DEEP} strokeWidth={4} strokeLinecap="round" className="draw" style={at(2100)} />
        <Head x={toNewcomer.tip.x} y={toNewcomer.tip.y} angle={toNewcomer.angle} color={DEEP} className="fade" style={at(2700)} />
        <path d={upper.rtl} pathLength={1} fill="none" stroke={DEEP} strokeWidth={4} strokeLinecap="round" className="draw" style={at(2300)} />
        <Head x={upper.a.x} y={upper.a.y} angle={upperTip} color={DEEP} className="fade" style={at(2900)} />
        <path d={lower.ltr} pathLength={1} fill="none" stroke={DEEP} strokeWidth={4} strokeLinecap="round" className="draw" style={at(2500)} />
        <Head x={lower.b.x} y={lower.b.y} angle={lowerTip} color={DEEP} className="fade" style={at(3100)} />
        {!print && (
          <>
            <Traveller d={toNewcomer.d} color={NOVA} begin={4} dur={2.6} />
            <Traveller d={upper.rtl} color={NOVA} begin={4.6} dur={2.6} />
            <Traveller d={lower.ltr} color={NOVA} begin={5.2} dur={2.6} />
          </>
        )}
        <g className="fade" style={at(2800)} fontSize={25} fontWeight={500} fill={DEEP}>
          <text x={C.x - 250} y={C.y + 172} textAnchor="end">
            {copy.arrows.natalia_to_mario}
          </text>
          <text dy={-16}>
            <textPath href="#ride-upper" startOffset="50%" textAnchor="middle">
              {copy.arrows.graham_to_mario}
            </textPath>
          </text>
          <text dy={38}>
            <textPath href="#ride-lower" startOffset="50%" textAnchor="middle">
              {copy.arrows.mario_to_graham}
            </textPath>
          </text>
        </g>

        {/* the open seat and its guest */}
        <g className="fade" style={at(3500)}>
          <path d={fromGuest.d} fill="none" stroke={DEEP} strokeWidth={3.5} strokeDasharray="2 12" strokeLinecap="round" />
          <Head x={fromGuest.tip.x} y={fromGuest.tip.y} angle={fromGuest.angle} color={DEEP} />
          <circle cx={guestAt.x} cy={guestAt.y} r={r} fill="white" stroke={DEEP} strokeWidth={3} strokeDasharray="5 8" />
          <text x={guestAt.x} y={guestAt.y} textAnchor="middle" dominantBaseline="central" fontSize={34} fontWeight={600} fill={DEEP}>
            {initials(room.guest.name)}
          </text>
        </g>
        {name(room.guest, seats.guest, "above", 3500, copy.guest_label, DEEP)}

        {node(room.vicente, seats.vicente, 700)}
        {node(room.raul, seats.raul, 800)}
        {node(room.graham, seats.graham, 900)}
        {node(room.natalia, seats.natalia, 1000)}
        {node(room.newcomer, seats.newcomer, 1700, { highlight: true })}
        {name(room.vicente, seats.vicente, "right", 700)}
        {name(room.raul, seats.raul, "right", 800)}
        {name(room.graham, seats.graham, "below", 900)}
        {name(room.natalia, seats.natalia, "below", 1000)}
        {name(room.newcomer, seats.newcomer, "left", 1700)}
      </Canvas>
    </Frame>
  );
}

/* -------------------------------------------------------------- 4 business */

export function BusinessSlide({ copy, open, n, total }: { copy: DeckCopy["business"]; open: boolean[]; n: number; total: number }) {
  // One ring per circle, in room order: closed when everyone gives and receives, dashed while a seat is open.
  const cols = 9;
  const cell = 84;
  const r = 25;
  const left = 1052;
  const top = 296;
  const rows = Math.ceil(open.length / cols);
  const ring = (isOpen: boolean, cx: number, cy: number, radius: number, key?: number, style?: CSSProperties) =>
    isOpen ? (
      <circle key={key} cx={cx} cy={cy} r={radius} fill="none" stroke={DEEP} strokeWidth={3.5} strokeDasharray="4.5 7.5" strokeLinecap="round" className="fade" style={style} />
    ) : (
      <circle key={key} cx={cx} cy={cy} r={radius} fill="none" stroke={INK} strokeWidth={3.5} className="fade" style={style} />
    );
  return (
    <Frame n={n} total={total} note={copy.footnote}>
      <Headline className="max-w-[1600px] text-[76px]">{unbroken(copy.headline)}</Headline>
      <div className="absolute left-[112px] top-[284px] w-[780px]">
        {copy.rows.map((row, i) => (
          <div key={row.title} className="rise border-t border-line-strong pb-9 pt-6" style={at(300 + i * 250)}>
            <div className="text-[26px] text-dim">{row.title}</div>
            <div className="mt-2 text-[38px] font-medium leading-[1.16] tracking-[-0.02em]">{row.line}</div>
            {i === 0 && copy.aside && (
              <div className="mt-3 text-[24px] text-dim">
                <Lead text={copy.aside} />
              </div>
            )}
          </div>
        ))}
      </div>
      <Canvas>{open.map((isOpen, i) => ring(isOpen, left + (i % cols) * cell + cell / 2, top + Math.floor(i / cols) * cell + cell / 2, r, i, at(700 + i * 22)))}</Canvas>
      <div className="fade absolute flex items-center gap-14 text-[26px] text-dim" style={{ left: left + cell / 2 - r, top: top + rows * cell + 26, ...at(2200) }}>
        {[
          { isOpen: false, text: copy.legend_complete },
          { isOpen: true, text: copy.legend_open },
        ].map((item) => (
          <span key={item.text} className="flex items-center gap-4 whitespace-nowrap">
            <svg viewBox="0 0 36 36" className="size-[36px]" aria-hidden>
              {ring(item.isOpen, 18, 18, 14)}
            </svg>
            <span>
              <Lead text={item.text} />
            </span>
          </span>
        ))}
      </div>
    </Frame>
  );
}

/* ------------------------------------------------------------------ 5 next */

export function NextSlide({ copy, n, total }: { copy: DeckCopy["next"]; n: number; total: number }) {
  return (
    <Frame
      n={n}
      total={total}
      note={copy.team_line}
      end={
        <a href={`https://${copy.url}`} className="text-ink underline decoration-line-strong underline-offset-[6px]">
          {copy.url}
        </a>
      }
    >
      <Headline className="max-w-[1500px] text-[76px]">{copy.headline}</Headline>
      <ol className="absolute left-[112px] top-[284px] w-[740px]">
        {copy.steps.map((step, i) => (
          <li key={step} className="rise flex gap-9 border-t border-line-strong pb-10 pt-7" style={at(500 + i * 220)}>
            <span className="tabular w-5 shrink-0 pt-[9px] text-[26px] font-medium text-nova-deep">{i + 1}</span>
            <p className="text-[40px] font-medium leading-[1.15] tracking-[-0.02em]">{step}</p>
          </li>
        ))}
      </ol>
      <figure className="rise absolute left-[976px] top-[284px]" style={at(300)}>
        <Shot src="/deck/call.png" alt={copy.caption} width={832} height={520} position="left top" />
        <figcaption className="mt-4 text-[24px] text-dim">{copy.caption}</figcaption>
      </figure>
      <p className="rise absolute left-[112px] top-[892px] whitespace-nowrap text-[46px] font-semibold leading-none tracking-[-0.035em]" style={at(1500)}>
        {copy.closing_line}
      </p>
    </Frame>
  );
}
