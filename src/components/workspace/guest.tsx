"use client";

// The open seat: one member still receives nothing, so the circle looks outside.
// Claude writes the search, Nova Recruiter returns who fits, and the member
// invites the best match. The invitation is kept as a draft; nothing is sent.
import { Check, Search } from "lucide-react";
import { useEffect, useState } from "react";
import type { Guest, Lang, Member } from "@/lib/types";
import { cx, plain } from "../style";
import { Avatar, Button, Dialog, Spinner } from "../ui";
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

const STEP_MS = 850;

export function GuestDialog({ t, lang, open, onClose, guest, member, candidates, invited, onInvite }: Props) {
  // need: what is missing and the search for it. searching: Nova Recruiter is asked. results: who came back.
  const [phase, setPhase] = useState<"need" | "searching" | "results">(invited ? "results" : "need");
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const steps = t.searching.length;
  useEffect(() => {
    if (phase !== "searching") return;
    let at = 0;
    const timer = setInterval(() => {
      at += 1;
      setStep(at);
      if (at >= steps) setPhase("results");
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [phase, steps]);

  const p = guest.profile;
  const act = async (invite: boolean) => {
    setBusy(true);
    try {
      await onInvite(invite);
    } finally {
      setBusy(false);
    }
  };
  const need = (
    <div className="flex items-start gap-3">
      <Avatar id={member.id} name={member.name} size={36} />
      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-amber">{t.need.replace("{{name}}", first(member.name))}</p>
        <p className="mt-0.5 text-[15px] leading-relaxed">{plain(guest.needText)}</p>
      </div>
    </div>
  );
  return (
    <Dialog open={open} onClose={onClose} title={t.title} wide>
      {phase !== "results" ? (
        <div className="space-y-5">
          {need}
          <div className="rounded-2xl bg-fog p-4">
            <p className="text-[13px] font-semibold text-dim">{t.query}</p>
            <p className="mt-1.5 text-sm leading-relaxed">{guest.search.query}</p>
          </div>
          {phase === "need" ? (
            <Button
              onClick={() => {
                setStep(0);
                setPhase("searching");
              }}
            >
              <Search size={16} />
              {t.search}
            </Button>
          ) : (
            <ol className="space-y-2.5" aria-live="polite">
              {t.searching.map((label, i) => (
                <li key={label} className={cx("flex items-center gap-3 text-[15px] transition-colors duration-300", i > step ? "text-faint" : i === step ? "font-medium text-ink" : "text-dim")}>
                  <span className="grid size-5 place-items-center">
                    {i < step ? <Check size={16} className="text-nova-deep" /> : i === step ? <Spinner /> : <i className="size-1.5 rounded-full bg-line-strong" />}
                  </span>
                  {label}
                </li>
              ))}
            </ol>
          )}
        </div>
      ) : (
        <div className="animate-fade space-y-5">
          {need}
          <div className="grid gap-5 sm:grid-cols-[15rem_1fr]">
            <div>
              <p className="mb-2 text-[13px] text-dim">
                <b className="font-semibold text-ink">{t.source}</b> ·{" "}
                {t.results.replace("{{total}}", (guest.search.total ?? candidates.length).toLocaleString(lang)).replace("{{n}}", String(candidates.length))}
              </p>
              <ul className="space-y-1">
                {candidates.map((c) => {
                  const pick = c.id === p.profileId;
                  return (
                    <li key={c.id} className={cx("flex items-center gap-2.5 rounded-xl p-2", pick ? "bg-amber-wash" : "opacity-60")}>
                      <Avatar id={c.id} name={c.name} size={30} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{c.name}</span>
                        <span className="block truncate text-xs text-dim">{c.title}</span>
                      </span>
                      {c.match != null && <span className="text-xs font-medium tabular-nums">{c.match}%</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="min-w-0 space-y-4">
              <div className="flex items-center gap-3">
                <Avatar id={p.profileId} name={p.name} size={46} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-semibold">
                    {p.name}
                    <span className="rounded-full bg-amber-wash px-2 py-0.5 text-[11px] font-medium text-amber">{t.pick}</span>
                  </p>
                  <p className="truncate text-sm text-dim">
                    {p.title} · {p.latestCompany} · {p.location}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-[13px] font-semibold text-dim">{t.why}</p>
                <p className="mt-1 text-sm leading-relaxed">{plain(guest.reason)}</p>
              </div>
              <div>
                <p className="text-[13px] font-semibold text-dim">{t.invitation}</p>
                <p className="mt-1 max-h-32 overflow-y-auto rounded-2xl bg-fog p-3.5 text-sm leading-relaxed">{guest.invitation}</p>
              </div>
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
          </div>
        </div>
      )}
    </Dialog>
  );
}
