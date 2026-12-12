"use client";

// The drawings that explain Orbit on the landing page:
//   ExchangeDiagram   why a pair is a favour and a circle is not
//   PipelineDiagram   the five steps from a call to a first meeting
//   ClosingRings      the orbit behind the last call to action
import { motion, useInView } from "motion/react";
import { useRef } from "react";
import { Avatar, cx, tint } from "./ui";

const EASE = [0.22, 1, 0.36, 1] as const;

/* ---------------------------------------------------------------- exchange */

type ExchangeCopy = {
  pair_title: string;
  pair_caption: string;
  pair_ask: string;
  pair_nothing: string;
  you?: string;
  them?: string;
  circle_title: string;
  circle_caption: string;
  circle_gives: string;
};

/** A dot that rides a path, to show which way value moves. */
function Traveller({ d, color, dur = 2.6, begin = 0 }: { d: string; color: string; dur?: number; begin?: number }) {
  return (
    <circle r={4} fill={color} opacity={0} className="motion-reduce:hidden">
      <animateMotion dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" path={d} calcMode="spline" keyTimes="0;1" keySplines="0.4 0 0.2 1" />
      <animate attributeName="opacity" dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" values="0;1;1;0" keyTimes="0;0.12;0.85;1" />
    </circle>
  );
}

export function ExchangeDiagram({ copy, className }: { copy: ExchangeCopy; className?: string }) {
  const ask = "M 130 102 Q 200 46 266 99";
  const back = "M 270 148 Q 200 204 134 151";

  // The closed circle: four seats, each gives to the next one clockwise.
  const C = { x: 200, y: 125, r: 84, node: 26 };
  const seats = [-90, 0, 90, 180].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return { a, x: C.x + C.r * Math.cos(a), y: C.y + C.r * Math.sin(a) };
  });
  const gap = (C.node + 9) / C.r;
  const point = (a: number) => `${C.x + C.r * Math.cos(a)} ${C.y + C.r * Math.sin(a)}`;
  const arcs = seats.map((s) => `M ${point(s.a + gap)} A ${C.r} ${C.r} 0 0 1 ${point(s.a + Math.PI / 2 - gap * 1.14)}`);
  const others = ["R031", "R112", "R064"].map((id) => tint(id));

  return (
    <div className={cx("grid md:grid-cols-2", className)}>
      <figure className="pb-12 md:border-r md:border-line md:pb-0 md:pr-14">
        <svg viewBox="0 0 400 250" className="mx-auto h-auto w-full max-w-[440px]" role="img" aria-label={`${copy.pair_title}. ${copy.pair_caption}`}>
          <defs>
            <marker id="ex-ink" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 1 1 L 9 5 L 1 9 Z" fill="var(--color-ink)" />
            </marker>
            <marker id="ex-nova" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 1 1 L 9 5 L 1 9 Z" fill="var(--color-nova-deep)" />
            </marker>
          </defs>
          <path d={ask} fill="none" stroke="var(--color-ink)" strokeWidth={1.6} strokeLinecap="round" markerEnd="url(#ex-ink)" />
          <text x={200} y={50} textAnchor="middle" fontSize={15} fontWeight={500} fill="var(--color-ink)">
            {copy.pair_ask}
          </text>
          {/* the way back never closes */}
          <path d={back} fill="none" stroke="var(--color-faint)" strokeWidth={1.5} strokeDasharray="2 7" strokeLinecap="round" />
          <circle cx={200} cy={176} r={11} fill="white" stroke="var(--color-line-strong)" />
          <path d="M 196 172 L 204 180 M 204 172 L 196 180" stroke="var(--color-faint)" strokeWidth={1.6} strokeLinecap="round" />
          <text x={200} y={216} textAnchor="middle" fontSize={15} fill="var(--color-dim)">
            {copy.pair_nothing}
          </text>
          <Traveller d={ask} color="var(--color-ink)" />
          <circle cx={100} cy={125} r={34} fill="var(--color-ink)" />
          <text x={100} y={125} textAnchor="middle" dominantBaseline="central" fontSize={15} fontWeight={600} fill="white">
            {copy.you ?? "You"}
          </text>
          <circle cx={300} cy={125} r={34} fill="var(--color-fog)" stroke="var(--color-line-strong)" />
          <text x={300} y={125} textAnchor="middle" dominantBaseline="central" fontSize={15} fontWeight={600} fill="var(--color-ink)">
            {copy.them ?? "Them"}
          </text>
        </svg>
        <figcaption className="mt-6">
          <h3 className="text-xl font-semibold tracking-tight">{copy.pair_title}</h3>
          <p className="mt-2 max-w-[38ch] leading-relaxed text-dim">{copy.pair_caption}</p>
        </figcaption>
      </figure>

      <figure className="border-t border-line pt-12 md:border-t-0 md:pl-14 md:pt-0">
        <svg viewBox="0 0 400 250" className="mx-auto h-auto w-full max-w-[440px]" role="img" aria-label={`${copy.circle_title}. ${copy.circle_caption}`}>
          {arcs.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="var(--color-nova-deep)" strokeWidth={1.8} strokeLinecap="round" markerEnd="url(#ex-nova)" />
          ))}
          {[
            { x: 282, y: 54, anchor: "start" as const },
            { x: 282, y: 204, anchor: "start" as const },
            { x: 118, y: 204, anchor: "end" as const },
            { x: 118, y: 54, anchor: "end" as const },
          ].map((l, i) => (
            <text key={i} x={l.x} y={l.y} textAnchor={l.anchor} fontSize={15} fontWeight={500} fill="var(--color-nova-deep)">
              {copy.circle_gives}
            </text>
          ))}
          {arcs.map((d, i) => (
            <Traveller key={i} d={d} color="var(--color-nova)" dur={2.8} begin={i * 0.7} />
          ))}
          {seats.map((s, i) =>
            i === 0 ? (
              <g key={i}>
                <circle cx={s.x} cy={s.y} r={C.node} fill="var(--color-ink)" />
                <text x={s.x} y={s.y} textAnchor="middle" dominantBaseline="central" fontSize={14} fontWeight={600} fill="white">
                  {copy.you ?? "You"}
                </text>
              </g>
            ) : (
              <circle key={i} cx={s.x} cy={s.y} r={C.node} fill={others[i - 1].bg} />
            ),
          )}
        </svg>
        <figcaption className="mt-6">
          <h3 className="text-xl font-semibold tracking-tight">{copy.circle_title}</h3>
          <p className="mt-2 max-w-[38ch] leading-relaxed text-dim">{copy.circle_caption}</p>
        </figcaption>
      </figure>
    </div>
  );
}

