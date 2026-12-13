"use client";

// The circle as the member sees it: who they help, who helps them. The overlay
// draws that over the 3D table; the panel lists the same links beside it.
import { ArrowRight, UserRoundPlus } from "lucide-react";
import type { CSSProperties } from "react";
import type copy from "../../../data/copy.json";
import type { Guest, Link, Member } from "@/lib/types";
import type { Pin, View } from "../house3d/Scene";
import { cx, plain } from "../style";
import { Avatar, Button, Segmented } from "../ui";

export type AppCopy = typeof copy.app;
/** One link of the circle, read from the member's side. */
export type Tie = { i: number; link: Link; role: "give" | "get" | "other"; from: Member; to: Member; kind: string };
/** The Circle section's views: the 3D table with the member's own arrows or everyone's, or the flat diagram. */
export type Filter = "mine" | "all" | "diagram";

export const GIVE = "#087f77"; // what the member gives: Nova's teal
export const GET = "#3b46b8"; // what the member gets
const REST = "#7d8796";
const GUEST = "#b26a00";
const colorOf = (role: Tie["role"]) => (role === "give" ? GIVE : role === "get" ? GET : REST);
export const first = (name: string) => name.split(" ")[0];

export function ties(links: Link[], members: Member[], meId: string, kinds: Record<string, string>): Tie[] {
  const by = new Map(members.map((m) => [m.id, m]));
  return links.flatMap((link, i) => {
    const from = by.get(link.from),
      to = by.get(link.to);
    if (!from || !to) return [];
    const offer = from.offers.find((o) => o.id === link.offerId)?.kind;
    return [{ i, link, from, to, role: link.from === meId ? "give" : link.to === meId ? "get" : "other", kind: (offer && kinds[offer]) || "" } as Tie];
  });
}

const anchor = (a: Pin): CSSProperties => ({ position: "absolute", left: a.x, top: a.y, transform: "translate(-50%, -50%)" });
const pill = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap shadow-float";

// A curved arrow between two heads, pulled in at both ends so it does not touch them.
function arc(a: Pin, b: Pin, bend: number) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    len = Math.max(1, Math.hypot(dx, dy));
  const x = (a.x + b.x) / 2 - (bend * dy) / len,
    y = (a.y + b.y) / 2 + (bend * dx) / len;
  const inset = (p: Pin) => {
    const f = Math.min(0.38, 24 / Math.hypot(x - p.x, y - p.y));
    return { x: p.x + (x - p.x) * f, y: p.y + (y - p.y) * f };
  };
  const s = inset(a),
    e = inset(b);
  return { path: `M${s.x},${s.y} Q${x},${y} ${e.x},${e.y}`, mid: { x: (s.x + 2 * x + e.x) / 4, y: (s.y + 2 * y + e.y) / 4 } };
}

type OverlayProps = {
  view: View;
  ties: Tie[];
  members: Member[];
  meId: string;
  filter: Filter;
  onFilter: (f: Filter) => void;
  active: number | null;
  onActive: (i: number | null) => void;
  /** The open seat: who still needs something, and the guest once invited. */
  seat: { memberId: string; guest: Guest | null; invited: boolean } | null;
  onGuest: () => void;
  t: AppCopy["circle"];
};

