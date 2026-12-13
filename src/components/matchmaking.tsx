"use client";

// The wait between the interview and the house: each placement step spins while
// it runs and draws its tick when it is done, a line joins them as they
// complete, and the circle's name arrives at the end. The spinners and the line
// move with reduced motion on too: they are progress, not decoration.
import { AnimatePresence, motion } from "motion/react";
import { Orb } from "./orb";
import { cx } from "./style";

type Props = {
  steps: string[];
  /** Index of the step in progress; `steps.length` when every step is done. */
  step: number;
  /** Shown once every step is done: the line above the circle's name, and the name. */
  doneLabel: string;
  circleName?: string | null;
};

const ROW = 44; // px between two steps, so the joining line can be measured without the DOM

function Mark({ state }: { state: "todo" | "now" | "done" }) {
  return (
    <span className="relative grid size-6 shrink-0 place-items-center">
      {/* resting ring */}
      <span
        className={cx(
          "absolute inset-0 rounded-full border-[1.5px] transition-colors duration-300",
          state === "todo" ? "border-line-strong bg-mist" : state === "now" ? "border-line bg-white" : "border-nova-deep bg-nova-deep",
        )}
      />
      {state === "now" && (
        <svg viewBox="0 0 24 24" className="keep-spinning absolute inset-0 size-6 animate-spin text-nova-deep [animation-duration:0.9s]" aria-hidden>
          <circle cx="12" cy="12" r="11.25" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="22 50" />
        </svg>
      )}
      {state === "done" && (
        <motion.svg viewBox="0 0 24 24" className="relative size-6 text-white" initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 520, damping: 22 }} aria-hidden>
          <motion.path
            d="M7.2 12.4 10.6 15.8 16.9 8.8"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.28, ease: "easeOut", delay: 0.05 }}
          />
        </motion.svg>
      )}
    </span>
  );
}

export function Matchmaking({ steps, step, doneLabel, circleName }: Props) {
  const finished = step >= steps.length;
  const progress = Math.min(step, steps.length - 1) * ROW;
  return (
    <div className="grid min-h-dvh place-items-center bg-mist px-6">
      <div className="flex w-full max-w-sm flex-col items-center">
        <Orb state={finished ? "speaking" : "thinking"} className="size-36" />
        <ol className="relative mt-12 w-max max-w-full" aria-live="polite">
          {/* the line that joins the steps, filling as they complete */}
          <span className="absolute left-[11.25px] top-3 w-[1.5px] rounded-full bg-line-strong" style={{ height: (steps.length - 1) * ROW }} />
          <motion.span
            className="absolute left-[11.25px] top-3 w-[1.5px] origin-top rounded-full bg-nova-deep"
            style={{ height: (steps.length - 1) * ROW }}
            initial={false}
            animate={{ scaleY: steps.length > 1 ? progress / ((steps.length - 1) * ROW) : 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          />
          {steps.map((label, i) => {
            const state = i < step ? "done" : i === step ? "now" : "todo";
            return (
              <li key={label} className="relative flex items-center gap-3.5" style={{ height: ROW }}>
                <Mark state={state} />
                <span
                  className={cx(
                    "whitespace-nowrap text-[17px] leading-none transition-colors duration-300",
                    state === "todo" ? "text-faint" : state === "now" ? "font-medium text-ink" : "text-dim",
                  )}
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
        <div className="mt-8 h-16 text-center">
          <AnimatePresence>
            {finished && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}>
                <p className="text-sm text-dim">{doneLabel}</p>
                {circleName && <p className="mt-1.5 text-xl font-semibold tracking-tight">{circleName}</p>}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