/* ---------------------------------------------------------------- pipeline */

function StepGlyph({ index }: { index: number }) {
  const ink = "var(--color-ink)";
  const nova = "var(--color-nova)";
  const deep = "var(--color-nova-deep)";
  const soft = "var(--color-fog)";
  const faint = "var(--color-faint)";
  if (index === 0) {
    // a spoken question and a typed answer
    return (
      <svg viewBox="0 0 120 90" className="h-full w-full" aria-hidden>
        <path d="M 24 13 H 72 a 10 10 0 0 1 10 10 V 37 a 10 10 0 0 1 -10 10 H 34 L 22 55 V 47 a 10 10 0 0 1 -8 -10 V 23 a 10 10 0 0 1 10 -10 Z" fill={deep} />
        {[10, 20, 14, 24, 12, 18].map((h, i) => (
          <rect key={i} x={28 + i * 8.2} y={30 - h / 2} width={3.4} height={h} rx={1.7} fill="white" className="animate-wave" style={{ transformBox: "fill-box", transformOrigin: "center", animationDelay: `${i * -0.21}s` }} />
        ))}
        <path d="M 52 50 H 96 a 9 9 0 0 1 9 9 V 68 a 9 9 0 0 1 -9 9 H 52 a 9 9 0 0 1 -9 -9 V 59 a 9 9 0 0 1 9 -9 Z" fill="white" stroke="var(--color-line-strong)" />
        <path d="M 54 60 H 92 M 54 68 H 78" stroke={soft} strokeWidth={4.5} strokeLinecap="round" />
      </svg>
    );
  }
  if (index === 1) {
    // the card: what you give, what you need
    return (
      <svg viewBox="0 0 120 90" className="h-full w-full" aria-hidden>
        <rect x={25} y={11} width={70} height={68} rx={9} fill="white" stroke="var(--color-line-strong)" />
        <circle cx={37} cy={27} r={3.6} fill={nova} />
        <path d="M 47 27 H 83 M 47 37 H 70" stroke={soft} strokeWidth={5} strokeLinecap="round" />
        <path d="M 25 47 H 95" stroke="var(--color-line)" />
        <circle cx={37} cy={58} r={3} fill="none" stroke={ink} strokeWidth={1.4} />
        <path d="M 47 58 H 85 M 47 68 H 64" stroke={soft} strokeWidth={5} strokeLinecap="round" />
      </svg>
    );
  }
  if (index === 2) {
    // one link passes, one does not
    const a = tint("R031");
    const b = tint("R112");
    return (
      <svg viewBox="0 0 120 90" className="h-full w-full" aria-hidden>
        <circle cx={24} cy={29} r={9} fill={a.bg} />
        <circle cx={96} cy={29} r={9} fill={b.bg} />
        <path d="M 37 29 H 48 M 72 29 H 80" stroke={deep} strokeWidth={1.6} strokeLinecap="round" />
        <path d="M 79 25 L 85 29 L 79 33 Z" fill={deep} />
        <circle cx={60} cy={29} r={10} fill="var(--color-nova-wash)" />
        <path d="M 55.5 29.3 L 58.8 32.5 L 64.8 25.8" fill="none" stroke={deep} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        <g opacity={0.55}>
          <circle cx={24} cy={62} r={9} fill={soft} />
          <circle cx={96} cy={62} r={9} fill={soft} />
          <path d="M 37 62 H 48 M 72 62 H 84" stroke={faint} strokeWidth={1.5} strokeDasharray="2 5" strokeLinecap="round" />
          <circle cx={60} cy={62} r={10} fill="white" stroke="var(--color-line-strong)" />
          <path d="M 56.5 58.5 L 63.5 65.5 M 63.5 58.5 L 56.5 65.5" stroke={faint} strokeWidth={1.6} strokeLinecap="round" />
        </g>
      </svg>
    );
  }
  if (index === 3) {
    // a loop that closes
    const R = 25;
    const ids = ["R031", "R112", "R064", "R150"];
    return (
      <svg viewBox="0 0 120 90" className="h-full w-full" aria-hidden>
        <circle cx={60} cy={45} r={R} fill="none" stroke={ink} strokeWidth={1.4} />
        {[45, 135, 225, 315].map((deg) => {
          const a = (deg * Math.PI) / 180;
          return <path key={deg} d="M -3.4 -3.6 L 3.6 0 L -3.4 3.6 Z" fill={ink} transform={`translate(${60 + R * Math.cos(a)} ${45 + R * Math.sin(a)}) rotate(${deg + 90})`} />;
        })}
        {[-90, 0, 90, 180].map((deg, i) => {
          const a = (deg * Math.PI) / 180;
          return <circle key={deg} cx={60 + R * Math.cos(a)} cy={45 + R * Math.sin(a)} r={8.5} fill={tint(ids[i]).bg} stroke="white" strokeWidth={3} />;
        })}
      </svg>
    );
  }
  // the first call
  return (
    <svg viewBox="0 0 120 90" className="h-full w-full" aria-hidden>
      <rect x={31} y={13} width={58} height={64} rx={10} fill="white" stroke="var(--color-line-strong)" />
      <path d="M 31 31 H 89" stroke="var(--color-line-strong)" />
      <path d="M 46 9 V 18 M 74 9 V 18" stroke={ink} strokeWidth={2} strokeLinecap="round" />
      <text x={60} y={56} textAnchor="middle" fontSize={21} fontWeight={600} fill={ink} style={{ letterSpacing: "-0.03em" }}>
        30
      </text>
      <text x={60} y={69} textAnchor="middle" fontSize={9.5} fill="var(--color-dim)">
        min
      </text>
    </svg>
  );
}

