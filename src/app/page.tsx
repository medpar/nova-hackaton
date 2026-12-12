import fs from "node:fs";
import path from "node:path";
import { CalendarClock, IdCard, Orbit } from "lucide-react";
import Link from "next/link";
import { CircleShowcase } from "@/components/circle-showcase";
import { HeroOrb } from "@/components/hero-orb";
import { ClosingRings, ExchangeDiagram, OpenSeatFlow, PipelineDiagram, type OpenSeatData } from "@/components/landing-diagrams";
import { SiteNav } from "@/components/site-nav";
import { buttonClass, plain } from "@/components/style";
import { Avatar, Wordmark } from "@/components/ui";
import { DATA_DIR, readJson, store } from "@/lib/store";
import type { SolveStats } from "@/lib/matching";
import type { Circle, Guest, Member } from "@/lib/types";

export const dynamic = "force-dynamic";

type Step = { title: string; body: string };
type Copy = {
  nav: { links: { label: string; target: string }[]; cta: string };
  hero: { headline: string; sub: string; cta: string; orb_hint: string };
  problem: { heading: string; body: string; quotes: { id: string; en: string }[]; source_note: string };
  exchange: {
    heading: string;
    body: string;
    pair_title: string;
    pair_caption: string;
    pair_ask: string;
    pair_nothing: string;
    circle_title: string;
    circle_caption: string;
    circle_gives: string;
    fact: string;
  };
  circle: { heading: string; body: string; hint: string };
  pipeline: { heading: string; body: string; steps: (Step & { detail: string })[] };
  numbers: { heading: string; items: { value: string; label: string }[]; note: string };
  open_seats: { heading: string; body: string; steps: Step[]; seat_label: string; count: string; note: string };
  closing: { heading: string; sub: string; cta: string; points: string[] };
  footer: { note: string };
  result_ui: { link_caption: string };
};

/** The complete circle of four with the strongest links: the one worth showing. */
function showcase(circles: Circle[]): Circle | undefined {
  const avg = (c: Circle) => c.links.reduce((s, l) => s + l.score, 0) / Math.max(1, c.links.length);
  const complete = circles.filter((c) => c.status === "complete");
  return [...complete].sort((a, b) => Number(b.memberIds.length === 4) - Number(a.memberIds.length === 4) || avg(b) - avg(a))[0];
}

type NovaRow = { profileId: string; title?: string; location?: string; matchPercentage?: number; latestExperience?: { company?: string } };

/** The saved Nova Recruiter results for a circle's open seat: the pick first, then the closest two. */
function novaRows(guest: Guest): OpenSeatData["results"] {
  const dir = path.join(DATA_DIR, "nova");
  if (!fs.existsSync(dir)) return [];
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    const saved = readJson<{ search?: { forCircle?: string }; data?: NovaRow[] } | null>(path.join(dir, file), null);
    if (saved?.search?.forCircle !== guest.circleId || !saved.data) continue;
    const ranked = [...saved.data].sort((a, b) => (b.matchPercentage ?? 0) - (a.matchPercentage ?? 0));
    const picked = ranked.find((r) => r.profileId === guest.profile.profileId);
    const rest = ranked.filter((r) => r !== picked).slice(0, 2);
    return [...(picked ? [picked] : []), ...rest].map((r) => ({
      title: (r.title ?? "").split("|")[0].trim(),
      where: [r.latestExperience?.company, r.location].filter(Boolean).join(", "),
      picked: r === picked,
    }));
  }
  return [];
}

/** A real open circle for the open-seat drawing: the one with a guest if there is one. */
function openSeat(circles: Circle[], byId: Map<string, Member>, guest: Guest | undefined): OpenSeatData | null {
  const circle = guest ? circles.find((c) => c.id === guest.circleId) : circles.find((c) => c.status !== "complete" && c.memberIds.length >= 3 && c.openNeeds[0]);
  if (!circle) return null;
  const openFor = guest?.forMemberId ?? circle.openNeeds[0]?.memberId;
  const needer = openFor ? byId.get(openFor) : undefined;
  if (!openFor || !needer) return null;
  return {
    circleName: circle.name,
    members: circle.memberIds.map((id) => byId.get(id)!).filter(Boolean),
    links: circle.links,
    openFor,
    needer: needer.name,
    need: plain(guest?.needText ?? circle.openNeeds[0]?.text ?? ""),
    query: guest?.search.query,
    total: guest?.search.total ?? undefined,
    results: guest ? novaRows(guest) : [],
    guestName: guest?.profile.name,
  };
}

