import { NavLink, Outlet, useLocation } from "react-router";
import {
  LayoutGrid, Inbox, LifeBuoy, Radio, FileText, Settings, Search, Command, Bell, ChevronsUpDown, Moon, Sun,
} from "lucide-react";
import { useEffect, useState } from "react";
import { company } from "../data/mock";
import { cn } from "../components/ui/utils";

const nav = [
  { to: "/", label: "Company Brain", icon: LayoutGrid, badge: null, end: true },
  { to: "/leads", label: "Lead inbox", icon: Inbox, badge: "12" },
  { to: "/support", label: "Support", icon: LifeBuoy, badge: "4" },
  { to: "/copilot/mtg-2814", label: "Co-Pilot", icon: Radio, badge: "live" },
  { to: "/documents", label: "Documents", icon: FileText, badge: null },
];

function useTheme() {
  const [dark, setDark] = useState(() =>
    typeof window !== "undefined" && document.documentElement.classList.contains("dark"),
  );
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  return { dark, toggle: () => setDark(v => !v) };
}

export function AppShell() {
  const { dark, toggle } = useTheme();
  const loc = useLocation();
  const crumb = nav.find(n => loc.pathname === n.to || (!n.end && loc.pathname.startsWith(n.to)))?.label ?? "Workspace";

  return (
    <div className="grid h-screen w-screen grid-cols-[220px_1fr] grid-rows-[48px_1fr] bg-[color:var(--surface-2)] text-[color:var(--foreground)] xl:grid-cols-[240px_1fr]">
      {/* Sidebar */}
      <aside className="row-span-2 flex flex-col border-r border-[color:var(--sidebar-border)] bg-[color:var(--sidebar)]">
        <div className="flex h-12 items-center gap-2 border-b border-[color:var(--sidebar-border)] px-3">
          <div className="grid h-7 w-7 place-items-center rounded-md bg-[color:var(--primary)] text-[11px] font-semibold text-[color:var(--primary-foreground)]">N★</div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold">{company.name}</div>
            <div className="truncate text-[11px] text-[color:var(--muted-foreground)]">Company OS · prod</div>
          </div>
          <button className="rounded p-1 text-[color:var(--muted-foreground)] hover:bg-[color:var(--accent)]" title="Switch workspace">
            <ChevronsUpDown className="h-3.5 w-3.5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-2">
          <div className="px-2 pb-1 pt-2 text-[10px] uppercase tracking-wider text-[color:var(--muted-foreground)]">Workspace</div>
          <ul className="space-y-0.5">
            {nav.map(item => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      "group flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px]",
                      isActive
                        ? "bg-[color:var(--sidebar-accent)] text-[color:var(--sidebar-accent-foreground)]"
                        : "text-[color:var(--foreground)]/85 hover:bg-[color:var(--accent)]/60",
                    )
                  }
                >
                  <item.icon className="h-4 w-4" />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.badge === "live" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[color:var(--destructive)]/10 px-1.5 py-0.5 text-[10px] font-medium text-[color:var(--destructive)]">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[color:var(--destructive)]" /> live
                    </span>
                  ) : item.badge ? (
                    <span className="rounded bg-[color:var(--surface-3)] px-1.5 text-[10px] tabular-nums text-[color:var(--muted-foreground)]">
                      {item.badge}
                    </span>
                  ) : null}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="px-2 pb-1 pt-5 text-[10px] uppercase tracking-wider text-[color:var(--muted-foreground)]">Account</div>
          <ul className="space-y-0.5">
            <li>
              <NavLink to="/settings" className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] text-[color:var(--foreground)]/85 hover:bg-[color:var(--accent)]/60">
                <Settings className="h-4 w-4" /> Settings
              </NavLink>
            </li>
          </ul>
        </nav>

        <div className="border-t border-[color:var(--sidebar-border)] p-2">
          <div className="flex items-center gap-2 rounded-md px-2 py-1.5">
            <div className="grid h-7 w-7 place-items-center rounded-full bg-[color:var(--surface-3)] text-[11px] font-semibold">MO</div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[12px] font-medium">{company.operator.name}</div>
              <div className="truncate text-[11px] text-[color:var(--muted-foreground)]">{company.operator.role}</div>
            </div>
            <NavLink to="/auth/logout" className="rounded p-1 text-[color:var(--muted-foreground)] hover:bg-[color:var(--accent)]" title="Log out">
              <Settings className="h-3.5 w-3.5" />
            </NavLink>
          </div>
        </div>
      </aside>

      {/* Top bar */}
      <header className="flex h-12 items-center gap-3 border-b border-[color:var(--border)] bg-[color:var(--surface-1)] px-4">
        <div className="flex items-center gap-1.5 text-[12px] text-[color:var(--muted-foreground)]">
          <span>{company.name}</span>
          <span>/</span>
          <span className="text-[color:var(--foreground)]">{crumb}</span>
        </div>
        <div className="ml-4 flex flex-1 items-center">
          <label className="group flex h-8 max-w-md flex-1 items-center gap-2 rounded-md border border-[color:var(--border)] bg-[color:var(--surface-2)] px-2.5 focus-within:border-[color:var(--primary)] focus-within:ring-2 focus-within:ring-[color:var(--primary)]/15">
            <Search className="h-3.5 w-3.5 text-[color:var(--muted-foreground)]" />
            <input
              placeholder="Search accounts, tickets, docs, people…"
              className="flex-1 bg-transparent text-[13px] placeholder:text-[color:var(--muted-foreground)] focus:outline-none"
            />
            <kbd className="hidden items-center gap-0.5 rounded border border-[color:var(--border)] bg-[color:var(--surface-1)] px-1 font-mono text-[10px] text-[color:var(--muted-foreground)] sm:inline-flex">
              <Command className="h-2.5 w-2.5" />K
            </kbd>
          </label>
        </div>
        <button onClick={toggle} className="rounded-md p-1.5 text-[color:var(--muted-foreground)] hover:bg-[color:var(--accent)]" title="Toggle theme">
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
        <button className="relative rounded-md p-1.5 text-[color:var(--muted-foreground)] hover:bg-[color:var(--accent)]" title="Notifications">
          <Bell className="h-4 w-4" />
          <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[color:var(--primary)]" />
        </button>
      </header>

      {/* Page */}
      <main className="overflow-hidden bg-[color:var(--surface-2)]">
        <Outlet />
      </main>
    </div>
  );
}
