"use client";
import { useState, type CSSProperties, type ReactNode } from "react";
import { ArrowUpRight, CalendarDays, Clock, UserRoundPlus, X } from "lucide-react";
import { Avatar, Button, Dialog } from "../ui";
import { cx, plain } from "../style";
import { Orb } from "../orb";
import type { Circle } from "@/lib/types";
import type { Copy, Plan } from "./plan";
import type { Pin, View } from "./Scene";
type Text = Copy["house3d"];
type Props = { p: Plan; c: Text; view: View };
const anchor = (a: Pin): CSSProperties => ({
  position: "absolute",
  left: a.x,
  top: a.y,
  transform: "translate(-50%, -50%)",
});
const short = (name: string) => name.split(" ")[0];
const pill =
  "pointer-events-auto inline-flex items-center gap-1.5 rounded-full py-1 px-2.5 text-xs font-medium whitespace-nowrap shadow-float";
const panel = "absolute top-21 bottom-24 right-5 overflow-y-auto rounded-3xl bg-white/97 p-5 shadow-pop text-ink";
export function Markers({
  p,
  c,
  view,
  dense,
  onGuest,
  onRoom,
}: { dense: boolean; onGuest: () => void; onRoom: (r: Circle) => void } & Props) {
  const [hover, setHover] = useState<Circle>();
  const q = view.points;
  const pos = hover && q[hover.id];
  return (
    <div className="pointer-events-none absolute inset-0">
      {p.places.map(({ room, focus, featured }) => {
        const a = q[room.id];
        if (!a || (!focus && !dense)) return null;
        const open = room.status === "open",
          name = room.name + " · " + (open ? c.open : c.complete);
        return (
          <button
            key={room.id}
            aria-label={room.id + " · " + name}
            style={anchor(a)}
            className="pointer-events-auto grid size-11 cursor-pointer place-items-center rounded-full"
            onMouseEnter={() => setHover(room)}
            onFocus={() => setHover(room)}
            onMouseLeave={() => setHover(undefined)}
            onBlur={() => setHover(undefined)}
            onClick={() => onRoom(room)}
          >
            <span
              className={cx(
                "rounded-full border px-1.5 py-0.5 text-[10px] font-semibold shadow-sm transition-transform hover:scale-125",
                featured
                  ? "scale-125 border-white bg-nova-deep text-white ring-4 ring-nova/40"
                  : open
                    ? "border-dashed border-nova-deep bg-nova-wash text-nova-deep"
                    : "border-line-strong bg-white/90 text-ink",
              )}
            >
              {room.id}
            </span>
          </button>
        );
      })}
      {q.guest && p.guest && (
        <button
          style={anchor({ x: q.guest.x - 42, y: q.guest.y + 2 })}
          className={cx(pill, "bg-white text-nova-deep")}
          onClick={onGuest}
        >
          <UserRoundPlus size={14} />
          {p.guest.profile.name}
        </button>
      )}
      {q.presenter && (
        <span
          className="absolute -translate-x-1/2 rounded-full bg-ink px-2.5 py-1 text-xs text-white shadow-pop"
          style={{ left: q.presenter.x, top: q.presenter.y + 7 }}
        >
          {short(p.person.name)}
        </span>
      )}
      {hover && pos && (
        <div
          role="tooltip"
          className="absolute z-10 w-60 -translate-x-1/2 rounded-2xl bg-ink p-3.5 text-sm text-white shadow-pop"
          style={{
            left: Math.max(125, Math.min(view.width - 125, pos.x)),
            top: pos.y < 180 ? pos.y + 24 : pos.y - 24,
            transform: pos.y < 180 ? "none" : "translateY(-100%)",
          }}
        >
          <p className="mb-1 text-xs text-white/75">
            {c.room} {hover.room} · {hover.status === "open" ? c.open : c.complete}
          </p>
          {plain(hover.name)}
        </div>
      )}
    </div>
  );
}
function Arrow({
  path,
  color,
  dash = false,
  active = true,
  onHover,
  label,
  number,
  mid,
}: {
  path: string;
  color: string;
  dash?: boolean;
  active?: boolean;
  onHover?: (v: boolean) => void;
  label: string;
  number?: number;
  mid?: Pin;
}) {
  return (
    <g
      opacity={active ? 1 : 0.21}
      onMouseEnter={() => onHover?.(true)}
      onMouseLeave={() => onHover?.(false)}
      aria-label={label}
      style={{ pointerEvents: "visiblePainted" }}
    >
      <title>{label}</title>
      <path
        d={path}
        fill="none"
        stroke="#fff"
        strokeOpacity=".85"
        strokeWidth="5"
        strokeDasharray={dash ? "6 6" : undefined}
      />
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeDasharray={dash ? "5 7" : undefined}
        markerEnd={"url(#a" + color.slice(1) + ")"}
      />
      <path d={path} fill="none" stroke="transparent" strokeWidth="14" />
      {mid && (
        <g transform={"translate(" + mid.x + " " + mid.y + ")"}>
          <circle r="11" fill={color} stroke="white" strokeWidth="1.5" />
          <text textAnchor="middle" y="4" fill="white" fontSize="11" fontWeight="bold">
            {number}
          </text>
        </g>
      )}
    </g>
  );
}
const ocean = "#087f77",
  ink = "#233447",
  gold = "#ad5f16";
