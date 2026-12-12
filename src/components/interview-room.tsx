"use client";

// The screening interview as a call: the interviewer's orb, your own tile, a
// control bar, live captions, chat and the give/get card filling in.
// Four ways through it, in order of preference:
//   voice  ElevenLabs agent over WebRTC
//   text   the same agent, typed (WebSocket, text only)
//   local  Claude plays the interviewer directly when ElevenLabs cannot be reached
//   replay the saved transcript, for the stage
import { ConversationProvider, useConversation } from "@elevenlabs/react";
import { Captions, CaptionsOff, IdCard, MessageSquare, Mic, MicOff, PhoneOff, SendHorizontal, Video, VideoOff, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Member, SurveyRow, TranscriptTurn } from "@/lib/types";
import { GiveGetCard } from "./give-get-card";
import { Orb, type OrbState } from "./orb";
import { cx } from "./style";
import { Avatar, Button, Dialog, IconButton, Input, Spinner, Wordmark } from "./ui";

export type InterviewConfig = {
  ui: Record<string, string>;
  buildingSteps: string[];
  needsLabel: string;
  givesLabel: string;
  agent: { ready: boolean; name: string; firstMessage: string };
  stages: { id: string; title: string }[];
  demo: { enabled: boolean; name: string; hasReplay: boolean } | null;
  rowColumns: string[];
};

type Channel = "voice" | "text" | "local" | "replay";
type Phase = "lobby" | "call" | "building" | "failed";

async function api<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error ?? "Something went wrong.");
  return out as T;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function InterviewRoom({ config }: { config: InterviewConfig }) {
  return (
    <ConversationProvider>
      <Room config={config} />
    </ConversationProvider>
  );
}

