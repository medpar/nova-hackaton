"use client";

// The circle as the member sees it: who they help, who helps them. The overlay
// draws that over the 3D table; the panel lists the same links beside it.
import { ArrowDownLeft, ArrowRight, ArrowUpRight, UserRoundPlus } from "lucide-react";
import { useState } from "react";
import type copy from "../../../data/copy.json";
import type { Guest, Link, Member } from "@/lib/types";
import type { View } from "../house3d/Scene";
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

const pill = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap shadow-float";

type OverlayProps = {
  view: View;
  ties: Tie[];
  members: Member[];
  meId: string;
  filter: Filter;
  onFilter: (f: Filter) => void;
  active: number | null;
  onActive: (i: number | null) => void;
  onMember: (id: string) => void;
  /** The open seat: who still needs something, and the guest once invited. */
  seat: { memberId: string; guest: Guest | null; invited: boolean } | null;
  onGuest: () => void;
  t: AppCopy["circle"];
};

/**
 * Names, exchanges and the open seat, drawn over the table. Nothing crosses the table: what the member
 * gives and gets hangs over each person's name, and pointing at one lights the two people it joins and
 * says why Claude paired them.
 */
export function TableOverlay({ view, ties, members, meId, filter, onFilter, active, onActive, onMember, seat, onGuest, t }: OverlayProps) {
  const at = view.points;
  const shown = ties.filter((x) => filter === "all" || x.role !== "other");
  const lit = active === null ? null : (shown.find((x) => x.i === active) ?? null);
  // The last exchange pointed at stays drawn while its light and its card fade out.
  const [held, setHeld] = useState(lit);
  if (lit && lit.i !== held?.i) setHeld(lit);
  const dim = (id: string) => lit !== null && lit.link.from !== id && lit.link.to !== id;
  const who = (m: Member) => (m.id === meId ? t.you : first(m.name));
  const needy = seat && members.find((m) => m.id === seat.memberId);
  // The open seat is labelled where the guest will stand; once invited, the name goes with the guest as they walk in.
  const place = at.seat,
    walker = at.guest;
  const coming = Boolean(seat?.invited && place && (!walker || walker.x > view.width - 24));
  const spot = seat?.invited && walker ? walker : place;
  // Everyone in the picture, with what they and the member exchange (the member's own first);
  // with the whole circle on, also who else they help.
  const people = members.flatMap((m) => {
    const p = at[m.id],
      me = m.id === meId;
    if (!p) return [];
    const own = me ? [] : shown.filter((x) => (x.role === "other" ? x.link.from === m.id : x.link.from === m.id || x.link.to === m.id)).sort((a, b) => Number(a.role === "other") - Number(b.role === "other"));
    return [{ m, p, me, own }];
  });
  // A seated person, measured from the pin over their head.
  const body = { rx: view.height * 0.1, ry: view.height * 0.15, dy: view.height * 0.085 };
  return (
    <div className="pointer-events-none absolute inset-0 animate-fade">
      {/* the light: everything dims but the two people of the exchange pointed at */}
      <svg className="absolute inset-0 size-full transition-opacity duration-300" style={{ opacity: lit ? 1 : 0 }}>
        <defs>
          <radialGradient id="orbit-spot">
            <stop offset="0.5" stopColor="#000" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </radialGradient>
          <mask id="orbit-veil">
            <rect width="100%" height="100%" fill="#fff" />
            {held && [held.link.from, held.link.to].map((id) => (at[id] ? <ellipse key={id} cx={at[id].x} cy={at[id].y + body.dy} rx={body.rx} ry={body.ry} fill="url(#orbit-spot)" /> : null))}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="#0f0f10" fillOpacity=".55" mask="url(#orbit-veil)" />
      </svg>
      {/* each person is theirs to point at: the figure itself, not only the name over it */}
      {people.map(({ m, p, own }) =>
        own.length > 0 ? (
          <button
            key={m.id}
            aria-label={m.name}
            tabIndex={-1}
            onClick={() => onMember(m.id)}
            onMouseEnter={() => onActive(own[0].i)}
            onMouseLeave={() => onActive(null)}
            style={{ left: p.x, top: p.y + body.dy, width: body.rx * 1.5, height: body.ry * 1.7, transform: "translate(-50%, -50%)" }}
            className="pointer-events-auto absolute cursor-pointer rounded-[50%]"
          />
        ) : null,
      )}
      {people.map(({ m, p, me, own }) => {
        return (
          <div
            key={m.id}
            style={{ left: p.x, top: p.y - 14, transform: "translate(-50%, -100%)" }}
            className={cx("absolute flex flex-col items-center gap-1 transition-opacity duration-200", dim(m.id) && "opacity-30", own.length > 0 && "pointer-events-auto")}
            onMouseLeave={() => onActive(null)}
          >
            {me ? (
              <span className={cx(pill, "bg-ink text-white")}>{t.you}</span>
            ) : (
              <button
                onClick={() => onMember(m.id)}
                onMouseEnter={() => own[0] && onActive(own[0].i)}
                onFocus={() => own[0] && onActive(own[0].i)}
                onBlur={() => onActive(null)}
                className={cx(pill, "pointer-events-auto bg-white text-ink")}
              >
                {first(m.name)}
              </button>
            )}
            {own.map((x) => (
              <button
                key={x.i}
                onClick={() => onMember(m.id)}
                onMouseEnter={() => onActive(x.i)}
                onFocus={() => onActive(x.i)}
                onBlur={() => onActive(null)}
                style={{ background: colorOf(x.role) }}
                className={cx(pill, "text-white transition-[transform,opacity] duration-200", lit && (lit.i === x.i ? "scale-105" : "opacity-45"))}
              >
                {x.role === "get" ? <ArrowDownLeft size={13} strokeWidth={2.4} /> : x.role === "give" ? <ArrowUpRight size={13} strokeWidth={2.4} /> : <ArrowRight size={13} strokeWidth={2.4} />}
                <b className="font-semibold">{x.role === "give" ? t.chip_give : x.role === "get" ? t.chip_get : first(x.to.name)}</b>
                {x.role !== "other" && <span className="opacity-90">{x.kind}</span>}
              </button>
            ))}
          </div>
        );
      })}
      {seat && !coming && (
        <button
          onClick={onGuest}
          // (kept inside the picture: the open seat is by its right edge)
          style={spot ? { left: Math.min(spot.x, view.width - 96), top: spot.y - 28, transform: "translate(-50%, -50%)" } : { left: 14, top: view.height * 0.56, transform: "translateY(-50%)" }}
          className={cx(
            pill,
            "pointer-events-auto absolute transition-[transform,opacity] duration-200 hover:scale-105",
            seat.invited ? "bg-amber text-white" : "border border-dashed border-amber bg-amber-wash text-amber shadow-none",
            lit && "opacity-30",
          )}
        >
          <UserRoundPlus size={14} />
          {seat.invited && seat.guest ? seat.guest.profile.name : t.open_seat}
          {needy && <span className="font-normal opacity-80">· {t.seat_for.replace("{{name}}", first(needy.name))}</span>}
        </button>
      )}
      {/* who helps whom with what, and why: it never takes the pointer, so it cannot flicker */}
      <div className="absolute inset-x-4 bottom-4 flex justify-center">
        <div className={cx("max-w-[520px] rounded-3xl bg-white px-4 py-3.5 shadow-float transition-[opacity,transform] duration-200 ease-out", lit ? "opacity-100" : "translate-y-2 opacity-0")}>
          {held && (
            <>
              <p className="flex flex-wrap items-center gap-2 text-[15px] font-medium">
                <Avatar id={held.from.id} name={held.from.name} size={26} />
                {who(held.from)}
                <ArrowRight size={16} style={{ color: colorOf(held.role) }} />
                <Avatar id={held.to.id} name={held.to.name} size={26} />
                {who(held.to)}
                {held.kind && (
                  <span style={{ background: colorOf(held.role) }} className="ml-1 rounded-full px-2.5 py-0.5 text-xs text-white">
                    {held.kind}
                  </span>
                )}
              </p>
              <p className="mt-2 text-[13px] leading-relaxed text-dim">
                <b className="font-medium text-ink">{t.reason_label}</b> {plain(held.link.reason)}
              </p>
            </>
          )}
        </div>
      </div>
      <ViewSwitch value={filter} onChange={onFilter} t={t} />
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
  /** The reason opens under the row: only where the 3D table is not there to show it. */
  reasons: boolean;
  seat: { member: Member; text: string; guest: Guest | null; invited: boolean } | null;
  onGuest: () => void;
};

function Row({ tie, other, color, open, reason, onActive, onMember }: { tie: Tie; other: Member; color: string; open: boolean; reason: boolean; onActive: (i: number | null) => void; onMember: (id: string) => void }) {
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
        {open && reason && <span className="mt-2.5 block text-[13px] leading-relaxed text-dim">{plain(tie.link.reason)}</span>}
      </button>
    </li>
  );
}

/** The same links as a list: one block for what the member gives, one for what they get, then the open seat. */
export function CirclePanel({ t, ties, active, onActive, onMember, reasons, seat, onGuest }: PanelProps) {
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
              <Row key={x.i} tie={x} other={role === "give" ? x.to : x.from} color={color} open={active === x.i} reason={reasons} onActive={onActive} onMember={onMember} />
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