function Arrows({ children }: { children: ReactNode }) {
  return (
    <svg className="pointer-events-none absolute inset-0 size-full">
      <defs>
        {[ocean, ink, gold].map((col) => (
          <marker
            key={col}
            id={"a" + col.slice(1)}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path fill={col} d="M0 0L10 5 0 10 2 5Z" />
          </marker>
        ))}
      </defs>
      {children}
    </svg>
  );
}
// Project the Bezier onto the same plane as the head pins so labels stay sharp at any DPR.
function arc(a: Pin, b: Pin, bend: number) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    len = Math.max(1, Math.hypot(dx, dy));
  const x = (a.x + b.x) / 2 - (bend * dy) / len,
    y = (a.y + b.y) / 2 + (bend * dx) / len;
  function inset(p: Pin) {
    const f = Math.min(0.38, 24 / Math.hypot(x - p.x, y - p.y));
    return { x: p.x + (x - p.x) * f, y: p.y + (y - p.y) * f };
  }
  const s = inset(a),
    e = inset(b);
  return {
    path: "M" + s.x + "," + s.y + " Q" + x + "," + y + " " + e.x + "," + e.y,
    mid: { x: (s.x + 2 * x + e.x) / 4, y: (s.y + 2 * y + e.y) / 4 },
  };
}
export function Exchange({ p, c, view, onGuest }: Props & { onGuest: () => void }) {
  const [active, setActive] = useState<number | null>(null);
  const q = view.points,
    links = p.circle.links;
  const guest = p.guest,
    need = guest && q[guest.forMemberId];
  const routes = links.map((link, i) => {
    const giver = p.members.get(link.from)!,
      receiver = p.members.get(link.to)!;
    const type = giver.offers.find((o) => o.id === link.offerId)?.kind;
    const kind = type ? c.kinds[type] : link.offerId;
    const label = short(giver.name) + " → " + short(receiver.name) + " · " + kind;
    const color = [link.from, link.to].includes(p.person.id) ? ocean : ink;
    const from = q[link.from],
      to = q[link.to];
    const bend = Math.min(view.height / 7, Math.hypot(to.x - from.x, to.y - from.y) * 0.45);
    return { ...arc(from, to, bend), color, label, link, i };
  });
  return (
    <>
      <Arrows>
        {routes.map(({ path, color, mid, label, link, i }) => (
          <Arrow
            key={i}
            path={path}
            color={color}
            active={active === null || active === i}
            label={label + " · " + plain(link.reason)}
            number={i + 1}
            mid={mid}
            onHover={(v) => setActive(v ? i : null)}
          />
        ))}
        {guest && need && (
          <Arrow
            {...arc(need, { x: 46, y: view.height * 0.54 }, 58)}
            mid={undefined}
            dash
            color={gold}
            label={plain(guest.needText)}
          />
        )}
      </Arrows>
      {p.circle.memberIds.map((id) => (
        <span
          key={id}
          style={anchor({ x: q[id].x, y: q[id].y - 23 })}
          className={cx(pill, "pointer-events-none!", id === p.person.id ? "bg-nova-deep text-white" : "bg-white text-ink")}
        >
          {short(p.members.get(id)!.name)}
        </span>
      ))}
      {guest && (
        <button className={cx(pill, "absolute top-[54%] left-6 bg-amber-wash text-amber")} onClick={onGuest}>
          <UserRoundPlus size={15} />
          {guest.profile.name}
        </button>
      )}
      <aside className={cx(panel, "w-[min(30.5vw,392px)]")}>
        <p className="text-xs font-medium text-nova-deep">
          {p.circle.id} · {c.signs.right}
        </p>
        <h2 className="mt-1 mb-3 text-xl font-semibold tracking-tight">{c.links}</h2>
        {routes.map(({ link, label, color, i }) => (
          <button
            key={i}
            aria-pressed={active === i}
            className={cx(
              "flex w-full items-center gap-2 rounded-xl py-2 pl-1 text-left text-[13px] hover:bg-fog",
              i === active && "bg-fog",
            )}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            onMouseEnter={() => setActive(i)}
            onMouseLeave={() => setActive(null)}
            onClick={() => setActive(i)}
            title={plain(link.reason)}
          >
            <b
              className="grid size-5 shrink-0 place-items-center rounded-full text-[11px] text-white"
              style={{ background: color }}
            >
              {i + 1}
            </b>
            {label}
          </button>
        ))}
        {active !== null && (
          <p role="tooltip" className="mt-3 rounded-xl bg-nova-wash p-3 text-sm leading-relaxed text-nova-deep">
            {plain(links[active].reason)}
          </p>
        )}
        {guest && (
          <button onClick={onGuest} className="mt-3 block w-full rounded-xl bg-amber-wash p-3 text-left text-sm text-amber">
            <b className="flex items-center justify-between">
              {c.need} · {short(p.members.get(guest.forMemberId)!.name)}
              <ArrowUpRight size={16} />
            </b>
            <span className="mt-1 block">{plain(guest.needText)}</span>
          </button>
        )}
      </aside>
    </>
  );
}
export function Lobby({ p, c, view, onGuest }: Props & { onGuest: () => void }) {
  const g = p.guest;
  if (!g) return <p className="absolute top-24 left-5">{c.noGuest}</p>;
  const from = view.points[g.forMemberId],
    to = view.points.guest;
  return (
    <>
      <Arrows>
        <Arrow path={arc(from, to, view.height * 0.27).path} dash color={gold} label={g.needText} />
      </Arrows>
      <span style={anchor(from)} className={cx(pill, "bg-ink text-white")}>
        {g.circleId} · {short(p.members.get(g.forMemberId)!.name)}
      </span>
      <button
        style={anchor(to)}
        onClick={onGuest}
        className="absolute size-12 rounded-full border-2 border-amber bg-amber/10 ring-8 ring-amber/20"
        aria-label={g.profile.name}
      />
      <button
        className="absolute flex max-w-64 items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-pop"
        style={{ left: Math.max(16, to.x - 74), top: to.y + 33 }}
        onClick={onGuest}
      >
        <Avatar id={g.profile.profileId} name={g.profile.name} />
        <span className="text-sm">
          <b>{g.profile.name}</b>
          <span className="block text-xs text-dim">{g.profile.title}</span>
          <span className="text-xs font-medium text-nova-deep">{c.guestAction} ↗</span>
        </span>
      </button>
    </>
  );
}
export function Details({
  p,
  copy,
  room,
  guest,
  close,
}: {
  p: Plan;
  copy: Copy;
  room?: Circle;
  guest: boolean;
  close: () => void;
}) {
  const g = guest ? p.guest : null,
    c = copy.house3d;
  return (
    <Dialog wide open={!!(room || g)} onClose={close} title={g ? c.invite + " · " + g.profile.name : plain(room?.name)}>
      <div className="max-h-[62vh] space-y-4 overflow-auto pr-2 text-sm leading-relaxed">
        {g && (
          <>
            <div className="flex items-center gap-3">
              <Avatar name={g.profile.name} id={g.profile.profileId} />
              <p>
                {g.profile.title} · {g.profile.location}
              </p>
            </div>
            <p className="rounded-xl bg-amber-wash px-3.5 py-2.5 text-amber">{copy.result_ui.invite_note}</p>
            <p>
              <b className="block">{c.why}</b>
              {plain(g.reason)}
            </p>
            <p>
              <b className="block">{c.couldGive}</b>
              {plain(g.couldGive)}
            </p>
            <p className="whitespace-pre-line rounded-2xl bg-fog p-4">{g.invitation}</p>
          </>
        )}
        {room && (
          <>
            <p>{plain(room.summary)}</p>
            {room.links.map((l, i) => (
              <div key={i} className="rounded-xl bg-fog p-3">
                <b>
                  {p.members.get(l.from)?.name} → {p.members.get(l.to)?.name}
                </b>
                <p>{plain(l.reason)}</p>
              </div>
            ))}
          </>
        )}
      </div>
      <div className="mt-5 flex justify-end">
        <Button variant="secondary" onClick={close}>
          {c.close}
        </Button>
      </div>
    </Dialog>
  );
}
export function Mediator({ p, copy, close }: { p: Plan; copy: Copy; close: () => void }) {
  const [selected, select] = useState(p.person.id);
  const { house3d: c, result_ui: r } = copy,
    room = p.circle,
    b = room.briefs[selected],
    m = room.meeting;
  return (
    <aside className={cx(panel, "w-[min(38vw,510px)] text-sm leading-relaxed")}>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold tracking-tight">{c.stages[5]}</h2>
        <button aria-label={c.close} onClick={close}>
          <X size={20} />
        </button>
      </div>
      <p className="my-3 rounded-xl bg-amber-wash px-3.5 py-2.5 text-[13px] leading-relaxed text-amber">{r.mockup_note}</p>
      <div className="grid grid-cols-3 gap-2 rounded-2xl bg-fog p-2">
        <div className="grid place-items-center rounded-xl bg-white">
          <Orb state="speaking" className="size-12" />
        </div>
        {room.memberIds.map((id) => {
          const member = p.members.get(id)!;
          return (
            <button
              key={id}
              onClick={() => select(id)}
              aria-pressed={id === selected}
              className={cx(
                "flex flex-col items-center rounded-xl bg-white py-2 text-xs",
                id === selected && "ring-2 ring-nova",
              )}
            >
              <Avatar name={member.name} id={id} size={34} />
              <span className="mt-1">{member.name}</span>
            </button>
          );
        })}
      </div>
      <h3 className="mt-4 font-semibold">
        {r.brief_heading} · {short(p.members.get(selected)!.name)}
      </h3>
      {b &&
        [b.gives, b.receives, b.settle].map((s, i) => (
          <p key={i} className="mt-2">
            <b className="mr-1.5 text-nova-deep">{c.briefs[i]}</b>
            {plain(s)}
          </p>
        ))}
      <h3 className="mt-5 font-semibold">{room.name}</h3>
      <p className="mt-1 text-dim">{plain(room.summary)}</p>
      {m && (
        <div className="mt-4 rounded-2xl bg-fog p-4">
          <p className="flex items-center gap-2 font-semibold">
            <CalendarDays size={16} />
            {r.meeting_heading}
          </p>
          <p className="my-2 flex items-center gap-2 text-xs text-dim">
            <Clock size={15} />
            {c.meeting} · {m.title}
          </p>
          <ol className="list-decimal space-y-2 pl-5">
            {m.agenda.map((item, i) => (
              <li key={i}>{plain(item)}</li>
            ))}
          </ol>
        </div>
      )}
    </aside>
  );
}
