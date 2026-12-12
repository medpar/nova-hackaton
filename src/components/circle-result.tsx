"use client";

// A room: who is in the circle, who gives what to whom and why, each member's
// brief, the first meeting, and the guest invited for a need nobody inside meets.
import { ArrowUpRight, CalendarDays, Clock } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import type { Circle, Guest, Lang, Member } from "@/lib/types";
import { CircleShowcase } from "./circle-showcase";
import { GiveGetCard } from "./give-get-card";
import { LangSwitch } from "./lang-switch";
import { Orb } from "./orb";
import { buttonClass, cx, plain } from "./style";
import { Avatar, Button, Dialog, Wordmark } from "./ui";

type Props = {
  circle: Circle | null;
  members: Member[];
  guests: Guest[];
  me: Member | null; // the member this page is about, if any
  copy: Record<string, string>;
  /** Labels shared with the landing page's circle: gives, needs, why, open seat, guest seat. */
  circleCopy: Record<string, string>;
  kinds: Record<string, string>;
  lang: Lang;
  houseUrl: string;
};

export function CircleResult({ circle, members, guests, me, copy, circleCopy, kinds, lang, houseUrl }: Props) {
  const [briefOf, setBriefOf] = useState<string>(me?.id ?? circle?.memberIds[0] ?? "");
  const [mock, setMock] = useState(false);
  const [invite, setInvite] = useState(false);
  const byId = new Map(members.map((m) => [m.id, m]));
  const guest = guests[0] ?? null;
  const needer = guest ? byId.get(guest.forMemberId) : null;
  const open = circle?.openNeeds[0];
  const openMember = open ? byId.get(open.memberId) : null;
  const brief = circle?.briefs[briefOf];
  const briefMember = byId.get(briefOf);

  return (
    <div className="min-h-dvh bg-white">
      <header className="sticky top-0 z-30 border-b border-line bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-6">
          <Link href="/" className="text-lg" aria-label="Orbit">
            <Wordmark />
          </Link>
          <div className="flex items-center gap-4">
            <LangSwitch lang={lang} />
            {circle && (
              <Link href={`/present${me ? `?member=${me.id}` : ""}`} className={buttonClass("secondary", "sm")}>
                {copy.present}
              </Link>
            )}
            <Link href={houseUrl} className={buttonClass("primary", "sm")}>
              {copy.enter_house} <ArrowUpRight className="size-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-6 pb-28">
        {!circle ? (
          <section className="grid gap-12 py-20 lg:grid-cols-2">
            <div>
              <h1 className="title">{copy.no_circle_title}</h1>
              <p className="mt-5 max-w-[46ch] text-lg leading-relaxed text-dim">{copy.no_circle_body}</p>
            </div>
            {me && <GiveGetCard member={me} needsLabel={copy.needs_label} givesLabel={copy.gives_label} you={copy.you} className="rounded-[var(--radius-card)] border border-line p-7" />}
          </section>
        ) : (
          <>
            {/* The circle */}
            <section className="pt-16">
              <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }} className="title max-w-[20ch]">
                {me ? copy.circle_heading.replace("{{circle_name}}", circle.name) : circle.name}
              </motion.h1>
              <p className="mt-5 max-w-[70ch] text-lg leading-relaxed text-dim">{plain(circle.summary)}</p>
              <CircleShowcase
                className="mt-10"
                members={members}
                links={circle.links}
                highlightId={me?.id}
                guest={guest && needer ? { name: guest.profile.name, toMemberId: needer.id } : null}
                kinds={kinds}
                labels={{ gives: circleCopy.gives, needs: circleCopy.needs, why: circleCopy.why, caption: copy.link_caption, openSeat: circleCopy.open_seat, guestSeat: circleCopy.guest_seat }}
                hint={circle.status === "complete" || !openMember ? copy.circle_body : copy.open_hint.replace("{{name}}", openMember.name)}
              />
            </section>

            {/* Card + briefs */}
            <section className="mt-24 grid gap-x-12 gap-y-16 lg:grid-cols-2">
              {me && (
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight">{copy.card_heading}</h2>
                  <GiveGetCard member={me} needsLabel={copy.needs_label} givesLabel={copy.gives_label} you={copy.you} className="mt-6" />
                </div>
              )}
              <div className={cx(!me && "lg:col-span-2 lg:max-w-[720px]")}>
                <h2 className="text-2xl font-semibold tracking-tight">{copy.brief_heading}</h2>
                <p className="mt-3 max-w-[52ch] leading-relaxed text-dim">{copy.brief_body}</p>
                <div role="tablist" aria-label={copy.members_tabs} className="mt-6 flex flex-wrap gap-2">
                  {members.map((m) => (
                    <button
                      key={m.id}
                      role="tab"
                      type="button"
                      aria-selected={briefOf === m.id}
                      onClick={() => setBriefOf(m.id)}
                      className={cx(
                        "flex items-center gap-2 rounded-full border py-1 pl-1 pr-3.5 text-sm font-medium transition-[background-color,border-color,color] duration-150",
                        briefOf === m.id ? "border-ink bg-ink text-white" : "border-line-strong bg-white text-ink hover:bg-fog",
                      )}
                    >
                      <Avatar id={m.id} name={m.name} size={28} />
                      {m.name}
                    </button>
                  ))}
                </div>
                <AnimatePresence mode="wait">
                  {brief && briefMember && (
                    <motion.dl
                      key={briefOf}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="mt-6 space-y-5 text-[15px] leading-relaxed"
                    >
                      {(
                        [
                          [copy.brief_gives, brief.gives],
                          [copy.brief_receives, brief.receives],
                          [copy.brief_settle, brief.settle],
                        ] as const
                      ).map(([label, text]) => (
                        <div key={label} className="grid gap-1 border-t border-line pt-4 sm:grid-cols-[140px_1fr] sm:gap-6">
                          <dt className="text-dim">{label}</dt>
                          <dd>{plain(text)}</dd>
                        </div>
                      ))}
                    </motion.dl>
                  )}
                </AnimatePresence>
              </div>
            </section>

            {/* Meeting + guest */}
            <section className="mt-24 grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
              {circle.meeting && (
                <article className="min-w-0 rounded-[var(--radius-card)] border border-line p-5 sm:p-7">
                  <h2 className="text-2xl font-semibold tracking-tight">{copy.meeting_heading}</h2>
                  <p className="mt-3 leading-relaxed text-dim">{copy.meeting_body}</p>
                  <div className="mt-6 rounded-2xl bg-mist p-5">
                    <p className="font-semibold leading-snug">{plain(circle.meeting.title)}</p>
                    <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-dim">
                      <span className="flex items-center gap-1.5">
                        <Clock className="size-4" /> {copy.meeting_length}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <CalendarDays className="size-4" /> {copy.meeting_time}
                      </span>
                    </p>
                    <div className="mt-4 flex items-center">
                      {members.map((m, i) => (
                        <span key={m.id} className={cx(i > 0 && "-ml-2")}>
                          <Avatar id={m.id} name={m.name} size={32} ring />
                        </span>
                      ))}
                      <span className="ml-3 text-sm text-dim">{copy.meeting_mediator}</span>
                    </div>
                    <ol className="mt-5 space-y-2 border-t border-line pt-4 text-[15px] leading-snug">
                      {circle.meeting.agenda.map((a, i) => (
                        <li key={i} className="flex gap-3">
                          <span className="tabular text-dim">{i + 1}</span>
                          {plain(a)}
                        </li>
                      ))}
                    </ol>
                  </div>
                  <Button variant="secondary" className="mt-6" onClick={() => setMock(true)}>
                    {copy.meeting_action}
                  </Button>
                </article>
              )}

              {guest ? (
                <article className="min-w-0 rounded-[var(--radius-card)] border border-line p-5 sm:p-7">
                  <h2 className="text-2xl font-semibold tracking-tight">{copy.guest_heading}</h2>
                  <p className="mt-3 leading-relaxed text-dim">{copy.guest_body}</p>
                  <div className="mt-6 rounded-2xl bg-nova-wash p-5">
                    <div className="flex items-center gap-3">
                      <span className="grid size-11 shrink-0 place-items-center rounded-full border border-dashed border-nova-deep bg-white text-sm font-semibold text-nova-deep">
                        {guest.profile.name
                          .split(/\s+/)
                          .map((p) => p[0])
                          .slice(0, 2)
                          .join("")}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{guest.profile.name}</p>
                        <p className="truncate text-sm text-dim">{[guest.profile.title, guest.profile.location].filter(Boolean).join(", ")}</p>
                      </div>
                    </div>
                    <p className="mt-4 text-[15px] leading-relaxed">{guest.reason}</p>
                    {needer && (
                      <p className="mt-3 text-[15px] leading-relaxed text-dim">
                        {copy.guest_for.replace("{{name}}", needer.name)} {plain(guest.needText)}
                      </p>
                    )}
                  </div>
                  <Button variant="secondary" className="mt-6" onClick={() => setInvite(true)}>
                    {copy.guest_action}
                  </Button>
                </article>
              ) : (
                open &&
                openMember && (
                  <article className="min-w-0 rounded-[var(--radius-card)] border border-dashed border-line-strong p-5 sm:p-7">
                    <h2 className="text-2xl font-semibold tracking-tight">{copy.open_title}</h2>
                    <p className="mt-3 leading-relaxed text-dim">{copy.open_body.replace("{{name}}", openMember.name).replace("{{need}}", plain(open.text))}</p>
                  </article>
                )
              )}
            </section>
          </>
        )}
      </main>

      {/* Mock-up of the mediated meeting */}
      {circle && (
        <Dialog open={mock} onClose={() => setMock(false)} title={plain(circle.meeting?.title) || copy.meeting_default_title} wide>
          <p className="rounded-xl bg-amber-wash px-3.5 py-2.5 text-sm leading-relaxed text-amber">{copy.mockup_note}</p>
          <div className="mt-4 grid gap-3 md:grid-cols-[1.4fr_1fr]">
            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-fog p-2">
              <div className="grid aspect-[4/3] place-items-center rounded-xl bg-white">
                <Orb state={mock ? "speaking" : "idle"} className="size-14" />
              </div>
              {members.map((m) => (
                <div key={m.id} className="relative grid aspect-[4/3] place-items-center rounded-xl bg-white">
                  <Avatar id={m.id} name={m.name} size={40} />
                  <span className="absolute bottom-1 left-1.5 text-[11px] text-dim">{m.name}</span>
                </div>
              ))}
            </div>
            <div className="space-y-3 text-[15px] leading-snug">
              <p className="text-[13px] font-medium text-nova-deep">{copy.mediator_label}</p>
              {members.slice(0, 3).map((m) => (
                <p key={m.id} className="rounded-2xl bg-fog px-3.5 py-2.5">
                  {copy.mediator_turn.replace("{{name}}", m.name.split(" ")[0])} {plain(circle.briefs[m.id]?.settle) || copy.mediator_default}
                </p>
              ))}
            </div>
          </div>
          <div className="mt-6 flex justify-end">
            <Button variant="secondary" onClick={() => setMock(false)}>
              {copy.close}
            </Button>
          </div>
        </Dialog>
      )}

      {/* Invitation draft */}
      {guest && (
        <Dialog open={invite} onClose={() => setInvite(false)} title={copy.invite_title.replace("{{name}}", guest.profile.name)} wide>
          <p className="rounded-xl bg-amber-wash px-3.5 py-2.5 text-sm leading-relaxed text-amber">{copy.invite_note}</p>
          <p className="mt-5 whitespace-pre-line text-[16px] leading-relaxed">{guest.invitation}</p>
          <dl className="mt-6 space-y-3 border-t border-line pt-5 text-sm leading-relaxed">
            <div>
              <dt className="text-dim">{copy.invite_could_give}</dt>
              <dd>{guest.couldGive}</dd>
            </div>
            <div>
              <dt className="text-dim">{copy.invite_search}</dt>
              <dd>{guest.search.query}</dd>
            </div>
            {guest.profile.novaUrl && (
              <div>
                <dt className="text-dim">{copy.invite_profile}</dt>
                <dd>
                  <a href={guest.profile.novaUrl} target="_blank" rel="noreferrer" className="underline decoration-line-strong underline-offset-4 hover:text-nova-deep">
                    {copy.invite_open}
                  </a>
                </dd>
              </div>
            )}
          </dl>
          <div className="mt-6 flex justify-end">
            <Button variant="secondary" onClick={() => setInvite(false)}>
              {copy.close}
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
