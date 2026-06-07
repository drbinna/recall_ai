import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { SignJWT } from "npm:jose@5";
import * as kv from "./kv_store.ts";
const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-ded60d15/health", (c) => {
  return c.json({ status: "ok" });
});

// Mint an Anam session token. The browser SDK uses this short-lived token
// to open a WebRTC stream; the ANAM_API_KEY itself never leaves the server.
// Docs: https://docs.anam.ai/api-reference/auth/session-token
app.post("/make-server-ded60d15/anam/session-token", async (c) => {
  const apiKey = Deno.env.get("ANAM_API_KEY");
  if (!apiKey) {
    console.log("Anam session-token error: ANAM_API_KEY env var is not set");
    return c.json({ error: "ANAM_API_KEY is not configured on the server." }, 500);
  }

  let body: { personaId?: string; personaConfig?: Record<string, unknown> } = {};
  try {
    body = await c.req.json();
  } catch (_e) {
    // empty body is allowed; we still require a personaId/personaConfig below
  }

  const personaConfig =
    body.personaConfig ?? (body.personaId ? { personaId: body.personaId } : null);

  if (!personaConfig) {
    return c.json({ error: "Missing personaId or personaConfig in request body." }, 400);
  }

  try {
    const res = await fetch("https://api.anam.ai/v1/auth/session-token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ personaConfig }),
    });

    const text = await res.text();
    if (!res.ok) {
      console.log(
        `Anam session-token upstream error (${res.status}) for personaConfig ${JSON.stringify(
          personaConfig,
        )}: ${text}`,
      );
      return c.json(
        { error: `Anam token request failed (${res.status})`, detail: text },
        502,
      );
    }

    const json = JSON.parse(text);
    return c.json({ sessionToken: json.sessionToken ?? json.token ?? null });
  } catch (err) {
    console.log("Anam session-token unexpected error:", err);
    return c.json({ error: `Anam token request threw: ${String(err)}` }, 500);
  }
});

// Mint a short-lived LiveKit access token. The browser uses this to join a
// room; the Python agent worker subscribes to the same room via server creds.
// Docs: https://docs.livekit.io/home/get-started/authentication/
app.post("/make-server-ded60d15/livekit/token", async (c) => {
  const apiKey = Deno.env.get("LIVEKIT_API_KEY");
  const apiSecret = Deno.env.get("LIVEKIT_API_SECRET");
  if (!apiKey || !apiSecret) {
    console.log("LiveKit token error: LIVEKIT_API_KEY / LIVEKIT_API_SECRET not set");
    return c.json({ error: "LiveKit credentials are not configured on the server." }, 500);
  }

  let body: { roomName?: string; identity?: string; leadId?: string } = {};
  try { body = await c.req.json(); } catch (_e) { /* empty body is invalid */ }
  if (!body.roomName || !body.identity) {
    return c.json({ error: "Missing roomName or identity in request body." }, 400);
  }

  try {
    // LiveKit JWT shape: standard HS256 JWT with a `video` grants claim.
    // Spec: https://docs.livekit.io/home/get-started/authentication/#access-token
    // `metadata` rides as a participant-level claim — the Python agent reads
    // participant.metadata to scope Moss queries / writes to this lead.
    const now = Math.floor(Date.now() / 1000);
    const metadata = JSON.stringify({ lead_id: body.leadId ?? null });
    const token = await new SignJWT({
      video: {
        room: body.roomName,
        roomJoin: true,
        canPublish: true,
        canSubscribe: true,
        canPublishData: true,
      },
      metadata,
    })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setIssuer(apiKey)
      .setSubject(body.identity)
      .setIssuedAt(now)
      .setNotBefore(now)
      .setExpirationTime(now + 60 * 10)
      .sign(new TextEncoder().encode(apiSecret));
    return c.json({ token });
  } catch (err) {
    console.log("LiveKit token unexpected error:", err);
    return c.json({ error: `LiveKit token mint threw: ${String(err)}` }, 500);
  }
});

Deno.serve(app.fetch);