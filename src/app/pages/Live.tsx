import { useState } from "react";
import { AnamLiveSession } from "../components/anam/AnamLiveSession";

// Only Ava is wired for tool-calling right now. Sam will follow with her own
// persona config + tool schemas (Zendesk, runbook search, ticket update).
const PERSONAS = [
  {
    key: "ava",
    label: "Ava (Lead Gen)",
    avatarId: import.meta.env.VITE_ANAM_AVATAR_AVA as string,
    voiceId: import.meta.env.VITE_ANAM_VOICE_AVA as string,
    llmId: import.meta.env.VITE_ANAM_LLM_AVA as string,
  },
];

export default function Live() {
  const [activeKey, setActiveKey] = useState(PERSONAS[0].key);
  const active = PERSONAS.find((p) => p.key === activeKey)!;
  const [ready, setReady] = useState(false);

  return (
    <div className="min-h-screen w-full bg-black px-8 py-10 text-white" style={{ fontFamily: "Inter, sans-serif" }}>
      <div className="mx-auto flex max-w-5xl flex-col gap-8">
        <header className="flex items-center justify-between">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.4em] text-white/45">
              Recall · live demo
            </div>
            <h1 className="mt-2 text-[28px] font-medium tracking-tight">
              Talk to <span className="text-[#ef2b3b]">{active.label}</span>
            </h1>
          </div>
          <nav className="flex gap-2">
            {PERSONAS.map((p) => (
              <button
                key={p.key}
                onClick={() => {
                  setActiveKey(p.key);
                  setReady(false);
                }}
                className={`rounded-full px-4 py-1.5 text-[12px] tracking-tight ring-1 transition-colors ${
                  p.key === activeKey
                    ? "bg-[#ef2b3b] text-white ring-[#ef2b3b]"
                    : "bg-transparent text-white/70 ring-white/15 hover:text-white"
                }`}
              >
                {p.label}
              </button>
            ))}
          </nav>
        </header>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-[480px_1fr]">
          <AnamLiveSession
            key={active.key}
            avatarId={active.avatarId}
            voiceId={active.voiceId}
            llmId={active.llmId}
            className="aspect-[3/4] w-full overflow-hidden rounded-2xl bg-white/5 ring-1 ring-white/10"
            onReady={() => setReady(true)}
          />

          <div className="flex flex-col gap-4">
            <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/45">
              {active.label} · {ready ? "live" : "connecting"}
            </div>
            <div className="rounded-lg bg-white/[0.02] p-4 text-[13px] leading-relaxed text-white/70 ring-1 ring-white/5">
              {active.label.split(" ")[0]} runs entirely inside the Anam session:
              she hears you, decides, calls tools (CRM, calendar, Slack, case-study
              search), and speaks the result. No separate STT or LLM relay — the
              brain is on the avatar.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
