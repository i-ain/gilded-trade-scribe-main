import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchTrades, type Trade } from "@/lib/trade-utils";
import { useAccounts, currencySymbol } from "@/lib/accounts";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/trades/")({
  component: Trades,
});

function Trades() {
  const qc = useQueryClient();
  const { current } = useAccounts();
  const sym = currencySymbol(current?.currency);
  const { data: trades = [], isLoading } = useQuery<Trade[]>({
    queryKey: ["trades", current?.id],
    queryFn: () => fetchTrades(current?.id),
    enabled: !!current,
  });

  const remove = async (id: string) => {
    if (!confirm("Delete this trade?")) return;
    const { error } = await supabase.from("trades").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Trade deleted");
    qc.invalidateQueries({ queryKey: ["trades"] });
  };

  return (
    <div className="p-6 md:p-10 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Trade Journal</h1>
          <p className="text-sm text-muted-foreground">{trades.length} trade{trades.length !== 1 && "s"} on {current?.name ?? "—"}</p>
        </div>
        <Link to="/trades/new" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium gold-glow">
          <Plus className="size-4" /> New trade
        </Link>
      </div>

      <div className="glass rounded-2xl overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-sm text-muted-foreground">Loading…</div>
        ) : trades.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-muted-foreground mb-4">Your journal is empty for this account.</p>
            <Link to="/trades/new" className="text-gold hover:underline">+ Add trade</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground bg-white/[0.02]">
                <tr className="text-left">
                  <th className="px-5 py-3">Date</th>
                  <th>Pair</th><th>Side</th><th>Entry</th><th>Exit</th>
                  <th>Lot</th><th>R:R</th><th>Setup</th><th>Session</th>
                  <th className="text-right">P/L</th><th></th>
                </tr>
              </thead>
              <tbody>
                {trades.map((t) => (
                  <tr key={t.id} className="border-t border-border/40 hover:bg-white/[0.02]">
                    <td className="px-5 py-3 text-muted-foreground">{t.trade_date}</td>
                    <td className="font-medium">{t.pair}</td>
                    <td><span className={`text-xs px-2 py-0.5 rounded ${t.side === "BUY" ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400"}`}>{t.side}</span></td>
                    <td>{t.entry_price}</td>
                    <td>{t.exit_price ?? "—"}</td>
                    <td>{t.lot_size}</td>
                    <td>{t.rr_ratio ?? "—"}</td>
                    <td className="text-muted-foreground">{t.setup ?? "—"}</td>
                    <td className="text-muted-foreground">{t.session ?? "—"}</td>
                    <td className={`text-right font-medium ${(t.pnl ?? 0) >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                      {t.pnl == null ? "—" : `${t.pnl >= 0 ? "+" : "-"}${sym}${Math.abs(t.pnl).toFixed(2)}`}
                    </td>
                    <td className="pr-4">
                      <button onClick={() => remove(t.id)} className="p-1.5 rounded hover:bg-rose-500/10 text-rose-400">
                        <Trash2 className="size-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
