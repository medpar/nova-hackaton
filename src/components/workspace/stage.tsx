"use client";

// The 3D Nova House behind the dashboard: it plays the member's arrival once and
// then rests on their table. All the interface around it lives in app.tsx.
import { Canvas } from "@react-three/fiber";
import { Component, memo, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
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

function sound(cue: Cue) {
  if (cue === "door") playDoor();
  else if (cue === "step") playStep();
  else if (cue === "rise") playRise();
  else playSit();
}

// The table falls back to 2D only when the 3D truly cannot run here. A crash, a lost GPU
// context or a failed request rebuilds the 3D instead: R3F drops the context itself whenever
// a canvas goes away (a remount, a hot reload), and treating that as "no WebGL" left members
// on the 2D diagram for the rest of their visit.
const REBUILDS = 4; // times the 3D is built again after a crash or a lost context
const FETCHES = 8; // tries for the house, about 40 s with the backoff below

/** three.js needs WebGL 2. */
function canDraw() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

type Props = {
  lang: Lang;
  memberId: string;
  circleId: string;
  signs: Copy["house3d"]["signs"];
  stage: Stage;
  /** The guest for the open seat has been invited. */
  guestIn: boolean;
  /** The two people of the exchange pointed at: the room dims around them. */
  lit: string[] | null;
  /** Stops drawing while another section of the app is open. */
  paused: boolean;
  loading: string;
  onView: (view: View) => void;
  onArrived: () => void;
  /** No WebGL, or the 3D kept failing after every retry: the app shows the table in 2D instead. */
  onFail: () => void;
};

// Kept out of the app's own renders: pointing at things must not make the canvas set itself up again.
export const Table3D = memo(function Table3D({ lang, memberId, circleId, signs, stage, guestIn, lit, paused, loading, onView, onArrived, onFail }: Props) {
  const [layout, setLayout] = useState<Plan>();
  const [build, setBuild] = useState(0);
  const builds = useRef(0);
  const rebuild = useCallback(() => {
    if (builds.current >= REBUILDS) return onFail();
    builds.current += 1;
    setBuild(builds.current);
  }, [onFail]);

  useEffect(() => {
    if (!canDraw()) onFail();
    // Checked once: a browser does not gain or lose WebGL while the page is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let active = true;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = () =>
      fetch("/api/house?lang=" + lang, { cache: "no-store" })
        .then((r) => {
          if (!r.ok) throw new Error(`house ${r.status}`);
          return r.json();
        })
        .then((data) => {
          if (active) setLayout(plan(data, { id: memberId, circleId }));
        })
        .catch(() => {
          if (!active) return;
          if (++tries >= FETCHES) return onFail();
          timer = setTimeout(load, Math.min(8000, 250 * 2 ** tries));
        });
    void load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
    // onFail is the parent's setter; the house is only fetched again for another member or language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, memberId, circleId]);

  if (!layout) return <p className="grid size-full place-items-center text-dim">{loading}</p>;
  return (
    <Boundary key={build} onFail={rebuild}>
      {/* The picture always fills its frame: while the frame changes size the last picture is cropped about its middle, not its corner. */}
      <Canvas
        className="[&_canvas]:size-full! [&_canvas]:object-cover"
        shadows="percentage"
        dpr={[1, 1.5]}
        // Follow the frame on every frame while it slides into the dashboard: the default
        // 50 ms debounce kept the full-screen render until the slide ended, then cut to the new framing.
        resize={{ debounce: 0 }}
        frameloop={paused ? "never" : "always"}
        camera={{ near: 0.12, far: 420, fov: 44 }}
        gl={{ antialias: true, alpha: false }}
        onCreated={({ gl }) => {
          const canvas = gl.domElement;
          // A canvas R3F is tearing down has left the page by the time this looks; one still on it really lost its GPU.
          canvas.addEventListener("webglcontextlost", () => setTimeout(() => canvas.isConnected && builds.current === build && rebuild(), 300), { once: true });
        }}
      >
        <Scene project={onView} plan={layout} sign={signs} stage={stage} guestIn={guestIn} lit={lit} onArrived={onArrived} onCue={sound} />
      </Canvas>
    </Boundary>
  );
});
