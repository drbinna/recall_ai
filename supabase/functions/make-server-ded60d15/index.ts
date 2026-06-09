import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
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

// Ava tool dispatcher. The Anam SDK emits tool-call events in the browser,
// which proxies them here as POST /ava/tools/<name>. Each handler owns its
// own upstream — CRM (Supabase KV), Slack (webhook), and deterministic stubs
// for the company/case-study lookups so the demo works without third-party
// keys. Replace stubs with real PDL/Clearbit + Pinecone when the keys land.
type ToolHandler = (args: Record<string, unknown>) => Promise<unknown>;

function norm(s: unknown): string {
  return typeof s === "string" ? s.trim().toLowerCase() : "";
}

async function recall_prior_context(args: Record<string, unknown>) {
  const email = norm(args.email);
  const phone = norm(args.phone);
  if (!email && !phone) return { known: false };
  const key = email ? `lead:email:${email}` : `lead:phone:${phone}`;
  const lead = await kv.get(key);
  if (!lead) return { known: false };
  return {
    known: true,
    name: lead.name,
    company: lead.company,
    last_topic: lead.use_case ?? lead.notes ?? null,
    last_seen: lead.updated_at ?? null,
  };
}

// Deterministic stub. Real impl would hit PDL/Clearbit/Apollo. Keyed off
// domain so Ava gets consistent results across a conversation.
function lookup_company(args: Record<string, unknown>) {
  const domain = norm(args.domain);
  if (!domain) return { error: "domain is required" };
  const lower = domain;
  const isEcom = /shop|ecom|store|retail|cart/.test(lower);
  const isLogistics = /logi|warehouse|3pl|fulfil|ship/.test(lower);
  const industry = isLogistics ? "3PL / Logistics" : isEcom ? "E-commerce" : "B2B Software";
  // Pseudo-stable size from a cheap hash of the domain.
  let h = 0;
  for (const c of lower) h = (h * 31 + c.charCodeAt(0)) | 0;
  const orders = [12_000, 45_000, 80_000, 150_000, 300_000][Math.abs(h) % 5];
  return {
    domain,
    industry,
    hq: "United States",
    employees: [50, 120, 300, 800][Math.abs(h >> 3) % 4],
    monthly_orders: orders,
    fulfillment: isLogistics || isEcom ? "semi-manual picking" : "n/a",
    tech_stack: isEcom ? ["Shopify", "ShipStation"] : ["NetSuite"],
  };
}

function check_icp_fit(args: Record<string, unknown>) {
  const company = (args.company ?? {}) as Record<string, unknown>;
  const use_case = norm(args.use_case);
  const industry = norm(company.industry);
  const hq = norm(company.hq);
  const orders = Number(company.monthly_orders ?? 0);
  const fulfillment = norm(company.fulfillment);

  const reasons: string[] = [];
  const disqualifiers: string[] = [];
  let score = 0;

  if (/3pl|logistics|e-?commerce/.test(industry)) {
    score += 30;
    reasons.push("industry match (3PL / e-commerce)");
  } else {
    disqualifiers.push(`industry ${industry || "unknown"} not in ICP`);
  }
  if (orders >= 50_000) {
    score += 30;
    reasons.push(`${orders.toLocaleString()} orders/mo ≥ 50k`);
  } else if (orders > 0) {
    disqualifiers.push(`${orders.toLocaleString()} orders/mo below 50k threshold`);
  }
  if (/united states|usa|us|canada|ca/.test(hq)) {
    score += 20;
    reasons.push("US/CA HQ");
  } else if (hq) {
    disqualifiers.push(`HQ ${hq} outside US/CA`);
  }
  if (/manual|semi/.test(fulfillment)) {
    score += 20;
    reasons.push("manual / semi-manual picking today");
  }
  if (use_case) reasons.push(`use case: ${use_case}`);

  return { score, reasons, disqualifiers, recommendation: score >= 70 ? "book" : "nurture" };
}

