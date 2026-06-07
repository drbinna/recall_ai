import { useCallback, useMemo, useRef, useState } from "react";
import { ConnectionState } from "livekit-client";
import { AnamLiveSession, type AnamLiveSessionHandle } from "./AnamLiveSession";
import { useLiveKitRoom, type AgentMessage } from "../livekit/useLiveKitRoom";

interface Props {
  // Anam persona id (the same UUID used on /live)
  anamPersonaId: string;
  // LiveKit room prefix — matches the agent worker's persona dispatcher
  // (e.g. "ava" → agent picks Ava; "sam" → agent picks Sam).
  roomPrefix: "ava" | "sam";
  // Button label before the session starts.
  buttonLabel: string;
  // Caption shown under the persona's name (e.g. "Lead Gen")
  caption?: string;
}

// InlineLiveSession is the landing-page version of /live: a small "Talk to X"
// button that, when clicked, mounts the full LiveKit + agent + Anam pipeline
// inline. Click "End" to close the room and collapse back to the button.
export function InlineLiveSession({ anamPersonaId, roomPrefix, buttonLabel, caption }: Props) {
  const [active, setActive] = useState(false);
  const anamRef = useRef<AnamLiveSessionHandle>(null);
  const talkStreamRef = useRef<ReturnType<NonNullable<AnamLiveSessionHandle["client"]>["createTalkMessageStream"]> | null>(null);

  const identity = useMemo(() => `web-${Math.random().toString(36).slice(2, 10)}`, []);
  const roomName = `${roomPrefix}-${identity}`;

  const onAgentMessage = useCallback((msg: AgentMessage) => {
    if (msg.kind !== "assistant") return;
    if (!talkStreamRef.current && anamRef.current) {
      try { talkStreamRef.current = anamRef.current.beginStream(); }
      catch { return; }
    }
    const stream = talkStreamRef.current;
    if (!stream) return;
    stream.streamMessageChunk(msg.chunk, msg.final);
    if (msg.final) talkStreamRef.current = null;
  }, []);

  const { state, error } = useLiveKitRoom({
    roomName,
    identity,
    enabled: active,
    onAgentMessage,
  });

  if (!active) {
    return (
      <div className="mt-6 flex flex-col items-start gap-2">
        <button
          onClick={() => setActive(true)}
          className="inline-flex items-center gap-2 rounded-full bg-[#ef2b3b] px-5 py-2 text-[13px] font-medium text-white shadow-[0_0_30px_rgba(239,43,59,0.35)] transition-transform hover:-translate-y-0.5 hover:shadow-[0_0_45px_rgba(239,43,59,0.55)]"
        >
          <span className="inline-block h-2 w-2 rounded-full bg-white" />
          {buttonLabel}
        </button>
        <span className="text-[11px] italic text-white/45">Please allow a moment to load.</span>
      </div>
    );
  }

  return (
    <div className="mt-6 flex w-full max-w-[480px] flex-col items-center gap-3">
      <div className="relative w-full overflow-hidden rounded-2xl ring-1 ring-white/10">
        <AnamLiveSession
          ref={anamRef}
          personaId={anamPersonaId}
          className="aspect-[3/4] w-full bg-white/5"
        />
      </div>
      <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/45">
        {caption ? `${caption} · ` : ""}{ConnectionState[state]}
      </div>
      {state !== ConnectionState.Connected && (
        <span className="text-[11px] italic text-white/45">Please allow a moment to load.</span>
      )}
      {error && (
        <div className="text-[11px] text-red-400">{error}</div>
      )}
      <button
        onClick={() => setActive(false)}
        className="rounded-full border border-white/15 px-4 py-1.5 text-[11px] uppercase tracking-[0.2em] text-white/70 transition-colors hover:bg-white/5 hover:text-white"
      >
        End
      </button>
    </div>
  );
}