export default function Home() {
  const copy = store.copy() as unknown as Copy;
  const stats = readJson<(SolveStats & { members: number }) | null>(path.join(DATA_DIR, "stats.json"), null);
  const members = store.members();
  const byId = new Map(members.map((m) => [m.id, m]));
  const circles = store.circles();
  const circle = showcase(circles);
  const people = circle ? circle.memberIds.map((id) => byId.get(id)!).filter(Boolean) : [];
  const seat = openSeat(circles, byId, store.guests()[0]);
  // A few more faces for the closing orbit, taken from other complete circles.
  const riders = circles
    .filter((c) => c.status === "complete")
    .slice(0, 6)
    .flatMap((c) => c.memberIds.slice(0, 2))
    .map((id) => byId.get(id))
    .filter((m): m is Member => Boolean(m))
    .map((m) => ({ id: m.id, name: m.name }));
  const fill = (s: string) =>
    s
      .replace("{{members_in_circles}}", String(stats?.membersInCircles ?? ""))
      .replace("{{circles}}", String(stats?.circles ?? ""))
      .replace("{{complete}}", String(stats?.complete ?? ""))
      .replace("{{open}}", String(stats?.open ?? ""))
      .replace("{{links}}", String(stats?.links ?? ""));
  const pointIcons = [IdCard, Orbit, CalendarClock];

  return (
    <>
      <SiteNav links={copy.nav.links} cta={copy.nav.cta} />
      <main className="overflow-x-clip">
        {/* Hero */}
        <section className="mx-auto grid max-w-[1200px] items-center gap-x-10 gap-y-16 px-6 pb-28 pt-16 md:pt-24 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="display max-w-[17ch] animate-rise !text-[clamp(2.6rem,5.4vw,4.6rem)] !leading-[1.02]">{copy.hero.headline}</h1>
            <p className="mt-7 max-w-[36rem] animate-rise text-xl leading-relaxed text-dim [animation-delay:80ms]">{copy.hero.sub}</p>
            <div className="mt-10 animate-rise [animation-delay:160ms]">
              <Link href="/interview" className={buttonClass("primary", "lg")}>
                {copy.hero.cta}
              </Link>
            </div>
          </div>
          <div className="animate-fade [animation-delay:200ms] lg:col-span-5">
            <HeroOrb people={people.map((p) => ({ id: p.id, name: p.name }))} hint={copy.hero.orb_hint} className="mx-auto w-full max-w-[440px] lg:max-w-none" />
          </div>
        </section>

        {/* Problem */}
        <section className="border-t border-line bg-mist">
          <div className="mx-auto max-w-[1200px] px-6 py-28">
            <div className="grid gap-8 lg:grid-cols-12">
              <h2 className="title lg:col-span-5">{copy.problem.heading}</h2>
              <p className="text-lg leading-relaxed text-dim lg:col-span-6 lg:col-start-7">{copy.problem.body}</p>
            </div>
            <div className="mt-16 grid gap-x-10 gap-y-12 md:grid-cols-3">
              {copy.problem.quotes.map((q) => {
                const m = byId.get(q.id);
                return (
                  <figure key={q.id} className="flex flex-col border-t border-line-strong pt-6">
                    <blockquote className="text-[22px] font-medium leading-[1.35] tracking-[-0.015em]">“{q.en}”</blockquote>
                    {m && (
                      <figcaption className="mt-auto flex items-center gap-3 pt-8 text-sm text-dim">
                        <Avatar id={m.id} name={m.name} size={32} />
                        <span>
                          {m.role}, {m.city}
                        </span>
                      </figcaption>
                    )}
                  </figure>
                );
              })}
            </div>
            <p className="mt-12 text-sm text-dim">{copy.problem.source_note}</p>
          </div>
        </section>

        {/* Pair versus circle */}
        <section id="exchange" className="scroll-mt-16 border-t border-line">
          <div className="mx-auto max-w-[1200px] px-6 py-28">
            <div className="grid gap-8 lg:grid-cols-12">
              <h2 className="title lg:col-span-5">{copy.exchange.heading}</h2>
              <p className="text-lg leading-relaxed text-dim lg:col-span-6 lg:col-start-7">{copy.exchange.body}</p>
            </div>
            <ExchangeDiagram copy={copy.exchange} className="mt-16" />
            <p className="mt-14 border-t border-line pt-6 text-dim">{copy.exchange.fact}</p>
          </div>
        </section>

        {/* A real circle */}
        <section id="circle" className="scroll-mt-16 border-t border-line">
          <div className="mx-auto max-w-[1200px] px-6 py-28">
            <div className="grid gap-8 lg:grid-cols-12">
              <h2 className="title lg:col-span-5">{copy.circle.heading}</h2>
              <p className="text-lg leading-relaxed text-dim lg:col-span-6 lg:col-start-7">{fill(copy.circle.body)}</p>
            </div>
            {circle && <CircleShowcase className="mt-16" members={people} links={circle.links} caption={copy.result_ui.link_caption} hint={`${circle.name}. ${copy.circle.hint}.`} />}
          </div>
        </section>

        {/* From a call to a first meeting */}
        <section id="how" className="scroll-mt-16 border-t border-line bg-mist">
          <div className="mx-auto max-w-[1200px] px-6 py-28">
            <div className="grid gap-8 lg:grid-cols-12">
              <h2 className="title lg:col-span-5">{copy.pipeline.heading}</h2>
              <p className="text-lg leading-relaxed text-dim lg:col-span-6 lg:col-start-7">{copy.pipeline.body}</p>
            </div>
            <PipelineDiagram className="mt-16" steps={copy.pipeline.steps.map((s) => ({ ...s, detail: fill(s.detail) }))} />
          </div>
        </section>

        {/* Numbers */}
        <section className="border-t border-line">
          <div className="mx-auto max-w-[1200px] px-6 py-28">
            <h2 className="title max-w-[18ch]">{copy.numbers.heading}</h2>
            <dl className="mt-16 grid gap-x-10 gap-y-12 md:grid-cols-3">
              {copy.numbers.items.map((it) => (
                <div key={it.label} className="border-t border-line-strong pt-6">
                  <dd className="tabular text-[clamp(2.5rem,5vw,4rem)] font-semibold leading-none tracking-[-0.04em]">{fill(it.value)}</dd>
                  <dt className="mt-4 max-w-[22ch] leading-snug text-dim">{it.label}</dt>
                </div>
              ))}
            </dl>
            <p className="mt-12 max-w-[60ch] text-sm leading-relaxed text-dim">{copy.numbers.note}</p>
          </div>
        </section>

        {/* Open seats */}
        <section id="open-seats" className="scroll-mt-16 border-t border-line bg-mist">
          <div className="mx-auto grid max-w-[1200px] items-start gap-x-10 gap-y-14 px-6 py-28 lg:grid-cols-12">
            <div className="lg:sticky lg:top-28 lg:col-span-5">
              <h2 className="title">{copy.open_seats.heading}</h2>
              <p className="mt-6 text-lg leading-relaxed text-dim">{copy.open_seats.body}</p>
              <p className="mt-8 border-t border-line-strong pt-5 leading-relaxed">{fill(copy.open_seats.count)}</p>
            </div>
            {seat && <OpenSeatFlow className="lg:col-span-6 lg:col-start-7" steps={copy.open_seats.steps} data={seat} seatLabel={copy.open_seats.seat_label} />}
          </div>
        </section>

        {/* Closing */}
        <section className="border-t border-line px-6 py-10">
          <div className="mx-auto max-w-[1200px] overflow-hidden rounded-[32px] border border-line bg-mist">
            <div className="relative overflow-hidden">
              <ClosingRings people={riders} />
              <div className="relative flex flex-col items-center px-6 py-24 text-center md:py-36">
                <h2 className="display max-w-[14ch] !text-[clamp(2.25rem,5vw,4.25rem)]">{copy.closing.heading}</h2>
                <p className="mt-6 max-w-[40ch] text-lg leading-relaxed text-dim">{copy.closing.sub}</p>
                <Link href="/interview" className={`${buttonClass("primary", "lg")} mt-10`}>
                  {copy.closing.cta}
                </Link>
              </div>
            </div>
            {/* what you leave the interview with */}
            <ul className="grid border-t border-line bg-white sm:grid-cols-3">
              {copy.closing.points.map((point, i) => {
                const Icon = pointIcons[i % pointIcons.length];
                return (
                  <li key={point} className="flex items-center gap-3 border-line px-8 py-6 font-medium max-sm:border-t max-sm:first:border-t-0 sm:justify-center sm:border-l sm:first:border-l-0">
                    <Icon className="size-5 shrink-0 text-nova-deep" strokeWidth={1.75} />
                    {point}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      </main>
      <footer className="mx-auto flex w-full max-w-[1200px] flex-col gap-4 px-6 py-10 text-sm text-dim md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <Wordmark className="text-ink" />
          <span className="max-w-[52ch]">{copy.footer.note}</span>
        </div>
        <nav className="flex gap-6" aria-label="More">
          <Link href="/house" className="hover:text-ink">
            Nova House
          </Link>
          <Link href="/admin" className="hover:text-ink">
            Admin
          </Link>
        </nav>
      </footer>
    </>
  );
}