export function PipelineDiagram({ steps, className }: { steps: { title: string; body: string }[]; className?: string }) {
  const ref = useRef<HTMLOListElement>(null);
  const seen = useInView(ref, { once: true, margin: "-15% 0px" });
  return (
    // From the two-column width up every step is three rows (drawing, title, text) on shared tracks, so the rows line up.
    <ol ref={ref} className={cx("grid gap-y-9 sm:grid-cols-2 sm:gap-x-12 sm:gap-y-14 lg:grid-cols-5 lg:gap-x-12", className)}>
      {steps.map((s, i) => (
        <motion.li
          key={s.title}
          className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-5 sm:row-span-3 sm:grid-cols-1 sm:grid-rows-subgrid sm:items-start sm:gap-y-0"
          initial={{ opacity: 0, y: 12 }}
          animate={seen ? { opacity: 1, y: 0 } : undefined}
          transition={{ delay: i * 0.12, duration: 0.5, ease: EASE }}
        >
          <div className="relative row-span-2 sm:row-span-1">
            <div className="aspect-[4/3] rounded-2xl border border-line bg-white p-2 sm:p-4">
              <StepGlyph index={i} />
            </div>
            {/* the way to the next step */}
            {i < steps.length - 1 && (
              <svg aria-hidden viewBox="0 0 48 12" className="absolute left-full top-1/2 hidden h-3 w-12 -translate-y-1/2 text-faint lg:block">
                <path d="M 12 6 H 34 M 30 2.5 L 34.5 6 L 30 9.5" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
          <h3 className="flex items-baseline gap-2.5 self-end text-lg font-semibold tracking-tight sm:mt-6 sm:self-auto">
            <span className="tabular text-sm font-medium text-nova-deep">{i + 1}</span>
            {s.title}
          </h3>
          <p className="col-start-2 mt-1 self-start text-[15px] leading-relaxed text-dim sm:col-start-auto sm:mt-2">{s.body}</p>
        </motion.li>
      ))}
    </ol>
  );
}

/* ----------------------------------------------------------------- closing */

/** Members riding three slow orbits around the last call to action. The rings are wider
 *  than the words, so they show as arcs on either side and never cross the text. */
export function ClosingRings({ people, className }: { people: { id: string; name: string }[]; className?: string }) {
  const rings = [
    { inset: "21%", seconds: 90, count: 3, phase: 0.35 },
    { inset: "10%", seconds: 130, count: 4, phase: 1.2 },
    { inset: "-1%", seconds: 180, count: 5, phase: 0.1 },
  ];
  let next = 0;
  return (
    <div aria-hidden className={cx("pointer-events-none absolute left-1/2 top-1/2 hidden aspect-square w-full -translate-x-1/2 -translate-y-1/2 sm:block", className)}>
      {rings.map((ring, r) => {
        const riders = people.length ? Array.from({ length: ring.count }, () => people[next++ % people.length]) : [];
        return (
          <div key={r} className="absolute rounded-full border border-line-strong" style={{ inset: ring.inset }}>
            <div className="absolute inset-0 animate-orbit" style={{ animationDuration: `${ring.seconds}s`, animationDirection: r % 2 ? "reverse" : "normal" }}>
              {riders.map((p, i) => {
                const a = ring.phase + (i / ring.count) * Math.PI * 2;
                return (
                  <div key={`${p.id}-${i}`} className="absolute" style={{ left: `${(50 + 50 * Math.cos(a)).toFixed(2)}%`, top: `${(50 + 50 * Math.sin(a)).toFixed(2)}%`, transform: "translate(-50%, -50%)" }}>
                    <div className="animate-orbit rounded-full bg-white p-1 shadow-float" style={{ animationDuration: `${ring.seconds}s`, animationDirection: r % 2 ? "normal" : "reverse" }}>
                      <Avatar id={p.id} name={p.name} size={40} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
