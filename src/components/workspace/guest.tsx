"use client";

// The open seat: one member still receives nothing, so the circle looks outside.
// Claude writes the search, Nova Recruiter returns who fits, and the member
// invites the best match. The invitation is kept as a draft; nothing is sent.
import { Check, ChevronRight, Search, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import type { Guest, Lang, Member } from "@/lib/types";
import { cx } from "../style";
import { Avatar, Button, Dialog } from "../ui";
import { first, type AppCopy } from "./circle";

/** One row of the saved Nova Recruiter search. */
export type Candidate = { id: string; name: string; title: string; location: string; years: number | null; match: number | null };

type Props = {
  t: AppCopy["guest"];
  lang: Lang;
  open: boolean;
  onClose: () => void;
  guest: Guest;
  /** The member whose need the guest would cover. */
  member: Member;
  candidates: Candidate[];
  invited: boolean;
  onInvite: (invite: boolean) => Promise<void>;
};

const SEARCH_MS = 2600;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => {
  const a = clamp(v);
  return a * a * (3 - 2 * a);
};

export function GuestDialog({ t, lang, open, onClose, guest, member, candidates, invited, onInvite }: Props) {
  // need: the search Claude wrote. searching: Nova Recruiter is asked. results: who came back.
  const [phase, setPhase] = useState<"need" | "searching" | "results">(invited ? "results" : "need");
  // How far the search is, 0 to 1. Drawn frame by frame, so it also moves where the system asks for less motion.
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (phase !== "searching") return;
    const from = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const k = clamp((now - from) / SEARCH_MS);
      setProgress(k);
      if (k < 1) frame = requestAnimationFrame(tick);
      else setPhase("results");
    });
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  const p = guest.profile;
  const total = guest.search.total ?? candidates.length;
  const act = async (invite: boolean) => {
    setBusy(true);
    try {
      await onInvite(invite);
      // The dialog steps aside: the guest is walking into the room behind it.
      if (invite) onClose();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onClose={onClose} title={t.title}>
      {phase === "need" && (
        <div className="space-y-5 pt-1">
          <div className="rounded-2xl bg-fog p-4">
            <p className="flex items-center gap-1.5 text-[13px] font-semibold text-dim">
              <Sparkles size={14} className="text-nova-deep" />
              {t.query}
            </p>
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed">{guest.search.query}</p>
          </div>
          <Button
            className="w-full"
            onClick={() => {
              setProgress(0);
              setPhase("searching");
            }}
          >
            <Search size={16} />
            {t.search}
          </Button>
        </div>
      )}
      {phase === "searching" && <Searching t={t} lang={lang} progress={progress} member={member} candidates={candidates} pickId={p.profileId} total={total} />}
      {phase === "results" && (
        <div className="animate-fade space-y-4 pt-1">
          <p className="text-[13px] text-dim">
            <b className="font-semibold text-ink">{t.source}</b> · {t.results.replace("{{total}}", total.toLocaleString(lang)).replace("{{n}}", String(candidates.length))}
          </p>
          <div className="flex items-center gap-3.5 rounded-2xl bg-amber-wash p-4">
            <Avatar id={p.profileId} name={p.name} size={50} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 font-semibold">
                <span className="truncate">{p.name}</span>
                <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-amber">{t.pick}</span>
              </p>
              <p className="truncate text-sm text-dim">{p.title}</p>
              <p className="truncate text-sm text-dim">
                {p.latestCompany} · {p.location}
              </p>
            </div>
            {p.matchPercentage != null && (
              <p className="shrink-0 text-right leading-tight">
                <span className="block text-xl font-semibold tabular-nums">{p.matchPercentage}%</span>
                <span className="block text-[11px] text-dim">{t.match}</span>
              </p>
            )}
          </div>
          {/* the rest of what Nova Recruiter returned, as faces: the pick is the one that matters */}
          <ul className="flex items-center gap-4 px-1">
            {candidates
              .filter((c) => c.id !== p.profileId)
              .map((c) => (
                <li key={c.id} title={`${c.name} · ${c.title}`} className="flex items-center gap-1.5 opacity-70">
                  <Avatar id={c.id} name={c.name} size={26} />
                  {c.match != null && <span className="text-xs font-medium tabular-nums text-dim">{c.match}%</span>}
                </li>
              ))}
          </ul>
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center gap-1 text-[13px] font-semibold text-dim [&::-webkit-details-marker]:hidden">
              <ChevronRight size={14} className="transition-transform group-open:rotate-90" />
              {t.invitation}
            </summary>
            <p className="mt-2 max-h-36 overflow-y-auto rounded-2xl bg-fog p-3.5 text-sm leading-relaxed">{guest.invitation}</p>
          </details>
          <div className="flex items-center gap-3">
            {invited ? (
              <>
                <span className="flex h-10 items-center gap-2 rounded-full bg-nova-wash px-4 text-sm font-medium text-nova-deep">
                  <Check size={16} />
                  {t.invited}
                </span>
                <Button variant="ghost" size="sm" busy={busy} onClick={() => act(false)}>
                  {t.undo}
                </Button>
              </>
            ) : (
              <Button busy={busy} onClick={() => act(true)}>
                {t.invite.replace("{{name}}", first(p.name))}
              </Button>
            )}
            <p className="text-xs text-faint">{t.note}</p>
          </div>
        </div>
      )}
    </Dialog>
  );
}

