"use client";

// The landing page's centrepiece: the interviewer's orb with members in orbit.
// Clicking it plays the interviewer's real opening line.
import { Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Orb } from "./orb";
import { Avatar, cx } from "./ui";

type Person = { id: string; name: string };

export function HeroOrb({ people, hint, audio: src = "/audio/tessa-hello.mp3", className }: { people: Person[]; hint: string; audio?: string; className?: string }) {
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const analyser = useRef<AnalyserNode | null>(null);
  const bins = useRef<Uint8Array<ArrayBuffer> | null>(null);

  useEffect(() => () => audio.current?.pause(), []);

  const toggle = async () => {
    let a = audio.current;
    if (!a) {
      a = new Audio(src);
      a.onended = () => setPlaying(false);
      audio.current = a;
      try {
        const ctx = new AudioContext();
        const node = ctx.createAnalyser();
        node.fftSize = 128;
        ctx.createMediaElementSource(a).connect(node);
        node.connect(ctx.destination);
        analyser.current = node;
        bins.current = new Uint8Array(node.frequencyBinCount);
      } catch {
        // No Web Audio: the clip still plays, the orb just moves on its own.
      }
    }
    if (playing) {
      a.pause();
      a.currentTime = 0;
      setPlaying(false);
      return;
    }
    try {
      await a.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
    }
  };

  const levels = useCallback(() => {
    const node = analyser.current;
    const data = bins.current;
    if (!node || !data) return { input: 0, output: 0 };
    node.getByteFrequencyData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) sum += data[i];
    return { input: 0, output: Math.min(1, sum / data.length / 80) };
  }, []);

  const n = people.length;
  return (
    <div className={cx("relative aspect-square", className)}>
      {/* the orbit */}
      <div className="absolute inset-0 rounded-full border border-dashed border-line-strong" />
      <div className="absolute inset-0 animate-orbit">
        {people.map((p, i) => {
          const a = (i / n) * Math.PI * 2 + 0.6;
          return (
            <div
              key={p.id}
              className="absolute"
              style={{ left: `${(50 + 50 * Math.cos(a)).toFixed(2)}%`, top: `${(50 + 50 * Math.sin(a)).toFixed(2)}%`, transform: "translate(-50%, -50%)" }}
            >
              <div className="animate-orbit rounded-full bg-white p-1 shadow-float" style={{ animationDirection: "reverse" }}>
                <Avatar id={p.id} name={p.name} size={44} />
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={toggle}
        aria-label={hint}
        aria-pressed={playing}
        className="group absolute inset-[17%] cursor-pointer rounded-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03] active:scale-[0.98]"
      >
        <Orb state={playing ? "speaking" : "idle"} levels={levels} className="size-full" />
        <span
          className={cx(
            "absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-ink shadow-float backdrop-blur",
            "transition-[opacity,transform] duration-200",
            playing ? "opacity-0 group-hover:opacity-100" : "opacity-100 group-hover:scale-110",
          )}
        >
          {playing ? <Pause className="size-5" fill="currentColor" strokeWidth={0} /> : <Play className="ml-0.5 size-5" fill="currentColor" strokeWidth={0} />}
        </span>
      </button>
      <p className="absolute inset-x-0 -bottom-10 text-center text-sm text-dim">{hint}</p>
    </div>
  );
}
