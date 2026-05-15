import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchTrades, type Trade } from "@/lib/trade-utils";
import { useAuth } from "@/lib/auth";
import { useAccounts, currencySymbol, fmtMoney } from "@/lib/accounts";
import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  TrendingUp, TrendingDown, Target, Wallet, Activity, Flame, ArrowUpRight, Sparkles, Percent, ShieldAlert,
} from "lucide-react";
import { ResponsiveContainer, XAxis, YAxis, Tooltip, AreaChart, Area } from "recharts";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
});

function Dashboard() {
  const { user } = useAuth();
  const { current } = useAccounts();
  const [displayName, setDisplayName] = useState("");

  const startingBalance = Number(current?.starting_balance ?? 10000);
  const currency = current?.currency ?? "USD";
  const sym = currencySymbol(currency);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("display_name").eq("id", user.id).single().then(({ data }) => {
      if (data) setDisplayName(data.display_name || "");
    });
  }, [user]);

  const { data: trades = [] } = useQuery<Trade[]>({
    queryKey: ["trades", current?.id],
    queryFn: () => fetchTrades(current?.id),
    enabled: !!current,
  });

  const stats = useMemo(() => computeStats(trades, startingBalance), [trades, startingBalance]);

  return (
    <div className="p-6 md:p-10 space-y-8 animate-fade-in">
      <header className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Welcome back{displayName ? `, ${displayName}` : ""}</p>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Dashboard</h1>
          {current && (
            <p className="text-xs text-muted-foreground mt-1">
              {current.name} · <span className="text-gold">{current.account_type}</span> · {current.broker || "—"} · {currency}
            </p>
          )}
        </div>
        <Link to="/trades/new" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium gold-glow hover:opacity-95">
          <Sparkles className="size-4" /> Log a trade
        </Link>
      </header>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Equity" value={`${sym}${stats.balance.toLocaleString(undefined,{maximumFractionDigits:2})}`} icon={Wallet} hint={`Start ${sym}${startingBalance.toLocaleString()}`} />
        <StatCard label="Total P/L" value={`${stats.totalPnl >= 0 ? "+" : "-"}${sym}${Math.abs(stats.totalPnl).toFixed(2)}`} icon={stats.totalPnl >= 0 ? TrendingUp : TrendingDown} accent={stats.totalPnl >= 0 ? "success" : "danger"} hint={`${stats.totalPnlPct.toFixed(2)}% growth`} />
        <StatCard label="Win Rate" value={`${stats.winRate.toFixed(1)}%`} icon={Target} hint={`${stats.wins}W / ${stats.losses}L`} />
        <StatCard label="Drawdown" value={`-${sym}${stats.drawdown.toFixed(2)}`} icon={ShieldAlert} accent="danger" hint={`${stats.drawdownPct.toFixed(2)}% peak-to-trough`} />
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <StatCard label="Total Trades" value={`${stats.total}`} icon={Activity} hint={`Avg R:R ${stats.avgRR.toFixed(2)}`} />
        <StatCard label="Growth" value={`${stats.totalPnlPct >= 0 ? "+" : ""}${stats.totalPnlPct.toFixed(2)}%`} icon={Percent} accent={stats.totalPnlPct >= 0 ? "success" : "danger"} hint={`Since inception`} />
        <StatCard label="Streak" value={`${stats.streak} ${stats.streakKind || "—"}`} icon={Flame} hint={`Most recent run`} />
      </section>

      <section className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 glass rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold">Equity Curve</h3>
              <p className="text-xs text-muted-foreground">Cumulative balance over time</p>
            </div>
            <span className="text-xs text-muted-foreground">{stats.equity.length} points</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer>
              <AreaChart data={stats.equity}>
                <defs>
                  <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="oklch(0.85 0.08 230)" stopOpacity={0.45}/>
                    <stop offset="100%" stopColor="oklch(0.85 0.08 230)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="i" hide />
                <YAxis hide domain={["dataMin", "dataMax"]} />
                <Tooltip contentStyle={{ background: "oklch(0.17 0.012 240)", border: "1px solid oklch(1 0 0 / 0.1)", borderRadius: 8 }} labelStyle={{ color: "#aaa" }} />
                <Area type="monotone" dataKey="balance" stroke="oklch(0.85 0.08 230)" strokeWidth={2} fill="url(#g)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass rounded-2xl p-6 space-y-5">
          <h3 className="font-semibold">Performance</h3>
          <Mini label="This Week" value={stats.weekPnl} sym={sym} />
          <Mini label="This Month" value={stats.monthPnl} sym={sym} />
          <div>
            <div className="text-xs text-muted-foreground">Best Pair</div>
            <div className="font-semibold mt-1">{stats.bestPair ?? "—"}</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground flex items-center gap-1"><Flame className="size-3 text-gold" /> Streak</div>
            <div className="font-semibold mt-1">{stats.streak} {stats.streak === 1 ? "trade" : "trades"} {stats.streakKind}</div>
          </div>
        </div>
      </section>

      <section className="glass rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">Recent Trades</h3>
          <Link to="/trades" className="text-xs text-gold hover:underline inline-flex items-center gap-1">
            View all <ArrowUpRight className="size-3" />
          </Link>
        </div>
        {trades.length === 0 ? (
          <Empty />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="text-left">
                  <th className="py-2">Date</th><th>Pair</th><th>Side</th><th>Entry</th><th>Exit</th><th>R:R</th><th className="text-right">P/L</th>
                </tr>
              </thead>
              <tbody>
                {trades.slice(0, 8).map((t) => (
                  <tr key={t.id} className="border-t border-border/40">
                    <td className="py-3 text-muted-foreground">{t.trade_date}</td>
                    <td className="font-medium">{t.pair}</td>
                    <td><span className={`text-xs px-2 py-0.5 rounded ${t.side === "BUY" ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400"}`}>{t.side}</span></td>
                    <td>{t.entry_price}</td>
                    <td>{t.exit_price ?? "—"}</td>
                    <td>{t.rr_ratio ?? "—"}</td>
                    <td className={`text-right font-medium ${(t.pnl ?? 0) >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                      {t.pnl == null ? "—" : `${t.pnl >= 0 ? "+" : "-"}${sym}${Math.abs(t.pnl).toFixed(2)}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Empty() {
  return (
    <div className="text-center py-10">
      <p className="text-sm text-muted-foreground">No trades yet for this account. Log your first.</p>
      <Link to="/trades/new" className="inline-block mt-4 text-sm text-gold hover:underline">+ Add trade</Link>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, hint, accent }: { label: string; value: string; icon: any; hint?: string; accent?: "success" | "danger" }) {
  return (
    <div className="glass rounded-2xl p-5 hover-lift animate-slide-up">
      <div className="flex items-center justify-between">
        <div className="text-xs text-muted-foreground uppercase tracking-wider">{label}</div>
        <div className={`size-8 rounded-md grid place-items-center ${accent === "success" ? "bg-emerald-500/10 text-emerald-400" : accent === "danger" ? "bg-rose-500/10 text-rose-400" : "glass-gold text-gold"}`}>
          <Icon className="size-4" />
        </div>
      </div>
      <div className="mt-3 text-2xl font-bold tracking-tight">{value}</div>
      {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}
    </div>
  );
}

function Mini({ label, value, sym }: { label: string; value: number; sym: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={`font-semibold ${value >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
        {value >= 0 ? "+" : "-"}{sym}{Math.abs(value).toFixed(2)}
      </span>
    </div>
  );
}

function computeStats(trades: Trade[], startingBalance: number) {
  const closed = trades.filter((t) => t.pnl != null);
  const totalPnl = closed.reduce((s, t) => s + Number(t.pnl ?? 0), 0);
  const wins = closed.filter((t) => Number(t.pnl) > 0).length;
  const losses = closed.filter((t) => Number(t.pnl) < 0).length;
  const winRate = closed.length ? (wins / closed.length) * 100 : 0;
  const balance = startingBalance + totalPnl;
  const totalPnlPct = startingBalance ? (totalPnl / startingBalance) * 100 : 0;
  const rrs = closed.map((t) => t.rr_ratio).filter((x): x is number => typeof x === "number");
  const avgRR = rrs.length ? rrs.reduce((a, b) => a + b, 0) / rrs.length : 0;

  const byPair: Record<string, number> = {};
  for (const t of closed) byPair[t.pair] = (byPair[t.pair] ?? 0) + Number(t.pnl ?? 0);
  const bestPair = Object.entries(byPair).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  const chrono = [...closed].reverse();
  let bal = startingBalance;
  const equity = [{ i: 0, balance: bal }, ...chrono.map((t, i) => { bal += Number(t.pnl ?? 0); return { i: i + 1, balance: +bal.toFixed(2) }; })];

  // drawdown
  let peak = startingBalance, drawdown = 0;
  for (const p of equity) {
    if (p.balance > peak) peak = p.balance;
    const dd = peak - p.balance;
    if (dd > drawdown) drawdown = dd;
  }
  const drawdownPct = peak ? (drawdown / peak) * 100 : 0;

  const now = new Date();
  const weekAgo = new Date(now); weekAgo.setDate(now.getDate() - 7);
  const monthAgo = new Date(now); monthAgo.setDate(now.getDate() - 30);
  const weekPnl = closed.filter((t) => new Date(t.trade_date) >= weekAgo).reduce((s, t) => s + Number(t.pnl ?? 0), 0);
  const monthPnl = closed.filter((t) => new Date(t.trade_date) >= monthAgo).reduce((s, t) => s + Number(t.pnl ?? 0), 0);

  let streak = 0;
  let streakKind = "";
  for (const t of closed) {
    const sign = Number(t.pnl) >= 0 ? "winning" : "losing";
    if (!streakKind) { streakKind = sign; streak = 1; continue; }
    if (sign === streakKind) streak++; else break;
  }

  return { totalPnl, wins, losses, winRate, balance, totalPnlPct, avgRR, bestPair, equity, weekPnl, monthPnl, streak, streakKind, total: trades.length, drawdown, drawdownPct };
}

// silence unused-var lint
void fmtMoney;
