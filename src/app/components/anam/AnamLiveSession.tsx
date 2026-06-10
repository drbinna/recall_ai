import { forwardRef, useEffect, useImperativeHandle, useId, useRef, useState } from "react";
import { createClient, type AnamClient } from "@anam-ai/js-sdk";
import { fetchAnamSessionToken } from "../../lib/api";
import { avaPersonaConfig, type AnamPersonaIds } from "../../lib/ava-persona";

// AnamLiveSession owns the full conversation: input audio is enabled so the
// persona brain hears the caller directly. Tool calling is temporarily off
// while we re-wire to Anam's new (post-legacy) tool delivery path; the
// system prompt + ICP playbook live on the persona itself via avaPersonaConfig.

export interface AnamLiveSessionHandle {
  client: AnamClient | null;
}

interface Props extends AnamPersonaIds {
  className?: string;
  onReady?: () => void;
}

export const AnamLiveSession = forwardRef<AnamLiveSessionHandle, Props>(
  function AnamLiveSession({ avatarId, voiceId, llmId, className, onReady }, ref) {
    const videoId = useId();
    const clientRef = useRef<AnamClient | null>(null);
    const [error, setError] = useState<string | null>(null);

    useImperativeHandle(ref, () => ({
      get client() {
        return clientRef.current;
      },
    }));

    useEffect(() => {
      let cancelled = false;

      (async () => {
        try {
          const personaConfig = avaPersonaConfig({ avatarId, voiceId, llmId });
          const token = await fetchAnamSessionToken(personaConfig);
          if (cancelled) return;

          const client = createClient(token);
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
    }, [avatarId, voiceId, llmId, videoId, onReady]);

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
