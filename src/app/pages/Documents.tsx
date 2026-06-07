import { useState } from "react";
import { Upload, Search, RotateCw, FileText, X } from "lucide-react";
import { memoryDocs } from "../data/mock";
import { StatusDot } from "../components/ai/AiPrimitives";

const visStyles: Record<string, string> = {
  public: "text-[color:var(--success)] bg-[color:var(--success)]/10 border-[color:var(--success)]/20",
  internal: "text-[color:var(--foreground)] bg-[color:var(--muted)] border-[color:var(--border-strong)]",
  customer: "text-[color:var(--primary)] bg-[color:var(--primary)]/10 border-[color:var(--primary)]/20",
  restricted: "text-[color:var(--warning)] bg-[color:var(--warning)]/10 border-[color:var(--warning)]/20",
};

export default function Documents() {
  const [uploadOpen, setUploadOpen] = useState(false);
  const [q, setQ] = useState("");
  const filtered = memoryDocs.filter(d => d.title.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-[1400px] px-6 py-5">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h1>Documents & Memory</h1>
            <p className="text-[13px] text-[color:var(--muted-foreground)]">
              {memoryDocs.length} sources powering the company brain · 2 still indexing
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex h-8 items-center gap-2 rounded-md border border-[color:var(--border)] bg-[color:var(--card)] px-2">
              <Search className="h-3.5 w-3.5 text-[color:var(--muted-foreground)]" />
              <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search documents…" className="w-64 bg-transparent text-[12px] focus:outline-none" />
            </label>
            <button onClick={() => setUploadOpen(true)} className="inline-flex items-center gap-1.5 rounded-md bg-[color:var(--primary)] px-2.5 py-1.5 text-[12px] font-medium text-[color:var(--primary-foreground)] hover:opacity-95">
              <Upload className="h-3.5 w-3.5" /> Upload
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-[color:var(--border)] bg-[color:var(--card)]">
          <div className="grid grid-cols-[1fr_120px_120px_140px_120px_40px] gap-3 border-b border-[color:var(--border)] bg-[color:var(--surface-2)] px-4 py-2 text-[10px] uppercase tracking-wider text-[color:var(--muted-foreground)]">
            <span>Document</span>
            <span>Visibility</span>
            <span>Source</span>
            <span>Status</span>
            <span className="text-right">Reindexed</span>
            <span />
          </div>
          <ul className="divide-y divide-[color:var(--border)]">
            {filtered.map(d => (
              <li key={d.id} className="grid grid-cols-[1fr_120px_120px_140px_120px_40px] items-center gap-3 px-4 py-3 hover:bg-[color:var(--surface-2)]">
                <div className="flex items-start gap-2 min-w-0">
                  <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--muted-foreground)]" />
                  <div className="min-w-0">
                    <div className="truncate text-[13px]">{d.title}</div>
                    <div className="truncate font-mono text-[11px] text-[color:var(--muted-foreground)]">{d.uri}</div>
                  </div>
                </div>
                <span className={`inline-flex w-fit rounded border px-1.5 py-0.5 text-[10px] uppercase tracking-wider ${visStyles[d.visibility]}`}>{d.visibility}</span>
                <span className="text-[12px] text-[color:var(--muted-foreground)]">{d.source}</span>
                <span className="inline-flex items-center gap-1.5 text-[12px]">
                  <StatusDot
                    tone={d.status === "indexed" ? "success" : d.status === "failed" ? "danger" : d.status === "pending" ? "neutral" : "warning"}
                    pulse={["embedding", "parsing"].includes(d.status)}
                  />
                  <span className="capitalize">{d.status}</span>
                  {d.status === "embedding" && <span className="font-mono text-[10px] text-[color:var(--muted-foreground)]">· 64%</span>}
                </span>
                <span className="text-right font-mono text-[11px] tabular-nums text-[color:var(--muted-foreground)]">{d.reindexedAt}</span>
                <button className="rounded p-1 text-[color:var(--muted-foreground)] hover:bg-[color:var(--accent)]" title="Reindex">
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {uploadOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => setUploadOpen(false)}>
          <div className="w-full max-w-md rounded-lg border border-[color:var(--border)] bg-[color:var(--card)] shadow-lg" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-[color:var(--border)] px-4 py-3">
              <h2>Upload document</h2>
              <button onClick={() => setUploadOpen(false)} className="rounded p-1 text-[color:var(--muted-foreground)] hover:bg-[color:var(--accent)]"><X className="h-4 w-4" /></button>
            </div>
            <div className="p-4">
              <div className="grid place-items-center rounded-md border-2 border-dashed border-[color:var(--border-strong)] bg-[color:var(--surface-2)] px-4 py-10 text-center">
                <Upload className="mb-2 h-5 w-5 text-[color:var(--muted-foreground)]" />
                <div className="text-[13px] font-medium">Drop files to index</div>
                <div className="mt-1 text-[12px] text-[color:var(--muted-foreground)]">PDF, DOCX, MD, CSV up to 50 MB</div>
                <button className="mt-3 rounded-md border border-[color:var(--border)] bg-[color:var(--card)] px-2.5 py-1 text-[12px]">Choose files</button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[12px]">
                <label className="rounded-md border border-[color:var(--border)] px-2 py-1.5">
                  <div className="text-[10px] uppercase tracking-wider text-[color:var(--muted-foreground)]">Visibility</div>
                  <select className="mt-0.5 w-full bg-transparent text-[12px] focus:outline-none">
                    <option>internal</option>
                    <option>public</option>
                    <option>customer</option>
                    <option>restricted</option>
                  </select>
                </label>
                <label className="rounded-md border border-[color:var(--border)] px-2 py-1.5">
                  <div className="text-[10px] uppercase tracking-wider text-[color:var(--muted-foreground)]">Re-index every</div>
                  <select className="mt-0.5 w-full bg-transparent text-[12px] focus:outline-none">
                    <option>24 hours</option>
                    <option>6 hours</option>
                    <option>On change</option>
                  </select>
                </label>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-[color:var(--border)] px-4 py-3">
              <button onClick={() => setUploadOpen(false)} className="rounded-md border border-[color:var(--border)] px-2.5 py-1.5 text-[12px]">Cancel</button>
              <button className="rounded-md bg-[color:var(--primary)] px-2.5 py-1.5 text-[12px] font-medium text-[color:var(--primary-foreground)]">Index document</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
