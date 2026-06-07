import { useEffect, useRef, useState } from "react";
import { Room, RoomEvent, ConnectionState, type RemoteParticipant } from "livekit-client";
import { fetchLiveKitToken, LIVEKIT_URL } from "../../lib/api";

// Text messages arrive over the LiveKit data channel as UTF-8 JSON of shape
// { kind: "transcript" | "assistant", chunk: string, final: boolean }.
// The Python agent worker is the producer; the browser is the consumer.
export interface AgentMessage {
  kind: "transcript" | "assistant";
  chunk: string;
  final: boolean;
}

interface Options {
  roomName: string;
  identity: string;
  // Optional CRM lead id to scope Moss queries/writes to a known lead.
  // When null/undefined, the agent treats the call as cold inbound.
  leadId?: string;
  enabled?: boolean;
  onAgentMessage?: (msg: AgentMessage) => void;
}

export function useLiveKitRoom({ roomName, identity, leadId, enabled = true, onAgentMessage }: Options) {
  const roomRef = useRef<Room | null>(null);
  const [state, setState] = useState<ConnectionState>(ConnectionState.Disconnected);
  const [error, setError] = useState<string | null>(null);
  const onMsgRef = useRef(onAgentMessage);
  onMsgRef.current = onAgentMessage;

  useEffect(() => {
    if (!enabled) return;
    if (!LIVEKIT_URL) {
      setError("VITE_LIVEKIT_URL not set");
      return;
    }

    let cancelled = false;
    const room = new Room({ adaptiveStream: true, dynacast: true });
    roomRef.current = room;

    room.on(RoomEvent.ConnectionStateChanged, setState);
    room.on(RoomEvent.DataReceived, (payload: Uint8Array, _participant?: RemoteParticipant) => {
      try {
        const msg = JSON.parse(new TextDecoder().decode(payload)) as AgentMessage;
        onMsgRef.current?.(msg);
      } catch {
        // Non-JSON data payloads are ignored; the agent contract is JSON only.
      }
    });

    (async () => {
      try {
        const token = await fetchLiveKitToken(roomName, identity, leadId);
        if (cancelled) return;
        await room.connect(LIVEKIT_URL!, token);
        if (cancelled) {
          await room.disconnect();
          return;
        }
        // Publish mic so the agent can run STT against the caller. Camera is
        // off — the persona avatar comes from Anam, not from the user's webcam.
        await room.localParticipant.setMicrophoneEnabled(true);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      }
    })();

    return () => {
      cancelled = true;
      room.disconnect();
      roomRef.current = null;
    };
  }, [enabled, roomName, identity, leadId]);

  return { room: roomRef.current, state, error };
}
