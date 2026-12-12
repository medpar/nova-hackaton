"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, Minimize2 } from "lucide-react";
import { Avatar, Wordmark, cx } from "@/components/ui";
import type pitchData from "../../../data/pitch.json";
import { MarketOrbitsDiagram, ProductOrbitDiagram } from "./SlideVisuals";

export type PitchData = typeof pitchData;

const TOTAL = 5;

function SlideChrome({ index, brand }: { index: number; brand: string }) {
  return (
    <>
      <div className="pointer-events-none absolute right-24 top-10 flex items-center gap-3 text-ink">
        <Wordmark className="text-[20px]" />
      </div>
      <div className="pointer-events-none absolute bottom-10 right-24 tabular text-[18px] font-medium text-dim" aria-hidden>
        {index + 1} / {TOTAL}
      </div>
      <span className="sr-only">
        {brand} slide {index + 1} of {TOTAL}
      </span>
    </>
  );
}

function SlideCanvas({
  index,
  data,
  animate,
}: {
  index: number;
  data: PitchData;
  animate: boolean;
}) {
  const { brand, slides } = data;

  if (index === 0) {
    const s = slides.problem;
    return (
      <section aria-label={s.title} className="relative flex h-full w-full flex-col justify-center bg-paper px-24 py-20 text-ink">
        <SlideChrome index={0} brand={brand} />
        <div className="grid grid-cols-12 items-center gap-16">
          <div className="col-span-6">
            <h1 className="text-[76px] font-semibold leading-[0.98] tracking-[-0.045em] text-ink">
              <span className="block">{s.headlineLines[0]}</span>
              <span className={cx("mt-2 block text-nova-deep", animate && "animate-rise [animation-delay:280ms]")}>
                {s.headlineLines[1]}
              </span>
            </h1>
            <p className="mt-10 max-w-[34ch] text-[24px] leading-[1.4] text-dim">{s.sub}</p>
          </div>

          <div className="col-span-6 space-y-14 pl-4">
            {s.bars.map((pair, idx) => (
              <div key={idx} className="space-y-6">
                <div>
                  <div className="mb-2.5 flex items-baseline justify-between gap-4">
                    <span className={cx("tabular text-[24px] font-semibold tracking-[-0.02em]", pair.primary.tone === "teal" ? "text-nova-deep" : "text-ink")}>
                      {pair.primary.value}
                    </span>
                    <span className="text-[18px] text-dim">{pair.primary.label}</span>
                  </div>
                  <div className="h-3.5 w-full overflow-hidden rounded-full bg-fog">
                    <div
                      className={cx("h-full rounded-full", pair.primary.tone === "teal" ? "bg-nova" : "bg-[#c8c8ce]")}
                      style={{ width: `${pair.primary.pct}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2.5 flex items-baseline justify-between gap-4">
                    <span className="tabular text-[24px] font-semibold tracking-[-0.02em] text-ink">{pair.secondary.value}</span>
                    <span className="text-[18px] text-dim">{pair.secondary.label}</span>
                  </div>
                  <div className="h-3.5 w-full overflow-hidden rounded-full bg-fog">
                    <div className="h-full rounded-full bg-ink" style={{ width: `${pair.secondary.pct}%` }} />
                  </div>
                </div>
              </div>
            ))}

            <p className="border-t border-line pt-6 text-[18px] leading-relaxed text-dim">{s.footnote}</p>
          </div>
        </div>
      </section>
    );
  }

  if (index === 1) {
    const s = slides.user;
    return (
      <section aria-label={s.title} className="relative flex h-full w-full flex-col justify-between bg-paper px-24 pb-20 pt-20 text-ink">
        <SlideChrome index={1} brand={brand} />
        <h1 className="max-w-[22ch] text-[56px] font-semibold leading-[1.06] tracking-[-0.035em] text-ink">{s.headline}</h1>

        <figure className="my-auto max-w-[1160px]">
          <blockquote className="text-[34px] font-medium leading-[1.34] tracking-[-0.02em] text-ink">{s.quote}</blockquote>
          <figcaption className="mt-7 flex items-center gap-4 text-[18px] text-dim">
            <Avatar id={s.person.id} name={s.person.name} size={44} />
            <span>{s.person.attribution}</span>
          </figcaption>
        </figure>

        <div>
          <div className="grid grid-cols-2 gap-16">
            <div className="border-t border-line-strong pt-5">
              <p className="text-[18px] font-medium text-dim">{s.needsLabel}</p>
              <p className="mt-2.5 text-[24px] leading-[1.38] text-ink">{s.needsText}</p>
            </div>
            <div className="border-t border-line-strong pt-5">
              <p className="text-[18px] font-medium text-nova-deep">{s.givesLabel}</p>
              <p className="mt-2.5 text-[24px] leading-[1.38] text-ink">{s.givesText}</p>
            </div>
          </div>
          <p className="mt-8 text-[18px] text-dim">{s.context}</p>
        </div>
      </section>
    );
  }

  if (index === 2) {
    const s = slides.product;
    return (
      <section aria-label={s.title} className="relative flex h-full w-full flex-col justify-center bg-paper px-24 py-16 text-ink">
        <SlideChrome index={2} brand={brand} />
        <div className="grid grid-cols-12 items-center gap-12">
          <div className="col-span-5 flex flex-col justify-between">
            <div>
              <h1 className="text-[56px] font-semibold leading-[1.05] tracking-[-0.035em] text-ink">{s.headline}</h1>
              <p className="mt-8 text-[24px] font-medium leading-[1.42] text-ink">{s.lines[0]}</p>
              <p className="mt-5 text-[24px] leading-[1.42] text-dim">{s.lines[1]}</p>
            </div>
            <p className="mt-14 border-t border-line-strong pt-6 tabular text-[18px] font-medium text-ink">{s.proof}</p>
          </div>
          <div className="col-span-7 pl-4">
            <ProductOrbitDiagram labels={s.diagram} animate={animate} className="mx-auto max-h-[720px]" />
          </div>
        </div>
      </section>
    );
  }

  if (index === 3) {
    const s = slides.business;
    return (
      <section aria-label={s.title} className="relative flex h-full w-full flex-col justify-center bg-paper px-24 py-16 text-ink">
        <SlideChrome index={3} brand={brand} />
        <div className="grid grid-cols-12 items-center gap-12">
          <div className="col-span-6">
            <h1 className="max-w-[16ch] text-[56px] font-semibold leading-[1.05] tracking-[-0.035em] text-ink">{s.headline}</h1>

            <div className="mt-10">
              <p className="tabular text-[56px] font-semibold leading-none tracking-[-0.04em] text-ink">{s.heroStat}</p>
              <p className="mt-3 text-[24px] leading-[1.38] text-dim">{s.heroSub}</p>
            </div>

            <div className="mt-12 space-y-8">
              {s.rows.map((r) => (
                <div key={r.label} className="border-t border-line-strong pt-5">
                  <p className={cx("text-[18px] font-medium", r.accent ? "text-nova-deep" : "text-dim")}>{r.label}</p>
                  <p className="mt-2 max-w-[40ch] text-[24px] leading-[1.38] text-ink">{r.body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="col-span-6 pl-4">
            <MarketOrbitsDiagram labels={s.orbits} animate={animate} className="mx-auto max-h-[680px]" />
          </div>
        </div>
      </section>
    );
  }

  const s = slides.next;
  return (
    <section aria-label={s.title} className="relative flex h-full w-full flex-col justify-between bg-paper px-24 pb-14 pt-24 text-ink">
      <SlideChrome index={4} brand={brand} />
      <div className="grid grid-cols-12 items-center gap-14">
        <div className="col-span-5">
          <h1 className="max-w-[14ch] text-[56px] font-semibold leading-[1.05] tracking-[-0.035em] text-ink">{s.headline}</h1>
          <div className="mt-10 space-y-7">
            {s.rows.map((r) => (
              <div key={r.horizon} className="border-t border-line-strong pt-4">
                <p className={cx("text-[18px] font-medium", r.accent ? "text-nova-deep" : "text-dim")}>{r.horizon}</p>
                <p className="mt-1.5 text-[24px] leading-[1.36] text-ink">{r.body}</p>
              </div>
            ))}
          </div>
        </div>

        <figure className="col-span-7 mt-3">
          <div className="overflow-hidden rounded-[20px] border border-line-strong bg-mist shadow-float">
            <Image
              src={s.screenshot}
              alt={s.screenshotAlt}
              width={2880}
              height={1800}
              priority
              unoptimized
              className="block aspect-[16/10] w-full object-cover object-top"
            />
          </div>
          <figcaption className="mt-4 text-[18px] text-dim">{s.screenshotCaption}</figcaption>
        </figure>
      </div>

      <p className="border-t border-line pt-6 text-[34px] font-semibold tracking-[-0.03em] text-ink">
        {s.closingLead} <span className="text-nova-deep">{s.closingBrand}</span> {s.closingRest}
      </p>
    </section>
  );
}

/** Mobile-friendly linear presentation stack for viewports below 768px so no text clips or overflows. */
function MobileStack({ data }: { data: PitchData }) {
  const { slides } = data;
  return (
    <div className="space-y-12 px-6 py-8 md:hidden print:hidden">
      <header className="flex items-center justify-between border-b border-line pb-4">
        <Wordmark className="text-lg text-ink" />
        <span className="tabular text-sm text-dim">5 slides</span>
      </header>

      <section className="space-y-6 border-b border-line pb-10">
        <h1 className="text-4xl font-semibold leading-[1.04] tracking-[-0.035em]">
          <span className="block">{slides.problem.headlineLines[0]}</span>
          <span className="mt-1 block text-nova-deep">{slides.problem.headlineLines[1]}</span>
        </h1>
        <p className="text-lg text-dim">{slides.problem.sub}</p>
        <div className="space-y-6 pt-2">
          {slides.problem.bars.map((pair, idx) => (
            <div key={idx} className="space-y-3">
              <div>
                <div className="mb-1.5 flex items-baseline justify-between gap-3">
                  <span className={cx("tabular text-lg font-semibold", pair.primary.tone === "teal" && "text-nova-deep")}>
                    {pair.primary.value}
                  </span>
                  <span className="text-sm text-dim">{pair.primary.label}</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-fog">
                  <div
                    className={cx("h-full rounded-full", pair.primary.tone === "teal" ? "bg-nova" : "bg-[#c8c8ce]")}
                    style={{ width: `${pair.primary.pct}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="mb-1.5 flex items-baseline justify-between gap-3">
                  <span className="tabular text-lg font-semibold">{pair.secondary.value}</span>
                  <span className="text-sm text-dim">{pair.secondary.label}</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-fog">
                  <div className="h-full rounded-full bg-ink" style={{ width: `${pair.secondary.pct}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>
        <p className="text-sm text-dim">{slides.problem.footnote}</p>
      </section>

      <section className="space-y-6 border-b border-line pb-10">
        <h2 className="text-3xl font-semibold leading-[1.08] tracking-[-0.03em]">{slides.user.headline}</h2>
        <blockquote className="text-xl font-medium leading-snug">{slides.user.quote}</blockquote>
        <div className="flex items-center gap-3 text-sm text-dim">
          <Avatar id={slides.user.person.id} name={slides.user.person.name} size={36} />
          <span>{slides.user.person.attribution}</span>
        </div>
        <div className="grid gap-5 pt-2">
          <div className="border-t border-line-strong pt-3">
            <p className="text-sm font-medium text-dim">{slides.user.needsLabel}</p>
            <p className="mt-1 text-base">{slides.user.needsText}</p>
          </div>
          <div className="border-t border-line-strong pt-3">
            <p className="text-sm font-medium text-nova-deep">{slides.user.givesLabel}</p>
            <p className="mt-1 text-base">{slides.user.givesText}</p>
          </div>
        </div>
        <p className="text-sm text-dim">{slides.user.context}</p>
      </section>

      <section className="space-y-6 border-b border-line pb-10">
        <h2 className="text-3xl font-semibold leading-[1.08] tracking-[-0.03em]">{slides.product.headline}</h2>
        <p className="text-base font-medium">{slides.product.lines[0]}</p>
        <p className="text-base text-dim">{slides.product.lines[1]}</p>
        <ProductOrbitDiagram labels={slides.product.diagram} animate={false} className="py-2" />
        <p className="border-t border-line-strong pt-4 tabular text-sm font-medium">{slides.product.proof}</p>
      </section>

      <section className="space-y-6 border-b border-line pb-10">
        <h2 className="text-3xl font-semibold leading-[1.08] tracking-[-0.03em]">{slides.business.headline}</h2>
        <div>
          <p className="tabular text-4xl font-semibold tracking-[-0.03em]">{slides.business.heroStat}</p>
          <p className="mt-1 text-base text-dim">{slides.business.heroSub}</p>
        </div>
        {slides.business.rows.map((r) => (
          <div key={r.label} className="border-t border-line-strong pt-3">
            <p className={cx("text-sm font-medium", r.accent ? "text-nova-deep" : "text-dim")}>{r.label}</p>
            <p className="mt-1 text-base">{r.body}</p>
          </div>
        ))}
        <MarketOrbitsDiagram labels={slides.business.orbits} animate={false} className="mx-auto max-w-[340px]" />
      </section>

      <section className="space-y-6 pb-8">
        <h2 className="text-3xl font-semibold leading-[1.08] tracking-[-0.03em]">{slides.next.headline}</h2>
        {slides.next.rows.map((r) => (
          <div key={r.horizon} className="border-t border-line-strong pt-3">
            <p className={cx("text-sm font-medium", r.accent ? "text-nova-deep" : "text-dim")}>{r.horizon}</p>
            <p className="mt-1 text-base">{r.body}</p>
          </div>
        ))}
        <figure>
          <Image
            src={slides.next.screenshot}
            alt={slides.next.screenshotAlt}
            width={2880}
            height={1800}
            priority
            unoptimized
            className="block aspect-[16/10] w-full rounded-2xl border border-line-strong object-cover object-top"
          />
          <figcaption className="mt-2 text-sm text-dim">{slides.next.screenshotCaption}</figcaption>
        </figure>
        <p className="border-t border-line pt-4 text-xl font-semibold tracking-tight">
          {slides.next.closingLead} <span className="text-nova-deep">{slides.next.closingBrand}</span> {slides.next.closingRest}
        </p>
      </section>
    </div>
  );
}

export function PitchDeck({ data }: { data: PitchData }) {
  const [slide, setSlide] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [scale, setScale] = useState(1);
  const stageHostRef = useRef<HTMLDivElement>(null);

  const next = useCallback(() => setSlide((s) => Math.min(TOTAL - 1, s + 1)), []);
  const prev = useCallback(() => setSlide((s) => Math.max(0, s - 1)), []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      // Fullscreen may be declined by browser context.
    }
  }, []);

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.code === "Space") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        prev();
      } else if (e.key === "Home") {
        e.preventDefault();
        setSlide(0);
      } else if (e.key === "End") {
        e.preventDefault();
        setSlide(TOTAL - 1);
      } else if (/^[1-5]$/.test(e.key)) {
        setSlide(Number(e.key) - 1);
      } else if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        void toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, toggleFullscreen]);

  // Scale the 1600x900 canvas uniformly to fit any desktop/projector viewport cleanly.
  useEffect(() => {
    const host = stageHostRef.current;
    if (!host) return;
    const measure = () => {
      const pad = fullscreen ? 0 : 32;
      const w = Math.max(320, host.clientWidth - pad);
      const h = Math.max(180, host.clientHeight - pad);
      setScale(Math.min(w / 1600, h / 900));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    measure();
    return () => ro.disconnect();
  }, [fullscreen]);

  return (
    <main className="min-h-dvh bg-paper text-ink">
      {/* Desktop & projector 16:9 interactive stage */}
      <div
        ref={stageHostRef}
        className={cx(
          "pitch-stage-shell hidden h-dvh w-full items-center justify-center overflow-hidden md:flex",
          fullscreen ? "bg-paper" : "bg-mist",
        )}
      >
        <div
          className={cx("relative shrink-0 overflow-hidden bg-paper", !fullscreen && "rounded-2xl border border-line shadow-pop")}
          style={{ width: 1600 * scale, height: 900 * scale }}
        >
          <div className="origin-top-left" style={{ width: 1600, height: 900, transform: `scale(${scale})` }}>
            <SlideCanvas index={slide} data={data} animate />
          </div>
        </div>

        {/* Quiet stage controls */}
        <nav
          aria-label="Slide navigation"
          className="fixed bottom-5 left-5 z-30 flex items-center gap-1 rounded-full border border-line bg-paper/90 p-1.5 shadow-float backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={prev}
            disabled={slide === 0}
            aria-label="Previous slide"
            className="grid size-8 place-items-center rounded-full text-ink transition-colors duration-150 hover:bg-fog disabled:opacity-35"
          >
            <ChevronLeft className="size-4" />
          </button>
          <div className="flex items-center gap-1 px-1" role="tablist" aria-label="Slides">
            {[0, 1, 2, 3, 4].map((i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={slide === i}
                aria-label={`Slide ${i + 1}`}
                onClick={() => setSlide(i)}
                className={cx(
                  "h-7 min-w-7 rounded-full px-2 tabular text-[13px] font-medium transition-colors duration-150",
                  slide === i ? "bg-ink text-white" : "text-dim hover:bg-fog hover:text-ink",
                )}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={next}
            disabled={slide === TOTAL - 1}
            aria-label="Next slide"
            className="grid size-8 place-items-center rounded-full text-ink transition-colors duration-150 hover:bg-fog disabled:opacity-35"
          >
            <ChevronRight className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
            className="ml-1 grid size-8 place-items-center rounded-full border-l border-line pl-1 text-dim transition-colors duration-150 hover:text-ink"
          >
            {fullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </button>
        </nav>
      </div>

      {/* Narrow viewports */}
      <MobileStack data={data} />

      {/* Print / PDF layout: 5 crisp 16:9 pages rendered at full 1600x900 scale */}
      <div className="pitch-print-deck hidden">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="pitch-print-page">
            <div className="origin-top-left" style={{ width: 1600, height: 900, transform: "scale(0.96)" }}>
              <SlideCanvas index={i} data={data} animate={false} />
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
