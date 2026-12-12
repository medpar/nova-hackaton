"use client";

// Nova House as a floor plan: one room per circle, guests waiting in the lobby.
// This is the 2D view; the 3D house reads the same data from /api/house.
import Link from "next/link";
import { useState } from "react";
import type { Circle, Guest, Lang, Member } from "@/lib/types";
import { CircleDiagram } from "./circle-diagram";
import { LangSwitch } from "./lang-switch";
import { cx } from "./style";
import { Avatar, Segmented, Wordmark } from "./ui";

type Props = {
  circles: Circle[];
  members: Pick<Member, "id" | "name" | "role">[];
  guests: Guest[];
  unplaced: string[];
  newcomerId: string | null;
  copy: Record<string, string>;
  lang: Lang;
};

export function HouseFloor({ circles, members, guests, unplaced, newcomerId, copy, lang }: Props) {
  const [show, setShow] = useState<"all" | "complete" | "open">("all");
  const byId = new Map(members.map((m) => [m.id, m]));
  const complete = circles.filter((c) => c.status === "complete");
  const inside = circles.reduce((s, c) => s + c.memberIds.length, 0);
  const rooms = circles.filter((c) => show === "all" || c.status === show);
  const counts = [
    [inside, copy.count_inside],
    [complete.length, copy.count_complete],
    [circles.length - complete.length, copy.count_open],
    [guests.length, guests.length === 1 ? copy.count_guest_one : copy.count_guest_many],
    [unplaced.length, copy.count_unplaced],
  ] as const;

  return (
    <div className="min-h-dvh bg-mist">
      <header className="sticky top-0 z-30 border-b border-line bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex min-h-16 max-w-[1320px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 py-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-lg" aria-label="Orbit">
              <Wordmark />
            </Link>
            <span className="h-4 w-px bg-line-strong" />
            <span className="whitespace-nowrap font-medium">{copy.title}</span>
          </div>
          <div className="flex items-center gap-4">
            <Segmented
              size="sm"
              value={show}
              onChange={setShow}
              options={[
                { value: "all", label: copy.filter_all },
                { value: "complete", label: copy.filter_complete },
                { value: "open", label: copy.filter_open },
              ]}
            />
            <LangSwitch lang={lang} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1320px] px-6 pb-24 pt-10">
        <dl className="grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
          {counts.map(([n, label]) => (
            <div key={label}>
              <dd className="tabular text-4xl font-semibold tracking-[-0.03em]">{n}</dd>
              <dt className="mt-1 text-sm text-dim">{label}</dt>
            </div>
          ))}
        </dl>

        {guests.length > 0 && show !== "complete" && (
          <section className="mt-10 rounded-[var(--radius-card)] border border-dashed border-nova-deep/50 bg-white p-5">
            <h2 className="font-semibold">{copy.lobby_title}</h2>
            <p className="mt-1 text-sm text-dim">{copy.lobby_body}</p>
            <ul className="mt-4 flex flex-wrap gap-3">
              {guests.map((g) => {
                const room = circles.find((c) => c.id === g.circleId);
                return (
                  <li key={g.circleId}>
                    <Link
                      href={`/circle?id=${g.circleId}`}
                      className="flex items-center gap-3 rounded-full border border-line bg-white py-1.5 pl-1.5 pr-4 text-sm transition-[background-color,box-shadow] duration-150 hover:bg-nova-wash"
                    >
                      <span className="grid size-9 place-items-center rounded-full border border-dashed border-nova-deep text-[13px] font-semibold text-nova-deep">
                        {g.profile.name
                          .split(/\s+/)
                          .map((p) => p[0])
                          .slice(0, 2)
                          .join("")}
                      </span>
                      <span>
                        <span className="font-medium">{g.profile.name}</span>
                        <span className="text-dim"> {copy.guest_for.replace("{{room}}", room?.name ?? g.circleId)}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <ul className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {rooms.map((c) => {
            const here = newcomerId != null && c.memberIds.includes(newcomerId);
            const people = c.memberIds.map((id) => byId.get(id)).filter((m): m is NonNullable<typeof m> => Boolean(m));
            return (
              <li key={c.id}>
                <Link
                  href={`/circle?id=${c.id}${here ? `&member=${newcomerId}` : ""}`}
                  className={cx(
                    "group block rounded-[var(--radius-card)] bg-white p-4 transition-[box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-float",
                    c.status === "complete" ? "border border-line" : "border border-dashed border-line-strong",
                    here && "outline outline-2 outline-offset-2 outline-nova",
                  )}
                >
                  <div className="mx-auto w-[78%]">
                    <CircleDiagram members={people} links={c.links} highlightId={here ? newcomerId! : undefined} compact animate={false} size={240} />
                  </div>
                  <p className="mt-3 line-clamp-2 min-h-[2.6em] text-[15px] font-medium leading-snug">{c.name}</p>
                  <p className="mt-1 text-[13px] text-dim">
                    {copy.room_line.replace("{{room}}", String(c.room)).replace("{{count}}", String(c.memberIds.length))}
                    {c.status === "open" ? `, ${copy.room_open}` : ""}
                    {here ? `, ${copy.room_here}` : ""}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>

        {unplaced.length > 0 && show === "all" && (
          <section className="mt-12">
            <h2 className="font-semibold">{copy.unplaced_title}</h2>
            <p className="mt-1 max-w-[70ch] text-sm text-dim">{copy.unplaced_body}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {unplaced.map((id) => {
                const m = byId.get(id);
                return m ? (
                  <span key={id} title={`${m.name}, ${m.role}`}>
                    <Avatar id={id} name={m.name} size={34} />
                  </span>
                ) : null;
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
