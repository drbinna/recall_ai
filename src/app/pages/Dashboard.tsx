import { ArrowUpRight, Inbox, Radio, LifeBuoy, FileText, Check, X, ChevronRight, Plus, Filter } from "lucide-react";
import { AiBadge, ConfidenceChip, StatusDot } from "../components/ai/AiPrimitives";
import { journey, memoryDocs, reviewQueue } from "../data/mock";
import { Link } from "react-router";

function Card({ children, className = "" }: any) {
  return <section className={`rounded-lg border border-[color:var(--border)] bg-[color:var(--card)] ${className}`}>{children}</section>;
}

function ModeCard({ icon: Icon, title, primary, secondary, sub, accent, to }: any) {
  return (
    <Link to={to} className="group block rounded-lg border border-[color:var(--border)] bg-[color:var(--card)] p-4 transition hover:border-[color:var(--border-strong)]">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <div className="grid h-7 w-7 place-items-center rounded-md bg-[color:var(--surface-3)] text-[color:var(--foreground)]">
            <Icon className="h-3.5 w-3.5" />
          </div>
          <span className="text-[12px] font-medium uppercase tracking-wider text-[color:var(--muted-foreground)]">{title}</span>
        </div>
        <ArrowUpRight className="h-4 w-4 text-[color:var(--muted-foreground)] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[color:var(--foreground)]" />
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className="text-[28px] font-semibold tabular-nums tracking-tight">{primary}</span>
        <span className="text-[12px] text-[color:var(--muted-foreground)]">{secondary}</span>
      </div>
      <div className="mt-1 flex items-center gap-2 text-[12px] text-[color:var(--muted-foreground)]">
        {accent}
        <span>{sub}</span>
      </div>
    </Link>
  );
}

