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
  problem: { headline: string; support?: string; labels: { you: string; them: string; ask: string; back: string }; numbers: Num[]; footnote?: string };
  user: {
    member_id: string;
    headline: string;
    quote: string;
    caption: string;
    needs_title: string;
    needs_line: string;
    gives_title: string;
    gives_line: string;
    numbers: Num[];
    footnote?: string;
  };
  product: {
    headline: string;
    name_line: string;
    mechanism_line: string;
    flow: string[];
    arrows: { graham_to_mario: string; natalia_to_mario: string; mario_to_graham: string; guest_to_vicente: string };
    guest_label: string;
    numbers: Num[];
    button: string;
    button_url: string;
    footnote?: string;
  };
  business: {
    headline: string;
    stations: string[];
    pays_title: string;
    pays_line: string;
    now_title: string;
    now_line: string;
    numbers: Num[];
    screenshot_caption: string;
    footnote?: string;
  };
  next: { headline: string; captions: string[]; steps: string[]; honest_line: string; closing_line: string; team_line: string; url: string };
};

const INK = "var(--color-ink)";
const DIM = "var(--color-dim)";
const FAINT = "var(--color-faint)";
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

function Figure({ num, align = "left", className = "", style }: { num: Num; align?: "left" | "right"; className?: string; style?: CSSProperties }) {
  return (
    <div className={`rise absolute ${align === "right" ? "text-right" : ""} ${className}`} style={style}>
      <div className="tabular text-[92px] font-semibold leading-none tracking-[-0.045em]">{num.value}</div>
      <div className="mt-4 text-[28px] leading-snug text-dim">{num.label}</div>
    </div>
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
/** The captures are 2880 by 1800. `crop` shows one region of a capture (in its pixels) at the frame's full width. */
const CAPTURE = { w: 2880, h: 1800 };
type Crop = { x: number; y: number; w: number };

function Shot({ src, alt, width, height, className = "", style, position = "top", crop }: { src: string; alt: string; width: number; height: number; className?: string; style?: CSSProperties; position?: string; crop?: Crop }) {
  const k = crop ? width / crop.w : 0;
  return (
    <div className={`relative overflow-hidden rounded-[20px] border border-line-strong bg-white shadow-float ${className}`} style={{ width, height, ...style }}>
      {crop ? (
        <Image src={src} alt={alt} width={CAPTURE.w} height={CAPTURE.h} unoptimized priority className="absolute max-w-none" style={{ left: -crop.x * k, top: -crop.y * k, width: CAPTURE.w * k, height: CAPTURE.h * k }} />
      ) : (
        <Image src={src} alt={alt} width={width * 2} height={height * 2} unoptimized priority className="h-full w-full object-cover" style={{ objectPosition: position }} />
      )}
    </div>
  );
}

/* --------------------------------------------------------------- 1 problem */

export function ProblemSlide({ copy, n, total, print }: { copy: DeckCopy["problem"]; n: number; total: number; print: boolean }) {
  const you = { x: 322, y: 572 };
  const them = { x: 1598, y: 572 };
  const R = 104;
  const tip = { x: them.x - 120, y: 522 };
  const askAngle = deg(Math.atan2(tip.y - 300, tip.x - 960));
  const ask = `M ${you.x + 116} 520 Q 960 300 ${tip.x - 12 * Math.cos(rad(askAngle))} ${tip.y - 12 * Math.sin(rad(askAngle))}`;
  const back = `M ${them.x - 116} 624 Q 960 844 ${you.x + 122} 624`;
  const [supply, trust] = copy.numbers;
  return (
    <Frame n={n} total={total} note={copy.footnote}>
      <Headline className="whitespace-nowrap text-[84px]">{copy.headline}</Headline>
      {copy.support && (
        <p className="rise absolute left-[112px] top-[194px] whitespace-nowrap text-[34px] leading-snug text-dim" style={at(120)}>
          {copy.support}
        </p>
      )}
      <Canvas>
        {/* the ask goes out */}
        <path d={ask} pathLength={1} fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" className="draw" style={at(700)} />
        <Head x={tip.x} y={tip.y} angle={askAngle} color={INK} scale={1.35} className="fade" style={at(1400)} />
        <text x={960} y={376} textAnchor="middle" fontSize={32} fontWeight={500} fill={INK} className="fade" style={at(900)}>
          {copy.labels.ask}
        </text>
        {!print && <Traveller d={ask} color={INK} begin={2.4} />}

        {/* nothing comes back */}
        <g className="fade" style={at(1900)}>
          <path d={back} fill="none" stroke={FAINT} strokeWidth={5} strokeDasharray="0.1 17" strokeLinecap="round" />
          <circle cx={960} cy={734} r={25} fill="white" stroke="var(--color-line-strong)" strokeWidth={2} />
          <path d="M 951 725 L 969 743 M 969 725 L 951 743" stroke={DIM} strokeWidth={3} strokeLinecap="round" />
          <text x={960} y={808} textAnchor="middle" fontSize={32} fill={DIM}>
            {copy.labels.back}
          </text>
        </g>

        <g className="fade" style={at(300)}>
          <circle cx={you.x} cy={you.y} r={R} fill={INK} />
          <text x={you.x} y={you.y} textAnchor="middle" dominantBaseline="central" fontSize={38} fontWeight={600} fill="white">
            {copy.labels.you}
          </text>
        </g>
        <g className="fade" style={at(450)}>
          <circle cx={them.x} cy={them.y} r={R} fill="var(--color-fog)" stroke="var(--color-line-strong)" strokeWidth={2} />
          <text x={them.x} y={them.y} textAnchor="middle" dominantBaseline="central" fontSize={38} fontWeight={600} fill={INK}>
            {copy.labels.them}
          </text>
        </g>
      </Canvas>
      {/* each number sits under the side it describes: few dare ask, everyone could help */}
      {trust && <Figure num={trust} className="left-[112px] top-[808px] max-w-[640px]" style={at(2400)} />}
      {supply && <Figure num={supply} align="right" className="right-[112px] top-[808px] max-w-[640px]" style={at(2600)} />}
    </Frame>
  );
}

/* ------------------------------------------------------------------ 2 user */

export function UserSlide({ copy, person, n, total }: { copy: DeckCopy["user"]; person: Seat; n: number; total: number }) {
  const t = tint(person.id);
  const c = { x: 960, y: 592, r: 100 };
  const [first, second] = copy.numbers;
  const small = "[&>div:first-child]:text-[68px] [&>div:last-child]:mt-2 [&>div:last-child]:text-[26px]";
  return (
    <Frame n={n} total={total} note={copy.footnote}>
      <Headline className="max-w-[1500px] text-[76px]">{unbroken(copy.headline)}</Headline>
      <blockquote className="rise absolute left-[112px] top-[266px] max-w-[1440px] text-[50px] font-medium leading-[1.16] tracking-[-0.025em] text-dim" style={at(250)}>
        “{copy.quote}”
      </blockquote>

      <Canvas>
        {/* what comes in, what could go out */}
        <path d={`M 716 ${c.y} H ${c.x - c.r - 40}`} pathLength={1} fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" className="draw" style={at(1100)} />
        <Head x={c.x - c.r - 18} y={c.y} angle={0} color={INK} scale={1.3} className="fade" style={at(1500)} />
        <path d={`M ${c.x + c.r + 18} ${c.y} H 1182`} pathLength={1} fill="none" stroke={DEEP} strokeWidth={3.5} strokeLinecap="round" className="draw" style={at(1900)} />
        <Head x={1204} y={c.y} angle={0} color={DEEP} scale={1.3} className="fade" style={at(2300)} />
        <g className="fade" style={at(700)}>
          <circle cx={c.x} cy={c.y} r={c.r} fill={t.bg} />
          <text x={c.x} y={c.y} textAnchor="middle" dominantBaseline="central" fontSize={56} fontWeight={600} fill={t.fg}>
            {initials(person.name)}
          </text>
        </g>
      </Canvas>
      <p className="fade absolute left-[510px] top-[716px] w-[900px] text-center text-[26px] leading-snug text-dim" style={at(800)}>
        {copy.caption}
      </p>
      <div className="rise absolute left-[112px] top-[520px] w-[580px] text-right" style={at(1200)}>
        <div className="text-[26px] text-dim">{copy.needs_title}</div>
        <div className="mt-2 text-[36px] font-medium leading-[1.18] tracking-[-0.02em]">{copy.needs_line}</div>
      </div>
      <div className="rise absolute left-[1228px] top-[520px] w-[580px]" style={at(2000)}>
        <div className="text-[26px] text-nova-deep">{copy.gives_title}</div>
        <div className="mt-2 text-[36px] font-medium leading-[1.18] tracking-[-0.02em]">{copy.gives_line}</div>
      </div>

      {first && <Figure num={first} className={`left-[112px] top-[842px] max-w-[560px] ${small}`} style={at(2700)} />}
      {second && <Figure num={second} align="right" className={`right-[112px] top-[842px] max-w-[560px] ${small}`} style={at(2850)} />}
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

  // Paths the labels ride on, always read left to right.
  const ride = (from: number, to: number, radius: number, clockwise: boolean) => {
    const s = pos(from, radius);
    const e = pos(to, radius);
    return `M ${s.x} ${s.y} A ${radius} ${radius} 0 0 ${clockwise ? 1 : 0} ${e.x} ${e.y}`;
  };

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
  const [first, second] = copy.numbers;

  return (
    <Frame n={n} total={total} note={copy.footnote}>
      <div className="absolute left-[112px] top-[84px] w-[740px]">
        <h1 className="rise text-[72px] font-semibold leading-[1] tracking-[-0.045em]">{unbroken(copy.headline)}</h1>
        <p className="rise mt-12 text-[34px] font-medium leading-[1.25] tracking-[-0.015em]" style={at(200)}>
          {copy.name_line}
        </p>
        <p className="rise mt-7 text-[34px] leading-[1.25] tracking-[-0.015em] text-dim" style={at(350)}>
          {copy.mechanism_line}
        </p>
      </div>

      <div className="absolute bottom-[132px] left-[112px]">
        <ol className="rise flex items-center gap-x-3.5 text-[24px] font-medium" style={at(3000)}>
          {copy.flow.map((step, i) => (
            <li key={step} className="flex items-center gap-3.5 whitespace-nowrap">
              {step}
              {i < copy.flow.length - 1 && (
                <svg viewBox="0 0 28 14" className="h-[14px] w-[28px] text-faint" aria-hidden>
                  <path d="M 1 7 H 25 M 19 1.5 L 25.5 7 L 19 12.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </li>
          ))}
        </ol>
        <div className="rise mt-11 flex items-center gap-12" style={at(3200)}>
          <a href={copy.button_url} className="inline-flex h-[72px] shrink-0 items-center whitespace-nowrap rounded-full bg-ink px-10 text-[28px] font-medium text-white transition-[background-color] duration-150 hover:bg-black/80">
            {copy.button}
          </a>
          {[first, second].filter(Boolean).map((num) => (
            <div key={num.value} className="whitespace-nowrap leading-none">
              <div className="tabular text-[42px] font-semibold tracking-[-0.04em]">{num.value}</div>
              <div className="mt-2.5 text-[22px] text-dim">{num.label}</div>
            </div>
          ))}
        </div>
      </div>

      <Canvas>
        <defs>
          <path id="ride-guest" d={ride(236, 304, R + r + 20, true)} />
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
          <text fontSize={25} fontWeight={500} fill={DEEP}>
            <textPath href="#ride-guest" startOffset="50%" textAnchor="middle">
              {copy.arrows.guest_to_vicente}
            </textPath>
          </text>
        </g>
        {name(room.guest, seats.guest, "left", 3500, copy.guest_label, DEEP)}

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

function StationGlyph({ index, guest }: { index: number; guest: Seat }) {
  if (index === 0) {
    // a circle with one seat open
    const pts = [-90, 0, 90, 180].map((a) => ({ x: 26 * Math.cos(rad(a)), y: 26 * Math.sin(rad(a)), a }));
    return (
      <g>
        <circle r={26} fill="none" stroke={INK} strokeWidth={2.5} />
        {pts.map((p, i) => (i === 0 ? <circle key={i} cx={p.x} cy={p.y} r={10} fill="white" stroke={DEEP} strokeWidth={2.5} strokeDasharray="3 4" /> : <circle key={i} cx={p.x} cy={p.y} r={10} fill={INK} stroke="white" strokeWidth={3} />))}
      </g>
    );
  }
  if (index === 1) {
    // a search
    return (
      <g fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round">
        <circle cx={-5} cy={-5} r={19} />
        <path d="M 10 10 L 25 25" />
      </g>
    );
  }
  if (index === 2) {
    // the chosen guest
    return (
      <g>
        <circle r={33} fill="white" stroke={DEEP} strokeWidth={3} strokeDasharray="5 7" />
        <text textAnchor="middle" dominantBaseline="central" fontSize={26} fontWeight={600} fill={DEEP}>
          {initials(guest.name)}
        </text>
      </g>
    );
  }
  // a short voice interview
  return (
    <g>
      {[14, 30, 46, 24, 38, 16].map((h, i) => (
        <rect key={i} x={-34 + i * 12.4} y={-h / 2} width={6.5} height={h} rx={3.25} fill={INK} />
      ))}
    </g>
  );
}

export function BusinessSlide({ copy, guest, n, total }: { copy: DeckCopy["business"]; guest: Seat; n: number; total: number }) {
  // Four stations on one loop, clockwise from the open seat.
  const L = 322;
  const Rt = 782;
  const T = 468;
  const B = 772;
  const r = 64;
  const pad = r + 18;
  const mid = { x: (L + Rt) / 2, y: (T + B) / 2 };
  const stations = [
    { x: L, y: T },
    { x: Rt, y: T },
    { x: Rt, y: B },
    { x: L, y: B },
  ];
  // Each side bows outwards a little, so the four arrows read as one orbit.
  const sides = [
    { s: { x: L + pad, y: T - 10 }, c: { x: mid.x, y: T - 46 }, e: { x: Rt - pad, y: T - 10 } },
    { s: { x: Rt + 10, y: T + pad }, c: { x: Rt + 46, y: mid.y }, e: { x: Rt + 10, y: B - pad } },
    { s: { x: Rt - pad, y: B + 10 }, c: { x: mid.x, y: B + 46 }, e: { x: L + pad, y: B + 10 } },
    { s: { x: L - 10, y: B - pad }, c: { x: L - 46, y: mid.y }, e: { x: L - 10, y: T + pad } },
  ].map(({ s, c, e }) => {
    const angle = deg(Math.atan2(e.y - c.y, e.x - c.x));
    const stop = { x: e.x - 12 * Math.cos(rad(angle)), y: e.y - 12 * Math.sin(rad(angle)) };
    return { d: `M ${s.x} ${s.y} Q ${c.x} ${c.y} ${stop.x} ${stop.y}`, tip: e, angle };
  });
  const [pays, open] = copy.numbers;
  return (
    <Frame n={n} total={total} note={copy.footnote}>
      <Headline className="max-w-[1600px] text-[76px]">{unbroken(copy.headline)}</Headline>
      <Canvas>
        {sides.map((a, i) => (
          <g key={i}>
            <path d={a.d} pathLength={1} fill="none" stroke={DEEP} strokeWidth={3.5} strokeLinecap="round" className="draw" style={at(900 + i * 450)} />
            <Head x={a.tip.x} y={a.tip.y} angle={a.angle} color={DEEP} scale={1.15} className="fade" style={at(1400 + i * 450)} />
            <Traveller d={a.d} color={NOVA} begin={3.4 + i * 0.75} dur={3} />
          </g>
        ))}
        {stations.map((p, i) => (
          <g key={i} className="fade" style={at(600 + i * 450)}>
            <circle cx={p.x} cy={p.y} r={r} fill="white" stroke="var(--color-line-strong)" strokeWidth={2} />
            <g transform={`translate(${p.x} ${p.y})`}>
              <StationGlyph index={i} guest={guest} />
            </g>
            <text x={p.x} y={i < 2 ? p.y - r - 30 : p.y + r + 52} textAnchor="middle" fontSize={28} fontWeight={500} fill={INK}>
              {copy.stations[i]}
            </text>
          </g>
        ))}
      </Canvas>
      {open && (
        <div className="fade absolute text-center" style={{ left: mid.x - 170, top: mid.y - 62, width: 340, ...at(2700) }}>
          <div className="tabular text-[76px] font-semibold leading-none tracking-[-0.045em]">{open.value}</div>
          <div className="mx-auto mt-3 max-w-[260px] text-[24px] leading-tight text-dim">{open.label}</div>
        </div>
      )}

      <div className="absolute left-[1056px] top-[250px] w-[752px]">
        <figure className="rise" style={at(2000)}>
          <Shot src="/deck/invitation.png" alt={copy.screenshot_caption} width={752} height={296} crop={{ x: 684, y: 214, w: 1511 }} />
          <figcaption className="mt-4 text-[24px] text-dim">{copy.screenshot_caption}</figcaption>
        </figure>
        <dl className="mt-11 grid grid-cols-2 gap-x-12">
          <div className="rise border-t border-line-strong pt-6" style={at(2900)}>
            <dt className="text-[26px] text-dim">{copy.pays_title}</dt>
            <dd className="mt-3 text-[30px] font-medium leading-[1.22] tracking-[-0.015em]">{copy.pays_line}</dd>
            {pays && (
              <p className="mt-5 whitespace-nowrap text-[22px] text-dim">
                <span className="tabular font-semibold text-ink">{pays.value}</span> {pays.label}
              </p>
            )}
          </div>
          <div className="rise border-t border-line-strong pt-6" style={at(3050)}>
            <dt className="text-[26px] text-dim">{copy.now_title}</dt>
            <dd className="mt-3 text-[30px] font-medium leading-[1.22] tracking-[-0.015em]">{copy.now_line}</dd>
          </div>
        </dl>
      </div>
    </Frame>
  );
}

/* ------------------------------------------------------------------ 5 next */

export function NextSlide({ copy, n, total }: { copy: DeckCopy["next"]; n: number; total: number }) {
  const shots: { src: string; position?: string; crop?: Crop }[] = [
    { src: "/deck/call.png", position: "left top" },
    { src: "/deck/circle.png", crop: { x: 230, y: 330, w: 2420 } },
    { src: "/deck/house.png", position: "top" },
  ];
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
      <div className="absolute inset-x-[112px] top-[222px] grid grid-cols-3 gap-x-9">
        {shots.map((s, i) => (
          <figure key={s.src} className="rise" style={at(300 + i * 180)}>
            <Shot src={s.src} alt={copy.captions[i]} width={541} height={338} position={s.position} crop={s.crop} />
            <figcaption className="mt-4 text-[24px] text-dim">{copy.captions[i]}</figcaption>
          </figure>
        ))}
      </div>
      <ol className="absolute inset-x-[112px] top-[672px] grid grid-cols-3 gap-x-9">
        {copy.steps.map((step, i) => (
          <li key={step} className="rise border-t border-line-strong pt-5" style={at(1200 + i * 220)}>
            <span className="tabular text-[24px] font-medium text-nova-deep">{i + 1}</span>
            <p className="mt-1 max-w-[470px] text-[32px] font-medium leading-[1.2] tracking-[-0.015em]">{step}</p>
          </li>
        ))}
      </ol>
      <p className="fade absolute left-[112px] top-[846px] text-[24px] text-dim" style={at(1900)}>
        {copy.honest_line}
      </p>
      <p className="rise absolute left-[112px] top-[900px] whitespace-nowrap text-[46px] font-semibold leading-none tracking-[-0.035em]" style={at(2300)}>
        {copy.closing_line}
      </p>
    </Frame>
  );
}
