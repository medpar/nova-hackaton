"use client";

// A real circle from the dataset, with the reason behind each arrow.
import { AnimatePresence, motion, useInView } from "motion/react";
import { useRef, useState } from "react";
import type { Link, Member } from "@/lib/types";
import { CircleDiagram, type DiagramGuest } from "./circle-diagram";
import { plain } from "./style";
import { Avatar, cx } from "./ui";

type Props = {
  members: Member[];
  links: Link[];
  highlightId?: string;
  guest?: DiagramGuest | null;
  /** With no guest yet: the member whose need is still open. */
  openFor?: string | null;
  hint?: string;
  caption?: string; // "{{giver}} helps {{receiver}}"
  className?: string;
  size?: number;
};

export function CircleShowcase({ members, links, highlightId, guest, openFor, hint, caption = "{{giver}} helps {{receiver}}", className, size }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "-20% 0px" });
  const [selected, setSelected] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number>(0);
  const shown = selected ?? pinned;
  const pick = (i: number | null) => {
    setSelected(i);
    if (i != null) setPinned(i);
  };
  const link = links[shown];
  const from = members.find((m) => m.id === link?.from);
  const to = members.find((m) => m.id === link?.to);
  const offer = plain(from?.offers.find((o) => o.id === link?.offerId)?.text);
  const need = plain(to?.needs.find((n) => n.id === link?.needId)?.text);

  return (
    <div ref={ref} className={cx("grid items-center gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]", className)}>
      <div className="mx-auto w-full min-w-0 max-w-[720px]">
        {seen && (
          <>
            {/* wide screens: names around the ring */}
            <div className="hidden sm:block">
              <CircleDiagram members={members} links={links} highlightId={highlightId} guest={guest} openFor={openFor} size={size} selected={shown} onSelect={pick} />
            </div>
            {/* phones: the ring alone, names listed under it */}
            <div className="sm:hidden">
              <CircleDiagram members={members} links={links} highlightId={highlightId} guest={guest} openFor={openFor} size={340} compact selected={shown} onSelect={pick} className="mx-auto max-w-[340px]" />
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
      <div className="min-h-[220px] min-w-0" aria-live="polite">
        <AnimatePresence mode="wait">
          {link && from && to && (
            <motion.div
              key={shown}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
            >
              <p className="text-xl font-semibold tracking-tight">
                {caption.replace("{{giver}}", from.name).replace("{{receiver}}", to.name)}
              </p>
              <p className="mt-3 text-[17px] leading-relaxed text-ink">{plain(link.reason)}</p>
              <dl className="mt-6 space-y-4 border-t border-line pt-5 text-[15px] leading-relaxed">
                {offer && (
                  <div>
                    <dt className="text-dim">{from.name} gives</dt>
                    <dd className="mt-0.5">{offer}</dd>
                  </div>
                )}
                {need && (
                  <div>
                    <dt className="text-dim">{to.name} needs</dt>
                    <dd className="mt-0.5">{need}</dd>
                  </div>
                )}
              </dl>
            </motion.div>
          )}
        </AnimatePresence>
        {hint && <p className="mt-6 text-sm text-dim">{hint}</p>}
      </div>
    </div>
  );
}
