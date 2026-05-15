import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useAccounts } from "@/lib/accounts";
import {
  LayoutDashboard, ListPlus, BarChart3, Brain, Calendar, ScrollText,
  Settings, LogOut, Loader2, NotebookPen, Wallet, ChevronDown, Check,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated")({
  component: AuthLayout,
});

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/trades", label: "Trades", icon: NotebookPen },
  { to: "/trades/new", label: "Add Trade", icon: ListPlus },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/calendar", label: "Calendar", icon: Calendar },
  { to: "/psychology", label: "Psychology", icon: Brain },
  { to: "/rules", label: "Trading Rules", icon: ScrollText },
  { to: "/accounts", label: "Accounts", icon: Wallet },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

function AuthLayout() {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [user, loading, navigate]);

  if (loading || !user) {
    return (
      <div className="min-h-screen grid place-items-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="size-6 animate-spin text-gold" />
          <span className="text-xs text-muted-foreground tracking-widest uppercase">Snow Forex Trading</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex w-full">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-border/50 p-4 sticky top-0 h-screen bg-sidebar/40 backdrop-blur">
        <Link to="/dashboard" className="flex items-center gap-2.5 px-2 py-3 mb-3">
          <div className="size-8 rounded-lg glass-gold grid place-items-center text-gold font-bold">❄</div>
          <div className="flex flex-col">
            <span className="font-semibold tracking-tight leading-none">Snow Forex</span>
            <span className="text-[10px] text-muted-foreground tracking-widest uppercase mt-0.5">Trading</span>
          </div>
        </Link>

        <AccountSwitcher />

        <nav className="flex-1 space-y-1 mt-4">
          {NAV.map((n) => {
            const active = path === n.to || (n.to !== "/dashboard" && path.startsWith(n.to));
            return (
              <Link
                key={n.to}
                to={n.to}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ${
                  active
                    ? "bg-primary/15 text-gold border border-primary/20"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                }`}
              >
                <n.icon className="size-4" /> {n.label}
              </Link>
            );
          })}
        </nav>
        <button
          onClick={async () => { await signOut(); navigate({ to: "/" }); }}
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-white/5"
        >
          <LogOut className="size-4" /> Sign out
        </button>
      </aside>

      {/* Mobile bottom nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-border/50 bg-background/80 backdrop-blur p-2 grid grid-cols-5 gap-1">
        {NAV.slice(0, 5).map((n) => {
          const active = path === n.to;
          return (
            <Link key={n.to} to={n.to} className={`flex flex-col items-center gap-1 py-2 rounded-md text-[10px] ${active ? "text-gold" : "text-muted-foreground"}`}>
              <n.icon className="size-4" />
              <span>{n.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </div>

      <main className="flex-1 min-w-0 pb-20 md:pb-0">
        {/* Mobile topbar with account switcher */}
        <div className="md:hidden sticky top-0 z-30 border-b border-border/50 bg-background/80 backdrop-blur px-4 py-3 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-2">
            <div className="size-7 rounded-lg glass-gold grid place-items-center text-gold font-bold text-sm">❄</div>
            <span className="font-semibold tracking-tight text-sm">Snow Forex</span>
          </Link>
          <AccountSwitcher compact />
        </div>
        <Outlet />
      </main>
    </div>
  );
}

function AccountSwitcher({ compact }: { compact?: boolean }) {
  const { accounts, current, setActive } = useAccounts();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  if (!current) {
    return (
      <Link to="/accounts" className="text-xs text-gold hover:underline">+ Create account</Link>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center justify-between gap-2 rounded-xl glass-gold px-3 py-2.5 text-left ${compact ? "min-w-[180px]" : ""}`}
      >
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider text-gold/80">{current.account_type}</div>
          <div className="text-sm font-semibold truncate">{current.name}</div>
        </div>
        <ChevronDown className={`size-4 text-gold transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className={`absolute z-40 mt-2 w-full min-w-[240px] rounded-xl glass p-2 animate-scale-in ${compact ? "right-0" : ""}`}>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground px-2 py-1.5">Switch account</div>
            <div className="max-h-72 overflow-y-auto">
              {accounts.map((a) => (
                <button
                  key={a.id}
                  onClick={() => { setActive(a.id); setOpen(false); }}
                  className="w-full flex items-center justify-between gap-2 px-2 py-2 rounded-lg hover:bg-white/5 text-left"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{a.name}</div>
                    <div className="text-[10px] text-muted-foreground">{a.account_type} · {a.currency}</div>
                  </div>
                  {a.id === current.id && <Check className="size-4 text-gold" />}
                </button>
              ))}
            </div>
            <div className="border-t border-border/40 mt-2 pt-2">
              <button
                onClick={() => { setOpen(false); navigate({ to: "/accounts" }); }}
                className="w-full text-left px-2 py-2 text-xs text-gold hover:bg-white/5 rounded-lg"
              >
                Manage accounts →
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