export default function Dashboard() {
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-[1400px] px-6 py-5">
        {/* Header */}
        <div className="mb-5 flex items-end justify-between">
          <div>
            <h1>Company Brain</h1>
            <p className="text-[13px] text-[color:var(--muted-foreground)]">
              One memory across Lead Gen, Co-Pilot, and Support · Saturday, June 6, 2026
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button className="inline-flex items-center gap-1.5 rounded-md border border-[color:var(--border)] bg-[color:var(--card)] px-2.5 py-1.5 text-[12px] hover:bg-[color:var(--accent)]">
              <Filter className="h-3.5 w-3.5" /> Last 7 days
            </button>
            <button className="inline-flex items-center gap-1.5 rounded-md bg-[color:var(--primary)] px-2.5 py-1.5 text-[12px] font-medium text-[color:var(--primary-foreground)] hover:opacity-95">
              <Plus className="h-3.5 w-3.5" /> New conversation
            </button>
          </div>
        </div>

        {/* Mode cards */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <ModeCard
            icon={Inbox} title="Lead Gen" primary="12" secondary="qualified leads"
            sub="3 awaiting first reply" to="/leads"
            accent={<StatusDot tone="success" />}
          />
          <ModeCard
            icon={Radio} title="Co-Pilot" primary="1" secondary="room live · 4 scheduled today"
            sub="Brightlane × Maya · 03:42 elapsed" to="/copilot/mtg-2814"
            accent={<StatusDot tone="live" pulse />}
          />
          <ModeCard
            icon={LifeBuoy} title="Support" primary="4" secondary="open tickets"
            sub="1 high priority · SLA in 02:11" to="/support"
            accent={<StatusDot tone="warning" />}
          />
        </div>

        {/* Two-column body */}
        <div className="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-[1fr_360px]">
          {/* Journey timeline */}
          <Card className="overflow-hidden">
            <header className="flex items-center justify-between border-b border-[color:var(--border)] px-4 py-2.5">
              <div className="flex items-center gap-2">
                <h2>Customer journey</h2>
                <span className="rounded bg-[color:var(--surface-3)] px-1.5 py-0.5 font-mono text-[10px] text-[color:var(--muted-foreground)]">Brightlane Logistics</span>
              </div>
              <button className="text-[12px] text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)]">View account →</button>
            </header>
            <ol className="relative px-4 py-4">
              <span className="absolute left-[26px] top-6 bottom-6 w-px bg-[color:var(--border)]" />
              {journey.map((j, i) => (
                <li key={j.id} className="relative grid grid-cols-[24px_120px_1fr_auto] items-start gap-3 py-2.5">
                  <span className={`mt-1 grid h-3 w-3 place-items-center rounded-full border-2 border-[color:var(--card)] ${i === journey.length - 1 ? "bg-[color:var(--primary)]" : "bg-[color:var(--border-strong)]"}`} />
                  <div className="font-mono text-[11px] text-[color:var(--muted-foreground)]">{j.at}</div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-medium">{j.title}</span>
                      <span className="rounded border border-[color:var(--border)] px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[color:var(--muted-foreground)]">{j.channel}</span>
                      {j.who === "AI" && <AiBadge />}
                      {j.confidence && <ConfidenceChip level={j.confidence} />}
                    </div>
                    <p className="mt-0.5 text-[12px] text-[color:var(--muted-foreground)]">{j.detail}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[color:var(--muted-foreground)]" />
                </li>
              ))}
            </ol>
          </Card>

          {/* Review queue */}
          <Card>
            <header className="flex items-center justify-between border-b border-[color:var(--border)] px-4 py-2.5">
              <div className="flex items-center gap-2">
                <h2>Needs your review</h2>
                <span className="rounded-full bg-[color:var(--primary)]/10 px-1.5 py-0.5 text-[10px] font-medium text-[color:var(--primary)]">{reviewQueue.length}</span>
              </div>
              <span className="text-[11px] text-[color:var(--muted-foreground)]">AI-drafted · awaiting approval</span>
            </header>
            <ul className="divide-y divide-[color:var(--border)]">
              {reviewQueue.map(r => (
                <li key={r.id} className="px-4 py-3 hover:bg-[color:var(--surface-2)]">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AiBadge />
                      <span className="text-[12px] font-medium">{r.kind}</span>
                    </div>
                    <ConfidenceChip level={r.confidence} />
                  </div>
                  <div className="text-[12px] text-[color:var(--foreground)]">{r.target}</div>
                  <p className="mt-1 line-clamp-2 text-[12px] text-[color:var(--muted-foreground)]">{r.preview}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-mono text-[11px] text-[color:var(--muted-foreground)]">waited {r.waitedMin}m</span>
                    <div className="flex items-center gap-1.5">
                      <button className="inline-flex items-center gap-1 rounded-md border border-[color:var(--border)] px-2 py-1 text-[11px] hover:bg-[color:var(--accent)]">
                        <X className="h-3 w-3" /> Discard
                      </button>
                      <button className="inline-flex items-center gap-1 rounded-md bg-[color:var(--primary)] px-2 py-1 text-[11px] font-medium text-[color:var(--primary-foreground)] hover:opacity-95">
                        <Check className="h-3 w-3" /> Approve
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* Memory panel */}
        <Card className="mt-3">
          <header className="flex items-center justify-between border-b border-[color:var(--border)] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[color:var(--muted-foreground)]" />
              <h2>What the AI knows</h2>
              <span className="text-[11px] text-[color:var(--muted-foreground)]">· recently indexed</span>
            </div>
            <Link to="/documents" className="text-[12px] text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)]">All documents →</Link>
          </header>
          <div className="grid grid-cols-1 divide-y divide-[color:var(--border)] md:grid-cols-2 md:divide-x md:divide-y-0">
            {[0, 1].map(col => (
              <ul key={col} className="divide-y divide-[color:var(--border)]">
                {memoryDocs.slice(col * 4, col * 4 + 4).map(d => (
                  <li key={d.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[13px]">{d.title}</span>
                        <VisibilityChip v={d.visibility} />
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-[color:var(--muted-foreground)]">
                        <span className="truncate">{d.uri}</span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 text-[11px] text-[color:var(--muted-foreground)]">
                      <IndexStatus s={d.status} />
                      <span className="tabular-nums">{d.reindexedAt}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function VisibilityChip({ v }: { v: string }) {
  const map: Record<string, string> = {
    public: "text-[color:var(--success)] border-[color:var(--success)]/30 bg-[color:var(--success)]/8",
    internal: "text-[color:var(--foreground)] border-[color:var(--border-strong)] bg-[color:var(--muted)]",
    customer: "text-[color:var(--primary)] border-[color:var(--primary)]/30 bg-[color:var(--primary)]/8",
    restricted: "text-[color:var(--warning)] border-[color:var(--warning)]/30 bg-[color:var(--warning)]/8",
  };
  return <span className={`inline-flex rounded border px-1.5 py-0.5 text-[10px] uppercase tracking-wider ${map[v]}`}>{v}</span>;
}

function IndexStatus({ s }: { s: string }) {
  const tone = s === "indexed" ? "success" : s === "failed" ? "danger" : s === "pending" ? "neutral" : "warning";
  return (
    <span className="inline-flex items-center gap-1.5">
      <StatusDot tone={tone as any} pulse={s === "embedding" || s === "parsing"} />
      <span className="capitalize">{s}</span>
    </span>
  );
}