const CASE_STUDIES = [
  {
    id: "cs_peak_3pl",
    title: "Peak 3PL — 220k orders/mo, zero peak-season hires",
    industry: "3PL / Logistics",
    problem: "manual picking, seasonal labor crunch",
    outcome: "3.2x picks/hour, $1.4M labor saved in Q4",
  },
  {
    id: "cs_shopcraft",
    title: "Shopcraft — DTC apparel, sub-24h SLA",
    industry: "E-commerce",
    problem: "split-shipment errors, slow pick paths",
    outcome: "98.7% on-time, 41% lower error rate",
  },
  {
    id: "cs_brightline",
    title: "Brightline Foods — cold chain, lot tracking",
    industry: "3PL / Logistics",
    problem: "FEFO compliance, manual lot capture",
    outcome: "100% lot capture, FDA audit-ready in 6 wks",
  },
] as const;

function search_case_studies(args: Record<string, unknown>) {
  const industry = norm(args.industry);
  const problem = norm(args.problem);
  const scored = CASE_STUDIES.map((cs) => {
    let s = 0;
    if (industry && cs.industry.toLowerCase().includes(industry)) s += 2;
    for (const tok of problem.split(/\s+/).filter(Boolean)) {
      if (cs.problem.toLowerCase().includes(tok)) s += 1;
    }
    return { ...cs, _score: s };
  })
    .sort((a, b) => b._score - a._score)
    .slice(0, 3)
    .map(({ _score: _, ...rest }) => rest);
  return { results: scored };
}

async function book_meeting(args: Record<string, unknown>) {
  const attendee_email = norm(args.attendee_email);
  const slot_iso = String(args.slot_iso ?? "");
  const rep = String(args.rep ?? "AE");
  if (!attendee_email || !slot_iso) {
    return { error: "attendee_email and slot_iso are required" };
  }
  const id = `mtg_${crypto.randomUUID()}`;
  const meeting = { id, attendee_email, slot_iso, rep, created_at: new Date().toISOString() };
  await kv.set(`meeting:${id}`, meeting);
  await kv.set(`meeting:by_email:${attendee_email}:${slot_iso}`, meeting);
  return { booked: true, meeting_id: id, confirmation: `Booked ${rep} for ${attendee_email} at ${slot_iso}` };
}

async function save_lead(args: Record<string, unknown>) {
  const email = norm(args.email);
  if (!email) return { error: "email is required" };
  const existing = (await kv.get(`lead:email:${email}`)) ?? {};
  const lead = {
    ...existing,
    name: args.name ?? existing.name ?? null,
    email,
    company: args.company ?? existing.company ?? null,
    use_case: args.use_case ?? existing.use_case ?? null,
    timeline: args.timeline ?? existing.timeline ?? null,
    budget: args.budget ?? existing.budget ?? null,
    notes: args.notes ?? existing.notes ?? null,
    updated_at: new Date().toISOString(),
  };
  await kv.set(`lead:email:${email}`, lead);
  return { saved: true, email };
}

async function flag_for_human(args: Record<string, unknown>) {
  const reason = String(args.reason ?? "(no reason)");
  const urgency = String(args.urgency ?? "low");
  const lead_id = args.lead_id ? String(args.lead_id) : null;
  const webhook = Deno.env.get("SLACK_WEBHOOK_URL");
  const text = `:rotating_light: Ava flagged for human (${urgency}) — ${reason}${lead_id ? ` · lead ${lead_id}` : ""}`;
  if (webhook) {
    try {
      await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
    } catch (err) {
      console.log("Slack webhook failed:", err);
      return { flagged: false, error: String(err) };
    }
  } else {
    console.log("flag_for_human (no webhook configured):", text);
  }
  return { flagged: true };
}

const AVA_TOOLS: Record<string, ToolHandler> = {
  recall_prior_context,
  lookup_company: async (a) => lookup_company(a),
  check_icp_fit: async (a) => check_icp_fit(a),
  search_case_studies: async (a) => search_case_studies(a),
  book_meeting,
  save_lead,
  flag_for_human,
};

app.post("/make-server-ded60d15/ava/tools/:name", async (c: any) => {
  const name = c.req.param("name");
  const handler = AVA_TOOLS[name];
  if (!handler) return c.json({ error: `Unknown tool: ${name}` }, 404);

  let args: Record<string, unknown> = {};
  try {
    args = (await c.req.json()) ?? {};
  } catch (_e) {
    // empty body is fine — some tools take no args
  }

  try {
    const result = await handler(args);
    return c.json(result as Record<string, unknown>);
  } catch (err) {
    console.log(`Ava tool ${name} error:`, err);
    return c.json({ error: `Tool ${name} threw: ${String(err)}` }, 500);
  }
});

Deno.serve(app.fetch);