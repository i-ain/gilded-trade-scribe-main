import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchTrades, type Trade } from "@/lib/trade-utils";
import { useAccounts } from "@/lib/accounts";
import { useMemo } from "react";
import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip, Cell, PieChart, Pie, Legend } from "recharts";

export const Route = createFileRoute("/_authenticated/analytics")({
  component: Analytics,
});

function Analytics() {
  const { current } = useAccounts();
  const { data: trades = [] } = useQuery<Trade[]>({
    queryKey: ["trades", current?.id],
    queryFn: () => fetchTrades(current?.id),
    enabled: !!current,
  });
  const a = useMemo(() => analyze(trades), [trades]);

  return (
    <div className="p-6 md:p-10 space-y-6 animate-fade-in">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground">Insights from {trades.length} trades</p>
      </header>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="Win / Loss Distribution">
          <div className="h-64">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={a.wlData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={3}>
                  {a.wlData.map((d, i) => <Cell key={i} fill={d.color} />)}
                </Pie>
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Monthly P/L">
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={a.monthly}>
                <XAxis dataKey="month" stroke="#666" fontSize={11} />
                <YAxis stroke="#666" fontSize={11} />
                <Tooltip contentStyle={{ background: "oklch(0.17 0.008 70)", border: "1px solid oklch(1 0 0 / 0.1)", borderRadius: 8 }} />
                <Bar dataKey="pnl">
                  {a.monthly.map((d, i) => <Cell key={i} fill={d.pnl >= 0 ? "oklch(0.7 0.17 145)" : "oklch(0.62 0.22 25)"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="Performance by Pair">
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={a.byPair} layout="vertical">
                <XAxis type="number" stroke="#666" fontSize={11} />
                <YAxis type="category" dataKey="pair" stroke="#aaa" fontSize={11} width={70} />
                <Tooltip contentStyle={{ background: "oklch(0.17 0.008 70)", border: "1px solid oklch(1 0 0 / 0.1)", borderRadius: 8 }} />
                <Bar dataKey="pnl" radius={[0, 6, 6, 0]}>
                  {a.byPair.map((d, i) => <Cell key={i} fill={d.pnl >= 0 ? "oklch(0.82 0.14 86)" : "oklch(0.62 0.22 25)"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Strategy Performance">
          {a.byStrategy.length === 0 ? (
            <p className="text-sm text-muted-foreground py-10 text-center">Tag your trades with a setup to see this.</p>
          ) : (
            <div className="space-y-2">
              {a.byStrategy.map((s) => (
                <div key={s.name} className="flex items-center justify-between p-3 rounded-lg bg-white/[0.02]">
                  <div>
                    <div className="font-medium text-sm">{s.name}</div>
                    <div className="text-xs text-muted-foreground">{s.count} trade{s.count !== 1 && "s"} · {s.winRate.toFixed(0)}% win</div>
                  </div>
                  <div className={`font-semibold ${s.pnl >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {s.pnl >= 0 ? "+" : ""}${s.pnl.toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Stat label="Avg R:R" value={a.avgRR.toFixed(2)} />
        <Stat label="Most Profitable Pair" value={a.bestPair ?? "—"} />
        <Stat label="Most Emotional Day" value={a.emotionalDay ?? "—"} />
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl p-6">
      <h3 className="font-semibold mb-4">{title}</h3>
      {children}
    </div>
  );
}
function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass-gold rounded-2xl p-5">
      <div className="text-xs text-gold/80 uppercase tracking-wider">{label}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
    </div>
  );
}

function analyze(trades: Trade[]) {
  const closed = trades.filter((t) => t.pnl != null);
  const wins = closed.filter((t) => Number(t.pnl) > 0).length;
  const losses = closed.filter((t) => Number(t.pnl) < 0).length;
  const wlData = [
    { name: "Wins", value: wins, color: "oklch(0.7 0.17 145)" },
    { name: "Losses", value: losses, color: "oklch(0.62 0.22 25)" },
  ];

  const monthlyMap: Record<string, number> = {};
  closed.forEach((t) => {
    const m = t.trade_date.slice(0, 7);
    monthlyMap[m] = (monthlyMap[m] ?? 0) + Number(t.pnl ?? 0);
  });
  const monthly = Object.entries(monthlyMap).sort().map(([month, pnl]) => ({ month, pnl: +pnl.toFixed(2) }));

  const pairMap: Record<string, number> = {};
  closed.forEach((t) => { pairMap[t.pair] = (pairMap[t.pair] ?? 0) + Number(t.pnl ?? 0); });
  const byPair = Object.entries(pairMap).map(([pair, pnl]) => ({ pair, pnl: +pnl.toFixed(2) })).sort((a, b) => b.pnl - a.pnl);
  const bestPair = byPair[0]?.pair ?? null;

  const stratMap: Record<string, { pnl: number; count: number; wins: number }> = {};
  closed.filter((t) => t.setup).forEach((t) => {
    const k = t.setup!;
    stratMap[k] ??= { pnl: 0, count: 0, wins: 0 };
    stratMap[k].pnl += Number(t.pnl ?? 0);
    stratMap[k].count++;
    if (Number(t.pnl) > 0) stratMap[k].wins++;
  });
  const byStrategy = Object.entries(stratMap).map(([name, v]) => ({ name, pnl: +v.pnl.toFixed(2), count: v.count, winRate: (v.wins / v.count) * 100 }));

  const rrs = closed.map((t) => t.rr_ratio).filter((r): r is number => typeof r === "number");
  const avgRR = rrs.length ? rrs.reduce((a, b) => a + b, 0) / rrs.length : 0;

  // Emotional day: day of week with biggest absolute swing
  const dowMap: Record<string, number> = {};
  closed.forEach((t) => {
    const d = new Date(t.trade_date).toLocaleDateString("en-US", { weekday: "long" });
    dowMap[d] = (dowMap[d] ?? 0) + Math.abs(Number(t.pnl ?? 0));
  });
  const emotionalDay = Object.entries(dowMap).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  return { wlData, monthly, byPair, bestPair, byStrategy, avgRR, emotionalDay };
}
