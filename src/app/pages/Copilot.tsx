import { useEffect, useState } from "react";
import { CheckCircle2, Circle, Mic, Pause, Sparkles, Square, Users, PhoneOff, Plus } from "lucide-react";
import { AiBadge, ConfidenceChip, StatusDot } from "../components/ai/AiPrimitives";
import { commitments, contextCards, liveTranscript, objections, suggestedQuestions } from "../data/mock";

export default function Copilot() {
  const [elapsed, setElapsed] = useState(222);
  useEffect(() => {
    const t = setInterval(() => setElapsed(s => s + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const mins = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const secs = String(elapsed % 60).padStart(2, "0");

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Header */}
      <header className="flex items-center gap-4 border-b border-[color:var(--border)] bg-[color:var(--card)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <StatusDot tone="live" pulse />
          <span className="text-[12px] font-semibold uppercase tracking-wider text-[color:var(--destructive)]">Recording</span>
        </div>
        <div className="h-4 w-px bg-[color:var(--border)]" />
        <div>
          <div className="text-[13px] font-semibold">Brightlane Logistics — Discovery</div>
          <div className="text-[11px] text-[color:var(--muted-foreground)]">mtg-2814 · started 03:42 ago</div>
        </div>
        <div className="ml-2 inline-flex items-center gap-2 rounded-md border border-[color:var(--border)] bg-[color:var(--surface-2)] px-2 py-1">
          <Users className="h-3.5 w-3.5 text-[color:var(--muted-foreground)]" />
          <div className="flex -space-x-1.5">
            {["MO", "PR", "JT"].map(i => (
              <span key={i} className="grid h-5 w-5 place-items-center rounded-full border border-[color:var(--card)] bg-[color:var(--surface-3)] text-[9px] font-semibold">{i}</span>
            ))}
          </div>
          <span className="text-[11px] text-[color:var(--muted-foreground)]">Maya · Priya · Jules</span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="font-mono text-[14px] tabular-nums">{mins}:{secs}</span>
          <button className="rounded-md border border-[color:var(--border)] p-1.5 hover:bg-[color:var(--accent)]" title="Mic"><Mic className="h-3.5 w-3.5" /></button>
          <button className="rounded-md border border-[color:var(--border)] p-1.5 hover:bg-[color:var(--accent)]" title="Pause"><Pause className="h-3.5 w-3.5" /></button>
          <button className="inline-flex items-center gap-1.5 rounded-md bg-[color:var(--destructive)] px-2.5 py-1.5 text-[12px] font-medium text-[color:var(--destructive-foreground)]">
            <PhoneOff className="h-3.5 w-3.5" /> End
          </button>
        </div>
      </header>

      {/* Body */}
      <div className="grid flex-1 grid-cols-[320px_1fr_320px] overflow-hidden">
        {/* Transcript */}
        <section className="flex flex-col overflow-hidden border-r border-[color:var(--border)] bg-[color:var(--surface-1)]">
          <div className="flex items-center justify-between border-b border-[color:var(--border)] px-3 py-2">
            <h2>Live transcript</h2>
            <span className="font-mono text-[10px] text-[color:var(--muted-foreground)]">en-US · 96% conf.</span>
          </div>
          <ol className="flex-1 space-y-2.5 overflow-y-auto px-3 py-3">
            {liveTranscript.map(l => (
              <li key={l.id} className="grid grid-cols-[60px_1fr] gap-2 text-[12px]">
                <span className="font-mono text-[10px] text-[color:var(--muted-foreground)]">{l.at}</span>
                <div>
                  <div className={`text-[10px] uppercase tracking-wider ${l.role === "Customer" ? "text-[color:var(--primary)]" : "text-[color:var(--muted-foreground)]"}`}>{l.speaker}</div>
                  <p className={l.final ? "text-[color:var(--foreground)]" : "text-[color:var(--muted-foreground)] italic"}>
                    {l.text}{!l.final && <span className="ml-1 inline-block h-2 w-1.5 animate-pulse bg-[color:var(--muted-foreground)] align-middle" />}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Context cards stream */}
        <section className="flex flex-col overflow-hidden bg-[color:var(--surface-2)]">
          <div className="flex items-center justify-between border-b border-[color:var(--border)] bg-[color:var(--card)] px-4 py-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-[color:var(--primary)]" />
              <h2>Context cards</h2>
              <span className="text-[11px] text-[color:var(--muted-foreground)]">surfaced as the call unfolds</span>
            </div>
            <span className="rounded bg-[color:var(--surface-3)] px-1.5 py-0.5 font-mono text-[10px] text-[color:var(--muted-foreground)]">{contextCards.length} cards</span>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {contextCards.map((c, i) => (
              <article
                key={c.id}
                className={`rounded-lg border bg-[color:var(--card)] p-3 transition ${i === contextCards.length - 1 ? "border-[color:var(--primary)]/30 shadow-[0_0_0_3px_color-mix(in_oklab,var(--primary)_8%,transparent)]" : "border-[color:var(--border)]"}`}
              >
                <header className="mb-1 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AiBadge />
                    <span className="text-[13px] font-semibold">{c.title}</span>
                  </div>
                  <ConfidenceChip level={c.confidence} />
                </header>
                <p className="text-[12px] text-[color:var(--foreground)]/85">{c.detail}</p>
                <footer className="mt-2 flex items-center justify-between border-t border-[color:var(--border)] pt-2 text-[11px] text-[color:var(--muted-foreground)]">
                  <span className="font-mono">{c.source}</span>
                  <span className="font-mono">surfaced {c.at}</span>
                </footer>
              </article>
            ))}
            <div className="flex items-center gap-2 rounded-lg border border-dashed border-[color:var(--border)] bg-[color:var(--card)]/40 p-3 text-[12px] text-[color:var(--muted-foreground)]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[color:var(--primary)]" />
              Listening for ERP integration · uptime · pricing…
            </div>
          </div>

          {/* Post-call summary preview */}
          <footer className="border-t border-[color:var(--border)] bg-[color:var(--card)] px-4 py-3">
            <div className="mb-1 flex items-center gap-2">
              <span className="text-[10px] uppercase tracking-wider text-[color:var(--muted-foreground)]">Post-call summary · preview</span>
              <AiBadge />
            </div>
            <p className="text-[12px] text-[color:var(--foreground)]/85">
              Brightlane is uptime-sensitive after their Q4 2025 outage. Meridian ERP is a hard requirement; our Q3 connector clears that gate. Next step: send connector spec + SLO dashboard before Friday.
            </p>
          </footer>
        </section>

        {/* Right: objections / questions / commitments */}
        <aside className="flex flex-col overflow-y-auto border-l border-[color:var(--border)] bg-[color:var(--surface-1)]">
          <Panel title="Objection handler">
            {objections.map(o => (
              <div key={o.id} className="rounded-md border border-[color:var(--border)] bg-[color:var(--card)] p-2.5">
                <div className="mb-1 flex items-center gap-2">
                  <span className="rounded bg-[color:var(--destructive)]/10 px-1.5 py-0.5 text-[10px] font-medium text-[color:var(--destructive)]">objection</span>
                </div>
                <p className="text-[12px] italic text-[color:var(--foreground)]/85">"{o.text}"</p>
                <div className="mt-2 flex items-start gap-1.5 border-t border-[color:var(--border)] pt-2">
                  <AiBadge />
                  <p className="text-[12px] text-[color:var(--foreground)]/85">{o.suggested}</p>
                </div>
              </div>
            ))}
          </Panel>

          <Panel title="Suggested questions">
            {suggestedQuestions.map((q, i) => (
              <button key={i} className="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-[12px] hover:bg-[color:var(--accent)]">
                <Plus className="mt-0.5 h-3.5 w-3.5 text-[color:var(--muted-foreground)]" />
                <span>{q}</span>
              </button>
            ))}
          </Panel>

          <Panel title="Commitments captured" trailing={<span className="rounded bg-[color:var(--surface-3)] px-1.5 py-0.5 font-mono text-[10px]">{commitments.length}</span>}>
            {commitments.map(k => (
              <div key={k.id} className="flex items-start gap-2 rounded-md px-1 py-1 text-[12px]">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 text-[color:var(--success)]" />
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[color:var(--muted-foreground)]">{k.who}</div>
                  <div>{k.text}</div>
                </div>
              </div>
            ))}
          </Panel>

          <Panel title="Action items">
            {[
              "Send Meridian connector spec — Friday EOD",
              "Schedule IT director sync — Tuesday",
              "Share PB7-XL sizing dashboard",
            ].map((a, i) => (
              <label key={i} className="flex items-start gap-2 rounded-md px-1 py-1 text-[12px] hover:bg-[color:var(--accent)]">
                <Circle className="mt-0.5 h-3.5 w-3.5 text-[color:var(--muted-foreground)]" />
                <span>{a}</span>
              </label>
            ))}
          </Panel>
        </aside>
      </div>
    </div>
  );
}

function Panel({ title, children, trailing }: any) {
  return (
    <section className="border-b border-[color:var(--border)] px-3 py-3">
      <div className="mb-2 flex items-center justify-between">
        <h3>{title}</h3>
        {trailing}
      </div>
      <div className="space-y-2">{children}</div>
    </section>
  );
}
