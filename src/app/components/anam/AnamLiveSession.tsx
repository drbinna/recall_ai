import { forwardRef, useEffect, useImperativeHandle, useId, useRef, useState } from "react";
import { createClient, type AnamClient } from "@anam-ai/js-sdk";
import { fetchAnamSessionToken } from "../../lib/api";

// We pass disableInputAudio: true on the Anam client to keep the persona's
// built-in brain from autonomously responding to mic input. Our LiveKit agent
// owns the LLM; Anam is just TTS + lip-sync driven by our talk() commands.

export interface AnamLiveSessionHandle {
  // Speak a single utterance. Resolves once the talk command is acknowledged.
  talk: (text: string) => Promise<void>;
  // For streaming LLM tokens. Caller pushes chunks; Anam handles TTS + lip-sync
  // and emits TALK_STREAM_INTERRUPTED when the user starts speaking.
  beginStream: () => ReturnType<AnamClient["createTalkMessageStream"]>;
  client: AnamClient | null;
}

interface Props {
  personaId: string;
  className?: string;
  // Optional callback when the avatar is fully streaming and ready for talk()
  onReady?: () => void;
}

// AnamLiveSession mounts the Anam JS SDK against a <video> element and exposes
// imperative `talk()` / `beginStream()` so a parent component can drive what
// the avatar says — e.g. forwarding text chunks from a LiveKit data channel.
export const AnamLiveSession = forwardRef<AnamLiveSessionHandle, Props>(
  function AnamLiveSession({ personaId, className, onReady }, ref) {
    const videoId = useId();
    const clientRef = useRef<AnamClient | null>(null);
    const [error, setError] = useState<string | null>(null);

    useImperativeHandle(ref, () => ({
      talk: async (text: string) => {
        if (!clientRef.current) throw new Error("Anam session not ready");
        await clientRef.current.talk(text);
      },
      beginStream: () => {
        if (!clientRef.current) throw new Error("Anam session not ready");
        return clientRef.current.createTalkMessageStream();
      },
      get client() {
        return clientRef.current;
      },
    }));

    useEffect(() => {
      let cancelled = false;
      (async () => {
        try {
          const token = await fetchAnamSessionToken(personaId);
          if (cancelled) return;
          // disableInputAudio: true → Anam's brain never gets mic input,
          // so it can't autonomously respond. Our talk() commands are the
          // only source of avatar speech.
          const client = createClient(token, { disableInputAudio: true });
          clientRef.current = client;
          await client.streamToVideoElement(videoId);
          if (cancelled) return;
          onReady?.();
        } catch (e) {
          if (!cancelled) setError(e instanceof Error ? e.message : String(e));
        }
      })();
      return () => {
        cancelled = true;
        clientRef.current = null;
      };
    }, [personaId, videoId, onReady]);

    return (
      <div className={className}>
        <video id={videoId} autoPlay playsInline className="h-full w-full object-cover" />
        {error && (
          <div className="mt-2 text-[11px] text-red-400">Anam session error: {error}</div>
        )}
      </div>
    );
  },
);
