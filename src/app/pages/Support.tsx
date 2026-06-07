import { ArrowUp, Check, Clock, FileText, Flag, MessageSquare, Paperclip, Send, X } from "lucide-react";
import { tickets, ticketThread, citations } from "../data/mock";
import { AiBadge, CitationLink, ConfidenceChip, StatusDot } from "../components/ai/AiPrimitives";
import { useState } from "react";

const priorityStyles: Record<string, string> = {
  high: "text-[color:var(--destructive)] bg-[color:var(--destructive)]/10 border-[color:var(--destructive)]/20",
  medium: "text-[color:var(--warning)] bg-[color:var(--warning)]/10 border-[color:var(--warning)]/20",
  low: "text-[color:var(--muted-foreground)] bg-[color:var(--muted)] border-[color:var(--border)]",
};

export default function Support() {
  const [activeId, setActiveId] = useState(tickets[0].id);
  const t = tickets.find(x => x.id === activeId)!;

  return (
    <div className="grid h-full grid-cols-[280px_1fr_320px] overflow-hidden">
      {/* Left: customer history */}
      <aside className="flex flex-col overflow-hidden border-r border-[color:var(--border)] bg-[color:var(--surface-1)]">
        <div className="border-b border-[color:var(--border)] px-3 py-3">
          <div className="text-[11px] uppercase tracking-wider text-[color:var(--muted-foreground)]">Customer</div>
          <div className="mt-0.5 text-[14px] font-semibold">{t.customer}</div>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-[color:var(--muted-foreground)]">
            <StatusDot tone="success" /> Contract pilot · 28 PB7 units
          </div>
        </div>

        <section className="border-b border-[color:var(--border)] px-3 py-3">
          <div className="mb-1.5 text-[10px] uppercase tracking-wider text-[color:var(--muted-foreground)]">Open tickets</div>
          <ul className="space-y-0.5">
            {tickets.map(x => (
              <li key={x.id}>
                <button
                  onClick={() => setActiveId(x.id)}
                  className={`block w-full rounded-md border px-2 py-2 text-left ${activeId === x.id ? "border-[color:var(--primary)]/30 bg-[color:var(--primary)]/5" : "border-transparent hover:bg-[color:var(--surface-2)]"}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-[color:var(--muted-foreground)]">{x.id}</span>
                    <span className={`rounded border px-1.5 py-0.5 text-[10px] uppercase tracking-wider ${priorityStyles[x.priority]}`}>{x.priority}</span>
                  </div>
                  <div className="mt-1 line-clamp-2 text-[12px]">{x.subject}</div>
                  <div className="mt-1 text-[11px] text-[color:var(--muted-foreground)]">{x.customer}</div>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="px-3 py-3">
          <div className="mb-1.5 text-[10px] uppercase tracking-wider text-[color:var(--muted-foreground)]">Recent activity</div>
          <ul className="space-y-2 text-[12px]">
            {[
              { i: MessageSquare, t: "Discovery call w/ Maya O.", d: "Mar 17 · 38m" },
              { i: FileText, t: "MSA & SOW signed", d: "Mar 21" },
              { i: FileText, t: "Implementation runbook v2", d: "Apr 03" },
              { i: MessageSquare, t: "QBR — fleet uptime review", d: "May 28 · 45m" },
            ].map((x, i) => (
              <li key={i} className="flex items-start gap-2">
                <x.i className="mt-0.5 h-3.5 w-3.5 text-[color:var(--muted-foreground)]" />
                <div className="min-w-0">
                  <div className="truncate">{x.t}</div>
                  <div className="text-[11px] text-[color:var(--muted-foreground)]">{x.d}</div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </aside>

      {/* Center: thread */}
      <section className="flex flex-col overflow-hidden bg-[color:var(--card)]">
        <header className="flex items-center justify-between border-b border-[color:var(--border)] px-4 py-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] text-[color:var(--muted-foreground)]">{t.id}</span>
              <span className={`rounded border px-1.5 py-0.5 text-[10px] uppercase tracking-wider ${priorityStyles[t.priority]}`}>{t.priority}</span>
              <span className="inline-flex items-center gap-1 text-[11px] text-[color:var(--muted-foreground)]"><Clock className="h-3 w-3" /> SLA 02:11</span>
            </div>
            <h1 className="mt-1">{t.subject}</h1>
          </div>
          <div className="flex items-center gap-2">
            <button className="rounded-md border border-[color:var(--border)] px-2.5 py-1.5 text-[12px] hover:bg-[color:var(--accent)]">Snooze</button>
            <button className="rounded-md bg-[color:var(--primary)] px-2.5 py-1.5 text-[12px] font-medium text-[color:var(--primary-foreground)] hover:opacity-95">Resolve</button>
          </div>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {ticketThread.map(m => (
            <article key={m.id} className={`rounded-lg border ${m.isAI ? "border-[color:var(--primary)]/20 bg-[color:var(--primary)]/[0.03]" : "border-[color:var(--border)] bg-[color:var(--surface-2)]"} p-3`}>
              <header className="mb-2 flex items-center justify-between text-[11px] text-[color:var(--muted-foreground)]">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-[color:var(--foreground)]">{m.who}</span>
                  {m.isAI && <AiBadge />}
                  {m.isAI && <ConfidenceChip level="high" />}
                </div>
                <span className="font-mono">{m.at}</span>
              </header>
              <p className="text-[13px] leading-relaxed text-[color:var(--foreground)]">
                {m.isAI ? (
                  <>
                    Hi Priya — we're seeing this pattern on{" "}
                    <CitationLink anchor="firmware 4.2.1" doc={citations[0].doc} confidence={citations[0].confidence} snippet={citations[0].snippet} />
                    . There's a known idle regression that{" "}
                    <CitationLink anchor="ships in 4.2.2" doc={citations[1].doc} confidence={citations[1].confidence} snippet={citations[1].snippet} />{" "}
                    next Tuesday. Two options while we wait: (a) roll Aisle 4 back to 4.2.0 today, or (b) keep 4.2.1 and run the{" "}
                    <CitationLink anchor="watchdog script" doc={citations[2].doc} confidence={citations[2].confidence} snippet={citations[2].snippet} />
                    {" "}attached. We strongly recommend (a) for a customer-facing aisle.
                  </>
                ) : m.text}
              </p>
              {m.isAI && (
                <div className="mt-3 flex items-center justify-between border-t border-[color:var(--border)] pt-2">
                  <span className="text-[11px] text-[color:var(--muted-foreground)]">3 citations · all sources internal</span>
                  <div className="flex items-center gap-2">
                    <button className="inline-flex items-center gap-1 rounded-md border border-[color:var(--border)] px-2 py-1 text-[11px] hover:bg-[color:var(--accent)]"><X className="h-3 w-3" /> Discard</button>
                    <button className="inline-flex items-center gap-1 rounded-md border border-[color:var(--border)] px-2 py-1 text-[11px] hover:bg-[color:var(--accent)]">Edit</button>
                    <button className="inline-flex items-center gap-1 rounded-md bg-[color:var(--primary)] px-2 py-1 text-[11px] font-medium text-[color:var(--primary-foreground)] hover:opacity-95"><Check className="h-3 w-3" /> Approve & send</button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>

        <footer className="border-t border-[color:var(--border)] p-3">
          <div className="rounded-md border border-[color:var(--border)] bg-[color:var(--surface-2)] p-2">
            <textarea
              rows={2}
              placeholder="Reply to Brightlane — or press ⌘↩ to send the AI draft above"
              className="w-full resize-none bg-transparent text-[13px] placeholder:text-[color:var(--muted-foreground)] focus:outline-none"
            />
            <div className="flex items-center justify-between">
              <button className="inline-flex items-center gap-1 rounded p-1 text-[color:var(--muted-foreground)] hover:bg-[color:var(--accent)]">
                <Paperclip className="h-3.5 w-3.5" />
              </button>
              <button className="inline-flex items-center gap-1.5 rounded-md bg-[color:var(--primary)] px-2.5 py-1.5 text-[12px] font-medium text-[color:var(--primary-foreground)]">
                <Send className="h-3.5 w-3.5" /> Send
              </button>
            </div>
          </div>
        </footer>
      </section>

      {/* Right: escalation */}
      <aside className="flex flex-col overflow-y-auto border-l border-[color:var(--border)] bg-[color:var(--surface-1)]">
        <section className="border-b border-[color:var(--border)] px-4 py-3">
          <div className="mb-2 flex items-center justify-between">
            <h2>Escalation</h2>
            <Flag className="h-3.5 w-3.5 text-[color:var(--muted-foreground)]" />
          </div>
          <p className="text-[12px] text-[color:var(--muted-foreground)]">
            AI matched 2 prior incidents on PB7 firmware. Suggests paging engineering on-call.
          </p>
          <div className="mt-3 space-y-2 text-[12px]">
            <button className="flex w-full items-center justify-between rounded-md border border-[color:var(--border)] px-2.5 py-2 text-left hover:bg-[color:var(--accent)]">
              <span>Page #fleet-firmware-oncall</span>
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button className="flex w-full items-center justify-between rounded-md border border-[color:var(--border)] px-2.5 py-2 text-left hover:bg-[color:var(--accent)]">
              <span>Open incident in PagerDuty</span>
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button className="flex w-full items-center justify-between rounded-md border border-[color:var(--border)] px-2.5 py-2 text-left hover:bg-[color:var(--accent)]">
              <span>Assign to Jules Pemberton</span>
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        <section className="border-b border-[color:var(--border)] px-4 py-3">
          <div className="mb-2 text-[10px] uppercase tracking-wider text-[color:var(--muted-foreground)]">Cited sources</div>
          <ul className="space-y-2">
            {citations.map(c => (
              <li key={c.id} className="rounded-md border border-[color:var(--border)] bg-[color:var(--card)] p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-mono text-[11px] text-[color:var(--muted-foreground)]">{c.doc}</span>
                  <ConfidenceChip level={c.confidence} />
                </div>
                <p className="mt-1 text-[12px] text-[color:var(--foreground)]/85">{c.snippet}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="px-4 py-3">
          <div className="mb-2 text-[10px] uppercase tracking-wider text-[color:var(--muted-foreground)]">Customer health</div>
          <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[12px]">
            <dt className="text-[color:var(--muted-foreground)]">ARR</dt><dd className="tabular-nums">$284,000</dd>
            <dt className="text-[color:var(--muted-foreground)]">Fleet uptime TTM</dt><dd className="tabular-nums">99.61%</dd>
            <dt className="text-[color:var(--muted-foreground)]">Tickets last 90d</dt><dd className="tabular-nums">7</dd>
            <dt className="text-[color:var(--muted-foreground)]">CSAT last 90d</dt><dd className="tabular-nums">4.6 / 5</dd>
          </dl>
        </section>
      </aside>
    </div>
  );
}
