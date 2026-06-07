import { useCallback, useMemo, useRef, useState } from "react";
import { ConnectionState } from "livekit-client";
import { AnamLiveSession, type AnamLiveSessionHandle } from "../components/anam/AnamLiveSession";
import { useLiveKitRoom, type AgentMessage } from "../components/livekit/useLiveKitRoom";

// Each persona is an (Anam persona, LiveKit room name, label) tuple. The
// LiveKit room name doubles as the agent dispatch key — the Python worker
// reads it to pick which Moss knowledge base to attach.
const PERSONAS = [
  { key: "ava", label: "Ava (Lead Gen)", anamPersonaId: import.meta.env.VITE_ANAM_PERSONA_AVA as string, roomPrefix: "ava" },
  { key: "sam", label: "Sam (Support)", anamPersonaId: import.meta.env.VITE_ANAM_PERSONA_SAM as string, roomPrefix: "sam" },
];

export default function Live() {
  const [activeKey, setActiveKey] = useState(PERSONAS[0].key);
  const active = PERSONAS.find(p => p.key === activeKey)!;

  const anamRef = useRef<AnamLiveSessionHandle>(null);
  // One stream per assistant turn. We open on the first chunk of a turn and
  // close on the final chunk so Anam knows when to release lip-sync.
  const talkStreamRef = useRef<ReturnType<NonNullable<AnamLiveSessionHandle["client"]>["createTalkMessageStream"]> | null>(null);

  const [transcript, setTranscript] = useState<{ speaker: "user" | "assistant"; text: string }[]>([]);
  const [partialAssistant, setPartialAssistant] = useState("");

  const identity = useMemo(() => `web-${Math.random().toString(36).slice(2, 10)}`, []);
  const roomName = `${active.roomPrefix}-${identity}`;

  const onAgentMessage = useCallback((msg: AgentMessage) => {
    if (msg.kind === "transcript") {
      if (msg.final) {
        setTranscript(t => [...t, { speaker: "user", text: msg.chunk }]);
      }
      return;
    }
    if (msg.kind !== "assistant") return;

    // Forward to Anam for TTS + lip-sync. Open a stream on first chunk, close
    // it on `final`. Anam's barge-in handler fires TALK_STREAM_INTERRUPTED
    // automatically if the user starts talking mid-utterance.
    if (!talkStreamRef.current && anamRef.current) {
      try {
        talkStreamRef.current = anamRef.current.beginStream();
      } catch {
        // Session not ready yet; drop this turn rather than crash.
        return;
      }
    }
    const stream = talkStreamRef.current;
    if (!stream) return;
    stream.streamMessageChunk(msg.chunk, msg.final);
    setPartialAssistant(prev => prev + msg.chunk);

    if (msg.final) {
      setTranscript(t => [...t, { speaker: "assistant", text: partialAssistant + msg.chunk }]);
      setPartialAssistant("");
      talkStreamRef.current = null;
    }
  }, [partialAssistant]);

  const { state, error } = useLiveKitRoom({
    roomName,
    identity,
    onAgentMessage,
  });

  return (
    <div className="min-h-screen w-full bg-black px-8 py-10 text-white" style={{ fontFamily: "Inter, sans-serif" }}>
      <div className="mx-auto flex max-w-5xl flex-col gap-8">
        <header className="flex items-center justify-between">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.4em] text-white/45">
              Recall · live demo
            </div>
            <h1 className="mt-2 text-[28px] font-medium tracking-tight">
              Talk to <span className="text-[#ef2b3b]">{active.label}</span>
            </h1>
          </div>
          <nav className="flex gap-2">
            {PERSONAS.map(p => (
              <button
                key={p.key}
                onClick={() => setActiveKey(p.key)}
                className={`rounded-full px-4 py-1.5 text-[12px] tracking-tight ring-1 transition-colors ${
                  p.key === activeKey
                    ? "bg-[#ef2b3b] text-white ring-[#ef2b3b]"
                    : "bg-transparent text-white/70 ring-white/15 hover:text-white"
                }`}
              >
                {p.label}
              </button>
            ))}
          </nav>
        </header>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-[480px_1fr]">
          <AnamLiveSession
            key={active.key}
            ref={anamRef}
            personaId={active.anamPersonaId}
            className="aspect-[3/4] w-full overflow-hidden rounded-2xl bg-white/5 ring-1 ring-white/10"
          />

          <div className="flex flex-col gap-4">
            <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/45">
              Room · {roomName} · {ConnectionState[state]}
            </div>
            {error && (
              <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">
                {error}
              </div>
            )}

            <div className="flex-1 space-y-3 overflow-y-auto rounded-lg bg-white/[0.02] p-4 ring-1 ring-white/5">
              {transcript.length === 0 && !partialAssistant && (
                <div className="text-[13px] text-white/40">
                  Say hello to {active.label.split(" ")[0]} — STT lives in the Python worker, replies stream into the avatar with lip-sync.
                </div>
              )}
              {transcript.map((t, i) => (
                <div key={i} className="text-[13px] leading-relaxed">
                  <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">
                    {t.speaker === "user" ? "You" : active.label.split(" ")[0]}
                  </span>
                  <div className="mt-1 text-white/85">{t.text}</div>
                </div>
              ))}
              {partialAssistant && (
                <div className="text-[13px] leading-relaxed">
                  <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#ef2b3b]/70">
                    {active.label.split(" ")[0]} · streaming
                  </span>
                  <div className="mt-1 text-white/85">{partialAssistant}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