/** Names, arrows and the open seat, drawn over the table. */
export function TableOverlay({ view, ties, members, meId, filter, onFilter, active, onActive, seat, onGuest, t }: OverlayProps) {
  // Names sit above each head and arrows meet below it, so a name never covers an arrowhead.
  const q = Object.fromEntries(Object.entries(view.points).map(([id, p]) => [id, { x: p.x, y: p.y + 16 }]));
  const shown = ties.filter((x) => (filter === "all" || x.role !== "other") && q[x.link.from] && q[x.link.to]);
  const routes = shown.map((x) => {
    const a = q[x.link.from],
      b = q[x.link.to];
    return { ...x, ...arc(a, b, Math.min(view.height / 7, Math.hypot(b.x - a.x, b.y - a.y) * 0.45)), color: colorOf(x.role) };
  });
  const need = seat && q[seat.memberId];
  // The open seat is labelled where the guest will stand (without a place in the room, at the left edge).
  // Once invited, the name goes with the guest as they walk in, and the tie waits until they stand at their place.
  const place = view.points.seat,
    walker = view.points.guest;
  const coming = Boolean(seat?.invited && place && (!walker || walker.x > view.width - 24));
  const spot = seat?.invited && walker ? walker : place;
  const settled = !seat?.invited || !place || (walker ? Math.hypot(walker.x - place.x, walker.y - place.y) < 3 : false);
  const edge = spot ? { x: spot.x, y: spot.y - 6 } : { x: 54, y: view.height * 0.56 };
  // The guest stands behind the member they are for: there the tie runs round the outside of them, from the name to the tag.
  const beside = need && spot && Math.abs(need.x - spot.x) < 70 ? (need.x > view.width / 2 ? 1 : -1) : 0;
  const tie = !need || !settled ? null : beside && spot ? { a: { x: need.x + beside * 30, y: need.y - 40 }, b: { x: spot.x + beside * 44, y: spot.y - 26 }, bend: beside * 64 } : { a: need, b: edge, bend: 46 };
  return (
    <div className="pointer-events-none absolute inset-0 animate-fade">
      <svg className="absolute inset-0 size-full">
        <defs>
          {[GIVE, GET, REST, GUEST].map((c) => (
            <marker key={c} id={`tip${c.slice(1)}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path fill={c} d="M0 0L10 5 0 10 2 5Z" />
            </marker>
          ))}
        </defs>
        {routes.map(({ i, path, color, role }) => (
          <g
            key={i}
            className="transition-opacity duration-200"
            opacity={active === null ? (role === "other" ? 0.8 : 1) : active === i ? 1 : 0.12}
            style={{ pointerEvents: "visiblePainted" }}
            onMouseEnter={() => onActive(i)}
            onMouseLeave={() => onActive(null)}
          >
            <path d={path} fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth={role === "other" ? 4 : 6} />
            <path d={path} fill="none" stroke={color} strokeWidth={role === "other" ? 2 : 3} strokeLinecap="round" markerEnd={`url(#tip${color.slice(1)})`} />
            <path d={path} fill="none" stroke="transparent" strokeWidth="16" />
          </g>
        ))}
        {seat && tie && (
          <path
            key={String(seat.invited)}
            className="animate-fade"
            d={seat.invited ? arc(tie.b, tie.a, -tie.bend).path : arc(tie.a, tie.b, tie.bend).path}
            fill="none"
            stroke={GUEST}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="5 7"
            markerEnd={`url(#tip${GUEST.slice(1)})`}
          />
        )}
      </svg>
      {/* what travels along each of the member's own arrows */}
      {routes.map(({ i, mid, color, role, kind }) =>
        role !== "other" && kind ? (
          <span
            key={i}
            style={{ ...anchor(mid), background: color }}
            className={cx(pill, "text-white transition-opacity duration-200", active !== null && active !== i && "opacity-15")}
          >
            {kind}
          </span>
        ) : null,
      )}
      {members.map((m) =>
        q[m.id] ? (
          <span key={m.id} style={anchor({ x: q[m.id].x, y: q[m.id].y - 44 })} className={cx(pill, m.id === meId ? "bg-ink text-white" : "bg-white text-ink")}>
            {m.id === meId ? t.you : first(m.name)}
          </span>
        ) : null,
      )}
      {seat && !coming && (
        <button
          onClick={onGuest}
          // (kept inside the picture: the open seat is by its right edge)
          style={spot ? { left: Math.min(spot.x, view.width - 62), top: spot.y - 28, transform: "translate(-50%, -50%)" } : { left: 14, top: edge.y, transform: "translateY(-50%)" }}
          className={cx(
            pill,
            "pointer-events-auto absolute transition-transform hover:scale-105",
            seat.invited ? "bg-amber text-white" : "border border-dashed border-amber bg-amber-wash text-amber shadow-none",
          )}
        >
          <UserRoundPlus size={14} />
          {seat.invited && seat.guest ? seat.guest.profile.name : t.open_seat}
        </button>
      )}
      <ViewSwitch value={filter} onChange={onFilter} t={t} />
      <div className="absolute bottom-4 left-4 flex items-center gap-4 rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-medium shadow-float">
        <span className="flex items-center gap-1.5">
          <i className="size-2 rounded-full" style={{ background: GIVE }} />
          {t.you_give}
        </span>
        <span className="flex items-center gap-1.5">
          <i className="size-2 rounded-full" style={{ background: GET }} />
          {t.you_get}
        </span>
      </div>
    </div>
  );
}

/** Picks the Circle section's view; it sits in the same corner over the 3D and over the diagram. */
export function ViewSwitch({ value, onChange, t }: { value: Filter; onChange: (f: Filter) => void; t: AppCopy["circle"] }) {
  return (
    <div className="pointer-events-auto absolute left-4 top-4 z-10">
      <Segmented<Filter>
        size="sm"
        value={value}
        onChange={onChange}
        options={[
          { value: "mine", label: t.mine },
          { value: "all", label: t.everyone },
          { value: "diagram", label: t.diagram },
        ]}
      />
    </div>
  );
}

/** During the arrival's look from above: how big the house is. */
export function AerialOverlay({ numbers, t }: { numbers: { members: number; circles: number }; t: AppCopy["arrival"] }) {
  return (
    <div className="pointer-events-none absolute inset-0 animate-fade">
      <p className="absolute bottom-10 left-1/2 -translate-x-1/2 rounded-full bg-white/95 px-5 py-2.5 text-[15px] shadow-float">
        <b>{numbers.members}</b> {t.members} · <b>{numbers.circles}</b> {t.circles}
      </p>
    </div>
  );
}

type PanelProps = {
  t: AppCopy["circle"];
  ties: Tie[];
  active: number | null;
  onActive: (i: number | null) => void;
  onMember: (id: string) => void;
  seat: { member: Member; text: string; guest: Guest | null; invited: boolean } | null;
  onGuest: () => void;
};

function Row({ tie, other, color, open, onActive, onMember }: { tie: Tie; other: Member; color: string; open: boolean; onActive: (i: number | null) => void; onMember: (id: string) => void }) {
  return (
    <li>
      <button
        onClick={() => onMember(other.id)}
        onMouseEnter={() => onActive(tie.i)}
        onMouseLeave={() => onActive(null)}
        onFocus={() => onActive(tie.i)}
        onBlur={() => onActive(null)}
        className={cx("group w-full rounded-2xl p-2.5 text-left transition-colors", open ? "bg-fog" : "hover:bg-fog")}
      >
        <span className="flex items-center gap-3">
          <Avatar id={other.id} name={other.name} size={38} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15px] font-medium">{other.name}</span>
            <span className="block truncate text-[13px]" style={{ color }}>
              {tie.kind}
            </span>
          </span>
          <ArrowRight size={16} className="shrink-0 text-faint opacity-0 transition-opacity group-hover:opacity-100" />
        </span>
        {open && <span className="mt-2.5 block text-[13px] leading-relaxed text-dim">{plain(tie.link.reason)}</span>}
      </button>
    </li>
  );
}

/** The same links as a list: one block for what the member gives, one for what they get, then the open seat. */
export function CirclePanel({ t, ties, active, onActive, onMember, seat, onGuest }: PanelProps) {
  const block = (role: "give" | "get", title: string, color: string) => {
    const rows = ties.filter((x) => x.role === role);
    return (
      <section>
        <h2 className="mb-1.5 flex items-center gap-2 px-2.5 text-[13px] font-semibold" style={{ color }}>
          <i className="size-2 rounded-full" style={{ background: color }} />
          {title}
        </h2>
        {rows.length === 0 ? (
          <p className="px-2.5 py-2 text-sm text-faint">{t.none}</p>
        ) : (
          <ul>
            {rows.map((x) => (
              <Row key={x.i} tie={x} other={role === "give" ? x.to : x.from} color={color} open={active === x.i} onActive={onActive} onMember={onMember} />
            ))}
          </ul>
        )}
      </section>
    );
  };
  return (
    <div className="flex h-full flex-col gap-5">
      {block("give", t.you_give, GIVE)}
      {block("get", t.you_get, GET)}
      {seat && (
        <section className="mt-auto rounded-2xl bg-amber-wash p-4">
          <h2 className="text-[13px] font-semibold text-amber">{t.open_seat}</h2>
          {seat.invited && seat.guest ? (
            <button onClick={onGuest} className="mt-3 flex w-full items-center gap-3 text-left">
              <Avatar id={seat.guest.profile.profileId} name={seat.guest.profile.name} size={38} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium">{seat.guest.profile.name}</span>
                <span className="block truncate text-[13px] text-amber">{t.guest_invited}</span>
              </span>
            </button>
          ) : (
            <>
              <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-ink">
                <b className="font-medium">{t.needs.replace("{{name}}", first(seat.member.name))}</b> {plain(seat.text)}
              </p>
              <Button size="sm" className="mt-3" onClick={onGuest}>
                <UserRoundPlus size={15} />
                {t.find_guest}
              </Button>
            </>
          )}
        </section>
      )}
    </div>
  );
}
