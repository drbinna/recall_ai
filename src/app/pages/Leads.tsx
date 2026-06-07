import { useState } from "react";
import { ArrowDown, ArrowUp, Check, Filter, Mail, Search, X } from "lucide-react";
import { leads, LeadStatus } from "../data/mock";
import { AiBadge, ConfidenceChip } from "../components/ai/AiPrimitives";

const statusStyles: Record<LeadStatus, string> = {
  new: "text-[color:var(--primary)] bg-[color:var(--primary)]/10 border-[color:var(--primary)]/20",
  qualified: "text-[color:var(--success)] bg-[color:var(--success)]/10 border-[color:var(--success)]/20",
  nurture: "text-[color:var(--warning)] bg-[color:var(--warning)]/10 border-[color:var(--warning)]/20",
  disqualified: "text-[color:var(--muted-foreground)] bg-[color:var(--muted)] border-[color:var(--border)]",
};

function timeAgo(min: number) {
  if (min < 60) return `${min}m`;
  if (min < 1440) return `${Math.floor(min / 60)}h`;
  return `${Math.floor(min / 1440)}d`;
}

export default function Leads() {
  const [selectedId, setSelectedId] = useState(leads[0].id);
  const [statusFilter, setStatusFilter] = useState<LeadStatus | "all">("all");
  const [sortDesc, setSortDesc] = useState(true);

  const filtered = leads
    .filter(l => statusFilter === "all" || l.status === statusFilter)
    .sort((a, b) => (sortDesc ? b.score - a.score : a.score - b.score));

  const selected = leads.find(l => l.id === selectedId)!;

  return (
    <div className="grid h-full grid-cols-[1fr_420px] overflow-hidden">
      {/* List */}
      <div className="flex flex-col overflow-hidden border-r border-[color:var(--border)] bg-[color:var(--surface-1)]">
        <div className="flex items-center gap-3 border-b border-[color:var(--border)] px-4 py-3">
          <div>
            <h1>Lead inbox</h1>
            <p className="text-[12px] text-[color:var(--muted-foreground)]">{filtered.length} of {leads.length} leads</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <label className="flex h-8 items-center gap-2 rounded-md border border-[color:var(--border)] bg-[color:var(--surface-2)] px-2">
              <Search className="h-3.5 w-3.5 text-[color:var(--muted-foreground)]" />
              <input placeholder="Filter leads…" className="w-56 bg-transparent text-[12px] placeholder:text-[color:var(--muted-foreground)] focus:outline-none" />
            </label>
            <div className="flex items-center rounded-md border border-[color:var(--border)] p-0.5">
              {(["all", "new", "qualified", "nurture", "disqualified"] as const).map(s => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s as any)}
                  className={`rounded px-2 py-1 text-[11px] capitalize ${statusFilter === s ? "bg-[color:var(--surface-3)] text-[color:var(--foreground)]" : "text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)]"}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-[60px_1fr_180px_120px_60px] gap-3 border-b border-[color:var(--border)] bg-[color:var(--surface-2)] px-4 py-1.5 text-[10px] uppercase tracking-wider text-[color:var(--muted-foreground)]">
          <button onClick={() => setSortDesc(v => !v)} className="flex items-center gap-1 hover:text-[color:var(--foreground)]">
            Score {sortDesc ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />}
          </button>
          <span>Lead</span>
          <span>Status / source</span>
          <span>Company</span>
          <span className="text-right">Age</span>
        </div>

        <ul className="flex-1 divide-y divide-[color:var(--border)] overflow-y-auto">
          {filtered.map(l => (
            <li
              key={l.id}
              onClick={() => setSelectedId(l.id)}
              className={`grid cursor-pointer grid-cols-[60px_1fr_180px_120px_60px] items-center gap-3 px-4 py-2.5 transition ${selectedId === l.id ? "bg-[color:var(--accent)]/60" : "hover:bg-[color:var(--surface-2)]"}`}
            >
              <ScoreCell score={l.score} />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[13px] font-medium">{l.name}</span>
                  <span className="truncate text-[12px] text-[color:var(--muted-foreground)]">· {l.title}</span>
                </div>
                <p className="line-clamp-1 text-[12px] text-[color:var(--muted-foreground)]">{l.summary}</p>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className={`inline-flex w-fit rounded border px-1.5 py-0.5 text-[10px] uppercase tracking-wider ${statusStyles[l.status]}`}>{l.status}</span>
                <span className="text-[11px] text-[color:var(--muted-foreground)]">{l.source}</span>
              </div>
              <div className="truncate text-[12px]">{l.company}</div>
              <div className="text-right font-mono text-[11px] tabular-nums text-[color:var(--muted-foreground)]">{timeAgo(l.minutesAgo)}</div>
            </li>
          ))}
        </ul>
      </div>

      {/* Detail */}
      <aside className="flex flex-col overflow-hidden bg-[color:var(--card)]">
        <div className="border-b border-[color:var(--border)] px-4 py-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[color:var(--muted-foreground)]">{selected.id}</div>
              <h2>{selected.name}</h2>
              <p className="text-[12px] text-[color:var(--muted-foreground)]">{selected.title} · {selected.company}</p>
            </div>
            <ScoreCell score={selected.score} large />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Transcript */}
          <section className="border-b border-[color:var(--border)] px-4 py-3">
            <h3 className="mb-2">Lead chat transcript</h3>
            <div className="space-y-2 text-[12px]">
              <ChatLine who={selected.name} text="Hi — we run 240 SKU lines through Meridian. Does your system fit?" />
              <ChatLine ai text="Most of our pilot accounts run Meridian. Our connector ships in Q3 2026 — Brightlane is on the shortlist. Can I ask about your peak-hour throughput?" />
              <ChatLine who={selected.name} text="Peaks at 4,200 picks/hour across two shifts. Uptime is the real concern after last winter." />
              <ChatLine ai text="That matches PB7-XL fleet sizing. SLO is 99.4% per shift, measured 8h windows." />
            </div>
          </section>

          {/* Qualification */}
          <section className="border-b border-[color:var(--border)] px-4 py-3">
            <div className="mb-2 flex items-center gap-2">
              <h3>AI qualification</h3>
              <AiBadge />
              <ConfidenceChip level="high" />
            </div>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[12px]">
              <Row k="Budget" v="Approved · Q3 FY26" />
              <Row k="Authority" v="VP Ops · final signer" />
              <Row k="Need" v="ERP-integrated AS/RS" />
              <Row k="Timeline" v="Pilot in September" />
              <Row k="Fit score" v={`${selected.score}/100 · pilot-ready`} />
              <Row k="Risk" v="Uptime sensitivity post-Q4 outage" />
            </dl>
          </section>

          {/* Drafted reply */}
          <section className="px-4 py-3">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[color:var(--muted-foreground)]" />
                <h3>Suggested follow-up</h3>
                <AiBadge />
              </div>
              <ConfidenceChip level="high" />
            </div>
            <div className="rounded-md border border-[color:var(--border)] bg-[color:var(--surface-2)] p-3">
              <div className="mb-2 flex items-center justify-between text-[11px] text-[color:var(--muted-foreground)]">
                <span>To: priya.raman@brightlane.io</span>
                <span>From: maya@northstar.ai</span>
              </div>
              <div className="text-[12px] font-medium">Re: Northstar pilot — Meridian connector & uptime SLO</div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-[color:var(--foreground)]/90">
                Hi Priya, thanks for the call earlier. Confirming we'll have our Meridian connector live for the September pilot window. I've attached the SLO breakdown for the Brightlane sizing (99.61% TTM on PB7-XL fleets your size) plus the post-mortem from last winter's incident. Open to a 30m technical deep-dive with your IT director next Tuesday — happy to send a few slots.
              </p>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <button className="text-[12px] text-[color:var(--muted-foreground)] hover:text-[color:var(--foreground)]">Regenerate ↻</button>
              <div className="flex items-center gap-2">
                <button className="inline-flex items-center gap-1.5 rounded-md border border-[color:var(--border)] px-2.5 py-1.5 text-[12px] hover:bg-[color:var(--accent)]">
                  <X className="h-3.5 w-3.5" /> Edit
                </button>
                <button className="inline-flex items-center gap-1.5 rounded-md bg-[color:var(--primary)] px-2.5 py-1.5 text-[12px] font-medium text-[color:var(--primary-foreground)] hover:opacity-95">
                  <Check className="h-3.5 w-3.5" /> Approve & send
                </button>
              </div>
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}

function ScoreCell({ score, large }: { score: number; large?: boolean }) {
  const tone = score >= 80 ? "success" : score >= 60 ? "primary" : score >= 40 ? "warning" : "muted";
  const map = {
    success: "text-[color:var(--success)] bg-[color:var(--success)]/10 border-[color:var(--success)]/20",
    primary: "text-[color:var(--primary)] bg-[color:var(--primary)]/10 border-[color:var(--primary)]/20",
    warning: "text-[color:var(--warning)] bg-[color:var(--warning)]/10 border-[color:var(--warning)]/20",
    muted: "text-[color:var(--muted-foreground)] bg-[color:var(--muted)] border-[color:var(--border)]",
  }[tone];
  return (
    <div className={`grid place-items-center rounded-md border tabular-nums ${map} ${large ? "h-12 w-12 text-[18px] font-semibold" : "h-7 w-10 text-[12px] font-medium"}`}>
      {score}
    </div>
  );
}

function ChatLine({ who, ai, text }: { who?: string; ai?: boolean; text: string }) {
  return (
    <div className="flex gap-2">
      <div className="w-20 shrink-0 truncate text-[11px] text-[color:var(--muted-foreground)]">{ai ? "AI" : who}</div>
      <div className="flex-1 rounded-md border border-[color:var(--border)] bg-[color:var(--surface-2)] px-2.5 py-1.5">
        {ai && <AiBadge className="mb-1" />}
        <span className="text-[color:var(--foreground)]">{text}</span>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <>
      <dt className="text-[color:var(--muted-foreground)]">{k}</dt>
      <dd className="text-[color:var(--foreground)]">{v}</dd>
    </>
  );
}
