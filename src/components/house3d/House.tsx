"use client";
import { Canvas } from "@react-three/fiber";
import { Component, type ReactNode, useEffect, useState, useCallback } from "react";
import { Button, Wordmark, Segmented } from "../ui";
import { DENSITY, plan, type Copy, type Demo, type Plan, type Density } from "./plan";
import { ArrowRight, RotateCcw, Scan, ChevronRight } from "lucide-react";
import { cx } from "../style";
import { Markers, Exchange, Lobby, Details, Mediator } from "./Panels";
import type { Circle, Lang } from "@/lib/types";
import Scene, { type Stage, type View } from "./Scene";
class Fallback extends Component<{ children: ReactNode; copy: Copy["house3d"] }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <Unavailable c={this.props.copy} /> : this.props.children;
  }
}
function Unavailable({ c }: { c: Copy["house3d"] }) {
  return (
    <div className="m-auto text-center">
      {c.error}{" "}
      <a className="underline" href="/house">
        {c.fallback}
      </a>
    </div>
  );
}
type Props = { copy: Copy; demo: Demo; lang: Lang };
export function House(props: Props) {
  return (
    <Fallback copy={props.copy.house3d}>
      <Tour {...props} />
    </Fallback>
  );
}
function Tour({ copy, demo, lang }: Props) {
  const c = copy.house3d;
  const [layout, setLayout] = useState<Plan>(),
    [error, setError] = useState(false);
  const [stage, setStage] = useState<Stage>({ step: 1, run: 0, density: DENSITY });
  const [view, project] = useState<View>();
  const [room, setRoom] = useState<Circle>(),
    [guest, setGuest] = useState(false);
  const close = useCallback(() => {
    setRoom(undefined);
    setGuest(false);
  }, []);
  const [meter, setMeter] = useState(false);
  // ?bare draws the 3D alone, without any interface, for still images.
  const [bare, setBare] = useState(false);
  const go = useCallback(
    (step: number, auto = false) => {
      close();
      // Choosing a scene by hand ends the automatic arrival; it also ends by itself on the exchanges.
      setStage((s) => ({ ...s, step, run: s.run + 1, auto: auto && s.auto && step < 4 }));
    },
    [close],
  );
  const advance = useCallback(() => go((stage.step % 6) + 1, true), [go, stage.step]);
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(location.search);
    fetch("/api/house?lang=" + lang, { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setLayout(plan(data, demo));
        setMeter(params.has("fps"));
        setBare(params.has("bare"));
        const step = Number(params.get("step"));
        setStage({
          step: [1, 2, 3, 4, 5, 6].includes(step) ? step : 1,
          run: 1,
          density: params.get("density") === "focus" ? "focus" : DENSITY,
          auto: params.has("interview") || params.has("auto"),
        });
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [demo, lang]);
  useEffect(() => {
    function press(e: KeyboardEvent) {
      if (e.key === "Escape" && stage.step === 6) go(4);
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.code === "Space") {
        e.preventDefault();
        advance();
      }
      if (e.key.toLowerCase() === "r") go(1);
      if (/^[1-6]$/.test(e.key)) go(Number(e.key));
    }
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [advance, go, stage.step]);
  const fail = <Unavailable c={c} />;
  if (error) return fail;
  if (!layout) return <div className="m-auto">{c.loading}</div>;
  const { data, circle } = layout;
  const { step } = stage;
  const dense = stage.density === "full";
  const overlay = view?.run === stage.run ? { p: layout, c, view } : null;
  return (
    <main className="fixed inset-0 overflow-hidden bg-[#edeae3]">
      <Canvas
        shadows="percentage"
        dpr={[1, 1.5]}
        camera={{ near: 0.045, far: 180, fov: 44 }}
        gl={{ antialias: true, alpha: false }}
        fallback={fail}
        onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", () => setError(true), { once: true })}
      >
        <Scene project={project} plan={layout} sign={c.signs} stage={stage} advance={advance} />
      </Canvas>
      {!bare && (
        <>
      {overlay && step === 2 && <Markers {...overlay} dense={dense} onRoom={setRoom} onGuest={() => setGuest(true)} />}
      {overlay && step === 4 && <Exchange {...overlay} onGuest={() => go(5)} />}
      {overlay && step === 5 && <Lobby {...overlay} onGuest={() => setGuest(true)} />}
      {step === 6 && <Mediator p={layout} copy={copy} close={() => go(4)} />}
      <Details p={layout} copy={copy} room={room} guest={guest} close={close} />

      <div className="absolute left-5 top-5 flex items-center gap-3 rounded-full bg-white/95 px-5 py-3 shadow-float">
        <Wordmark />
        <span className="border-l border-line-strong pl-3 text-sm font-medium">{c.title}</span>
      </div>
      <div className="absolute top-5 right-5 flex items-center gap-3 rounded-full bg-white/95 px-4 py-3.5 text-[13px] shadow-float">
        {[
          [data.members.length, c.members],
          [data.rooms.length, c.circles],
          [data.rooms.filter((r) => r.status === "open").length, c.available],
          [data.lobby.length, data.lobby.length === 1 ? c.guests : c.guestPlural],
        ].map(([n, k]) => (
          <span key={k}>
            <b>{n}</b> {k}
          </span>
        ))}
      </div>
      {step === 2 && (
        <div className="absolute left-5 top-21 flex items-center gap-2">
          <Segmented<Density>
            size="sm"
            options={[
              { value: "full", label: c.full },
              { value: "focus", label: c.focus },
            ]}
            value={stage.density}
            onChange={(density) => setStage((s) => ({ ...s, density }))}
          />
          <button
            className="rounded-full bg-white p-2 text-dim shadow-float"
            title={c.home}
            aria-label={c.home}
            onClick={() => go(2)}
          >
            <Scan size={16} />
          </button>
          <span className="hidden text-xs text-dim xl:block">{c.camera}</span>
        </div>
      )}
      {step === 2 && (
        <div className="absolute left-5 bottom-25 flex items-center gap-3 rounded-full bg-white/95 px-4 py-2 text-xs shadow-float">
          <span className="size-3 rounded-full border-2 border-dashed border-nova-deep bg-nova-wash" />
          {c.open}
          <span className="size-3 rounded-full border-2 border-slate-600" />
          {c.complete}
          {!dense && (
            <b>
              {layout.places.filter((p) => p.focus).length} {c.focusCount}
            </b>
          )}
        </div>
      )}
      {step === 3 && (
        <div className="absolute left-5 top-21 rounded-2xl bg-white/95 px-4 py-3 text-sm shadow-float">
          <p className="mb-1 flex items-center gap-2 font-semibold text-nova-deep">
            {layout.person.name}
            <ChevronRight size={14} />
            {circle.id} · {c.signs.right}
          </p>
          {circle.name}
        </div>
      )}
      <nav
        aria-label={c.step}
        className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-white/95 p-2 shadow-pop"
      >
        <button
          className="mx-1 rounded-full p-2 text-dim hover:bg-fog"
          onClick={() => go(1)}
          title={c.reset}
          aria-label={c.reset}
        >
          <RotateCcw size={16} />
        </button>
        {c.stages.map((s, i) => (
          <button
            key={s}
            onClick={() => go(i + 1)}
            aria-current={step === i + 1 ? "step" : undefined}
            aria-label={s}
            title={s}
            className={cx(
              "flex h-9 items-center gap-2 rounded-full px-3 text-[13px] font-medium whitespace-nowrap",
              step === i + 1 ? "bg-ink text-white" : "hover:bg-fog",
            )}
          >
            <span className={cx("font-mono text-[11px]", step === i + 1 ? "text-white/75" : "text-dim")}>{i + 1}</span>
            <span className={i === 5 || step === i + 1 ? "" : "hidden xl:block"}>{s}</span>
          </button>
        ))}
        <Button size="sm" className="ml-1 h-9 bg-nova-deep hover:bg-[#09675f]" onClick={advance} title={c.space}>
          {c.next[step - 1].replace("{{id}}", circle.id)}
          <ArrowRight size={15} />
        </Button>
      </nav>
      <div className="absolute bottom-4 right-3 z-0 max-xl:bottom-[79px] rounded-full bg-white/80 px-3 py-1 text-[11px] text-dim">
        {c.concept}{" "}
        {meter && (
          <>
            <b id="house-fps" /> {c.fps}
          </>
        )}
      </div>
        </>
      )}
    </main>
  );
}
