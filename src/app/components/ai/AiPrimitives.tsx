import { Sparkles, Info } from "lucide-react";
import * as HoverCard from "@radix-ui/react-hover-card";
import { cn } from "../ui/utils";

export type Confidence = "low" | "medium" | "high";

export function AiBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-[color:var(--border)] bg-[color:var(--accent)] px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[color:var(--accent-foreground)]",
        className,
      )}
      title="AI generated — review before sending"
    >
      <Sparkles className="h-2.5 w-2.5" /> AI
    </span>
  );
}

export function ConfidenceChip({ level }: { level: Confidence }) {
  const map = {
    low: { label: "Low", cls: "text-[color:var(--warning)] border-[color:var(--warning)]/30 bg-[color:var(--warning)]/8" },
    medium: { label: "Med", cls: "text-[color:var(--foreground)] border-[color:var(--border-strong)] bg-[color:var(--muted)]" },
    high: { label: "High", cls: "text-[color:var(--success)] border-[color:var(--success)]/30 bg-[color:var(--success)]/8" },
  }[level];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium tabular-nums", map.cls)} title={`Confidence: ${map.label}`}>
      <span className="flex gap-[2px]" aria-hidden>
        {[0, 1, 2].map(i => (
          <span key={i} className={cn("h-2 w-[3px] rounded-[1px]", i < (level === "low" ? 1 : level === "medium" ? 2 : 3) ? "bg-current" : "bg-current/20")} />
        ))}
      </span>
      {map.label}
    </span>
  );
}

export function CitationLink({
  anchor, doc, confidence, snippet,
}: { anchor: string; doc: string; confidence: Confidence; snippet: string }) {
  return (
    <HoverCard.Root openDelay={120} closeDelay={80}>
      <HoverCard.Trigger asChild>
        <button className="inline-flex items-baseline gap-1 rounded-sm border-b border-dotted border-[color:var(--primary)]/50 align-baseline text-[color:var(--primary)] hover:bg-[color:var(--accent)]/60">
          <span>{anchor}</span>
          <span className="inline-flex translate-y-[1px] items-center gap-0.5 rounded border border-[color:var(--border)] bg-[color:var(--surface-2)] px-1 text-[10px] text-[color:var(--muted-foreground)]">
            <Info className="h-2.5 w-2.5" /> src
          </span>
        </button>
      </HoverCard.Trigger>
      <HoverCard.Portal>
        <HoverCard.Content
          sideOffset={6}
          className="z-50 w-80 rounded-md border border-[color:var(--border)] bg-[color:var(--popover)] p-3 shadow-sm"
        >
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="truncate font-mono text-[11px] text-[color:var(--muted-foreground)]">{doc}</span>
            <ConfidenceChip level={confidence} />
          </div>
          <p className="text-[12px] leading-relaxed text-[color:var(--foreground)]">{snippet}</p>
        </HoverCard.Content>
      </HoverCard.Portal>
    </HoverCard.Root>
  );
}

export function StatusDot({ tone = "neutral", pulse = false }: { tone?: "neutral" | "success" | "warning" | "danger" | "live"; pulse?: boolean }) {
  const tones: Record<string, string> = {
    neutral: "bg-[color:var(--muted-foreground)]",
    success: "bg-[color:var(--success)]",
    warning: "bg-[color:var(--warning)]",
    danger: "bg-[color:var(--destructive)]",
    live: "bg-[color:var(--destructive)]",
  };
  return (
    <span className="relative inline-flex h-2 w-2 items-center justify-center" aria-hidden>
      {pulse && <span className={cn("absolute inline-flex h-full w-full animate-ping rounded-full opacity-60", tones[tone])} />}
      <span className={cn("relative inline-flex h-2 w-2 rounded-full", tones[tone])} />
    </span>
  );
}
