"use client";

// A circle next to one link at a time: who gives, who receives, what kind of
// help it is and why it fits. The links play in turn; pointing at an arrow or
// a step holds on that one.
import {
  BookOpen,
  Briefcase,
  Building2,
  Compass,
  FileText,
  Gift,
  GraduationCap,
  Handshake,
  Link2,
  type LucideIcon,
  MapPin,
  Megaphone,
  MessagesSquare,
  Search,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Link, Member } from "@/lib/types";
import { CircleDiagram, type DiagramGuest, seatOrder } from "./circle-diagram";
import { plain } from "./style";
import { Avatar, cx } from "./ui";

const KIND_ICONS: Record<string, LucideIcon> = {
  mentoring: GraduationCap,
  mentor: GraduationCap,
  introductions: Handshake,
  cv_review: FileText,
  interview_prep: MessagesSquare,
  work: Briefcase,
  investment_advice: TrendingUp,
  investment: TrendingUp,
  insider_knowledge: Building2,
  insider_access: Building2,
  hiring: UserPlus,
  talent: UserPlus,
  career_switch_guide: Compass,
  clients: Handshake,
  partners: Link2,
  cofounder: Users,
  peer_learning: BookOpen,
  local_community: MapPin,
  visibility: Megaphone,
};

export type ShowcaseLabels = { gives: string; needs: string; why: string; caption: string; openSeat?: string; guestSeat?: string };

type Props = {
  members: Member[];
  links: Link[];
  labels: ShowcaseLabels;
  /** Short names for the kinds of offer and need. */
  kinds?: Record<string, string>;
  highlightId?: string;
  guest?: DiagramGuest | null;
  /** With no guest yet: the member whose need is still open. */
  openFor?: string | null;
  hint?: string;
  className?: string;
  size?: number;
};

const SECONDS = 4.2;

/**
 * The links worth drawing: one arrow from each seat to the next, so the circle
 * reads as a loop. A member the loop leaves without something to give or to
 * receive gets their strongest remaining link, and the newcomer keeps both of theirs.
 */
export function storyLinks(members: Member[], links: Link[], keepFor?: string): Link[] {
  const ids = members.map((m) => m.id);
  const inside = new Set(ids);
  const best = new Map<string, Link>();
  for (const l of links) {
    if (!inside.has(l.from) || !inside.has(l.to)) continue;
    const k = `${l.from}>${l.to}`;
    if (!best.has(k) || best.get(k)!.score < l.score) best.set(k, l);
  }
  const all = [...best.values()];
  const order = seatOrder(ids, all);
  const out: Link[] = [];
  order.forEach((id, i) => {
    const l = best.get(`${id}>${order[(i + 1) % order.length]}`);
    if (l) out.push(l);
  });
  const strongest = (pick: (l: Link) => boolean) => all.filter(pick).sort((a, b) => b.score - a.score)[0];
  const add = (l: Link | undefined) => {
    if (l && !out.includes(l)) out.push(l);
  };
  for (const id of ids) {
    if (!out.some((l) => l.from === id)) add(strongest((l) => l.from === id));
    if (!out.some((l) => l.to === id)) add(strongest((l) => l.to === id));
  }
  if (keepFor) {
    if (!out.some((l) => l.from === keepFor)) add(strongest((l) => l.from === keepFor));
    if (!out.some((l) => l.to === keepFor)) add(strongest((l) => l.to === keepFor));
  }
  return out;
}

export const kindName = (kind: string | undefined, kinds?: Record<string, string>) => {
  if (!kind) return "";
  const known = kinds?.[kind];
  if (known) return known;
  const words = kind.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};


