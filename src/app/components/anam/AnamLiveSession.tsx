import { forwardRef, useEffect, useImperativeHandle, useId, useRef, useState } from "react";
import { createClient, type AnamClient } from "@anam-ai/js-sdk";
import { fetchAnamSessionToken } from "../../lib/api";
import { AVA_TOOL_SCHEMAS, avaPersonaConfig, type AvaToolName } from "../../lib/ava-persona";
import { callTool } from "../../lib/tools";

// AnamLiveSession owns the full conversation: input audio is enabled so the
// persona brain hears the caller directly. Tool schemas now live on the Anam
// dashboard persona (the session-time `brain` override was deprecated); we
// still register client-side handlers here so when Anam emits a tool call we
// dispatch it through the Supabase edge function.

export interface AnamLiveSessionHandle {
  client: AnamClient | null;
}

interface Props {
  personaId: string;
  className?: string;
  onReady?: () => void;
}

export const AnamLiveSession = forwardRef<AnamLiveSessionHandle, Props>(
  function AnamLiveSession({ personaId, className, onReady }, ref) {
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
      const unregisters: Array<() => void> = [];

      (async () => {
        try {
          const personaConfig = avaPersonaConfig(personaId);
          const token = await fetchAnamSessionToken(personaConfig);
          if (cancelled) return;

          const client = createClient(token);
          clientRef.current = client;

          for (const tool of AVA_TOOL_SCHEMAS) {
            const name = tool.name as AvaToolName;
            const unregister = client.registerToolCallHandler(name, {
              onStart: async (payload) => {
                const result = await callTool(name, payload.arguments ?? {});
                return JSON.stringify(result);
              },
            });
            unregisters.push(unregister);
          }

          await client.streamToVideoElement(videoId);
          if (cancelled) return;
          onReady?.();
        } catch (e) {
          if (!cancelled) setError(e instanceof Error ? e.message : String(e));
        }
      })();

      return () => {
        cancelled = true;
        for (const u of unregisters) u();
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