function Room({ config }: { config: InterviewConfig }) {
  const { ui } = config;
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("lobby");
  const [channel, setChannel] = useState<Channel>("voice");
  const [name, setName] = useState(config.demo?.enabled ? config.demo.name : "");
  const [joining, setJoining] = useState<Channel | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [turns, setTurns] = useState<TranscriptTurn[]>([]);
  const [card, setCard] = useState<Member | null>(null);
  const [row, setRow] = useState<SurveyRow | null>(null);
  const [covered, setCovered] = useState<string[]>([]);
  // Wide screens: the card and the chat sit together on the right. Phones: one sheet at a time.
  const [side, setSide] = useState({ card: true, chat: true });
  const [panel, setPanel] = useState<"card" | "chat" | null>(null);
  const toggle = (which: "card" | "chat") => {
    setSide((v) => ({ ...v, [which]: !v[which] }));
    setPanel((v) => (v === which ? null : which));
  };
  const showChat = useCallback(() => {
    setSide((v) => ({ ...v, chat: true }));
    setPanel("chat");
  }, []);
  const [captions, setCaptions] = useState(true);
  const [camera, setCamera] = useState(false);
  const [waiting, setWaiting] = useState(false); // the interviewer is about to answer
  const [localMode, setLocalMode] = useState<"speaking" | "listening">("listening");
  const [seconds, setSeconds] = useState(0);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [buildStep, setBuildStep] = useState(0);
  const [failure, setFailure] = useState("");

  const idRef = useRef<string | null>(null);
  const turnsRef = useRef<TranscriptTurn[]>([]);
  const startedAt = useRef(0);
  const phaseRef = useRef<Phase>("lobby");
  const channelRef = useRef<Channel>("voice");
  const finishing = useRef(false);
  const extracting = useRef(false);
  const extractAgain = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  phaseRef.current = phase;
  channelRef.current = channel;

  const add = useCallback((role: TranscriptTurn["role"], text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const last = turnsRef.current[turnsRef.current.length - 1];
    if (last && last.role === role && last.text === clean) return; // typed messages can be echoed back
    const next = [...turnsRef.current, { role, text: clean, at: Date.now() - startedAt.current }];
    turnsRef.current = next;
    setTurns(next);
  }, []);

  // ---- the card fills in while the call runs ----
  const extract = useCallback(async () => {
    if (!idRef.current) return;
    if (extracting.current) {
      extractAgain.current = true;
      return;
    }
    extracting.current = true;
    try {
      const out = await api<{ member: Member; row: SurveyRow; covered: string[] }>("/api/interview", {
        action: "extract",
        id: idRef.current,
        transcript: turnsRef.current,
      });
      if (phaseRef.current === "call") {
        setCard(out.member);
        setRow(out.row);
        setCovered(out.covered);
      }
    } catch {
      // The card is a live preview; the final profile is built again at the end.
    } finally {
      extracting.current = false;
      if (extractAgain.current) {
        extractAgain.current = false;
        void extract();
      }
    }
  }, []);

  // ---- the end of the call ----
  const finish = useCallback(
    async (opts: { replay?: boolean; conversationId?: string | null } = {}) => {
      if (finishing.current || !idRef.current) return;
      finishing.current = true;
      setPhase("building");
      setBuildStep(0);
      const stepper = setInterval(() => setBuildStep((s) => Math.min(s + 1, config.buildingSteps.length - 1)), 1300);
      try {
        const [out] = await Promise.all([
          api<{ id: string; circleId: string | null }>("/api/interview", {
            action: "finish",
            id: idRef.current,
            transcript: turnsRef.current,
            conversationId: opts.conversationId ?? null,
            replay: opts.replay ?? false,
          }),
          wait(config.buildingSteps.length * 1300),
        ]);
        clearInterval(stepper);
        setBuildStep(config.buildingSteps.length);
        router.push(`/circle?interview=${out.id}`);
      } catch (err) {
        clearInterval(stepper);
        finishing.current = false;
        setFailure(err instanceof Error ? err.message : "Something went wrong.");
        setPhase("failed");
      }
    },
    [config.buildingSteps.length, router],
  );

  // ---- ElevenLabs ----
  const conversation = useConversation({
    onMessage: ({ message, role }) => {
      if (phaseRef.current !== "call") return;
      add(role, message);
      if (role === "user") {
        setWaiting(true);
        void extract();
      } else setWaiting(false);
    },
    onModeChange: ({ mode }) => mode === "speaking" && setWaiting(false),
    onDisconnect: (details) => {
      if (phaseRef.current !== "call" || finishing.current) return;
      if (channelRef.current !== "voice" && channelRef.current !== "text") return;
      const said = turnsRef.current.filter((t) => t.role === "user").length;
      if (details.reason === "error" && said === 0) {
        void fallBackToLocal(ui.error_connection);
        return;
      }
      void finish();
    },
    onError: (message) => {
      if (phaseRef.current === "call" && turnsRef.current.length === 0) void fallBackToLocal(String(message || ui.error_connection));
    },
  });
  const convRef = useRef(conversation);
  convRef.current = conversation;

  // ---- local fallback: Claude is the interviewer ----
  const localReply = useCallback(async () => {
    setWaiting(true);
    try {
      const out = await api<{ reply: string; interview_complete: boolean }>("/api/chat", { transcript: turnsRef.current });
      setWaiting(false);
      setLocalMode("speaking");
      add("agent", out.reply);
      await wait(Math.min(2600, 600 + out.reply.length * 18));
      setLocalMode("listening");
      if (out.interview_complete) void finish();
    } catch (err) {
      setWaiting(false);
      setNotice(err instanceof Error ? err.message : "Something went wrong.");
    }
  }, [add, finish]);

  const fallBackToLocal = useCallback(
    async (why: string) => {
      setNotice(`${why} Continuing in text with Claude as the interviewer.`);
      setChannel("local");
      channelRef.current = "local";
      showChat();
      if (turnsRef.current.length === 0) add("agent", config.agent.firstMessage);
    },
    [add, config.agent.firstMessage, showChat],
  );

  // ---- joining ----
  const join = async (want: Channel) => {
    setJoining(want);
    setNotice(null);
    try {
      const started = await api<{ id: string }>("/api/interview", { action: "start", name, channel: want === "local" ? "text" : want });
      idRef.current = started.id;
      turnsRef.current = [];
      setTurns([]);
      startedAt.current = Date.now();
      finishing.current = false;
      setChannel(want);
      channelRef.current = want;

      if (want === "replay") {
        const saved = await api<{ transcript: TranscriptTurn[] }>("/api/interview", { action: "replay" });
        setPhase("call");
        phaseRef.current = "call";
        void playSaved(saved.transcript);
        return;
      }
      if (!config.agent.ready) {
        setPhase("call");
        phaseRef.current = "call";
        await fallBackToLocal("The voice agent has not been created yet.");
        return;
      }
      if (want === "voice") {
        // Voice when the microphone is there; without it the same interviewer answers typed replies.
        try {
          const probe = await navigator.mediaDevices.getUserMedia({ audio: true });
          probe.getTracks().forEach((t) => t.stop());
        } catch {
          want = "text";
          setChannel("text");
          channelRef.current = "text";
          showChat();
          setNotice(ui.mic_off_notice ?? ui.error_mic);
        }
      }
      let credential: { conversationToken?: string; signedUrl?: string };
      try {
        credential = await api("/api/interview", { action: "credential", kind: want });
      } catch (err) {
        setPhase("call");
        phaseRef.current = "call";
        await fallBackToLocal(err instanceof Error ? err.message : ui.error_connection);
        return;
      }
      setPhase("call");
      phaseRef.current = "call";
      if (want === "voice") {
        convRef.current.startSession({ conversationToken: credential.conversationToken!, connectionType: "webrtc", stripAudioTags: true });
      } else {
        convRef.current.startSession({
          signedUrl: credential.signedUrl!,
          connectionType: "websocket",
          textOnly: true,
          stripAudioTags: true,
          overrides: { conversation: { textOnly: true } },
        });
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setJoining(null);
    }
  };

  // ---- replay of the saved interview ----
  const playSaved = async (saved: TranscriptTurn[]) => {
    for (const t of saved) {
      if (phaseRef.current !== "call") return;
      if (t.role === "agent") {
        setWaiting(false);
        setLocalMode("speaking");
        add("agent", t.text);
        await wait(Math.min(3200, 900 + t.text.length * 22));
        setLocalMode("listening");
      } else {
        await wait(500);
        add("user", t.text);
        void extract();
        await wait(Math.min(3600, 1000 + t.text.length * 16));
        setWaiting(true);
        await wait(500);
      }
    }
    setWaiting(false);
    await wait(600);
    if (phaseRef.current === "call") void finish({ replay: true });
  };

  // ---- typing ----
  const send = (text: string) => {
    const clean = text.trim();
    if (!clean || phase !== "call") return;
    add("user", clean);
    void extract();
    if (channel === "local") void localReply();
    else if (channel === "voice" || channel === "text") {
      setWaiting(true);
      conversation.sendUserMessage(clean);
    }
  };

  const hangUp = () => {
    setConfirmEnd(false);
    const said = turnsRef.current.filter((t) => t.role === "user").length;
    if (channel === "voice" || channel === "text") {
      if (said === 0) finishing.current = true; // nothing to profile: just leave
      conversation.endSession();
    }
    if (said === 0) {
      stopCamera();
      setPhase("lobby");
      setTurns([]);
      turnsRef.current = [];
      setCard(null);
      setRow(null);
      setCovered([]);
      return;
    }
    void finish({ conversationId: channel === "voice" || channel === "text" ? safeId(conversation) : null });
  };

  // ---- timer, camera ----
  useEffect(() => {
    if (phase !== "call") return;
    setSeconds(0);
    const t = setInterval(() => setSeconds(Math.round((Date.now() - startedAt.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamera(false);
  };
  const toggleCamera = async () => {
    if (camera) return stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      streamRef.current = stream;
      setCamera(true);
    } catch {
      setNotice("Orbit cannot reach your camera. The interview works without it.");
    }
  };
  useEffect(() => {
    if (camera && videoRef.current && streamRef.current) videoRef.current.srcObject = streamRef.current;
  }, [camera, phase]);
  useEffect(() => () => streamRef.current?.getTracks().forEach((t) => t.stop()), []);

  // ---- what the orb shows ----
  const live = channel === "voice" || channel === "text";
  const connecting = live && (conversation.status === "connecting" || (conversation.status !== "connected" && turns.length === 0));
  const orbState: OrbState =
    phase !== "call"
      ? "idle"
      : connecting
        ? "connecting"
        : waiting
          ? "thinking"
          : live
            ? conversation.isSpeaking
              ? "speaking"
              : "listening"
            : localMode;
  const levels = useCallback(() => {
    if (channelRef.current !== "voice") return { input: 0, output: 0 };
    try {
      return { input: convRef.current.getInputVolume(), output: convRef.current.getOutputVolume() };
    } catch {
      return { input: 0, output: 0 };
    }
  }, []);
  const statusText =
    orbState === "connecting"
      ? ui.status_connecting
      : orbState === "thinking"
        ? ui.status_thinking
        : orbState === "speaking"
          ? ui.status_speaking.replace("Orbit", config.agent.name)
          : channel === "voice" && conversation.isMuted
            ? ui.status_muted
            : ui.status_listening;

  const lastTurn = turns[turns.length - 1];
  const done = config.stages.filter((s) => covered.includes(s.id)).length;
  const current = config.stages.find((s) => !covered.includes(s.id));
  const selfName = name.trim() || "You";

  // ---------- lobby ----------
  if (phase === "lobby") {
    return (
      <div className="flex min-h-dvh flex-col bg-mist">
        <header className="flex h-16 items-center px-6">
          <Link href="/" className="text-lg" aria-label="Orbit home">
            <Wordmark />
          </Link>
        </header>
        <main className="mx-auto grid w-full max-w-[1080px] flex-1 items-center gap-10 px-6 pb-16 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-[28px] border border-line bg-white shadow-float">
            <Orb state="idle" className="size-[46%]" />
            <span className="absolute bottom-4 left-5 text-sm font-medium">{config.agent.name}</span>
          </div>
          <div>
            <h1 className="title">{ui.lobby_title}</h1>
            <p className="mt-4 max-w-[44ch] text-lg leading-relaxed text-dim">{ui.lobby_body}</p>
            <form
              className="mt-8 max-w-md"
              onSubmit={(e) => {
                e.preventDefault();
                void join("voice");
              }}
            >
              <label className="block max-w-sm">
                <span className="mb-1.5 block text-[13px] font-medium">{ui.name_label}</span>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={ui.name_placeholder} autoComplete="given-name" className="h-12 text-base" />
              </label>
              <div className="mt-5">
                <Button type="submit" size="lg" busy={joining === "voice"} disabled={joining != null}>
                  {ui.join ?? ui.join_voice}
                </Button>
              </div>
              <p className="mt-4 text-sm text-dim">{ui.mic_hint}</p>
              {config.demo?.hasReplay && (
                <button type="button" onClick={() => join("replay")} disabled={joining != null} className="mt-6 text-sm text-dim underline decoration-line-strong underline-offset-4 transition-colors hover:text-ink">
                  Play the saved interview
                </button>
              )}
            </form>
            {notice && (
              <p role="alert" className="mt-6 max-w-sm rounded-xl bg-danger-wash px-4 py-3 text-sm leading-relaxed text-danger">
                {notice}
              </p>
            )}
          </div>
        </main>
      </div>
    );
  }

  // ---------- building ----------
  if (phase === "building" || phase === "failed") {
    return (
      <div className="grid min-h-dvh place-items-center bg-mist px-6">
        <div className="w-full max-w-md text-center">
          <Orb state={phase === "failed" ? "idle" : "thinking"} className="mx-auto size-40" />
          {phase === "building" ? (
            <ol className="mt-10 space-y-3 text-left">
              {config.buildingSteps.map((s, i) => (
                <li key={s} className={cx("flex items-center gap-3 text-[17px] transition-colors duration-300", i > buildStep ? "text-faint" : "text-ink")}>
                  <span className="grid size-5 place-items-center">
                    {i < buildStep ? (
                      <motion.svg viewBox="0 0 20 20" className="size-5 text-nova-deep" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                        <path d="M4.5 10.5 8.5 14.5 15.5 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                      </motion.svg>
                    ) : i === buildStep ? (
                      <Spinner className="text-ink" />
                    ) : (
                      <span className="size-1.5 rounded-full bg-faint" />
                    )}
                  </span>
                  {s}
                </li>
              ))}
            </ol>
          ) : (
            <div className="mt-8">
              <p className="text-lg font-semibold">The card could not be built</p>
              <p className="mt-2 leading-relaxed text-dim">{failure}</p>
              <div className="mt-6 flex justify-center gap-3">
                <Button onClick={() => finish()}>Try again</Button>
                {config.demo?.hasReplay && (
                  <Button variant="secondary" onClick={() => finish({ replay: true })}>
                    Use the prepared profile
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ---------- the call ----------
  return (
    <div className="flex h-dvh flex-col bg-fog">
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 px-5">
        <div className="flex items-center gap-3 text-sm">
          <Wordmark className="text-base" />
          <span className="h-4 w-px bg-line-strong" />
          <span className="tabular text-dim">{clock(seconds)}</span>
        </div>
        <div className="flex min-w-0 items-center gap-3 text-sm" aria-label={`${done} of ${config.stages.length} topics covered`}>
          <span className="hidden truncate text-dim sm:block">{current ? current.title : "All topics covered"}</span>
          <span className="flex gap-1">
            {config.stages.map((s) => (
              <span key={s.id} className={cx("h-1.5 w-6 rounded-full transition-colors duration-500", covered.includes(s.id) ? "bg-nova" : "bg-black/12")} />
            ))}
          </span>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 gap-3 px-3">
        {/* stage */}
        <div className="relative min-w-0 flex-1 overflow-hidden rounded-[24px] bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
          <div className="absolute inset-0 grid place-items-center">
            <div className="relative grid w-[min(46vh,62%)] place-items-center">
              <Orb state={orbState} levels={levels} className="aspect-square w-full" />
            </div>
          </div>
          <div className="absolute left-5 top-4 flex items-center gap-2 text-sm">
            <span className="font-medium">{config.agent.name}</span>
            <span className="text-dim">{statusText}</span>
          </div>

          {/* self tile */}
          <div className="absolute bottom-4 right-4 aspect-[4/3] w-[clamp(120px,18vw,220px)] overflow-hidden rounded-2xl border border-line bg-fog shadow-float">
            {camera ? (
              <video ref={videoRef} autoPlay muted playsInline className="size-full -scale-x-100 object-cover" />
            ) : (
              <div className="grid size-full place-items-center">
                <Avatar id="self" name={selfName} size={56} />
              </div>
            )}
            <span className="absolute bottom-1.5 left-2.5 rounded-md bg-white/85 px-1.5 py-0.5 text-[13px] font-medium backdrop-blur">{selfName}</span>
          </div>

          {/* captions */}
          <AnimatePresence>
            {captions && lastTurn && (
              <motion.div
                key={turns.length}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="absolute bottom-5 left-5 right-[calc(clamp(120px,18vw,220px)+2.25rem)] flex justify-center"
              >
                <p className="max-w-[640px] rounded-2xl bg-ink/90 px-4 py-3 text-center text-[17px] leading-snug text-white backdrop-blur">
                  <span className="text-white/60">{lastTurn.role === "agent" ? config.agent.name : selfName}: </span>
                  {lastTurn.text}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {notice && (
            <div role="alert" className="absolute left-1/2 top-14 flex w-[min(520px,calc(100%-2rem))] -translate-x-1/2 items-start gap-3 rounded-2xl bg-amber-wash px-4 py-3 text-sm leading-relaxed text-amber">
              <span className="flex-1">{notice}</span>
              <button type="button" aria-label="Dismiss" onClick={() => setNotice(null)} className="mt-0.5 rounded-md p-0.5 hover:bg-black/5">
                <X className="size-4" />
              </button>
            </div>
          )}
        </div>

        {/* side: the card on top, the chat under it */}
        <AnimatePresence initial={false}>
          {(side.card || side.chat) && (
            <motion.aside
              key="side"
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 392, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="hidden shrink-0 overflow-hidden md:block"
            >
              <div className="flex h-full w-[392px] flex-col gap-3">
                {side.card && (
                  <section className="flex min-h-0 flex-[5] flex-col rounded-[24px] bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
                    <div className="flex h-12 shrink-0 items-center justify-between pl-5 pr-3">
                      <h2 className="font-semibold">{ui.card_title}</h2>
                      <button type="button" aria-label={`Hide ${ui.card_title}`} onClick={() => toggle("card")} className="rounded-full p-1.5 text-dim transition-colors hover:bg-fog hover:text-ink">
                        <X className="size-[18px]" />
                      </button>
                    </div>
                    <div className="scroll-quiet min-h-0 flex-1 overflow-y-auto px-5 pb-5">
                      <GiveGetCard member={card} needsLabel={config.needsLabel} givesLabel={config.givesLabel} empty={ui.card_empty} />
                      {row && <RowTable row={row} columns={config.rowColumns} />}
                    </div>
                  </section>
                )}
                {side.chat && (
                  <section className="flex min-h-0 flex-[6] flex-col rounded-[24px] bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
                    <div className="flex h-12 shrink-0 items-center justify-between pl-5 pr-3">
                      <h2 className="font-semibold">{ui.chat_title}</h2>
                      <button type="button" aria-label={`Hide ${ui.chat_title}`} onClick={() => toggle("chat")} className="rounded-full p-1.5 text-dim transition-colors hover:bg-fog hover:text-ink">
                        <X className="size-[18px]" />
                      </button>
                    </div>
                    <Chat turns={turns} agentName={config.agent.name} waiting={waiting} placeholder={ui.chat_placeholder} onSend={send} disabled={channel === "replay"} />
                  </section>
                )}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* control bar */}
      <footer className="flex h-20 shrink-0 items-center justify-center gap-3 px-4">
        {channel === "voice" && (
          <IconButton
            label={conversation.isMuted ? ui.tooltip_unmute : ui.tooltip_mute}
            tone={conversation.isMuted ? "off" : "plain"}
            onClick={() => conversation.setMuted(!conversation.isMuted)}
          >
            {conversation.isMuted ? <MicOff className="size-5" /> : <Mic className="size-5" />}
          </IconButton>
        )}
        <IconButton label={camera ? "Turn off camera" : "Turn on camera"} onClick={toggleCamera}>
          {camera ? <Video className="size-5" /> : <VideoOff className="size-5" />}
        </IconButton>
        <IconButton label={ui.tooltip_captions} active={captions} onClick={() => setCaptions((v) => !v)}>
          {captions ? <Captions className="size-5" /> : <CaptionsOff className="size-5" />}
        </IconButton>
        {/* wide screens toggle a section of the side; phones open a sheet */}
        <span className="hidden gap-3 md:flex">
          <IconButton label={ui.tooltip_card} active={side.card} onClick={() => toggle("card")}>
            <IdCard className="size-5" />
          </IconButton>
          <IconButton label={ui.tooltip_chat} active={side.chat} onClick={() => toggle("chat")}>
            <MessageSquare className="size-5" />
          </IconButton>
        </span>
        <span className="flex gap-3 md:hidden">
          <IconButton label={ui.tooltip_card} active={panel === "card"} onClick={() => toggle("card")}>
            <IdCard className="size-5" />
          </IconButton>
          <IconButton label={ui.tooltip_chat} active={panel === "chat"} onClick={() => toggle("chat")}>
            <MessageSquare className="size-5" />
          </IconButton>
        </span>
        <IconButton label={ui.tooltip_end} tone="danger" onClick={() => (done >= config.stages.length || turns.filter((t) => t.role === "user").length === 0 ? hangUp() : setConfirmEnd(true))}>
          <PhoneOff className="size-5" />
        </IconButton>
      </footer>

      {/* on small screens the panel is a sheet */}
      <AnimatePresence>
        {panel && (
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 bottom-0 z-30 flex h-[62dvh] flex-col rounded-t-[24px] bg-white shadow-pop md:hidden"
          >
            <div className="flex h-12 shrink-0 items-center justify-between px-5">
              <h2 className="font-semibold">{panel === "card" ? ui.card_title : ui.chat_title}</h2>
              <button type="button" aria-label="Close panel" onClick={() => setPanel(null)} className="rounded-full p-1.5 text-dim">
                <X className="size-[18px]" />
              </button>
            </div>
            {panel === "card" ? (
              <div className="scroll-quiet min-h-0 flex-1 overflow-y-auto px-5 pb-6">
                <GiveGetCard member={card} needsLabel={config.needsLabel} givesLabel={config.givesLabel} empty={ui.card_empty} />
              </div>
            ) : (
              <Chat turns={turns} agentName={config.agent.name} waiting={waiting} placeholder={ui.chat_placeholder} onSend={send} disabled={channel === "replay"} />
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <Dialog open={confirmEnd} onClose={() => setConfirmEnd(false)} title={ui.leave_confirm_title}>
        <p className="leading-relaxed text-dim">
          Orbit has heard {done} of {config.stages.length} topics. It will build your card from what you have said so far; a short interview gives a thinner card.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setConfirmEnd(false)}>
            {ui.leave_cancel}
          </Button>
          <Button variant="danger" onClick={hangUp}>
            {ui.leave_confirm_action}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

function safeId(c: { getId: () => string }): string | null {
  try {
    return c.getId() || null;
  } catch {
    return null;
  }
}

function Chat({
  turns,
  agentName,
  waiting,
  placeholder,
  onSend,
  disabled,
}: {
  turns: TranscriptTurn[];
  agentName: string;
  waiting: boolean;
  placeholder: string;
  onSend: (text: string) => void;
  disabled?: boolean;
}) {
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns.length, waiting]);
  return (
    <>
      <div className="scroll-quiet min-h-0 flex-1 space-y-3 overflow-y-auto px-5 pb-4" aria-live="polite">
        {turns.map((t, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className={cx("flex", t.role === "user" && "justify-end")}>
            <div className={cx("max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[15px] leading-snug", t.role === "user" ? "bg-ink text-white" : "bg-fog text-ink")}>
              {t.role === "agent" && <span className="mb-0.5 block text-[13px] font-medium text-nova-deep">{agentName}</span>}
              {t.text}
            </div>
          </motion.div>
        ))}
        {waiting && (
          <div className="flex gap-1 px-1 py-2" aria-label={`${agentName} is writing`}>
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-1.5 animate-bounce rounded-full bg-faint" style={{ animationDelay: `${i * 120}ms` }} />
            ))}
          </div>
        )}
        <div ref={end} />
      </div>
      <form
        className="flex shrink-0 items-center gap-2 border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault();
          onSend(text);
          setText("");
        }}
      >
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} disabled={disabled} aria-label={placeholder} className="h-11 rounded-full px-4" />
        <button
          type="submit"
          aria-label="Send"
          disabled={disabled || !text.trim()}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-white transition-[transform,opacity] duration-150 active:scale-95 disabled:opacity-30"
        >
          <SendHorizontal className="size-[18px]" />
        </button>
      </form>
    </>
  );
}

/** The new member's row, in the dataset's own columns. */
function RowTable({ row, columns }: { row: SurveyRow; columns: string[] }) {
  const filled = columns.filter((c) => (row[c] ?? "").trim());
  if (filled.length === 0) return null;
  return (
    <section className="mt-7 border-t border-line pt-5">
      <h3 className="text-[13px] font-medium text-dim">Your row in the survey&apos;s columns</h3>
      <dl className="mt-3 space-y-2.5">
        <AnimatePresence initial={false}>
          {filled.map((c) => (
            <motion.div key={c} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[13px] leading-snug">
              <dt className="font-mono text-[12px] text-faint">{c}</dt>
              <dd className="mt-0.5 text-ink">{row[c]}</dd>
            </motion.div>
          ))}
        </AnimatePresence>
      </dl>
    </section>
  );
}
