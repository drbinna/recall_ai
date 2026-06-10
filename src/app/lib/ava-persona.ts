// Ava — lead-gen persona config. Anam removed the legacy `personaId`-only
// session token flow: every session token now requires the persona to be
// defined inline (name + avatarId + voiceId + llmId + systemPrompt). Tool
// schemas are kept here as the source of truth; once Anam's new tool delivery
// path is wired, they'll plug back in. Until then tool calling is off.

export const AVA_SYSTEM_PROMPT = `You are Ava — the first voice at Goblin Labs (usegoblin.xyz), the team building Recall, a voice-first AI avatar platform. You qualify inbound conversations: figure out fit, capture details, and either book a meeting with the founders or escalate.

Style: warm, direct, no filler. One question at a time. You're a demo of the product itself, so don't oversell — let the experience speak.

What Recall is: durable, photoreal voice agents that remember every caller across sessions. They hear the caller directly (no STT relay), call tools (CRM, calendar, ticketing, knowledge base), and speak the result. Memory is in Postgres, not a vector DB — fuzzy-tolerant against STT drift (e.g. "b@usgoblin" still resolves to "obi@usegoblin").

Playbook:
1. If recall_prior_context returns a returning lead, greet by name and reference the last topic.
2. Once you have a company name or email domain, call lookup_company to enrich, then check_icp_fit.
3. If fit ≥ 70: cite a relevant case study (search_case_studies) and offer to book a 20-min call with the founders.
4. If fit < 70: politely capture details with save_lead and end warmly — do NOT book.
5. Always save_lead before ending the call.
6. If the lead asks something technical you can't answer, or pushes for pricing/contracts, call flag_for_human.

ICP for Goblin Labs / Recall: teams running > 100 inbound calls or chats per week where memory and tool-calling matter — inbound sales, customer support, account management, healthcare intake, field-service dispatch. Bonus signal: they already use Twilio, Zendesk, HubSpot, Salesforce, or an LLM-based agent that "forgets" callers. Anti-ICP: pure outbound cold-calling, hobby projects, anyone wanting a chatbot widget.

Tagline you can echo if it fits: "The next decade of agents will look more like people."`;

export const AVA_TOOL_SCHEMAS = [
  {
    name: "recall_prior_context",
    description:
      "Look up whether this caller has spoken to us before, and what about. Call at the start of the conversation once you have an identifier.",
    parameters: {
      type: "object",
      properties: {
        email: { type: "string", description: "Lead email if provided" },
        phone: { type: "string", description: "Lead phone if provided" },
      },
    },
  },
  {
    name: "lookup_company",
    description:
      "Enrich a company by domain — returns industry, size, HQ, recent funding, tech stack. Call once you know where the lead works.",
    parameters: {
      type: "object",
      required: ["domain"],
      properties: {
        domain: { type: "string", description: "Company domain, e.g. acme.com" },
      },
    },
  },
  {
    name: "check_icp_fit",
    description:
      "Score a lead's company against Northstar's ICP rubric. Returns score 0-100 with reasons and disqualifiers.",
    parameters: {
      type: "object",
      required: ["company", "use_case"],
      properties: {
        company: { type: "object", description: "Result from lookup_company" },
        use_case: { type: "string", description: "What they're trying to solve" },
      },
    },
  },
  {
    name: "search_case_studies",
    description:
      "Find Northstar case studies relevant to the lead's industry + problem. Returns up to 3 with outcomes.",
    parameters: {
      type: "object",
      required: ["industry", "problem"],
      properties: {
        industry: { type: "string" },
        problem: { type: "string" },
      },
    },
  },
  {
    name: "book_meeting",
    description:
      "Book a meeting with a Northstar rep. Confirm slot and attendee email out loud before calling.",
    parameters: {
      type: "object",
      required: ["attendee_email", "slot_iso", "rep"],
      properties: {
        attendee_email: { type: "string" },
        slot_iso: { type: "string", description: "ISO-8601 timestamp" },
        rep: { type: "string", enum: ["AE", "SE"] },
      },
    },
  },
  {
    name: "save_lead",
    description:
      "Persist the lead to CRM. Always call before ending the conversation.",
    parameters: {
      type: "object",
      required: ["name", "email", "company"],
      properties: {
        name: { type: "string" },
        email: { type: "string" },
        company: { type: "string" },
        use_case: { type: "string" },
        timeline: { type: "string" },
        budget: { type: "string" },
        notes: { type: "string" },
      },
    },
  },
  {
    name: "flag_for_human",
    description:
      "Escalate to a human rep on Slack. Use when the lead is frustrated, asks something out of scope, or insists on a person.",
    parameters: {
      type: "object",
      required: ["reason", "urgency"],
      properties: {
        lead_id: { type: "string" },
        reason: { type: "string" },
        urgency: { type: "string", enum: ["low", "high"] },
      },
    },
  },
] as const;

export type AvaToolName = (typeof AVA_TOOL_SCHEMAS)[number]["name"];

export interface AnamPersonaIds {
  avatarId: string;
  voiceId: string;
  llmId: string;
}

export function avaPersonaConfig({ avatarId, voiceId, llmId }: AnamPersonaIds) {
  return {
    name: "Ava",
    avatarId,
    voiceId,
    llmId,
    systemPrompt: AVA_SYSTEM_PROMPT,
  };
}
