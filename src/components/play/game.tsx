"use client";

// Nova House as a game: the page around the 3D world. It holds the player's progress (cards, quests),
// the dialogs, a quiet HUD (one objective, the zone, a round minimap) and the pause menu.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Component, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type * as T from "three";
import type { Lang } from "@/lib/types";
import { plan, type Copy, type Data, type Plan } from "../house3d/plan";
import { primeSfx } from "../sfx";
import { cx } from "../style";
import { Wordmark } from "../ui";
import type { Grid } from "./collide";
import { Input } from "./input";
import { CardsPanel, ChatPanel, CoffeePanel, FridgePanel, ICON, JournalPanel, Laptop, MapPanel, PauseMenu, PhotoPanel, PitchPanel, SelfiePanel, TextPanel, type App, type MenuPick } from "./panels";
import { nextPlace, PHOTOS, PLACES as ALL_PLACES, TRAVEL } from "./places";
import { playCard, playCoin, primeGameAudio } from "./sounds";
import { createWorld, DRINKS, type GameEvent, type Hooks, type Item, type Pin, type Snapshot, type Target, type World, type Zone } from "./world";
import type copy from "../../../data/copy.json";

export type PlayCopy = typeof copy.play;
type Props = {
  lang: Lang;
  t: PlayCopy;
  signs: Copy["house3d"]["signs"];
  me: { id: string; name: string; role: string } | null;
  circleId: string | null;
  guest: { id: string; name: string } | null;
  invited: boolean;
  stats: Record<string, number> | null;
  /** The ids of the real photos this computer can show (none on a deployment). */
  photos: string[];
};
export type Dialog =
  | { kind: "npc"; target: Target }
  | { kind: "guide" }
  | { kind: "coffee" }
  | { kind: "fridge" }
  | { kind: "pitch" }
  | { kind: "shelf" }
  | { kind: "poster" }
  | { kind: "laptop"; app: App }
  | { kind: "selfie" }
  | { kind: "cards" }
  | { kind: "map" }
  | { kind: "journal" }
  | { kind: "menu" }
  | { kind: "help" }
  | { kind: "photos"; zone: Zone };
type Progress = { cards: string[]; quests: string[]; met: string[]; invited: boolean; places?: string[] };
type QuestId = "enter" | "circle" | "guest" | "coffee" | "gift" | "fridge" | "cards" | "explore" | "pitch" | "selfie" | "laptop" | "toss" | "bell" | "drive" | "music" | "interview";
type Toast = { id: number; text: string; tone: "card" | "plain" };
type Spot3 = { x: number; z: number; y: number };

export const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => String(vars[k] ?? ""));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const isDrink = (i: Item) => (DRINKS as readonly string[]).includes(i);
const VISITOR = "VISITOR";
/** Where each quest happens, for the marker over the world and on the minimap. */
const SPOTS: Partial<Record<QuestId, Spot3>> = {
  enter: { x: 0.5, z: 0, y: 2.9 },
  circle: { x: 4.18, z: -43.32, y: 2.6 },
  coffee: { x: 17.6, z: -35, y: 2.1 },
  fridge: { x: 11.7, z: -34.45, y: 2.4 },
  selfie: { x: 4.1, z: -2.4, y: 2.9 },
  pitch: { x: -9.55, z: -6.0, y: 2.6 },
  laptop: { x: 3.13, z: -43.32, y: 1.9 },
  toss: { x: 3.95, z: -5.9, y: 1.3 },
  bell: { x: 12.5, z: -40.3, y: 1.9 },
  interview: { x: -1.6, z: -45.0, y: 2.7 },
};
/** Places the guide can point to. */
const PLACES: Record<string, Spot3> = {
  milan: SPOTS.circle!,
  coffee: SPOTS.coffee!,
  fridge: SPOTS.fridge!,
  selfie: SPOTS.selfie!,
  pitch: SPOTS.pitch!,
  library: { x: -4.4, z: -32.9, y: 2.6 },
  booths: SPOTS.interview!,
  dining: { x: 7, z: -38, y: 2.6 },
  lounge: { x: -8, z: -3.5, y: 2.6 },
  lisboa: { x: TRAVEL.lisboa[0], z: TRAVEL.lisboa[1], y: 2.6 },
  street: { x: 0.5, z: 2.5, y: 2.6 },
};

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

/** The world inside the canvas: built once per plan, stepped every frame. */
function Stage({ layout, signs, labels, input, hooks, walkers, guestIn, onReady }: { layout: Plan; signs: Copy["house3d"]["signs"]; labels: HTMLElement; input: Input; hooks: { current: Hooks }; walkers: string[]; guestIn: boolean; onReady: (w: World | null) => void }) {
  const { gl, scene, camera } = useThree();
  const world = useRef<World | null>(null);
  useLayoutEffect(() => {
    const w = createWorld({ plan: layout, sign: signs, gl, scene, camera: camera as T.PerspectiveCamera, labels, input, hooks, walkers, guestIn });
    scene.add(w.root);
    world.current = w;
    onReady(w);
    return () => {
      onReady(null);
      world.current = null;
      scene.remove(w.root);
      w.cleanup();
    };
    // the world is built once per plan; later changes to the guest reach it as calls
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout, gl, scene, camera, labels]);
  useFrame(({ size }, dt) => world.current?.frame(dt, size.width, size.height));
  return <color attach="background" args={["#cfe3f2"]} />;
}