/** The picture for a kind of offer or need. */
function KindIcon({ kind, fallback }: { kind?: string; fallback: "give" | "need" }) {
  const Icon = (kind && KIND_ICONS[kind]) || (fallback === "give" ? Gift : Search);
  return <Icon className="size-[18px]" strokeWidth={1.75} />;
}
export function CircleShowcase({ members, links, labels, kinds, highlightId, guest, openFor, hint, className, size }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "-20% 0px" });
  const story = useMemo(() => storyLinks(members, links, highlightId), [members, links, highlightId]);
  const [hovered, setHovered] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const [hold, setHold] = useState(false);
  const shown = Math.min(hovered ?? step, Math.max(0, story.length - 1));
  const pick = (i: number | null) => {
    setHovered(i);
    if (i != null) setStep(i);
  };

  // The links play in turn while nobody is pointing at the drawing.
  useEffect(() => {
    if (!seen || hold || hovered != null || story.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setStep((s) => (s + 1) % story.length), SECONDS * 1000);
    return () => clearTimeout(t);
  }, [seen, hold, hovered, step, story.length]);

  const link = story[shown];
  const from = members.find((m) => m.id === link?.from);
  const to = members.find((m) => m.id === link?.to);
  const offer = from?.offers.find((o) => o.id === link?.offerId);
  const need = to?.needs.find((n) => n.id === link?.needId);
  const first = (name: string) => name.split(" ")[0];

  return (
    <div
      ref={ref}
      className={cx("grid items-center gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]", className)}
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
    >
      <div className="mx-auto w-full min-w-0 max-w-[720px]">
        {seen && (
          <>
            {/* wide screens: names around the ring */}
            <div className="hidden sm:block">
              <CircleDiagram members={members} links={story} highlightId={highlightId} guest={guest} openFor={openFor} openLabel={labels.openSeat} guestLabel={labels.guestSeat} size={size} selected={shown} onSelect={pick} />
            </div>
            {/* phones: the ring alone, names listed under it */}
            <div className="sm:hidden">
              <CircleDiagram members={members} links={story} highlightId={highlightId} guest={guest} openFor={openFor} size={340} compact selected={shown} onSelect={pick} className="mx-auto max-w-[340px]" />
              <ul className="mt-6 space-y-2.5">
                {members.map((m) => (
                  <li key={m.id} className="flex items-center gap-3">
                    <Avatar id={m.id} name={m.name} size={30} />
                    <span className="min-w-0 text-[15px] leading-tight">
                      <span className="font-medium">{m.name}</span>
                      <span className="block truncate text-dim">{m.role}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>

      <div className="min-w-0" aria-live="polite">
        <div className="min-h-[268px]">
          <AnimatePresence mode="wait">
            {link && from && to && (
              <motion.div key={shown} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18, ease: "easeOut" }}>
                {/* giver, arrow, receiver */}
                <div className="flex items-center gap-3">
                  <Avatar id={from.id} name={from.name} size={48} />
                  <svg viewBox="0 0 72 16" className="h-4 w-[72px] shrink-0 text-nova-deep" aria-hidden>
                    <motion.path d="M 2 8 H 62" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} />
                    <motion.path d="M 58 3 L 66 8 L 58 13" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3, duration: 0.2 }} />
                  </svg>
                  <Avatar id={to.id} name={to.name} size={48} />
                </div>
                <p className="mt-4 text-xl font-semibold tracking-tight">{labels.caption.replace("{{giver}}", first(from.name)).replace("{{receiver}}", first(to.name))}</p>

                <dl className="mt-5 space-y-3">
                  {offer && (
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-nova-wash text-nova-deep">
                        <KindIcon kind={offer?.kind} fallback="give" />
                      </span>
                      <div className="min-w-0 leading-tight">
                        <dt className="text-[13px] text-dim">
                          {first(from.name)} {labels.gives.toLowerCase()}
                        </dt>
                        <dd className="mt-0.5 truncate font-medium">{kindName(offer.kind, kinds)}</dd>
                      </div>
                    </div>
                  )}
                  {need && (
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-fog text-ink">
                        <KindIcon kind={need?.kind} fallback="need" />
                      </span>
                      <div className="min-w-0 leading-tight">
                        <dt className="text-[13px] text-dim">
                          {first(to.name)} {labels.needs.toLowerCase()}
                        </dt>
                        <dd className="mt-0.5 truncate font-medium">{kindName(need.kind, kinds)}</dd>
                      </div>
                    </div>
                  )}
                </dl>

                <div className="mt-5 flex gap-3 border-t border-line pt-4">
                  <Sparkles className="mt-0.5 size-[18px] shrink-0 text-nova-deep" strokeWidth={1.75} aria-hidden />
                  <p className="text-[15px] leading-relaxed text-dim">
                    <span className="sr-only">{labels.why}: </span>
                    {plain(link.reason)}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* one step per link; the current one fills while it plays */}
        {seen && story.length > 1 && (
          <div className="mt-5 flex items-center gap-1.5">
            {story.map((l, i) => (
              <button
                key={`${l.from}>${l.to}`}
                type="button"
                aria-label={`${members.find((m) => m.id === l.from)?.name} → ${members.find((m) => m.id === l.to)?.name}`}
                aria-current={i === shown}
                onClick={() => pick(i)}
                onMouseEnter={() => pick(i)}
                onMouseLeave={() => pick(null)}
                className="group flex h-6 flex-1 items-center"
              >
                <span className="relative block h-1 w-full overflow-hidden rounded-full bg-black/10 transition-colors group-hover:bg-black/20">
                  {i === shown && (
                    <span
                      key={`${shown}-${hovered == null && !hold}`}
                      className={cx("absolute inset-0 origin-left rounded-full bg-nova-deep", hovered == null && !hold && "animate-progress")}
                    />
                  )}
                </span>
              </button>
            ))}
          </div>
        )}
        {hint && <p className="mt-3 text-sm text-dim">{hint}</p>}
      </div>
    </div>
  );
}
