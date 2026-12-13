"use client";

// The 3D Nova House behind the dashboard: it plays the member's arrival once and
// then rests on their table. All the interface around it lives in app.tsx.
import { Canvas } from "@react-three/fiber";
import { Component, useEffect, useState, type ReactNode } from "react";
import type { Lang } from "@/lib/types";
import { plan, type Copy, type Plan } from "../house3d/plan";
import Scene, { type Cue, type Stage, type View } from "../house3d/Scene";
import { playDoor, playRise, playSit, playStep } from "../sfx";

class Boundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const sound = (cue: Cue) => (cue === "door" ? playDoor() : cue === "step" ? playStep() : cue === "rise" ? playRise() : playSit());

type Props = {
  lang: Lang;
  memberId: string;
  circleId: string;
  signs: Copy["house3d"]["signs"];
  stage: Stage;
  /** Stops drawing while another section of the app is open. */
  paused: boolean;
  loading: string;
  onView: (view: View) => void;
  onArrived: () => void;
  /** No WebGL, or the house could not be loaded: the app shows the table in 2D instead. */
  onFail: () => void;
};

export function Table3D({ lang, memberId, circleId, signs, stage, paused, loading, onView, onArrived, onFail }: Props) {
  const [layout, setLayout] = useState<Plan>();
  useEffect(() => {
    let active = true;
    fetch("/api/house?lang=" + lang, { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (active) setLayout(plan(data, { id: memberId, circleId }));
      })
      .catch(() => {
        if (active) onFail();
      });
    return () => {
      active = false;
    };
    // onFail is the parent's setter; the house is only fetched again for another member or language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, memberId, circleId]);
  if (!layout) return <p className="grid size-full place-items-center text-dim">{loading}</p>;
  return (
    <Boundary onFail={onFail}>
      <Canvas
        shadows="percentage"
        dpr={[1, 1.5]}
        // Follow the frame on every frame while it slides into the dashboard: the default
        // 50 ms debounce kept the full-screen render until the slide ended, then cut to the new framing.
        resize={{ debounce: 0 }}
        frameloop={paused ? "never" : "always"}
        camera={{ near: 0.045, far: 180, fov: 44 }}
        gl={{ antialias: true, alpha: false }}
        onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", onFail, { once: true })}
      >
        <Scene project={onView} plan={layout} sign={signs} stage={stage} onArrived={onArrived} onCue={sound} />
      </Canvas>
    </Boundary>
  );
}