type SearchingProps = Pick<Props, "t" | "lang" | "member" | "candidates"> & { progress: number; pickId: string; total: number };

const ORBIT = 78; // px from the member to the faces around them

/** The search as a picture: the member in the middle, the profiles Nova Recruiter returns landing around them, then the best one picked out. */
function Searching({ t, lang, progress, member, candidates, pickId, total }: SearchingProps) {
  const step = progress < 0.3 ? 0 : progress < 0.7 ? 1 : 2;
  const found = Math.round(total * ease((progress - 0.3) / 0.4));
  const ranked = ease((progress - 0.72) / 0.16);
  return (
    <div className="pt-2">
      <div className="relative mx-auto h-[13.5rem] w-full max-w-[18rem]">
        {/* rings going out from the member: the search reaching further */}
        {[0, 1, 2].map((i) => {
          const k = (progress * 3.2 + i / 3) % 1;
          return (
            <span
              key={i}
              className="absolute left-1/2 top-1/2 rounded-full border border-nova"
              style={{ width: 2 * (30 + k * 74), height: 2 * (30 + k * 74), transform: "translate(-50%, -50%)", opacity: 0.5 * (1 - k) * (1 - ranked) }}
            />
          );
        })}
        <span className="absolute left-1/2 top-1/2 rounded-full border border-dashed border-line-strong" style={{ width: 2 * ORBIT, height: 2 * ORBIT, transform: "translate(-50%, -50%)" }} />
        <span className="absolute left-1/2 top-1/2 rounded-full bg-white p-1 shadow-float" style={{ transform: "translate(-50%, -50%)" }}>
          <Avatar id={member.id} name={member.name} size={46} />
        </span>
        {candidates.map((c, i) => {
          const angle = -Math.PI / 2 + (i * 2 * Math.PI) / candidates.length;
          const seen = ease((progress - (0.34 + i * 0.065)) / 0.09);
          const pick = c.id === pickId;
          return (
            <span
              key={c.id}
              className="absolute left-1/2 top-1/2 flex flex-col items-center"
              style={{
                transform: `translate(-50%, -50%) translate(${Math.cos(angle) * ORBIT}px, ${Math.sin(angle) * ORBIT}px) scale(${(0.6 + 0.4 * seen) * (pick ? 1 + 0.18 * ranked : 1 - 0.08 * ranked)})`,
                opacity: seen * (pick ? 1 : 1 - 0.55 * ranked),
              }}
            >
              <span className="rounded-full bg-white p-0.5 shadow-float" style={pick ? { boxShadow: `0 0 0 ${2.5 * ranked}px var(--color-amber)` } : undefined}>
                <Avatar id={c.id} name={c.name} size={34} />
              </span>
              {c.match != null && (
                <span className={cx("absolute top-full mt-0.5 text-[11px] font-semibold tabular-nums", pick ? "text-amber" : "text-dim")} style={{ opacity: ranked }}>
                  {c.match}%
                </span>
              )}
            </span>
          );
        })}
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <p className="text-[15px] font-medium" aria-live="polite">
          {t.searching[step]}
        </p>
        <p className="text-[13px] tabular-nums text-dim" style={{ opacity: step > 0 ? 1 : 0 }}>
          {t.profiles.replace("{{n}}", found.toLocaleString(lang))}
        </p>
      </div>
      <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-fog">
        <div className="h-full rounded-full bg-nova" style={{ width: `${progress * 100}%` }} />
      </div>
    </div>
  );
}
