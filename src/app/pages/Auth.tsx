import { Link, useNavigate } from "react-router";
import { ArrowRight, LogOut } from "lucide-react";
import { company } from "../data/mock";

function Frame({ children }: any) {
  return (
    <div className="grid h-screen w-screen grid-cols-1 bg-[color:var(--background)] md:grid-cols-[1fr_1fr]">
      <div className="hidden flex-col justify-between border-r border-[color:var(--border)] bg-[color:var(--surface-2)] p-10 md:flex">
        <div className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-md bg-[color:var(--primary)] text-[12px] font-semibold text-[color:var(--primary-foreground)]">N★</div>
          <span className="text-[14px] font-semibold">{company.name} · Company OS</span>
        </div>
        <div>
          <p className="max-w-md text-[18px] leading-relaxed text-[color:var(--foreground)]">
            One memory across Lead Gen, Co-Pilot, and Support. The same brain that closed Brightlane Logistics is the brain that answers their ticket at 3am.
          </p>
          <div className="mt-6 font-mono text-[11px] text-[color:var(--muted-foreground)]">
            v4.2 · region: us-east-1 · status: operational
          </div>
        </div>
      </div>
      <div className="grid place-items-center px-6 py-10">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}

export function Login() {
  const nav = useNavigate();
  return (
    <Frame>
      <h1 className="mb-1">Sign in</h1>
      <p className="mb-6 text-[13px] text-[color:var(--muted-foreground)]">Operator console · use your company email.</p>
      <form
        onSubmit={e => { e.preventDefault(); nav("/"); }}
        className="space-y-3"
      >
        <label className="block">
          <span className="mb-1 block text-[11px] uppercase tracking-wider text-[color:var(--muted-foreground)]">Email</span>
          <input
            type="email"
            required
            defaultValue="maya@northstar.ai"
            className="h-9 w-full rounded-md border border-[color:var(--border)] bg-[color:var(--input-background)] px-2.5 text-[13px] focus:border-[color:var(--primary)] focus:ring-2 focus:ring-[color:var(--primary)]/15 focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] uppercase tracking-wider text-[color:var(--muted-foreground)]">Password</span>
          <input
            type="password"
            required
            defaultValue="••••••••••"
            className="h-9 w-full rounded-md border border-[color:var(--border)] bg-[color:var(--input-background)] px-2.5 text-[13px] focus:border-[color:var(--primary)] focus:ring-2 focus:ring-[color:var(--primary)]/15 focus:outline-none"
          />
        </label>
        <button
          type="submit"
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-[color:var(--primary)] text-[13px] font-medium text-[color:var(--primary-foreground)] hover:opacity-95"
        >
          Continue <ArrowRight className="h-3.5 w-3.5" />
        </button>
        <div className="pt-2 text-center text-[12px] text-[color:var(--muted-foreground)]">
          Trouble signing in? <a className="text-[color:var(--primary)] hover:underline" href="#">Contact your admin</a>
        </div>
      </form>
    </Frame>
  );
}

export function Logout() {
  return (
    <Frame>
      <div className="grid h-9 w-9 place-items-center rounded-full bg-[color:var(--surface-3)]">
        <LogOut className="h-4 w-4" />
      </div>
      <h1 className="mt-3">You're signed out.</h1>
      <p className="mt-1 text-[13px] text-[color:var(--muted-foreground)]">
        The Company OS will keep memory and queues warm. Sign back in to pick up where you left off.
      </p>
      <Link to="/auth/login" className="mt-5 inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[color:var(--primary)] px-4 text-[13px] font-medium text-[color:var(--primary-foreground)]">
        Sign in again <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </Frame>
  );
}
