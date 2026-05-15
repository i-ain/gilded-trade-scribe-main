import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useAccounts } from "@/lib/accounts";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { fetchTrades, type Trade } from "@/lib/trade-utils";
import { Download, LogOut, Save, Wallet } from "lucide-react";

export const Route = createFileRoute("/_authenticated/settings")({
  component: Settings,
});

function Settings() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { current } = useAccounts();
  const { data: trades = [] } = useQuery<Trade[]>({
    queryKey: ["trades", current?.id],
    queryFn: () => fetchTrades(current?.id),
    enabled: !!current,
  });
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("id", user.id).single().then(({ data }) => {
      if (data) setName(data.display_name ?? "");
    });
  }, [user]);

  const save = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").update({ display_name: name }).eq("id", user.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Profile updated");
  };

  const exportCsv = () => {
    if (trades.length === 0) return toast.error("No trades to export");
    const headers = ["date","pair","side","entry","exit","sl","tp","lot","risk%","pnl","rr","setup","session","emotion_before","emotion_after","mistakes","lessons"];
    const rows = trades.map((t) => [
      t.trade_date, t.pair, t.side, t.entry_price, t.exit_price ?? "", t.stop_loss ?? "",
      t.take_profit ?? "", t.lot_size, t.risk_percent ?? "", t.pnl ?? "", t.rr_ratio ?? "",
      t.setup ?? "", t.session ?? "", t.emotion_before ?? "", t.emotion_after ?? "",
      (t.mistakes ?? "").replace(/[\r\n,]/g, " "), (t.lessons ?? "").replace(/[\r\n,]/g, " "),
    ].join(","));
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url;
    a.download = `snow-forex-${current?.name ?? "journal"}-${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 md:p-10 max-w-3xl mx-auto space-y-6 animate-fade-in">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">Snow Forex Trading · Manage your profile.</p>
      </header>

      <div className="glass rounded-2xl p-6 space-y-4">
        <h3 className="font-semibold">Profile</h3>
        <Field label="Display Name"><input value={name} onChange={(e) => setName(e.target.value)} className={input} /></Field>
        <Field label="Email"><input value={user?.email ?? ""} disabled className={`${input} opacity-60`} /></Field>
        <button onClick={save} disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium gold-glow disabled:opacity-50">
          <Save className="size-4" /> Save changes
        </button>
      </div>

      <div className="glass rounded-2xl p-6 space-y-3">
        <h3 className="font-semibold">Trading Accounts</h3>
        <p className="text-sm text-muted-foreground">Manage all your trading accounts (broker, type, balance, currency).</p>
        <Link to="/accounts" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl glass-gold text-gold hover:opacity-90 w-fit">
          <Wallet className="size-4" /> Manage accounts
        </Link>
      </div>

      <div className="glass rounded-2xl p-6 space-y-4">
        <h3 className="font-semibold">Data</h3>
        <p className="text-sm text-muted-foreground">Export trades from <span className="text-gold">{current?.name ?? "current account"}</span> as CSV.</p>
        <button onClick={exportCsv} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl glass-gold text-gold hover:opacity-90">
          <Download className="size-4" /> Export {trades.length} trades
        </button>
      </div>

      <div className="glass rounded-2xl p-6 space-y-4">
        <h3 className="font-semibold">Account</h3>
        <button onClick={async () => { await signOut(); navigate({ to: "/" }); }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-500/30 text-rose-400 hover:bg-rose-500/10">
          <LogOut className="size-4" /> Sign out
        </button>
      </div>
    </div>
  );
}

const input = "w-full px-3 py-2.5 rounded-lg glass bg-transparent focus:outline-none focus:ring-1 focus:ring-primary/60 text-sm";
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-wider text-muted-foreground block mb-1.5">{label}</label>
      {children}
    </div>
  );
}
