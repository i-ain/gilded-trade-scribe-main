import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchTrades, type Trade } from "@/lib/trade-utils";
import { useAccounts, currencySymbol } from "@/lib/accounts";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const Route = createFileRoute("/_authenticated/calendar")({
  component: CalendarPage,
});

function CalendarPage() {
  const { current } = useAccounts();
  const sym = currencySymbol(current?.currency);
  const { data: trades = [] } = useQuery<Trade[]>({
    queryKey: ["trades", current?.id],
    queryFn: () => fetchTrades(current?.id),
    enabled: !!current,
  });
  const [cursor, setCursor] = useState(() => { const d = new Date(); d.setDate(1); return d; });

  const byDate = useMemo(() => {
    const m: Record<string, number> = {};
    trades.forEach((t) => {
      if (t.pnl == null) return;
      m[t.trade_date] = (m[t.trade_date] ?? 0) + Number(t.pnl);
    });
    return m;
  }, [trades]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const first = new Date(year, month, 1);
  const days = new Date(year, month + 1, 0).getDate();
  const startDow = first.getDay();
  const monthName = cursor.toLocaleString("en-US", { month: "long", year: "numeric" });

  const monthTotal = Object.entries(byDate)
    .filter(([d]) => d.startsWith(`${year}-${String(month + 1).padStart(2, "0")}`))
    .reduce((s, [, v]) => s + v, 0);

  return (
    <div className="p-6 md:p-10 space-y-6 animate-fade-in">
      <header className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Performance Calendar</h1>
          <p className="text-sm text-muted-foreground">Daily P/L overview</p>
        </div>
        <div className={`text-2xl font-bold ${monthTotal >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
          {monthTotal >= 0 ? "+" : "-"}{sym}{Math.abs(monthTotal).toFixed(2)}
        </div>
      </header>

      <div className="glass rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => setCursor(new Date(year, month - 1, 1))} className="p-2 rounded hover:bg-white/5"><ChevronLeft className="size-4" /></button>
          <h3 className="font-semibold">{monthName}</h3>
          <button onClick={() => setCursor(new Date(year, month + 1, 1))} className="p-2 rounded hover:bg-white/5"><ChevronRight className="size-4" /></button>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-xs text-muted-foreground mb-2">
          {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((d) => <div key={d} className="text-center py-1">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: startDow }).map((_, i) => <div key={`b${i}`} />)}
          {Array.from({ length: days }, (_, i) => i + 1).map((d) => {
            const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
            const pnl = byDate[key];
            const has = pnl !== undefined;
            const positive = (pnl ?? 0) >= 0;
            return (
              <div key={d}
                className={`aspect-square rounded-lg p-2 flex flex-col justify-between text-xs border transition ${
                  has
                    ? positive
                      ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                      : "bg-rose-500/15 border-rose-500/30 text-rose-300"
                    : "border-border/40 text-muted-foreground"
                }`}>
                <span>{d}</span>
                {has && <span className="font-semibold text-[10px]">{positive ? "+" : ""}${pnl!.toFixed(0)}</span>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
