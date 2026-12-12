// The five slides of the pitch deck, drawn on a 1920 × 1080 canvas with the product's own
// tokens. All text comes from data/deck.json; the people come from the dataset.
// Build classes (rise, fade, draw) and their delays only play when a slide is presented.
import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { Orb } from "@/components/orb";
import { initials, tint } from "@/components/style";
import { Avatar, Wordmark } from "@/components/ui";

type Num = { value: string; label: string };
export type Seat = { id: string; name: string };
export type DeckCopy = {
  problem: { headline: string; support?: string; numbers: Num[] };
  user: { member_id: string; headline: string; quote: string; attribution: string; needs_title: string; needs_line: string; gives_title: string; gives_line: string };
  product: {
    headline: string;
    name_line: string;
    mechanism_line: string;
    arrows: { natalia_to_mario: string; mario_to_graham: string };
    guest_label: string;
    button: string;
    button_url: string;
  };
  business: { headline: string; figure: Num; rows: { title: string; line: string }[]; orbits_title: string; orbits: { name: string; note?: string }[] };
  next: { headline: string; caption: string; steps: string[]; closing_line: string };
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

function Frame({ n, total, children }: { n: number; total: number; children: ReactNode }) {
  return (
    <div className="absolute inset-0 bg-paper text-ink">
      <Wordmark className="absolute right-[112px] top-[88px] text-[30px] leading-none" />
      {children}
      <span className="tabular absolute bottom-[58px] right-[112px] text-[22px] leading-none text-faint">
        {n} / {total}
      </span>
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

/** The landing page's centrepiece: the interviewer's orb with members in orbit. */
function OrbitOrb({ people, size, left, top, delay }: { people: Seat[]; size: number; left: number; top: number; delay: number }) {
  return (
    <div className="fade absolute" style={{ left, top, width: size, height: size, ...at(delay) }}>
      <div className="absolute inset-0 rounded-full border-2 border-dashed border-line-strong" />
      <div className="absolute inset-0 animate-orbit">
        {people.map((p, i) => {
          const a = (i / people.length) * Math.PI * 2 + 0.6;
          return (
            <div
              key={p.id}
              className="absolute"
              style={{ left: `${(50 + 50 * Math.cos(a)).toFixed(2)}%`, top: `${(50 + 50 * Math.sin(a)).toFixed(2)}%`, transform: "translate(-50%, -50%)" }}
            >
              <div className="animate-orbit rounded-full bg-white p-[7px] shadow-float" style={{ animationDirection: "reverse" }}>
                <Avatar id={p.id} name={p.name} size={78} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="absolute inset-[17%]">
        <Orb className="size-full" />
      </div>
    </div>
  );
}

export function ProblemSlide({ copy, people, n, total }: { copy: DeckCopy["problem"]; people: Seat[]; n: number; total: number }) {
  // One sentence per line, the second a beat after the first: the ask, then the silence.
  const lines = copy.headline.split(/(?<=\.)\s+/);
  return (
    <Frame n={n} total={total}>
      <div className="absolute left-[112px] top-[258px] w-[940px]">
        <h1 className="-ml-[5px] text-[108px] font-semibold leading-[0.98] tracking-[-0.05em]">
          {lines.map((line, i) => (
            <span key={line} className="rise block whitespace-nowrap" style={at(i * 900)}>
              {line}
            </span>
          ))}
        </h1>
        {copy.support && (
          <p className="rise mt-11 text-[40px] leading-none tracking-[-0.02em] text-dim" style={at(1700)}>
            {copy.support}
          </p>
        )}
        <div className="mt-[76px] grid grid-cols-2 gap-x-10 border-t border-line-strong pt-10">
          {copy.numbers.map((num, i) => (
            <div key={num.value} className="rise" style={at(2300 + i * 220)}>
              <div className="tabular text-[64px] font-semibold leading-none tracking-[-0.045em]">{num.value}</div>
              <div className="mt-4 text-[26px] leading-snug text-dim">{num.label}</div>
            </div>
          ))}
        </div>
      </div>
      <OrbitOrb people={people} size={600} left={1160} top={240} delay={500} />
    </Frame>
  );
}

/* ------------------------------------------------------------------ 2 user */

export function UserSlide({ copy, person, n, total }: { copy: DeckCopy["user"]; person: Seat; n: number; total: number }) {
  const t = tint(person.id);
  return (
    <Frame n={n} total={total}>
      <Headline className="max-w-[1400px] text-[76px]">{unbroken(copy.headline)}</Headline>
      <figure className="absolute left-[112px] top-[316px] w-[1560px]">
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
      <div className="absolute inset-x-[112px] top-[744px] grid grid-cols-2 gap-x-12">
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
  const C = { x: 1368, y: 560 };
  const R = 258;
  const r = 56;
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

  // The newcomer gives back across the circle: one bowed line to Graham closes the loop.
  const m = pos(seats.newcomer);
  const g = pos(seats.graham);
  const len = Math.hypot(g.x - m.x, g.y - m.y);
  const up = { x: (g.y - m.y) / len, y: -(g.x - m.x) / len }; // towards the upper right
  const ctrl = { x: (m.x + g.x) / 2 + up.x * 46, y: (m.y + g.y) / 2 + up.y * 46 };
  const toward = (p: { x: number; y: number }, pad: number) => {
    const l = Math.hypot(ctrl.x - p.x, ctrl.y - p.y);
    return { x: p.x + ((ctrl.x - p.x) / l) * pad, y: p.y + ((ctrl.y - p.y) / l) * pad };
  };
  const from = toward(m, r + 20);
  const tip = toward(g, r + 14);
  const tipAngle = deg(Math.atan2(tip.y - ctrl.y, tip.x - ctrl.x));
  const back = `M ${from.x} ${from.y} Q ${ctrl.x} ${ctrl.y} ${tip.x - 10 * Math.cos(rad(tipAngle))} ${tip.y - 10 * Math.sin(rad(tipAngle))}`;
  const arcMid = pos((seats.natalia + seats.newcomer) / 2);

  const node = (seat: Seat, a: number, delay: number, opts: { highlight?: boolean } = {}) => {
    const p = pos(a);
    const t = tint(seat.id);
    return (
      <g key={seat.id} className="fade" style={at(delay)}>
        {opts.highlight && <circle cx={p.x} cy={p.y} r={r + 9} fill="none" stroke={NOVA} strokeWidth={3} />}
        <circle cx={p.x} cy={p.y} r={r} fill={t.bg} />
        <text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize={33} fontWeight={600} fill={t.fg}>
          {initials(seat.name)}
        </text>
      </g>
    );
  };
  const name = (seat: Seat, a: number, place: "above" | "below" | "left" | "right", delay: number, sub?: string, color = INK) => {
    const p = pos(a);
    const x = place === "left" ? p.x - r - 26 : place === "right" ? p.x + r + 24 : p.x;
    const y = place === "above" ? p.y - r - (sub ? 58 : 28) : place === "below" ? p.y + r + 48 : p.y + (sub ? -6 : 9);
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
    <Frame n={n} total={total}>
      <div className="absolute left-[112px] top-[84px] w-[760px]">
        <h1 className="rise text-[72px] font-semibold leading-[1] tracking-[-0.045em]">{unbroken(copy.headline)}</h1>
        <p className="rise mt-16 text-[40px] font-medium leading-[1.2] tracking-[-0.02em]" style={at(200)}>
          {copy.name_line}
        </p>
        <p className="rise mt-8 text-[40px] leading-[1.2] tracking-[-0.02em] text-dim" style={at(350)}>
          {copy.mechanism_line}
        </p>
      </div>
      <a
        href={copy.button_url}
        className="rise absolute left-[112px] top-[826px] inline-flex h-[76px] items-center whitespace-nowrap rounded-full bg-ink px-11 text-[28px] font-medium text-white transition-[background-color] duration-150 hover:bg-black/80"
        style={at(3200)}
      >
        {copy.button}
      </a>

      <Canvas>
        {/* the orbit the members sit on */}
        <circle cx={C.x} cy={C.y} r={R} fill="none" stroke="var(--color-line-strong)" strokeWidth={1.5} className="fade" style={at(500)} />

        {giveArcs.map((a, i) => (
          <g key={i} opacity={0.5}>
            <path d={a.d} pathLength={1} fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" className="draw" style={at(1300 + i * 220)} />
            <Head x={a.tip.x} y={a.tip.y} angle={a.angle} color={INK} scale={0.9} className="fade" style={at(1800 + i * 220)} />
          </g>
        ))}

        {/* what the newcomer receives, and what he gives back */}
        <path d={toNewcomer.d} pathLength={1} fill="none" stroke={DEEP} strokeWidth={4} strokeLinecap="round" className="draw" style={at(2100)} />
        <Head x={toNewcomer.tip.x} y={toNewcomer.tip.y} angle={toNewcomer.angle} color={DEEP} className="fade" style={at(2700)} />
        <path d={back} pathLength={1} fill="none" stroke={DEEP} strokeWidth={4} strokeLinecap="round" className="draw" style={at(2500)} />
        <Head x={tip.x} y={tip.y} angle={tipAngle} color={DEEP} className="fade" style={at(3100)} />
        {!print && (
          <>
            <Traveller d={toNewcomer.d} color={NOVA} begin={4} dur={2.6} />
            <Traveller d={back} color={NOVA} begin={4.8} dur={2.6} />
          </>
        )}
        {/* labels stay level and clear of every line */}
        <g className="fade" fontSize={26} fontWeight={500} fill={DEEP}>
          <text x={arcMid.x - 34} y={arcMid.y + 14} textAnchor="end" style={at(2700)}>
            {copy.arrows.natalia_to_mario}
          </text>
          <text x={ctrl.x + 54} y={ctrl.y - 44} textAnchor="middle" style={at(3100)}>
            {copy.arrows.mario_to_graham}
          </text>
        </g>

        {/* the open seat and its guest */}
        <g className="fade" style={at(3500)}>
          <path d={fromGuest.d} fill="none" stroke={DEEP} strokeWidth={3.5} strokeDasharray="2 12" strokeLinecap="round" />
          <Head x={fromGuest.tip.x} y={fromGuest.tip.y} angle={fromGuest.angle} color={DEEP} />
          <circle cx={guestAt.x} cy={guestAt.y} r={r} fill="white" stroke={DEEP} strokeWidth={3} strokeDasharray="5 8" />
          <text x={guestAt.x} y={guestAt.y} textAnchor="middle" dominantBaseline="central" fontSize={33} fontWeight={600} fill={DEEP}>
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

export function BusinessSlide({ copy, n, total }: { copy: DeckCopy["business"]; n: number; total: number }) {
  // Who pays, as orbits widening from the first community. Each name sits in its own band, clear of the lines.
  const C = { x: 1438, y: 556 };
  const radii = [124, 226, 328];
  const [core, ...outer] = copy.orbits;
  return (
    <Frame n={n} total={total}>
      <Headline className="max-w-[1400px] text-[76px]">{unbroken(copy.headline)}</Headline>
      <div className="absolute left-[112px] top-[300px] w-[760px]">
        <div className="rise" style={at(300)}>
          <div className="tabular text-[80px] font-semibold leading-none tracking-[-0.045em]">{copy.figure.value}</div>
          <div className="mt-4 text-[28px] leading-snug text-dim">{copy.figure.label}</div>
        </div>
        <div className="mt-14">
          {copy.rows.map((row, i) => (
            <div key={row.title} className="rise border-t border-line-strong pb-9 pt-7" style={at(550 + i * 250)}>
              <div className="text-[26px] text-dim">{row.title}</div>
              <div className="mt-2 text-[38px] font-medium leading-[1.16] tracking-[-0.02em]">{row.line}</div>
            </div>
          ))}
        </div>
      </div>
      <Canvas>
        <circle cx={C.x} cy={C.y} r={radii[2]} fill="none" stroke={INK} strokeOpacity={0.3} strokeWidth={2.5} strokeDasharray="2 11" strokeLinecap="round" className="fade" style={at(2300)} />
        <circle cx={C.x} cy={C.y} r={radii[1]} fill="none" stroke={INK} strokeOpacity={0.42} strokeWidth={2.5} className="fade" style={at(1700)} />
        <g className="fade" style={at(1000)}>
          <circle cx={C.x} cy={C.y} r={radii[0]} fill="var(--color-nova-wash)" stroke={DEEP} strokeWidth={2.5} />
          <text x={C.x} y={C.y + (core?.note ? 2 : 14)} textAnchor="middle" fontSize={42} fontWeight={600} fill={INK} letterSpacing="-0.02em">
            {core?.name}
          </text>
          {core?.note && (
            <text x={C.x} y={C.y + 38} textAnchor="middle" fontSize={21} fill={DEEP}>
              {core.note}
            </text>
          )}
        </g>
        {outer.map((orbit, i) => (
          <text key={orbit.name} x={C.x} y={C.y - (radii[i] + radii[i + 1]) / 2 + 10} textAnchor="middle" fontSize={28} fontWeight={500} fill={INK} className="fade" style={at(1900 + i * 600)}>
            {orbit.name}
          </text>
        ))}
      </Canvas>
      <p className="fade absolute text-center text-[26px] text-dim" style={{ left: C.x - 300, width: 600, top: C.y + radii[2] + 30, ...at(2700) }}>
        {copy.orbits_title}
      </p>
    </Frame>
  );
}

/* ------------------------------------------------------------------ 5 next */

export function NextSlide({ copy, n, total }: { copy: DeckCopy["next"]; n: number; total: number }) {
  return (
    <Frame n={n} total={total}>
      <Headline className="max-w-[1400px] text-[76px]">{copy.headline}</Headline>
      <ol className="absolute left-[112px] top-[300px] w-[720px]">
        {copy.steps.map((step, i) => (
          <li key={step} className="rise flex gap-9 border-t border-line-strong pb-10 pt-8" style={at(500 + i * 220)}>
            <span className="tabular w-5 shrink-0 pt-[9px] text-[26px] font-medium text-nova-deep">{i + 1}</span>
            <p className="text-[40px] font-medium leading-[1.15] tracking-[-0.02em]">{step}</p>
          </li>
        ))}
      </ol>
      <figure className="rise absolute left-[1024px] top-[300px]" style={at(300)}>
        <Shot src="/deck/call.png" alt={copy.caption} width={784} height={490} position="left top" />
        <figcaption className="mt-5 text-[24px] leading-none text-dim">{copy.caption}</figcaption>
      </figure>
      <p className="rise absolute left-[112px] top-[896px] whitespace-nowrap text-[46px] font-semibold leading-none tracking-[-0.035em]" style={at(1500)}>
        {copy.closing_line}
      </p>
    </Frame>
  );
}