function canDraw() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function PlayGame({ lang, t, signs, me, circleId, guest, invited, stats, photos }: Props) {
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [started, setStarted] = useState(false);
  const [world, setWorld] = useState<World | null>(null);
  const [labels, setLabels] = useState<HTMLDivElement | null>(null);
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [prompt, setPrompt] = useState<Target | null>(null);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [banner, setBanner] = useState<{ id: number; title: string; text: string } | null>(null);
  const [zoneFlash, setZoneFlash] = useState<{ id: number; name: string; note: string | null; count: string | null; photos: boolean } | null>(null);
  // the real photos of a place that this computer has
  const shotsOf = useCallback((z: Zone) => (PHOTOS[z] ?? []).filter((p) => photos.includes(p.id)), [photos]);
  const [goal, setGoal] = useState<Spot3 | null>(null);
  const [locked, setLocked] = useState(false);
  const [touch, setTouch] = useState(false);
  const input = useMemo(() => new Input(), []);
  const key = `orbit-play:${me?.id ?? VISITOR}`;
  const [progress, setProgress] = useState<Progress>({ cards: [], quests: [], met: [], invited });
  const loaded = useRef(false);
  const lastSpot = useRef<{ x: number; z: number } | null>(null);
  const startedRef = useRef(false);
  const dialogRef = useRef<Dialog | null>(null);
  const goalRef = useRef<Spot3 | null>(null);
  const zoneSeen = useRef<string | null>(null);
  /** The places visited, for the explorer: read in the frame callback, so kept in a ref too. */
  const placesRef = useRef<string[]>([]);
  useEffect(() => {
    startedRef.current = started;
  }, [started]);
  useEffect(() => {
    dialogRef.current = dialog;
  }, [dialog]);
  useEffect(() => {
    goalRef.current = goal;
  }, [goal]);

  // progress is kept in this browser, per player
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null") as Progress | null;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setProgress({ ...saved, invited: saved.invited || invited });
    } catch {
      // a fresh start
    }
    loaded.current = true;
  }, [key, invited]);
  useEffect(() => {
    if (loaded.current) localStorage.setItem(key, JSON.stringify(progress));
    placesRef.current = progress.places ?? [];
  }, [key, progress]);

  useEffect(() => {
    if (!canDraw()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFailed(true);
      return;
    }
    setTouch(matchMedia("(pointer: coarse)").matches);
    let active = true;
    fetch(`/api/house?lang=${lang}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`house ${r.status}`))))
      .then((d: Data) => active && setData(d))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [lang]);

  // where everyone sits; a visitor takes the member's seat in the demo's circle
  const layout = useMemo(() => {
    if (!data) return null;
    const target = circleId && data.rooms.some((r) => r.id === circleId) ? circleId : (data.rooms.find((r) => r.room === 38)?.id ?? data.rooms[0]?.id);
    if (!target) return null;
    const id = me && data.members.some((m) => m.id === me.id) ? me.id : VISITOR;
    const members = id === VISITOR ? [...data.members, { id: VISITOR, name: me?.name ?? "Visitor", role: me?.role ?? "", city: "", headline: "", needs: [], offers: [], source: "interview" as const }] : data.members;
    return plan({ ...data, members }, { id, circleId: target });
  }, [data, circleId, me]);
  const walkers = useMemo(() => (layout ? layout.data.unplaced.filter((id) => id !== layout.person.id && !layout.waitingIds.includes(id)).slice(0, 4) : []), [layout]);
  const circleIds = useMemo(() => (layout ? layout.circle.memberIds.filter((id) => id !== layout.person.id) : []), [layout]);

  const toast = useCallback((text: string, tone: Toast["tone"] = "plain") => {
    const id = Date.now() + Math.random();
    setToasts((all) => [...all.slice(-2), { id, text: cap(text), tone }]);
    setTimeout(() => setToasts((all) => all.filter((x) => x.id !== id)), tone === "plain" ? 2800 : 3600);
  }, []);
  const announce = useCallback((title: string, text: string) => {
    const id = Date.now() + Math.random();
    setBanner({ id, title, text });
    setTimeout(() => setBanner((b) => (b?.id === id ? null : b)), 3400);
  }, []);

  // ---- quests, in the order the objective walks through them ----
  const quests = useMemo(() => {
    const list: { id: QuestId; text: string; done: boolean }[] = [];
    const done = (id: QuestId) => progress.quests.includes(id);
    const add = (id: QuestId, text: string, ok = done(id)) => list.push({ id, text, done: ok });
    const of = Math.min(3, circleIds.length);
    const met = progress.met.filter((id) => circleIds.includes(id)).length;
    add("enter", t.quests.enter);
    if (of) add("circle", fill(t.quests.circle, { n: Math.min(met, of), of }), met >= of);
    add("coffee", t.quests.coffee);
    add("gift", t.quests.gift);
    if (guest) add("guest", fill(t.quests.guest, { name: guest.name }), progress.invited);
    add("laptop", t.quests.laptop);
    add("cards", fill(t.quests.cards, { n: Math.min(5, progress.cards.length) }), progress.cards.length >= 5);
    const seen = (progress.places ?? []).length;
    add("explore", fill(t.quests.explore, { n: Math.min(seen, ALL_PLACES.length), of: ALL_PLACES.length }), seen >= ALL_PLACES.length);
    add("fridge", t.quests.fridge);
    add("music", t.quests.music);
    add("drive", t.quests.drive);
    add("selfie", t.quests.selfie);
    add("pitch", t.quests.pitch);
    add("toss", t.quests.toss);
    add("bell", t.quests.bell);
    if (!me) add("interview", t.quests.interview, false);
    return list;
  }, [progress, circleIds, guest, me, t]);
  const xp = quests.filter((q) => q.done).length * 100 + progress.cards.length * 40;
  const level = 1 + Math.floor(xp / 250);
  const finished = useRef<Set<string>>(new Set());
  const levelSeen = useRef(level);
  useEffect(() => {
    // announce what has just been done, once
    let fresh: string | null = null;
    for (const q of quests)
      if (q.done && !finished.current.has(q.id)) {
        if (loaded.current && started) fresh = q.text.replace(/\s*\(.*\)$/, "");
        finished.current.add(q.id);
      }
    const up = level > levelSeen.current && started;
    levelSeen.current = level;
    if (fresh) {
      announce(t.toast.quest, up ? `${fresh} · ${fill(t.toast.level, { n: level })}` : fresh);
      playCoin();
    } else if (up) announce(fill(t.toast.level, { n: level }), "");
  }, [quests, level, started, t, announce]);
  const complete = useCallback((id: QuestId) => setProgress((p) => (p.quests.includes(id) ? p : { ...p, quests: [...p.quests, id] })), []);
  const objective = quests.find((q) => !q.done) ?? null;

  // the marker: where the guide just pointed, or where the objective happens
  const guestNpc = snap?.npcs.find((n) => n.kind === "guest");
  const markerAt: Spot3 | null = (() => {
    if (!world) return null;
    if (goal) return goal;
    const id = objective?.id;
    if (!id) return null;
    if (id === "guest") return guestNpc ? { x: guestNpc.x, z: guestNpc.z, y: 2.6 } : null;
    if (id === "drive") return { ...world.carAt(), y: 2.1 };
    if (id === "music") return { ...world.jukebox, y: 2.2 };
    if (id === "explore") {
      const p = nextPlace(progress.places ?? []);
      return p ? { x: TRAVEL[p][0], z: TRAVEL[p][1], y: 2.6 } : null;
    }
    return SPOTS[id] ?? null;
  })();
  useEffect(() => {
    world?.setMarker(markerAt);
  });

  // small pins over the people who matter: the circle not met yet, and the guest
  useEffect(() => {
    if (!world) return;
    const pins: Pin[] = circleIds.filter((id) => !progress.met.includes(id)).map((id) => ({ id, tone: "circle" }));
    const g = world.npcs.find((n) => n.kind === "guest");
    if (g && !progress.invited) pins.push({ id: g.id, tone: "guest" });
    world.setPins(pins);
  }, [world, circleIds, progress.met, progress.invited]);

  // ---- what the world tells the page ----
  const hooks = useRef<Hooks>({ onPrompt: () => {}, onTick: () => {}, onEvent: () => {} });
  const worldRef = useRef<World | null>(null);
  useEffect(() => {
    worldRef.current = world;
  }, [world]);
  const onTick = useCallback(
    (s: Snapshot) => {
      setSnap(s);
      if (!startedRef.current) return;
      if (s.zone !== zoneSeen.current) {
        zoneSeen.current = s.zone;
        // a place seen for the first time says what the real one is like
        const fresh = !placesRef.current.includes(s.zone);
        if (fresh) {
          placesRef.current = [...placesRef.current, s.zone];
          setProgress((p) => ((p.places ?? []).includes(s.zone) ? p : { ...p, places: [...(p.places ?? []), s.zone] }));
        }
        const id = Date.now() + Math.random();
        setZoneFlash({ id, name: t.zones[s.zone], note: fresh ? t.places.notes[s.zone] : null, count: fresh ? fill(t.places.found, { n: placesRef.current.length, of: ALL_PLACES.length }) : null, photos: shotsOf(s.zone).length > 0 });
        setTimeout(() => setZoneFlash((z) => (z?.id === id ? null : z)), fresh ? 5600 : 2600);
      }
      const g = goalRef.current;
      if (g && Math.hypot(g.x - s.x, g.z - s.z) < 2.5) {
        goalRef.current = null;
        setGoal(null);
      }
    },
    [t, shotsOf],
  );
  const onEvent = useCallback(
    (e: GameEvent) => {
      const w = worldRef.current;
      if (e.type === "entered") complete("enter");
      else if (e.type === "toss") {
        if (e.scored) {
          toast(t.toast.swish);
          complete("toss");
        }
      } else if (e.type === "bonk") w?.say(e.npc.id, t.bonk[Math.floor(Math.random() * t.bonk.length)], 2.4);
      else if (e.type === "arrived") {
        toast(fill(t.toast.arrived, { name: e.npc.name }), "card");
        w?.say(e.npc.id, lang === "es" ? "¡Hola a todos!" : "Hi everyone!", 3);
        setProgress((p) => ({ ...p, invited: true }));
      } else if (e.type === "ate") {
        toast(fill(t.toast.ate, { name: t.items[e.item] }));
        if (isDrink(e.item)) toast(t.toast.rush);
      } else if (e.type === "drive") {
        if (e.on) {
          complete("drive");
          toast(t.toast.drive);
        }
      } else if (e.type === "music") {
        toast(e.on ? t.toast.music_on : t.toast.music_off);
        if (e.on) complete("music");
      } else if (e.type === "use") {
        const k = e.target.kind;
        if (k === "npc") setDialog({ kind: "npc", target: e.target });
        else if (k === "guide") setDialog({ kind: "guide" });
        else if (k === "chair" && e.target.name === "sofa") toast(t.toast.sofa);
        else if (k === "pc" || k === "screen") setDialog({ kind: "laptop", app: "dashboard" });
        else if (k === "booth") setDialog({ kind: "laptop", app: "interview" });
        else if (k === "coffee") setDialog({ kind: "coffee" });
        else if (k === "fridge") setDialog({ kind: "fridge" });
        else if (k === "selfie") setDialog({ kind: "selfie" });
        else if (k === "poster") setDialog({ kind: "poster" });
        else if (k === "pitch") setDialog({ kind: "pitch" });
        else if (k === "shelf") setDialog({ kind: "shelf" });
        else if (k === "bell") complete("bell");
      }
    },
    [complete, lang, t, toast],
  );
  useEffect(() => {
    hooks.current = { onPrompt: setPrompt, onTick, onEvent };
  }, [onTick, onEvent]);

  // a dialog takes the keyboard and frees the mouse; the world faces whoever we talk to
  useEffect(() => {
    if (!world) return;
    if (!dialog) {
      input.setEnabled(true);
      world.setMode("play");
      return;
    }
    input.setEnabled(false);
    input.release();
    if (dialog.kind === "npc") world.setMode("talk", dialog.target);
    else if (dialog.kind === "guide") world.setMode("talk", world.targets.find((x) => x.kind === "guide") ?? null);
    else if (dialog.kind === "selfie") world.setMode("selfie");
    else world.setMode("ui");
  }, [dialog, world, input]);

  // Esc frees the mouse in the browser before the page hears it: losing the lock while playing opens the menu
  useEffect(() => {
    if (!canvas) return;
    const change = () => {
      const on = document.pointerLockElement === canvas;
      setLocked(on);
      if (!on && startedRef.current && !dialogRef.current) setDialog({ kind: "menu" });
    };
    document.addEventListener("pointerlockchange", change);
    return () => document.removeEventListener("pointerlockchange", change);
  }, [canvas]);
  const relock = useCallback(() => {
    if (touch || !canvas) return;
    try {
      canvas.requestPointerLock?.()?.catch?.(() => {});
    } catch {
      // the browser wants a click first
    }
  }, [canvas, touch]);

  function close() {
    const d = dialog;
    setDialog(null);
    // the interview in a booth may have made a member out of the visitor
    if (d?.kind === "laptop" && !me) router.refresh();
    relock();
  }

  // keyboard shortcuts for the page's own panels
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (!started) return;
      const el = e.target as HTMLElement | null;
      const typing = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA");
      if (e.code === "Escape") {
        e.preventDefault();
        if (dialog) close();
        else setDialog({ kind: "menu" });
        return;
      }
      if (typing || dialog) return;
      if (e.code === "KeyP" && photos.length) {
        const z = snap?.zone;
        if (z && shotsOf(z).length) setDialog({ kind: "photos", zone: z });
        else toast(t.photos.none);
        return;
      }
      const open = { KeyM: "map", KeyC: "cards", KeyJ: "journal", KeyQ: "journal", KeyG: "guide" } as const;
      const kind = open[e.code as keyof typeof open];
      if (kind) {
        // the letter must not land in the text field the dialog focuses
        e.preventDefault();
        setDialog({ kind });
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  });

  // a click on someone (or something) talks to them or uses it, or says to walk closer;
  // with the mouse captured, the click points at the middle of the screen
  useEffect(() => {
    if (!canvas || !world || !started) return;
    let down: { x: number; y: number; at: number; moved: number; locked: boolean } | null = null;
    const press = (e: MouseEvent) => {
      if (e.button === 0) down = { x: e.clientX, y: e.clientY, at: performance.now(), moved: 0, locked: document.pointerLockElement === canvas };
    };
    const move = (e: MouseEvent) => {
      if (down) down.moved += Math.abs(e.movementX) + Math.abs(e.movementY);
    };
    const release = (e: MouseEvent) => {
      const d = down;
      down = null;
      if (!d || e.button !== 0 || d.moved > 8 || performance.now() - d.at > 450 || dialog) return;
      const box = canvas.getBoundingClientRect();
      const hit = world.pick(d.locked ? box.width / 2 : d.x - box.left, d.locked ? box.height / 2 : d.y - box.top, box.width, box.height);
      if (!hit) return;
      if (hit.near) world.use(hit.target);
      else if (hit.target.npc || hit.target.kind === "guide") toast(fill(t.toast.closer, { name: hit.target.npc?.name ?? t.guide.name }));
      else toast(t.toast.closer_thing);
    };
    canvas.addEventListener("mousedown", press);
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", release);
    return () => {
      canvas.removeEventListener("mousedown", press);
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", release);
    };
  }, [canvas, world, started, dialog, t, toast]);

  // now and then someone nearby says something (never what they said in a chat: that stays in the chat)
  useEffect(() => {
    if (!started || !world) return;
    const id = setInterval(() => {
      const s = worldRef.current?.where();
      if (!s || dialogRef.current || Math.random() < 0.4) return;
      const near = world.npcs.filter((n) => !n.seated && Math.hypot(n.at.x - s.x, n.at.z - s.z) < 7);
      if (!near.length) return;
      const n = near[Math.floor(Math.random() * near.length)];
      world.say(n.id, t.ambient[Math.floor(Math.random() * t.ambient.length)], 3.2);
    }, 14000);
    return () => clearInterval(id);
  }, [started, world, t]);

  // after a rebuild (a new session from the booth) the player stays where they were
  useEffect(() => {
    if (world && lastSpot.current) world.teleport(lastSpot.current.x, lastSpot.current.z);
  }, [world]);
  useEffect(() => {
    if (snap) lastSpot.current = { x: snap.x, z: snap.z };
  }, [snap]);

  function start() {
    primeSfx();
    primeGameAudio();
    setStarted(true);
    zoneSeen.current = null;
    world?.say("guide", t.guide.nudge, 6);
    relock();
  }

  const gotCard = useCallback(
    (id: string, name: string) => {
      setProgress((p) => {
        if (p.cards.includes(id)) return p;
        playCard();
        toast(fill(t.toast.card, { name }), "card");
        return { ...p, cards: [...p.cards, id] };
      });
    },
    [t, toast],
  );
  const talked = useCallback((id: string) => setProgress((p) => (p.met.includes(id) ? p : { ...p, met: [...p.met, id] })), []);

  const inviteGuest = useCallback(async () => {
    if (!guest || !world) return;
    if (me) {
      await fetch("/api/me", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "invite_guest", profileId: guest.id }) }).catch(() => null);
      toast(fill(t.toast.invited, { name: guest.name }), "card");
    } else toast(t.invite_note);
    world.inviteGuest();
    setDialog(null);
  }, [guest, me, world, t, toast]);

  const pickMenu = (what: MenuPick) => {
    if (what === "exit") router.push("/dashboard");
    else setDialog({ kind: what === "controls" ? "help" : what });
  };

  const held = snap?.held ?? null;
  const heldName = held ? t.items[held] : null;
  const promptText = (() => {
    if (!prompt) return snap?.seated && !dialog ? t.prompt.stand : null;
    if (prompt.kind === "npc") return fill(t.prompt.npc, { name: prompt.npc!.name });
    if (prompt.kind === "chair" && prompt.name === "sofa") return t.prompt.sofa;
    if (prompt.kind === "jukebox") return snap?.music ? t.prompt.jukebox_off : t.prompt.jukebox;
    return fill(t.prompt[prompt.kind], { name: prompt.name ?? "" });
  })();
  const shade = "bg-[#101215]/55 text-white backdrop-blur-md";

  if (failed)
    return (
      <main className="grid min-h-dvh place-items-center bg-mist p-8 text-center">
        <div className="max-w-sm">
          <Wordmark className="text-xl" />
          <p className="mt-4 text-dim">{t.start.no_webgl}</p>
          <Link href="/" className="mt-6 inline-block rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white">
            {t.start.back}
          </Link>
        </div>
      </main>
    );

  return (
    <div id="play" className="fixed inset-0 overflow-hidden bg-[#cfe3f2] text-ink select-none">
      {layout && labels && (
        <Boundary onFail={() => setFailed(true)}>
          <Canvas
            shadows="percentage"
            dpr={[1, 1.5]}
            camera={{ near: 0.08, far: 420, fov: 58 }}
            gl={{ antialias: true, alpha: false, preserveDrawingBuffer: false }}
            onCreated={({ gl }) => {
              input.attach(gl.domElement);
              setCanvas(gl.domElement);
            }}
          >
            <Stage layout={layout} signs={signs} labels={labels} input={input} hooks={hooks} walkers={walkers} guestIn={progress.invited} onReady={setWorld} />
          </Canvas>
        </Boundary>
      )}
      <div ref={setLabels} className="pointer-events-none absolute inset-0 overflow-hidden" />

      {/* ---- HUD: what to do next and what is in hand top left, the menu top right, the map bottom right ---- */}
      {started && (
        <>
          <div className="pointer-events-none absolute left-5 top-5 flex max-w-[20rem] flex-col items-start gap-2">
            <div className={cx("rounded-2xl px-4 py-3", shade)}>
              <p className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-white/70">
                <span className="size-2 rotate-45 rounded-[1px] bg-[#f0c24f]" />
                {t.hud.objective}
              </p>
              <p key={objective?.id ?? "done"} className="mt-1 animate-rise text-[15px] font-semibold leading-snug">
                {objective?.text ?? t.hud.all_done}
              </p>
              <div className="mt-2.5 flex items-center gap-2 text-[11.5px] font-medium text-white/75">
                <span>{fill(t.hud.level, { n: level })}</span>
                <span className="h-1 w-16 overflow-hidden rounded-full bg-white/20">
                  <span className="block h-full rounded-full bg-[#f0c24f] transition-[width] duration-500" style={{ width: `${((xp % 250) / 250) * 100}%` }} />
                </span>
                {progress.cards.length > 0 && (
                  <span>
                    · {t.hud.cards} {progress.cards.length}
                  </span>
                )}
              </div>
            </div>
            {held && heldName && (
              <div className={cx("flex animate-rise items-center gap-3 rounded-2xl py-2 pl-2 pr-4", shade)}>
                <span className="grid size-10 place-items-center rounded-xl bg-white/15 text-[22px]">{ICON[held]}</span>
                <span className="text-[13px] leading-tight">
                  <span className="block font-semibold">{cap(fill(t.hud.carry, { name: heldName, n: snap?.left ?? 0 }))}</span>
                  <span className="mt-0.5 block text-white/70">
                    <kbd className="mr-1 rounded bg-white/20 px-1.5 font-mono text-[10.5px] text-white">R</kbd>
                    {isDrink(held) ? t.hud.drink : t.hud.eat} {t.hud.gift}
                  </span>
                </span>
              </div>
            )}
            {snap && snap.buff > 0 && (
              <span className="rounded-full bg-[#f0c24f] px-3 py-1 text-[11.5px] font-semibold text-ink">
                {t.hud.boost} · {Math.ceil(snap.buff)}s
              </span>
            )}
            {snap?.music && <span className={cx("rounded-full px-3 py-1 text-[11.5px] font-semibold", shade)}>♪ {t.hud.music}</span>}
            {toasts.map((x) => (
              <div key={x.id} className={cx("animate-rise rounded-2xl px-4 py-2 text-[13px] font-medium leading-snug shadow-pop", x.tone === "card" ? "bg-nova text-white" : shade)}>
                {x.text}
              </div>
            ))}
          </div>

          <button type="button" onClick={() => setDialog({ kind: "menu" })} className={cx("absolute right-5 top-5 flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-[12px] font-semibold transition-colors hover:bg-[#101215]/70", shade)}>
            <kbd className="rounded-full bg-white/20 px-2 py-0.5 font-mono text-[10.5px]">Esc</kbd>
            {t.hud.menu}
          </button>

          {/* a quest banner and a place's name stack, so the one that completes the explorer never covers the other */}
          {(banner || zoneFlash) && (
            <div className="pointer-events-none absolute inset-x-0 top-[12%] flex flex-col items-center gap-5 px-4 max-[760px]:top-[30%]">
              {banner && (
                <div key={banner.id} className={cx("animate-rise rounded-2xl px-7 py-3 text-center shadow-pop", shade)}>
                  <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#f0c24f]">{banner.title}</p>
                  {banner.text && <p className="mt-1 text-[17px] font-semibold">{banner.text}</p>}
                </div>
              )}
              {zoneFlash && (
                <div key={zoneFlash.id} className="play-zone w-full text-center text-white">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.42em] text-white/80">Nova House</p>
                  <p className="mt-1 text-[40px] font-semibold leading-tight tracking-tight">{zoneFlash.name}</p>
                  {zoneFlash.note && <p className="mx-auto mt-2.5 w-fit max-w-[min(28rem,calc(100%-2.5rem))] rounded-xl bg-[#101215]/55 px-3.5 py-2 text-[13.5px] font-medium leading-snug text-white backdrop-blur-sm [text-shadow:none]">{zoneFlash.note}</p>}
                  {zoneFlash.count && <p className="mt-3 inline-block rounded-full bg-[#f0c24f] px-3 py-0.5 text-[11.5px] font-semibold text-ink [text-shadow:none]">{zoneFlash.count}</p>}
                  {zoneFlash.photos && (
                    <p className="mt-2.5 flex items-center justify-center gap-2 text-[12.5px] font-medium text-white/90">
                      <kbd className="grid h-5 min-w-5 place-items-center rounded-md bg-white px-1 text-[11px] font-semibold text-ink [text-shadow:none]">P</kbd>
                      {t.photos.hint}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {locked && !dialog && !snap?.driving && <div className="pointer-events-none absolute left-1/2 top-1/2 size-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/90 shadow-[0_0_0_1.5px_rgba(0,0,0,0.3)]" />}

          {promptText && !dialog && !snap?.driving && (
            <button type="button" onClick={() => prompt && world?.interact()} className={cx("absolute bottom-10 left-1/2 flex -translate-x-1/2 animate-rise items-center gap-2.5 whitespace-nowrap rounded-full py-1.5 pr-4 text-[14px] font-medium shadow-pop max-[760px]:left-5 max-[760px]:translate-x-0", prompt ? "pl-1.5" : "pl-4", shade)}>
              {prompt && <kbd className="grid size-7 place-items-center rounded-full bg-white text-[12px] font-bold text-ink">E</kbd>}
              <span>{promptText}</span>
              {prompt && snap?.seated && <span className="text-white/55">· {t.prompt.stand}</span>}
            </button>
          )}
          {snap?.driving && !dialog && <div className={cx("pointer-events-none absolute bottom-10 left-1/2 max-w-[calc(100%-14rem)] -translate-x-1/2 animate-rise rounded-2xl px-4 py-2 text-center text-[13px] font-medium max-[760px]:left-5 max-[760px]:translate-x-0 max-[760px]:text-left", shade)}>{t.hud.drive}</div>}

          {world && <MiniMap world={world} marker={markerAt} zone={snap ? t.zones[snap.zone] : ""} />}

          {touch && !dialog && (
            <div className="absolute bottom-24 left-4 grid grid-cols-3 gap-1.5">
              {(
                [
                  [null, null],
                  ["KeyW", ArrowUp],
                  [null, null],
                  ["KeyA", ArrowLeft],
                  ["KeyS", ArrowDown],
                  ["KeyD", ArrowRight],
                ] as const
              ).map(([code, Icon], i) =>
                code && Icon ? (
                  <button
                    key={i}
                    type="button"
                    onPointerDown={() => input.set(code, true)}
                    onPointerUp={() => input.set(code, false)}
                    onPointerLeave={() => input.set(code, false)}
                    className="grid size-12 place-items-center rounded-xl bg-white/80 shadow-float"
                  >
                    <Icon className="size-5" />
                  </button>
                ) : (
                  <span key={i} />
                ),
              )}
            </div>
          )}
          {touch && !dialog && (
            <div className="absolute bottom-52 right-4 flex gap-2">
              {(["KeyR", "KeyF", "Space", "KeyE"] as const)
                .filter((code) => code !== "KeyR" || held)
                .map((code) => (
                  <button key={code} type="button" onPointerDown={() => input.tap(code)} className="grid size-14 place-items-center rounded-full bg-white/85 text-sm font-semibold shadow-float">
                    {code === "Space" ? "⤒" : code.slice(3)}
                  </button>
                ))}
            </div>
          )}
        </>
      )}

      {/* ---- dialogs ---- */}
      {dialog?.kind === "npc" && dialog.target.npc && (
        <ChatPanel
          key={dialog.target.id}
          t={t}
          lang={lang}
          npc={dialog.target.npc}
          badge={dialog.target.npc.kind === "circle" ? t.chat.circle : dialog.target.npc.kind === "guest" ? t.chat.guest : null}
          hasCard={progress.cards.includes(dialog.target.npc.id)}
          canInvite={dialog.target.npc.kind === "guest" && !progress.invited}
          gift={heldName}
          onGift={() => {
            const npc = dialog.target.npc!;
            world?.hold(null);
            world?.emote(npc.id, "hop");
            complete("gift");
            toast(fill(t.toast.gift, { name: npc.name, item: heldName ?? "" }), "card");
          }}
          onInvite={inviteGuest}
          onReply={(_, emote) => {
            // what they say stays in the chat; in the world they only gesture
            if (emote === "wave") world?.emote(dialog.target.npc!.id, "wave");
            if (emote === "laugh") world?.emote(dialog.target.npc!.id, "hop");
          }}
          onCard={() => gotCard(dialog.target.npc!.id, dialog.target.npc!.name)}
          onTalked={() => talked(dialog.target.npc!.id)}
          onClose={close}
        />
      )}
      {dialog?.kind === "guide" && (
        <ChatPanel
          t={t}
          lang={lang}
          guide={{ zone: snap ? t.zones[snap.zone] : "", done: quests.filter((q) => q.done).map((q) => q.text), open: quests.filter((q) => !q.done).map((q) => q.text) }}
          onGo={(place) => {
            const spot = place === "car" && world ? { ...world.carAt(), y: 2.1 } : place === "jukebox" && world ? { ...world.jukebox, y: 2.2 } : PLACES[place];
            if (spot) setGoal(spot);
          }}
          onReply={(text) => world?.speak(Math.min(6, 1.4 + text.length / 30))}
          onClose={close}
        />
      )}
      {dialog?.kind === "coffee" && (
        <CoffeePanel
          t={t}
          holding={heldName}
          onMade={(drink, q) => {
            world?.hold(drink);
            toast(fill(t.toast.made, { quality: t.coffee[q], name: t.items[drink] }));
            if (q === "perfect") complete("coffee");
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === "fridge" && (
        <FridgePanel
          t={t}
          holding={heldName}
          onTake={(food) => {
            world?.hold(food);
            toast(fill(t.toast.took, { name: t.items[food] }));
            complete("fridge");
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === "pitch" && (
        <PitchPanel
          t={t}
          lang={lang}
          onScore={(score) => {
            if (score >= 7) {
              complete("pitch");
              world?.cheer();
            }
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === "shelf" && (
        <TextPanel
          title={t.shelf.title}
          body={t.shelf.body}
          items={
            stats
              ? t.shelf.facts.map((f) => fill(f, { members: stats.members, circles: stats.circles, complete: stats.complete, open: stats.open, inCircles: stats.membersInCircles, unplaced: stats.unplaced, links: stats.links, usable: stats.usableLinks }))
              : t.shelf.facts.slice(-1)
          }
          close={t.shelf.close}
          onClose={close}
        />
      )}
      {dialog?.kind === "poster" && <TextPanel title={t.poster.title} body={t.poster.body} close={t.poster.close} onClose={close} />}
      {dialog?.kind === "laptop" && (
        <Laptop
          t={t}
          app={dialog.app}
          onOpen={(app) => {
            if (app === "dashboard") complete("laptop");
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === "selfie" && world && (
        <SelfiePanel
          t={t}
          onSnap={() => {
            complete("selfie");
            return world.photo();
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === "cards" && layout && <CardsPanel t={t} ids={progress.cards} layout={layout} guest={guest} total={world?.npcs.length ?? 0} onClose={close} />}
      {dialog?.kind === "map" && world && snap && (
        <MapPanel
          t={t}
          world={world}
          snap={snap}
          onGo={(x, z, face) => {
            world.teleport(x, z, face);
            close();
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === "journal" && (
        <JournalPanel
          t={t}
          quests={quests}
          places={ALL_PLACES.map((z) => ({ id: z, name: t.zones[z], note: t.places.notes[z], seen: (progress.places ?? []).includes(z), photos: shotsOf(z).length }))}
          onPhotos={(z) => setDialog({ kind: "photos", zone: z })}
          xp={xp}
          level={level}
          onClose={close}
        />
      )}
      {dialog?.kind === "photos" && <PhotoPanel t={t} name={t.zones[dialog.zone]} shots={shotsOf(dialog.zone)} onClose={close} />}
      {dialog?.kind === "menu" && <PauseMenu t={t} onPick={pickMenu} onClose={close} />}
      {dialog?.kind === "help" && <TextPanel title={t.controls_title} rows={t.controls as [string, string][]} close={t.map.close} onClose={close} />}

      {/* ---- the way in ---- */}
      {!started && (
        <div className="absolute inset-0 grid place-items-center bg-gradient-to-b from-black/10 via-black/25 to-black/55 p-6">
          <div className="w-full max-w-lg animate-rise rounded-[28px] bg-white/95 p-8 shadow-pop backdrop-blur">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-nova-deep">{t.start.kicker}</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">{t.start.heading}</h1>
            <p className="mt-3 text-[15px] leading-relaxed text-dim">{t.start.body}</p>
            <p className="mt-4 rounded-2xl bg-nova-wash px-4 py-3 text-sm text-nova-deep">{me ? fill(t.start.member, { name: me.name }) : t.start.visitor}</p>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                disabled={!world}
                onClick={start}
                className="rounded-full bg-ink px-6 py-3 text-[15px] font-medium text-white transition-[opacity,transform] hover:bg-black/85 active:scale-[0.97] disabled:opacity-50"
              >
                {world ? t.start.button : t.loading}
              </button>
              <Link href="/" className="text-sm text-dim hover:text-ink">
                {t.start.back}
              </Link>
            </div>
            <p className="mt-5 text-xs text-faint">{t.start.tip}</p>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- the minimap

const MAP = 152,
  SCALE = 4.2; // pixels per metre

/** The floor plan for the minimap: floor, furniture and walls in three quiet tones, walls a little thicker so they read small. */
function floorArt(g: Grid) {
  const S = 2; // grid cells per pixel
  const w = Math.ceil(g.w / S),
    h = Math.ceil(g.h / S);
  const kind = new Uint8Array(w * h); // 0 nothing, 1 floor, 2 road, 3 furniture, 4 wall
  for (let j = 0; j < g.h; j++)
    for (let i = 0; i < g.w; i++) {
      const k = j * g.w + i,
        t = g.top[k];
      const v = g.wall[k] ? 4 : g.blocked[k] ? 3 : t < -0.5 ? 0 : t < -0.05 ? 2 : 1;
      const p = Math.floor(j / S) * w + Math.floor(i / S);
      if (v > kind[p]) kind[p] = v;
    }
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  const c = el.getContext("2d")!;
  const img = c.createImageData(w, h);
  const tone: Record<number, [number, number, number, number]> = { 0: [0, 0, 0, 0], 1: [250, 248, 244, 255], 2: [208, 210, 208, 255], 3: [220, 213, 201, 255], 4: [46, 51, 56, 255] };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let v = kind[y * w + x];
      if (v !== 4)
        for (let dy = -1; dy <= 1 && v !== 4; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx,
              yy = y + dy;
            if (xx >= 0 && yy >= 0 && xx < w && yy < h && kind[yy * w + xx] === 4) {
              v = 4;
              break;
            }
          }
      img.data.set(tone[v], (y * w + x) * 4);
    }
  c.putImageData(img, 0, 0);
  return el;
}

/** A round map that turns with the camera: you in the middle, the way you look is up. Only the people who matter and the objective are drawn. */
function MiniMap({ world, marker, zone }: { world: World; marker: Spot3 | null; zone: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const want = useRef(marker);
  useEffect(() => {
    want.current = marker;
  }, [marker]);
  useEffect(() => {
    const el = ref.current;
    const c = el?.getContext("2d");
    if (!el || !c) return;
    const art = floorArt(world.grid);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    el.width = el.height = Math.round(MAP * dpr);
    const R = MAP / 2,
      b = world.bounds;
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const me = world.live();
      const th = me.view - Math.PI,
        cos = Math.cos(th),
        sin = Math.sin(th);
      const at = (x: number, z: number) => {
        const dx = (x - me.x) * SCALE,
          dz = (z - me.z) * SCALE;
        return [R + dx * cos - dz * sin, R + dx * sin + dz * cos] as const;
      };
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, MAP, MAP);
      c.save();
      c.beginPath();
      c.arc(R, R, R, 0, Math.PI * 2);
      c.clip();
      c.fillStyle = "#e8e6e1";
      c.fillRect(0, 0, MAP, MAP);
      c.translate(R, R);
      c.rotate(th);
      c.scale(SCALE, SCALE);
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = "high";
      c.drawImage(art, b.x0 - me.x, b.z0 - me.z, b.x1 - b.x0, b.z1 - b.z0);
      c.restore();
      // the circle and the guest
      for (const n of world.npcs) {
        if (n.kind !== "circle" && n.kind !== "guest") continue;
        const [x, y] = at(n.at.x, n.at.z);
        if ((x - R) ** 2 + (y - R) ** 2 > (R - 4) ** 2) continue;
        c.fillStyle = n.kind === "circle" ? "#0eb0a4" : "#e0a020";
        c.strokeStyle = "#fff";
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(x, y, 3.4, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
      // the objective, held at the rim when it is further than the map shows
      const m = want.current;
      if (m) {
        let [x, y] = at(m.x, m.z);
        const d = Math.hypot(x - R, y - R),
          rim = R - 9;
        if (d > rim) {
          x = R + ((x - R) / d) * rim;
          y = R + ((y - R) / d) * rim;
        }
        c.save();
        c.translate(x, y);
        c.rotate(Math.PI / 4);
        c.fillStyle = "#f0c24f";
        c.strokeStyle = "#fff";
        c.lineWidth = 2;
        c.fillRect(-4.5, -4.5, 9, 9);
        c.strokeRect(-4.5, -4.5, 9, 9);
        c.restore();
      }
      // north, on the rim
      c.fillStyle = "rgba(16,18,21,0.55)";
      c.font = "600 9px ui-sans-serif, system-ui, sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("N", R + (R - 9) * sin, R - (R - 9) * cos);
      // you: an arrow the way you face
      c.save();
      c.translate(R, R);
      c.rotate(me.view - me.yaw);
      c.fillStyle = "#101215";
      c.strokeStyle = "#fff";
      c.lineWidth = 2;
      c.lineJoin = "round";
      c.beginPath();
      c.moveTo(0, -7.5);
      c.lineTo(5.5, 6);
      c.lineTo(0, 3);
      c.lineTo(-5.5, 6);
      c.closePath();
      c.stroke();
      c.fill();
      c.restore();
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [world]);
  return (
    <div className="pointer-events-none absolute bottom-5 right-5 flex flex-col items-center gap-2">
      <span className="rounded-full bg-[#101215]/55 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">{zone}</span>
      <canvas ref={ref} className="rounded-full shadow-float ring-[3px] ring-white/90" style={{ width: MAP, height: MAP }} />
    </div>
  );
}
