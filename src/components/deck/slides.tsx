// The five slides of the pitch deck, drawn on a 1920 × 1080 canvas with the product's own
// tokens. All text comes from data/deck.json; the people come from the dataset.
// Build classes (rise, fade, draw) and their delays only play when a slide is presented.
import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { Orb } from "@/components/orb";
import { initials, tint } from "@/components/style";
import { Avatar, Wordmark } from "@/components/ui";

type Num = { value: string; label: string };
type Step = { title: string; line: string };
type Titled = { title: string };
export type Seat = { id: string; name: string };
export type NextVariant = { key: string; angle?: string; headline: string; steps: Step[]; caption: string };
export type DeckCopy = {
  problem: { headline: string; support?: string; numbers: Num[] };
  user: {
    member_id: string;
    headline: string;
    quote: string;
    attribution: string;
    needs_title: string;
    needs_line: string;
    gives_title: string;
    gives_line: string;
  };
  product: {
    headline: string;
    line: string;
    steps: Titled[];
    arrows: { natalia_to_mario: string; mario_to_graham: string };
    guest_label: string;
    button: string;
    button_url: string;
  };
  business: { headline: string; figure: Num; flow: Titled[]; loop_label: string; why_now_title: string; why_now: string };
  next: { choice: string; variants: NextVariant[] };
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
      <span className="tabular absolute bottom-[58px] right-[112px] text-[26px] leading-none text-faint">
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
  // Split explicit line breaks or sentences so each line stays on its own track.
  const lines = copy.headline.split(/\n|(?<=\.)\s+/);
  return (
    <Frame n={n} total={total}>
      <div className="absolute left-[112px] top-[272px] w-[940px]">
        <h1 className="-ml-[5px] text-[108px] font-semibold leading-[0.98] tracking-[-0.05em]">
          {lines.map((line, i) => (
            <span key={line} className="rise block whitespace-nowrap" style={at(i * 220)}>
              {line}
            </span>
          ))}
        </h1>
        {copy.support && (
          <p className="rise mt-11 text-[40px] leading-none tracking-[-0.02em] text-dim" style={at(500)}>
            {copy.support}
          </p>
        )}
        <div className="mt-[104px] grid grid-cols-2 gap-x-10">
          {copy.numbers.map((num, i) => (
            <div key={num.value} className="rise" style={at(850 + i * 200)}>
              <div className="tabular text-[64px] font-semibold leading-none tracking-[-0.045em]">{num.value}</div>
              <div className="mt-4 text-[26px] leading-snug text-dim">{num.label}</div>
            </div>
          ))}
        </div>
      </div>
      <OrbitOrb people={people} size={600} left={1160} top={240} delay={300} />
    </Frame>
  );
}

/* ------------------------------------------------------------------ 2 user */

