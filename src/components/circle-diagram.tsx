"use client";

// A circle drawn as an orbit. Members sit on a ring in the order they give, so
// most arrows ride along the ring and the names stay clear outside it. Arrows
// that skip a seat cross the middle. Hover or focus an arrow to read why it fits.
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import type { Link, Member } from "@/lib/types";
import { cx, initials, tint } from "./ui";

export type DiagramGuest = { name: string; toMemberId: string };

type Props = {
  members: Pick<Member, "id" | "name" | "role">[];
  links: Link[];
  /** Member who just joined: drawn last, with their links animating in. */
  highlightId?: string;
  /** An outside guest for the open seat, next to the member they would give to. */
  guest?: DiagramGuest | null;
  /** With no guest yet: draws the empty seat next to this member. */
  openFor?: string | null;
  openLabel?: string;
  guestLabel?: string;
  selected?: number | null;
  onSelect?: (index: number | null) => void;
  size?: number;
  compact?: boolean;
  animate?: boolean;
  className?: string;
};

const TAU = Math.PI * 2;
const SEAT = "__seat__";

/** Seats the members so that as many links as possible go to the next seat clockwise. */
export function seatOrder(ids: string[], links: Link[]): string[] {
  if (ids.length < 3 || ids.length > 7) return ids;
  const gives = new Set(links.map((l) => `${l.from}>${l.to}`));
  let best = ids;
  let bestScore = -1;
  const rest = ids.slice(1);
  const walk = (done: string[], left: string[]) => {
    if (left.length === 0) {
      const order = [ids[0], ...done];
      let score = 0;
      for (let i = 0; i < order.length; i++) {
        const a = order[i];
        const b = order[(i + 1) % order.length];
        if (gives.has(`${a}>${b}`)) score += 2;
        else if (gives.has(`${b}>${a}`)) score += 1;
      }
      if (score > bestScore) {
        bestScore = score;
        best = order;
      }
      return;
    }
    for (let i = 0; i < left.length; i++) walk([...done, left[i]], [...left.slice(0, i), ...left.slice(i + 1)]);
  };
  walk([], rest);
  return best;
}

