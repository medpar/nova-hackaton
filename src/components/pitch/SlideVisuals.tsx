"use client";

import { cx } from "@/components/style";

type TravellerProps = {
  d: string;
  color: string;
  dur?: number;
  begin?: number;
  animate: boolean;
};

function Traveller({ d, color, dur = 3.2, begin = 0, animate }: TravellerProps) {
  if (!animate) return null;
  return (
    <circle r={4.5} fill={color} opacity={0} className="motion-reduce:hidden">
      <animateMotion dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" path={d} calcMode="spline" keyTimes="0;1" keySplines="0.4 0 0.2 1" />
      <animate attributeName="opacity" dur={`${dur}s`} begin={`${begin}s`} repeatCount="indefinite" values="0;1;1;0" keyTimes="0;0.14;0.84;1" />
    </circle>
  );
}

/**
 * Slide 3 centerpiece: flips the broken bilateral pair into the live C38 Orbit loop.
 * Uses the exact real C38 seats and links so the diagram primes the live 3D house demo.
 */
export function ProductOrbitDiagram({
  labels,
  animate = true,
  className,
}: {
  labels: {
    pairTitle: string;
    pairYou: string;
    pairThem: string;
    circleTitle: string;
    guestRole: string;
    guestAction: string;
    marioGive: string;
    marioGetSales: string;
    marioGetSeed: string;
  };
  animate?: boolean;
  className?: string;
}) {
  // Center of the main C38 circle in a crisp 820x700 coordinate space
  const cx0 = 472;
  const cy0 = 374;
  const R = 214;
  const nodeR = 31;

  // Seat order clockwise so every link flows naturally around the perimeter:
  // Luis Z. (guest) -> Vicente -> Raúl -> Natalia -> Mario <-> Graham
  const seats = [
    { id: "LZ", name: "Luis Z.", sub: labels.guestRole, deg: -90, kind: "guest" as const },
    { id: "VS", name: "Vicente", sub: "CFO, Valencia", deg: -30, kind: "member" as const },
    { id: "RM", name: "Raúl", sub: "Founder, Valencia", deg: 30, kind: "member" as const },
    { id: "NV", name: "Natalia", sub: "Seed CEO, Barcelona", deg: 90, kind: "member" as const },
    { id: "MA", name: "Mario", sub: "Founder, Madrid", deg: 150, kind: "mario" as const },
    { id: "GH", name: "Graham", sub: "Exited CEO, Barcelona", deg: 210, kind: "member" as const },
  ].map((s) => {
    const a = (s.deg * Math.PI) / 180;
    return { ...s, a, x: cx0 + R * Math.cos(a), y: cy0 + R * Math.sin(a) };
  });

  const pos = new Map(seats.map((s) => [s.id, s]));
  const point = (a: number, r = R) => `${(cx0 + r * Math.cos(a)).toFixed(2)} ${(cy0 + r * Math.sin(a)).toFixed(2)}`;
  const arc = (fromId: string, toId: string, r = R) => {
    const f = pos.get(fromId)!;
    const t = pos.get(toId)!;
    const gapStart = (nodeR + 9) / r;
    const gapEnd = (nodeR + 15) / r;
    const s = f.a + gapStart;
    const e = t.a - gapEnd;
    return `M ${point(s, r)} A ${r} ${r} 0 0 1 ${point(e, r)}`;
  };

  // Bowed inner return arc: Graham -> Mario (Repeatable B2B sales), curving gently INSIDE the ring
  const mario = pos.get("MA")!;
  const graham = pos.get("GH")!;
  const dx = mario.x - graham.x;
  const dy = mario.y - graham.y;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const gapPx = nodeR + 12;
  const sx = graham.x + ux * gapPx;
  const sy = graham.y + uy * gapPx;
  const ex = mario.x - ux * (gapPx + 5);
  const ey = mario.y - uy * (gapPx + 5);
  const bow = -42;
  const grahamToMario = `M ${sx.toFixed(2)} ${sy.toFixed(2)} Q ${((sx + ex) / 2 - uy * bow).toFixed(2)} ${((sy + ey) / 2 + ux * bow).toFixed(2)} ${ex.toFixed(2)} ${ey.toFixed(2)}`;

  // Secondary cross-circle edge: Raúl -> Graham (investment intro)
  const raul = pos.get("RM")!;
  const rdx = graham.x - raul.x;
  const rdy = graham.y - raul.y;
  const rlen = Math.hypot(rdx, rdy);
  const rux = rdx / rlen;
  const ruy = rdy / rlen;
  const rsx = raul.x + rux * gapPx;
  const rsy = raul.y + ruy * gapPx;
  const rex = graham.x - rux * (gapPx + 4);
  const rey = graham.y - ruy * (gapPx + 4);
  const raulToGraham = `M ${rsx.toFixed(2)} ${rsy.toFixed(2)} Q ${((rsx + rex) / 2 - ruy * 26).toFixed(2)} ${((rsy + rey) / 2 + rux * 26).toFixed(2)} ${rex.toFixed(2)} ${rey.toFixed(2)}`;

  const perimeterEdges = [
    { d: arc("LZ", "VS"), tone: "guest" as const },
    { d: arc("VS", "RM"), tone: "ink" as const },
    { d: arc("RM", "NV"), tone: "ink" as const },
    { d: arc("NV", "MA"), tone: "teal" as const },
    { d: arc("MA", "GH"), tone: "teal" as const },
  ];

  // Label anchors kept comfortably outside the perimeter
  const labelAnchor = (s: (typeof seats)[number]) => {
    if (s.deg === -90) return { x: s.x, y: s.y - nodeR - 36, anchor: "middle" as const };
    if (s.deg === 90) return { x: s.x, y: s.y + nodeR + 28, anchor: "middle" as const };
    const ca = Math.cos(s.a);
    const sa = Math.sin(s.a);
    return {
      x: s.x + Math.sign(ca) * (nodeR + 18),
      y: s.y - 6 + sa * 8,
      anchor: ca > 0 ? ("start" as const) : ("end" as const),
    };
  };

  const nodeStyle: Record<(typeof seats)[number]["kind"], { bg: string; fg: string }> = {
    guest: { bg: "#ffffff", fg: "#087f77" },
    mario: { bg: "#0f0f10", fg: "#ffffff" },
    member: { bg: "#f4f4f5", fg: "#0f0f10" },
  };

  return (
    <svg viewBox="0 0 820 700" className={cx("h-auto w-full select-none overflow-visible", className)} role="img" aria-label={labels.circleTitle}>
      <defs>
        <marker id="pitch-arrow-teal" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
          <path d="M 1 1 L 9 5 L 1 9 Z" fill="var(--color-nova-deep)" />
        </marker>
        <marker id="pitch-arrow-ink" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
          <path d="M 1 1 L 9 5 L 1 9 Z" fill="var(--color-ink)" />
        </marker>
        <marker id="pitch-arrow-faint" viewBox="0 0 10 10" refX="7.5" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
          <path d="M 1 1 L 9 5 L 1 9 Z" fill="var(--color-faint)" />
        </marker>
      </defs>

      {/* Top-left inset: the broken bilateral pair that Orbit replaces */}
      <g transform="translate(8 14)">
        <text x="0" y="18" fontSize="16" fontWeight="600" fill="var(--color-dim)">
          {labels.pairTitle}
        </text>
        <path d="M 48 64 Q 108 32 164 62" fill="none" stroke="var(--color-ink)" strokeWidth="1.8" markerEnd="url(#pitch-arrow-ink)" />
        <path d="M 168 92 Q 108 124 52 94" fill="none" stroke="var(--color-faint)" strokeWidth="1.6" strokeDasharray="3 6" />
        <circle cx="108" cy="108" r="10" fill="white" stroke="var(--color-line-strong)" />
        <path d="M 104 104 L 112 112 M 112 104 L 104 112" stroke="var(--color-dim)" strokeWidth="1.7" strokeLinecap="round" />
        <circle cx="28" cy="78" r="22" fill="var(--color-ink)" />
        <text x="28" y="78" textAnchor="middle" dominantBaseline="central" fontSize="14" fontWeight="600" fill="white">
          {labels.pairYou}
        </text>
        <circle cx="188" cy="78" r="22" fill="var(--color-fog)" stroke="var(--color-line-strong)" />
        <text x="188" y="78" textAnchor="middle" dominantBaseline="central" fontSize="14" fontWeight="600" fill="var(--color-ink)">
          {labels.pairThem}
        </text>
        {/* Subtle transition stroke into the orbit ring */}
        <path d="M 224 78 Q 284 78 324 116" fill="none" stroke="var(--color-faint)" strokeWidth="1.4" strokeDasharray="3 6" markerEnd="url(#pitch-arrow-faint)" />
      </g>

      {/* Subtle guide orbit ring */}
      <circle cx={cx0} cy={cy0} r={R} fill="none" stroke="var(--color-line)" strokeWidth="1.25" />

      {/* Inner chord: Raúl -> Graham */}
      <path d={raulToGraham} fill="none" stroke="var(--color-ink)" strokeOpacity="0.22" strokeWidth="1.6" strokeLinecap="round" markerEnd="url(#pitch-arrow-ink)" />

      {/* Perimeter edges */}
      {perimeterEdges.map((edge, i) => (
        <g key={i}>
          <path
            d={edge.d}
            fill="none"
            stroke={edge.tone === "ink" ? "var(--color-ink)" : "var(--color-nova-deep)"}
            strokeOpacity={edge.tone === "ink" ? 0.72 : 1}
            strokeWidth={edge.tone === "ink" ? 2 : 2.6}
            strokeDasharray={edge.tone === "guest" ? "4 7" : undefined}
            strokeLinecap="round"
            markerEnd={edge.tone === "ink" ? "url(#pitch-arrow-ink)" : "url(#pitch-arrow-teal)"}
          />
          {edge.tone === "teal" && <Traveller d={edge.d} color="var(--color-nova)" dur={3.0} begin={i * 0.45} animate={animate} />}
        </g>
      ))}

      {/* Bowed return arc: Graham -> Mario */}
      <path d={grahamToMario} fill="none" stroke="var(--color-nova-deep)" strokeWidth="2.4" strokeLinecap="round" markerEnd="url(#pitch-arrow-teal)" />
      <Traveller d={grahamToMario} color="var(--color-nova)" dur={3.0} begin={1.1} animate={animate} />

      {/* Exchange micro-captions separated cleanly on either side of Mario <-> Graham */}
      <text x="242" y="378" textAnchor="end" fontSize="16" fontWeight="600" fill="var(--color-nova-deep)">
        {labels.marioGive}
      </text>
      <text x="344" y="378" textAnchor="start" fontSize="16" fontWeight="600" fill="var(--color-nova-deep)">
        {labels.marioGetSales}
      </text>
      <text x="334" y="576" textAnchor="end" fontSize="16" fontWeight="600" fill="var(--color-nova-deep)">
        {labels.marioGetSeed}
      </text>
      <text x="614" y="182" textAnchor="start" fontSize="16" fontWeight="500" fill="var(--color-nova-deep)">
        {labels.guestAction}
      </text>

      {/* Seat nodes and outer labels */}
      {seats.map((s) => {
        const l = labelAnchor(s);
        const st = nodeStyle[s.kind];
        return (
          <g key={s.id}>
            {s.kind === "mario" && <circle cx={s.x} cy={s.y} r={nodeR + 8} fill="none" stroke="var(--color-nova)" strokeWidth="2.5" />}
            <circle cx={s.x} cy={s.y} r={nodeR + 5} fill="white" />
            <circle
              cx={s.x}
              cy={s.y}
              r={nodeR}
              fill={st.bg}
              stroke={s.kind === "guest" ? "var(--color-nova-deep)" : s.kind === "member" ? "var(--color-line-strong)" : "none"}
              strokeWidth={s.kind === "guest" ? 2 : 1.25}
              strokeDasharray={s.kind === "guest" ? "4 5" : undefined}
            />
            <text x={s.x} y={s.y} textAnchor="middle" dominantBaseline="central" fontSize="18" fontWeight="600" fill={st.fg}>
              {s.id === "MA" ? "M" : s.id}
            </text>
            <text x={l.x} y={l.y} textAnchor={l.anchor} fontSize="18" fontWeight="600" fill={s.kind === "guest" ? "var(--color-nova-deep)" : "var(--color-ink)"}>
              {s.name}
            </text>
            <text x={l.x} y={l.y + 22} textAnchor={l.anchor} fontSize="16" fill="var(--color-dim)">
              {s.sub}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Slide 4 visual: concentric widening market rings anchored on Nova,
 * with the Nova Recruiter open-seat acquisition arc curving into the core.
 */
export function MarketOrbitsDiagram({
  labels,
  animate = true,
  className,
}: {
  labels: {
    inner: string;
    innerSub: string;
    middle: string;
    outer: string;
    loopTitle: string;
    loopSub: string;
  };
  animate?: boolean;
  className?: string;
}) {
  const cx0 = 360;
  const cy0 = 360;
  const flywheelPath = "M 672 152 Q 550 182 426 278";

  return (
    <svg viewBox="0 0 740 700" className={cx("h-auto w-full select-none overflow-visible", className)} role="img" aria-label={labels.outer}>
      <defs>
        <marker id="orbit-flywheel-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
          <path d="M 1 1 L 9 5 L 1 9 Z" fill="var(--color-nova-deep)" />
        </marker>
      </defs>

      {/* Outer ring: Enterprise internal circles */}
      <circle cx={cx0} cy={cy0} r={285} fill="none" stroke="var(--color-line-strong)" strokeWidth="1.5" strokeDasharray="6 8" />
      <text x={cx0} y={cy0 + 252} textAnchor="middle" fontSize="18" fontWeight="500" fill="var(--color-dim)">
        {labels.outer}
      </text>

      {/* Middle ring: Alumni networks */}
      <circle cx={cx0} cy={cy0} r={200} fill="var(--color-mist)" fillOpacity="0.65" stroke="var(--color-line-strong)" strokeWidth="1.5" />
      <text x={cx0} y={cy0 + 165} textAnchor="middle" fontSize="19" fontWeight="600" fill="var(--color-ink)">
        {labels.middle}
      </text>

      {/* Inner core: Nova */}
      <circle cx={cx0} cy={cy0} r={116} fill="var(--color-nova-wash)" stroke="var(--color-nova-deep)" strokeWidth="2.2" />
      <text x={cx0} y={cy0 - 6} textAnchor="middle" fontSize="28" fontWeight="600" fill="var(--color-ink)">
        {labels.inner}
      </text>
      <text x={cx0} y={cy0 + 24} textAnchor="middle" fontSize="17" fontWeight="500" fill="var(--color-nova-deep)">
        {labels.innerSub}
      </text>

      {/* Nova Recruiter growth loop sweeping into the Nova core */}
      <path d={flywheelPath} fill="none" stroke="var(--color-nova-deep)" strokeWidth="2.4" strokeDasharray="5 7" strokeLinecap="round" markerEnd="url(#orbit-flywheel-arrow)" />
      <Traveller d={flywheelPath} color="var(--color-nova)" dur={3.0} animate={animate} />
      <circle cx={672} cy={152} r={7} fill="var(--color-nova)" />

      <text x={684} y={96} textAnchor="end" fontSize="19" fontWeight="600" fill="var(--color-nova-deep)">
        {labels.loopTitle}
      </text>
      <text x={684} y={122} textAnchor="end" fontSize="17" fill="var(--color-dim)">
        {labels.loopSub}
      </text>
    </svg>
  );
}
