// Northstar Robotics demo data — used across all screens.

export const company = {
  name: "Northstar Robotics",
  domain: "northstar.ai",
  operator: { name: "Maya Okafor", role: "Senior Account Executive", email: "maya@northstar.ai" },
};

export type LeadStatus = "new" | "qualified" | "nurture" | "disqualified";

export const leads: Array<{
  id: string;
  name: string;
  company: string;
  title: string;
  score: number;
  status: LeadStatus;
  summary: string;
  source: string;
  minutesAgo: number;
}> = [
  { id: "L-4821", name: "Priya Raman", company: "Brightlane Logistics", title: "VP Operations", score: 92, status: "qualified", summary: "Evaluating fleet upgrades for Q3. 240 SKU lines, Meridian ERP.", source: "Website chat", minutesAgo: 4 },
  { id: "L-4820", name: "Daniel Whitfield", company: "Atlas Fulfillment", title: "Director, Warehouse Eng.", score: 88, status: "qualified", summary: "Replacing legacy AS/RS. Budget approved, RFP next week.", source: "Inbound demo", minutesAgo: 18 },
  { id: "L-4819", name: "Lena Sørensen", company: "Northbridge Foods", title: "Head of Supply Chain", score: 71, status: "new", summary: "Cold-storage automation, 3 facilities. Mentioned SAP integration.", source: "LinkedIn", minutesAgo: 32 },
  { id: "L-4818", name: "Hiroshi Tanaka", company: "Kuroda Manufacturing", title: "COO", score: 64, status: "nurture", summary: "Long sales cycle, revisit after Q3 budget cycle.", source: "Trade show", minutesAgo: 92 },
  { id: "L-4817", name: "Amara Bello", company: "Stride Retail Group", title: "Logistics Manager", score: 58, status: "new", summary: "5 DCs, evaluating 3 vendors. Pricing-sensitive.", source: "Website chat", minutesAgo: 134 },
  { id: "L-4816", name: "Connor McAllister", company: "Quayside Imports", title: "IT Director", score: 41, status: "nurture", summary: "Asking integration questions, no purchase authority confirmed.", source: "Webinar", minutesAgo: 220 },
  { id: "L-4815", name: "Yusra El-Amin", company: "Verde Greens Co-op", title: "Operations Lead", score: 22, status: "disqualified", summary: "Below minimum facility size. Recommended SMB partner instead.", source: "Website chat", minutesAgo: 1340 },
];

export const tickets = [
  { id: "T-2041", subject: "Pickbot 7 idle alert after firmware 4.2.1", customer: "Brightlane Logistics", priority: "high", status: "open", minutesAgo: 9, agent: "Maya Okafor" },
  { id: "T-2038", subject: "Meridian ERP order sync delayed by ~6m", customer: "Atlas Fulfillment", priority: "medium", status: "open", minutesAgo: 47, agent: "Maya Okafor" },
  { id: "T-2037", subject: "Add SSO via Okta for 12 new users", customer: "Brightlane Logistics", priority: "low", status: "open", minutesAgo: 95, agent: "Jules Pemberton" },
  { id: "T-2034", subject: "Fleet dashboard shows wrong battery telemetry", customer: "Kuroda Manufacturing", priority: "medium", status: "waiting", minutesAgo: 180 },
];

export const journey = [
  { id: "j-1", at: "Mar 14, 09:12", channel: "Lead Gen", title: "Inbound chat from Priya Raman", detail: "Brightlane Logistics — asked about Meridian ERP connector and 24/7 SLA.", who: "AI", confidence: "high" as const },
  { id: "j-2", at: "Mar 14, 09:18", channel: "Lead Gen", title: "Qualified — score 92", detail: "Budget confirmed, 240 SKU lines, Q3 timeline.", who: "AI" },
  { id: "j-3", at: "Mar 17, 14:00", channel: "Co-Pilot", title: "Discovery call — Brightlane × Maya O.", detail: "Surfaced 4 context cards, captured 3 commitments.", who: "Operator" },
  { id: "j-4", at: "Mar 21, 11:42", channel: "Customer", title: "Contract signed — 28 units, 12-month pilot", detail: "MSA executed. Implementation kickoff scheduled.", who: "Operator" },
  { id: "j-5", at: "Today, 08:51", channel: "Support", title: "Ticket T-2041 opened — Pickbot 7 idle alert", detail: "Firmware regression suspected. AI matched 2 prior incidents.", who: "AI", confidence: "medium" as const },
];

export const memoryDocs = [
  { id: "d-1", title: "Northstar pricing — Q2 2026", uri: "drive://pricing/q2-2026.pdf", visibility: "internal", status: "indexed", reindexedAt: "2h ago", source: "Drive" },
  { id: "d-2", title: "Meridian ERP integration guide v4.2", uri: "github://docs/integrations/meridian.md", visibility: "public", status: "indexed", reindexedAt: "1d ago", source: "GitHub" },
  { id: "d-3", title: "SAP S/4 connector — release notes", uri: "drive://eng/sap-connector-notes.md", visibility: "internal", status: "indexed", reindexedAt: "3d ago", source: "Drive" },
  { id: "d-4", title: "Brightlane Logistics — MSA & SOW", uri: "drive://customers/brightlane/msa.pdf", visibility: "customer", status: "indexed", reindexedAt: "5d ago", source: "Drive" },
  { id: "d-5", title: "Fleet uptime SLO definitions", uri: "notion://ops/slo.md", visibility: "internal", status: "embedding", reindexedAt: "—", source: "Notion" },
  { id: "d-6", title: "NetSuite connector — preview", uri: "github://docs/integrations/netsuite.md", visibility: "restricted", status: "pending", reindexedAt: "—", source: "GitHub" },
  { id: "d-7", title: "Robot SKU catalog (PB7, PB7-XL, LM3)", uri: "drive://product/sku-catalog.xlsx", visibility: "internal", status: "indexed", reindexedAt: "12h ago", source: "Drive" },
  { id: "d-8", title: "Atlas Fulfillment — RFP responses", uri: "drive://sales/atlas-rfp.docx", visibility: "customer", status: "failed", reindexedAt: "—", source: "Drive" },
];

