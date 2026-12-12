"use client";

// The pitch deck's stage: one 1920 × 1080 slide at a time, scaled to the window.
// Keys: arrows, space, PageUp/PageDown (a clicker), 1–9 to jump, F for full screen.
// With print on, every slide is laid out as its own page for the PDF.
import { Children, useCallback, useEffect, useLayoutEffect, useState, type ReactNode } from "react";

export const SLIDE_W = 1920;
export const SLIDE_H = 1080;

// The same fit in CSS alone (tan(atan2()) turns two lengths into a plain ratio), so the first
// slide is on screen at the right size before the page's script has loaded.
const CSS_FIT = `min(tan(atan2(100vw, ${SLIDE_W}px)), tan(atan2(100vh, ${SLIDE_H}px)))`;

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function Deck({ children, print = false }: { children: ReactNode; print?: boolean }) {
  const slides = Children.toArray(children);
  const [index, setIndex] = useState(0);
  const [scale, setScale] = useState<number | null>(null);

  const go = useCallback(
    (to: number) => {
      const next = Math.max(0, Math.min(slides.length - 1, to));
      setIndex(next);
      window.history.replaceState(null, "", `#${next + 1}`);
    },
    [slides.length],
  );

  useIsoLayoutEffect(() => {
    if (print) return;
    const fit = () => setScale(Math.min(window.innerWidth / SLIDE_W, window.innerHeight / SLIDE_H));
    fit();
    const fromHash = Number(window.location.hash.slice(1));
    if (fromHash >= 1 && fromHash <= slides.length) setIndex(fromHash - 1);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [print, slides.length]);

  useEffect(() => {
    if (print) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(e.key)) {
        e.preventDefault();
        go(index + 1);
      } else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(e.key)) {
        e.preventDefault();
        go(index - 1);
      } else if (e.key === "Home") go(0);
      else if (e.key === "End") go(slides.length - 1);
      else if (/^[1-9]$/.test(e.key)) go(Number(e.key) - 1);
      else if (e.key.toLowerCase() === "f") {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index, print, slides.length]);

  if (print) {
    return (
      <div data-print className="deck">
        <style>{`@page { size: ${SLIDE_W}px ${SLIDE_H}px; margin: 0 } html, body { background: white }`}</style>
        {slides.map((slide, i) => (
          <section key={i} data-slide data-active className="relative overflow-hidden bg-paper" style={{ width: SLIDE_W, height: SLIDE_H, breakAfter: "page" }}>
            {slide}
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="deck fixed inset-0 overflow-hidden bg-fog">
      {/* Centred by position, not by a grid: a grid track grows to the slide's 1920 px and stops centring it. */}
      <div
        className="absolute left-1/2 top-1/2 overflow-hidden bg-paper shadow-float"
        style={{ width: SLIDE_W, height: SLIDE_H, transform: `translate(-50%, -50%) scale(${scale ?? CSS_FIT})` }}
      >
        {slides.map((slide, i) => (
          <section key={i} data-slide data-active={i === index ? "" : undefined} aria-hidden={i !== index} className="absolute inset-0" style={{ display: i === index ? "block" : "none" }}>
            {slide}
          </section>
        ))}
      </div>
    </div>
  );
}
