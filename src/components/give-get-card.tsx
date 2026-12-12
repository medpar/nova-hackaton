"use client";

// The give/get card: what a member needs and what they can give.
import { AnimatePresence, motion } from "motion/react";
import type { Member } from "@/lib/types";
import { cx, plain } from "./style";
import { Avatar } from "./ui";

type Props = {
  member: Pick<Member, "id" | "name" | "role" | "city" | "headline" | "needs" | "offers"> | null;
  needsLabel: string;
  givesLabel: string;
  empty?: string;
  /** How the person is named before they give a name. */
  you?: string;
  /** Short facts shown under the name. When given, they stand in for the role line and the headline, which say the same. */
  facts?: React.ReactNode;
  className?: string;
};

function Items({ items, tone }: { items: { id: string; text: string }[]; tone: "need" | "give" }) {
  return (
    <ul className="mt-2.5 space-y-2">
      <AnimatePresence initial={false}>
        {items.map((it) => (
          <motion.li
            key={it.id}
            layout
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className={cx(
              "rounded-xl px-3.5 py-2.5 text-[15px] leading-snug",
              tone === "need" ? "bg-fog text-ink" : "bg-nova-wash text-ink",
            )}
          >
            {plain(it.text)}
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}

export function GiveGetCard({ member, needsLabel, givesLabel, empty, you = "You", facts, className }: Props) {
  const blank = !member || (member.needs.length === 0 && member.offers.length === 0 && !member.role);
  return (
    <div className={className}>
      {member && (member.role || member.headline || facts) && (
        <motion.div layout className={cx("flex gap-3", facts ? "items-center" : "items-start")}>
          <Avatar id={member.id} name={member.name || you} size={facts ? 36 : 44} />
          <div className="min-w-0">
            <p className="font-semibold leading-tight">{member.name || you}</p>
            {!facts && <p className="mt-0.5 text-sm leading-snug text-dim">{[member.role, member.city].filter(Boolean).join(", ")}</p>}
          </div>
        </motion.div>
      )}
      {facts ? <div className="mt-3">{facts}</div> : member?.headline && <p className="mt-3 text-[15px] leading-relaxed text-dim">{plain(member.headline)}</p>}
      {blank && empty && <p className="text-[15px] leading-relaxed text-dim">{empty}</p>}
      {member && member.needs.length > 0 && (
        <motion.section layout className="mt-5">
          <h3 className="text-[13px] font-medium text-dim">{needsLabel}</h3>
          <Items items={member.needs} tone="need" />
        </motion.section>
      )}
      {member && member.offers.length > 0 && (
        <motion.section layout className="mt-5">
          <h3 className="text-[13px] font-medium text-nova-deep">{givesLabel}</h3>
          <Items items={member.offers} tone="give" />
        </motion.section>
      )}
    </div>
  );
}