export const reviewQueue = [
  { id: "r-1", kind: "Follow-up email", target: "Priya Raman · Brightlane Logistics", preview: "Sharing the Meridian connector spec we discussed and a 2-week pilot proposal…", confidence: "high" as const, waitedMin: 3 },
  { id: "r-2", kind: "Escalation", target: "Ticket T-2041 · Pickbot 7 firmware", preview: "Two prior incidents resolved by rolling firmware to 4.2.0. Suggest engineering pager.", confidence: "medium" as const, waitedMin: 9 },
  { id: "r-3", kind: "External action", target: "Salesforce — Update opportunity Atlas-Q3", preview: "Move stage to Proposal · ARR $284k · close 2026-07-30.", confidence: "high" as const, waitedMin: 12 },
  { id: "r-4", kind: "Knowledge edit", target: "Pricing doc · Q2 2026", preview: "Update PB7-XL list price from $48,500 to $52,000 per signed exec memo.", confidence: "low" as const, waitedMin: 41 },
];

export const liveTranscript = [
  { id: "t-1", speaker: "Maya Okafor", role: "AE", at: "00:00:14", text: "Thanks for making the time, Priya. I know you wanted to dig into how we'd plug into Meridian." , final: true },
  { id: "t-2", speaker: "Priya Raman", role: "Customer", at: "00:00:22", text: "Yes — we already have 240 SKU lines flowing through Meridian, and that's non-negotiable.", final: true },
  { id: "t-3", speaker: "Maya Okafor", role: "AE", at: "00:00:38", text: "Understood. Our Meridian connector ships in Q3, and Brightlane fits the pilot profile we designed it for.", final: true },
  { id: "t-4", speaker: "Priya Raman", role: "Customer", at: "00:01:02", text: "What about uptime? We can't take another quarter like last winter.", final: true },
  { id: "t-5", speaker: "Maya Okafor", role: "AE", at: "00:01:08", text: "Fleet SLO is 99.4% measured per-shift; we'll show you the dashboard live.", final: false },
];

export const contextCards = [
  { id: "c-1", title: "Brightlane uses Meridian ERP", detail: "Our Meridian connector ships Q3 2026. Brightlane is on the pilot shortlist.", source: "CRM · Brightlane account", confidence: "high" as const, at: "00:00:24" },
  { id: "c-2", title: "Fleet uptime SLO is 99.4% per shift", detail: "Measured in 8h windows; PB7 fleet at Brightlane currently 99.61% TTM.", source: "ops/slo.md", confidence: "high" as const, at: "00:01:10" },
  { id: "c-3", title: "Last winter incident — root cause", detail: "Q4 2025 outage traced to firmware 4.2.1 idle bug. Patched in 4.2.2.", source: "incident-2025-12-04.md", confidence: "medium" as const, at: "00:01:16" },
];

export const objections = [
  { id: "o-1", text: "We can't take another quarter like last winter.", suggested: "Lead with the post-mortem — show firmware regression timeline + 4.2.2 patch + 99.61% TTM at Brightlane." },
  { id: "o-2", text: "Meridian ERP integration is non-negotiable.", suggested: "Confirm Q3 connector ship date and offer pilot slot at no integration fee." },
];

export const suggestedQuestions = [
  "What does success at the 90-day mark look like on your side?",
  "Who else inside Brightlane needs to weigh in on the ERP integration?",
  "If we ship the Meridian connector in Q3, is a September pilot realistic?",
];

export const commitments = [
  { id: "k-1", who: "Northstar", text: "Share Meridian connector spec by Friday." },
  { id: "k-2", who: "Northstar", text: "Send fleet uptime dashboard link for Brightlane account." },
  { id: "k-3", who: "Brightlane", text: "Loop in IT director for integration review next Tuesday." },
];

export const ticketThread = [
  { id: "m-1", at: "Today 08:51", who: "Brightlane · Priya Raman", text: "Three PB7 units in Aisle 4 went idle around 08:30. Restart cleared it but it's the second time this week." },
  { id: "m-2", at: "Today 08:54", who: "Northstar · AI draft", isAI: true, text: "Hi Priya — we're seeing this pattern on firmware 4.2.1. There's a known idle regression that ships in 4.2.2 next Tuesday. Two options while we wait: (a) roll Aisle 4 back to 4.2.0 today, or (b) keep 4.2.1 and run the watchdog script attached. We strongly recommend (a) for a customer-facing aisle." },
];

export const citations = [
  { id: "cite-1", anchor: "firmware 4.2.1", doc: "incident-2025-12-04.md", confidence: "high" as const, snippet: "Idle-after-handoff bug introduced in 4.2.1; root cause: motor controller race." },
  { id: "cite-2", anchor: "ships in 4.2.2", doc: "release-notes/4.2.2.md", confidence: "high" as const, snippet: "PB-FIRMWARE-2419: Resolves idle regression observed on 4.2.1 in high-throughput aisles." },
  { id: "cite-3", anchor: "watchdog script", doc: "kb/pb7-watchdog.md", confidence: "medium" as const, snippet: "Stopgap. Restarts motor controller on idle-timeout > 90s. Not GA." },
];
