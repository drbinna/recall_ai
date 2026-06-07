// Centralized config for talking to the Recall backend (Supabase Edge Function
// at supabase/functions/server) and to LiveKit. All values come from Vite env
// vars, so missing keys surface as a clear runtime error instead of silent
// failures deep in a fetch handler.

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const LIVEKIT_URL = import.meta.env.VITE_LIVEKIT_URL as string | undefined;

function requireEnv(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `${name} is not set. Add it to .env.local (see .env.example) and restart \`pnpm dev\`.`,
    );
  }
  return value;
}

// Note: the Supabase function name `make-server-ded60d15` is ALSO a path
// prefix the Hono app expects to see — Supabase doesn't strip it before
// dispatching. The route paths in supabase/functions/.../index.ts include it.
function edgeUrl(path: string): string {
  const base = requireEnv("VITE_SUPABASE_URL", SUPABASE_URL).replace(/\/$/, "");
  return `${base}/functions/v1${path}`;
}

async function edgePost<TBody, TResp>(path: string, body: TBody): Promise<TResp> {
  const res = await fetch(edgeUrl(path), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${requireEnv("VITE_SUPABASE_ANON_KEY", SUPABASE_ANON_KEY)}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`POST ${path} failed (${res.status}): ${detail}`);
  }
  return (await res.json()) as TResp;
}

export async function fetchAnamSessionToken(personaId: string): Promise<string> {
  const { sessionToken } = await edgePost<
    { personaId: string },
    { sessionToken: string | null }
  >("/make-server-ded60d15/anam/session-token", { personaId });
  if (!sessionToken) throw new Error("Edge function returned no Anam session token");
  return sessionToken;
}

export async function fetchLiveKitToken(
  roomName: string,
  identity: string,
  leadId?: string,
): Promise<string> {
  const { token } = await edgePost<
    { roomName: string; identity: string; leadId?: string },
    { token: string }
  >("/make-server-ded60d15/livekit/token", { roomName, identity, leadId });
  return token;
}