export function CircleDiagram({
  members,
  links,
  highlightId,
  guest,
  openFor,
  openLabel = "Open seat",
  guestLabel = "Guest for the open seat",
  selected: selectedProp,
  onSelect,
  size = 520,
  compact = false,
  animate = true,
  className,
}: Props) {
  const [own, setOwn] = useState<number | null>(null);
  const selected = selectedProp !== undefined ? selectedProp : own;
  const select = (i: number | null) => (onSelect ? onSelect(i) : setOwn(i));

  const W = compact ? size : Math.round(size * 1.46);
  const H = compact ? size : Math.round(size * 1.04);
  const cx0 = W / 2;
  const cy0 = H / 2;
  const nodeR = compact ? size * 0.078 : size * 0.058;
  const ringR = compact ? size * 0.34 : size * 0.3;
  const seatFor = guest?.toMemberId ?? openFor ?? null;

  const { seats, pos } = useMemo(() => {
    const ids = members.map((m) => m.id);
    let order = seatOrder(ids, links);
    // The open seat sits just before the member it gives to.
    if (seatFor && order.includes(seatFor)) {
      const at = order.indexOf(seatFor);
      order = [...order.slice(at), ...order.slice(0, at), SEAT];
    }
    const map = new Map<string, { x: number; y: number; a: number; i: number }>();
    order.forEach((id, i) => {
      const a = -Math.PI / 2 + (i / order.length) * TAU;
      map.set(id, { x: cx0 + ringR * Math.cos(a), y: cy0 + ringR * Math.sin(a), a, i });
    });
    return { seats: order, pos: map };
  }, [members, links, seatFor, cx0, cy0, ringR]);

  // One arrow per ordered pair.
  const arrows = useMemo(() => {
    const seen = new Set<string>();
    return links
      .map((l, index) => ({ l, index }))
      .filter(({ l }) => {
        const k = `${l.from}>${l.to}`;
        if (seen.has(k) || !pos.has(l.from) || !pos.has(l.to)) return false;
        seen.add(k);
        return true;
      });
  }, [links, pos]);
  const pairs = useMemo(() => new Set(arrows.map(({ l }) => `${l.from}>${l.to}`)), [arrows]);

  const n = seats.length;
  const at = (a: number, r: number) => `${cx0 + r * Math.cos(a)} ${cy0 + r * Math.sin(a)}`;
  /** Along the ring, from one seat to its neighbour. */
  const arc = (a1: number, a2: number, clockwise: boolean, r: number) => {
    const gap = (nodeR + 9) / r;
    const s = clockwise ? a1 + gap : a1 - gap;
    const e = clockwise ? a2 - gap * 1.12 : a2 + gap * 1.12;
    return `M ${at(s, r)} A ${r} ${r} 0 0 ${clockwise ? 1 : 0} ${at(e, r)}`;
  };
  const path = (fromId: string, toId: string) => {
    const a = pos.get(fromId)!;
    const b = pos.get(toId)!;
    const step = (b.i - a.i + n) % n;
    const both = pairs.has(`${toId}>${fromId}`);
    if (step === 1 && n > 2) return arc(a.a, b.a, true, both ? ringR + nodeR * 0.34 : ringR);
    if (step === n - 1 && n > 2) return arc(a.a, b.a, false, both ? ringR - nodeR * 0.34 : ringR);
    if (n === 2) return arc(a.a, b.a, true, ringR);
    // Across the middle: nearly straight, bowed a little so a pair of opposite arrows separates.
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const gap = nodeR + 9;
    const sx = a.x + ux * gap;
    const sy = a.y + uy * gap;
    const ex = b.x - ux * (gap + 3);
    const ey = b.y - uy * (gap + 3);
    const bow = both ? len * 0.09 : len * 0.035;
    return `M ${sx} ${sy} Q ${(sx + ex) / 2 - uy * bow} ${(sy + ey) / 2 + ux * bow} ${ex} ${ey}`;
  };

  /** Names sit outside the ring, away from every arrow. */
  const label = (p: { x: number; y: number; a: number }) => {
    const ca = Math.cos(p.a);
    const sa = Math.sin(p.a);
    if (Math.abs(ca) < 0.35) return { x: p.x, y: sa < 0 ? p.y - nodeR - 30 : p.y + nodeR + 22, anchor: "middle" as const };
    return { x: p.x + Math.sign(ca) * (nodeR + 14), y: p.y - 4 + sa * 6, anchor: ca > 0 ? ("start" as const) : ("end" as const) };
  };

  const focus = selected != null ? [links[selected]?.from, links[selected]?.to] : [];
  const seat = pos.get(SEAT);
  const seatTarget = seatFor ? pos.get(seatFor) : undefined;
  const short = (s: string, max: number) => (s.length > max ? s.slice(0, max - 1).trimEnd() + "…" : s);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={cx("h-auto w-full select-none overflow-visible", className)} role="group" aria-label={members.map((m) => m.name).join(", ")}>
      <defs>
        <marker id="orbit-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth={compact ? 5 : 6} markerHeight={compact ? 5 : 6} orient="auto-start-reverse">
          <path d="M 1 1 L 9 5 L 1 9 Z" fill="context-stroke" />
        </marker>
      </defs>

      {/* the orbit the members sit on */}
      <circle cx={cx0} cy={cy0} r={ringR} fill="none" stroke="var(--color-line)" strokeWidth={1} />

      {seat && seatTarget && (
        <motion.g initial={animate ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ delay: animate ? 1.1 : 0, duration: 0.5 }}>
          <path d={arc(seat.a, seatTarget.a, true, ringR)} fill="none" stroke="var(--color-nova-deep)" strokeWidth={compact ? 1.2 : 1.6} strokeDasharray="2 6" strokeLinecap="round" markerEnd="url(#orbit-arrow)" />
          <circle cx={seat.x} cy={seat.y} r={nodeR} fill="white" stroke="var(--color-nova-deep)" strokeWidth={1.5} strokeDasharray="3 4" />
          {guest ? (
            <text x={seat.x} y={seat.y} textAnchor="middle" dominantBaseline="central" fontSize={nodeR * 0.66} fontWeight={600} fill="var(--color-nova-deep)">
              {initials(guest.name)}
            </text>
          ) : (
            <path d={`M ${seat.x - nodeR * 0.3} ${seat.y} H ${seat.x + nodeR * 0.3} M ${seat.x} ${seat.y - nodeR * 0.3} V ${seat.y + nodeR * 0.3}`} stroke="var(--color-nova-deep)" strokeWidth={1.6} strokeLinecap="round" />
          )}
          {!compact &&
            (() => {
              const l = label(seat);
              return (
                <>
                  <text x={l.x} y={l.y} textAnchor={l.anchor} fontSize={16} fontWeight={600} fill="var(--color-nova-deep)">
                    {guest ? guest.name : openLabel}
                  </text>
                  {guest && (
                    <text x={l.x} y={l.y + 19} textAnchor={l.anchor} fontSize={14} fill="var(--color-nova-deep)">
                      {guestLabel}
                    </text>
                  )}
                </>
              );
            })()}
        </motion.g>
      )}

      {arrows.map(({ l, index }, i) => {
        const isNew = Boolean(highlightId && (l.from === highlightId || l.to === highlightId));
        const active = selected === index;
        const quiet = selected != null && !active;
        const d = path(l.from, l.to);
        return (
          <g key={`${l.from}>${l.to}`}>
            <motion.path
              d={d}
              fill="none"
              stroke={active || isNew ? "var(--color-nova-deep)" : "var(--color-ink)"}
              strokeWidth={active ? 2.6 : compact ? 1.3 : 1.5}
              strokeLinecap="round"
              markerEnd="url(#orbit-arrow)"
              initial={animate ? { pathLength: 0, opacity: 0 } : false}
              animate={{ pathLength: 1, opacity: active ? 1 : quiet ? (isNew ? 0.5 : 0.22) : isNew ? 1 : 0.6 }}
              transition={{
                pathLength: { delay: (isNew ? 0.9 : 0.25) + i * 0.09, duration: 0.7, ease: [0.22, 1, 0.36, 1] },
                opacity: { duration: 0.2 },
              }}
            />
            {/* Wide invisible hit area */}
            <path
              d={d}
              fill="none"
              stroke="transparent"
              strokeWidth={24}
              tabIndex={0}
              role="button"
              aria-label={`${members.find((m) => m.id === l.from)?.name} → ${members.find((m) => m.id === l.to)?.name}`}
              className="cursor-pointer outline-none"
              onMouseEnter={() => select(index)}
              onMouseLeave={() => select(null)}
              onFocus={() => select(index)}
              onBlur={() => select(null)}
              onClick={() => select(index)}
            />
          </g>
        );
      })}

      {members.map((m, i) => {
        const p = pos.get(m.id);
        if (!p) return null;
        const t = tint(m.id);
        const isNew = m.id === highlightId;
        const quiet = selected != null && !focus.includes(m.id);
        const l = label(p);
        const side = l.anchor !== "middle";
        return (
          <motion.g
            key={m.id}
            initial={animate ? (isNew ? { opacity: 0, x: (p.x - cx0) * 0.9, y: (p.y - cy0) * 0.9, scale: 0.7 } : { opacity: 0, scale: 0.8 }) : false}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            transition={{ delay: isNew ? 0.35 : i * 0.06, duration: isNew ? 0.9 : 0.45, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: `${p.x}px ${p.y}px` }}
          >
            {isNew && <circle cx={p.x} cy={p.y} r={nodeR + 6} fill="none" stroke="var(--color-nova)" strokeWidth={2} />}
            <circle cx={p.x} cy={p.y} r={nodeR + 5} fill="white" />
            <circle cx={p.x} cy={p.y} r={nodeR} fill={t.bg} />
            <text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize={nodeR * 0.66} fontWeight={600} fill={t.fg}>
              {initials(m.name)}
            </text>
            {!compact && (
              <g className="transition-opacity duration-200" opacity={quiet ? 0.45 : 1}>
                <text x={l.x} y={l.y} textAnchor={l.anchor} fontSize={16} fontWeight={600} fill="var(--color-ink)">
                  {m.name}
                </text>
                <text x={l.x} y={l.y + 19} textAnchor={l.anchor} fontSize={14} fill="var(--color-dim)">
                  {short(m.role, side ? 25 : 34)}
                </text>
              </g>
            )}
          </motion.g>
        );
      })}
    </svg>
  );
}