/** A small arrow glyph for the needs and gives labels: in towards him, or out of him. */
function Direction({ out, color }: { out?: boolean; color: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-[30px] shrink-0" aria-hidden>
      <circle cx={12} cy={12} r={11} fill="none" stroke={color} strokeWidth={1.6} />
      {out ? (
        <path d="M 8.5 15.5 L 15.5 8.5 M 10 8.5 H 15.5 V 14" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M 15.5 8.5 L 8.5 15.5 M 8.5 10 V 15.5 H 14" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

export function UserSlide({ copy, person, n, total }: { copy: DeckCopy["user"]; person: Seat; n: number; total: number }) {
  const t = tint(person.id);
  return (
    <Frame n={n} total={total}>
      <Headline className="max-w-[1400px] text-[76px]">{unbroken(copy.headline)}</Headline>
      <figure className="absolute left-[112px] top-[268px] w-[1500px]">
        <blockquote className="rise text-[76px] font-medium leading-[1.06] tracking-[-0.04em] [text-wrap:balance]" style={at(300)}>
          <span className="text-nova-deep">“</span>
          {copy.quote}
          <span className="text-nova-deep">”</span>
        </blockquote>
        <figcaption className="rise mt-8 flex items-center gap-5 text-[28px] text-dim" style={at(700)}>
          <span className="grid size-[60px] shrink-0 place-items-center rounded-full text-[23px] font-semibold" style={{ background: t.bg, color: t.fg }}>
            {initials(person.name)}
          </span>
          {copy.attribution}
        </figcaption>
      </figure>

      {/* What he needs and what he can give, side by side. */}
      <div className="absolute inset-x-[112px] top-[672px] grid grid-cols-2 gap-12">
        <div className="rise rounded-[32px] bg-fog px-12 py-10" style={at(1300)}>
          <div className="flex items-center gap-3.5 text-[28px] font-medium text-dim">
            <Direction color="var(--color-dim)" />
            {copy.needs_title}
          </div>
          <p className="mt-5 text-[40px] font-medium leading-[1.15] tracking-[-0.02em] [text-wrap:balance]">{unbroken(copy.needs_line)}</p>
        </div>
        <div className="rise rounded-[32px] bg-nova-wash px-12 py-10" style={at(1600)}>
          <div className="flex items-center gap-3.5 text-[28px] font-medium text-nova-deep">
            <Direction out color="var(--color-nova-deep)" />
            {copy.gives_title}
          </div>
          <p className="mt-5 text-[40px] font-medium leading-[1.15] tracking-[-0.02em] [text-wrap:balance]">{unbroken(copy.gives_line)}</p>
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
        <text x={x} y={y} textAnchor={anchor} fontSize={26} fontWeight={600} fill={color}>
          {seat.name}
        </text>
        {sub && (
          <text x={x} y={y + 34} textAnchor={anchor} fontSize={26} fill={color}>
            {sub}
          </text>
        )}
      </g>
    );
  };
  const guestAt = pos(seats.guest);

  return (
    <Frame n={n} total={total}>
      <div className="absolute left-[112px] top-[84px] flex w-[720px] flex-col">
        <h1 className="rise text-[72px] font-semibold leading-[1] tracking-[-0.045em] [text-wrap:balance]">{unbroken(copy.headline)}</h1>
        <p className="rise mt-10 text-[34px] leading-[1.25] tracking-[-0.015em] text-dim [text-wrap:pretty]" style={at(200)}>
          {copy.line}
        </p>
        <ol className="mt-20 flex flex-col gap-8">
          {copy.steps.map((step, i) => (
            <li key={step.title} className="rise flex items-center gap-6" style={at(400 + i * 180)}>
              <span className="tabular grid size-[56px] shrink-0 place-items-center rounded-full bg-nova-wash text-[26px] font-semibold text-nova-deep">{i + 1}</span>
              <div className="text-[40px] font-semibold leading-[1.1] tracking-[-0.025em]">{step.title}</div>
            </li>
          ))}
        </ol>
        <a
          href={copy.button_url}
          target="_blank"
          rel="noopener noreferrer"
          className="rise mt-20 inline-flex h-[76px] w-fit items-center gap-4 whitespace-nowrap rounded-full bg-ink pl-11 pr-9 text-[26px] font-medium text-white transition-[background-color] duration-150 hover:bg-black/80"
          style={at(1200)}
        >
          {copy.button}
          <svg viewBox="0 0 24 24" className="size-[26px]" aria-hidden>
            <path d="M 7 17 L 17 7 M 9 7 H 17 V 15" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      </div>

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

/** The drawings in the business loop, in the landing page's step style (120 × 90). */
function FlowGlyph({ index }: { index: number }) {
  const ink = INK;
  const deep = DEEP;
  const soft = "var(--color-fog)";
  const ids = ["R040", "R176", "R016", "R017"];
  const loop = (open: boolean) => {
    const R = 25;
    return (
      <>
        <circle cx={60} cy={45} r={R} fill="none" stroke={ink} strokeWidth={1.4} />
        {[45, 135, 225, 315].map((d) => (
          <path key={d} d="M -3.4 -3.6 L 3.6 0 L -3.4 3.6 Z" fill={ink} transform={`translate(${60 + R * Math.cos(rad(d))} ${45 + R * Math.sin(rad(d))}) rotate(${d + 90})`} />
        ))}
        {[-90, 0, 90, 180].map((d, i) =>
          open && i === 0 ? (
            <g key={d}>
              <circle cx={60} cy={20} r={9.5} fill="white" stroke={deep} strokeWidth={1.6} strokeDasharray="2.6 2.6" />
              <path d="M 56.5 20 H 63.5 M 60 16.5 V 23.5" stroke={deep} strokeWidth={1.6} strokeLinecap="round" />
            </g>
          ) : (
            <circle key={d} cx={60 + R * Math.cos(rad(d))} cy={45 + R * Math.sin(rad(d))} r={8.5} fill={tint(ids[i]).bg} stroke="white" strokeWidth={3} />
          ),
        )}
      </>
    );
  };
  return (
    <svg viewBox="0 0 120 90" className="h-full w-full" aria-hidden>
      {index === 0 && (
        // the community pays one fee for its members
        <>
          {ids.slice(0, 3).map((id, i) => (
            <circle key={id} cx={44 + i * 16} cy={26} r={11} fill={tint(id).bg} stroke="white" strokeWidth={3} />
          ))}
          <rect x={30} y={46} width={60} height={26} rx={13} fill="var(--color-nova-wash)" />
          <text x={60} y={59.5} textAnchor="middle" dominantBaseline="central" fontSize={13} fontWeight={600} fill={deep}>
            € / seat
          </text>
        </>
      )}
      {index === 1 && loop(false)}
      {index === 2 && loop(true)}
      {index === 3 && (
        // Nova Recruiter: a search that lands on one profile
        <>
          <rect x={22} y={16} width={58} height={58} rx={9} fill="white" stroke="var(--color-line-strong)" />
          <circle cx={36} cy={32} r={6} fill={tint("guest").bg} />
          <path d="M 47 30 H 70 M 47 38 H 62 M 32 52 H 70 M 32 61 H 56" stroke={soft} strokeWidth={4.5} strokeLinecap="round" />
          <circle cx={84} cy={56} r={13} fill="white" stroke={deep} strokeWidth={2.4} />
          <path d="M 93.5 65.5 L 102 74" stroke={deep} strokeWidth={3.4} strokeLinecap="round" />
          <path d="M 78.5 56.3 L 82.5 60 L 89.5 52.5" fill="none" stroke={deep} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

export function BusinessSlide({ copy, n, total }: { copy: DeckCopy["business"]; n: number; total: number }) {
  // The loop as a row of the landing page's step cards, with the way back drawn above them.
  const cards = { top: 572, w: 382, gap: 56, h: 236 };
  const x = (i: number) => 112 + i * (cards.w + cards.gap);
  const mid = cards.top + cards.h / 2;
  const backY = cards.top - 52;
  const last = copy.flow.length - 1;
  const from = x(last) + cards.w / 2;
  const to = x(0) + cards.w / 2;
  const r = 26;
  const back = `M ${from} ${cards.top - 14} V ${backY + r} Q ${from} ${backY} ${from - r} ${backY} H ${to + r} Q ${to} ${backY} ${to} ${backY + r} V ${cards.top - 22}`;
  return (
    <Frame n={n} total={total}>
      <Headline className="max-w-[1400px] text-[76px]">{unbroken(copy.headline)}</Headline>
      <div className="absolute left-[112px] top-[232px] flex w-[1696px] items-start gap-[64px]">
        <div className="rise w-[376px] shrink-0" style={at(300)}>
          <div className="tabular text-[64px] font-semibold leading-none tracking-[-0.045em]">{copy.figure.value}</div>
          <div className="mt-3 text-[26px] leading-snug text-dim">{copy.figure.label}</div>
        </div>
        <div className="rise max-w-[1000px]" style={at(450)}>
          <div className="text-[26px] text-nova-deep">{copy.why_now_title}</div>
          <p className="mt-2 text-[36px] font-medium leading-[1.2] tracking-[-0.02em] [text-wrap:balance]">{copy.why_now}</p>
        </div>
      </div>

      <Canvas>
        <g className="fade" style={at(1900)}>
          <path d={back} fill="none" stroke={DEEP} strokeWidth={2.5} strokeDasharray="2 9" strokeLinecap="round" />
          <Head x={to} y={cards.top - 8} angle={90} color={DEEP} scale={0.8} />
        </g>
        {copy.flow.slice(0, last).map((_, i) => (
          <g key={i} className="fade" style={at(900 + i * 250)}>
            <path d={`M ${x(i) + cards.w + 14} ${mid} H ${x(i + 1) - 26}`} stroke="var(--color-faint)" strokeWidth={2.5} strokeLinecap="round" />
            <Head x={x(i + 1) - 12} y={mid} angle={0} color="var(--color-faint)" scale={0.7} />
          </g>
        ))}
      </Canvas>
      <p className="fade absolute -translate-x-1/2 bg-paper px-5 text-[26px] font-medium text-nova-deep" style={{ left: (from + to) / 2, top: backY - 18, ...at(2100) }}>
        {copy.loop_label}
      </p>

      <ol>
        {copy.flow.map((step, i) => (
          <li key={step.title} className="rise absolute" style={{ left: x(i), top: cards.top, width: cards.w, ...at(700 + i * 250) }}>
            <div className="rounded-[28px] border border-line-strong bg-white p-6" style={{ height: cards.h }}>
              <FlowGlyph index={i} />
            </div>
            <h3 className="mt-7 flex items-baseline gap-3 whitespace-nowrap text-[30px] font-semibold leading-[1.1] tracking-[-0.025em]">
              <span className="tabular text-[24px] font-medium text-nova-deep">{i + 1}</span>
              {step.title}
            </h3>
          </li>
        ))}
      </ol>
    </Frame>
  );
}

/* ------------------------------------------------------------------ 5 next */

export function NextSlide({ copy, n, total }: { copy: NextVariant; n: number; total: number }) {
  // Steps on the left and the live interview on the right share one top line and one centre.
  return (
    <Frame n={n} total={total}>
      <Headline className="max-w-[1400px] text-[76px]">{unbroken(copy.headline)}</Headline>
      <ol className="absolute left-[112px] top-[300px] flex h-[490px] w-[800px] flex-col justify-between">
        {copy.steps.map((step, i) => (
          <li key={step.title} className="rise flex gap-7" style={at(500 + i * 220)}>
            <span className="tabular grid size-[56px] shrink-0 place-items-center rounded-full bg-nova-wash text-[26px] font-semibold text-nova-deep">{i + 1}</span>
            <div className="pt-1">
              <p className="text-[40px] font-semibold leading-[1.1] tracking-[-0.025em] [text-wrap:balance]">{unbroken(step.title)}</p>
              <p className="mt-2 text-[28px] leading-snug text-dim [text-wrap:pretty]">{step.line}</p>
            </div>
          </li>
        ))}
      </ol>
      <figure className="rise absolute left-[1024px] top-[300px]" style={at(300)}>
        <Shot src="/deck/call.png" alt={copy.caption} width={784} height={490} position="left top" />
        <figcaption className="mt-5 text-[26px] leading-none text-dim">{copy.caption}</figcaption>
      </figure>
    </Frame>
  );
}
