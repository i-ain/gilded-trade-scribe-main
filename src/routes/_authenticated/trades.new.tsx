import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useAccounts, currencySymbol } from "@/lib/accounts";
import { calcPnL, calcRR, PAIRS, SESSIONS, CONDITIONS, EMOTIONS } from "@/lib/trade-utils";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";

export const Route = createFileRoute("/_authenticated/trades/new")({
  component: NewTrade,
});

function NewTrade() {
  const { user } = useAuth();
  const { current } = useAccounts();
  const sym = currencySymbol(current?.currency);
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [f, setF] = useState({
    trade_date: new Date().toISOString().slice(0, 10),
    pair: "EUR/USD",
    side: "BUY" as "BUY" | "SELL",
    entry_price: "",
    exit_price: "",
    stop_loss: "",
    take_profit: "",
    lot_size: "0.10",
    risk_percent: "1",
    setup: "",
    market_condition: "Trending",
    session: "London",
    emotion_before: "Calm",
    emotion_after: "Calm",
    mistakes: "",
    lessons: "",
  });
  const set = (k: string, v: any) => setF((p) => ({ ...p, [k]: v }));

  const entry = parseFloat(f.entry_price) || 0;
  const exit = parseFloat(f.exit_price) || 0;
  const sl = f.stop_loss ? parseFloat(f.stop_loss) : null;
  const tp = f.take_profit ? parseFloat(f.take_profit) : null;
  const lot = parseFloat(f.lot_size) || 0;

  const pnl = entry && exit && lot ? calcPnL(f.side, entry, exit, lot, f.pair) : null;
  const rr = calcRR(f.side, entry, sl, tp);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!current) return toast.error("Select or create an account first");
    if (!entry) return toast.error("Entry price required");
    setSaving(true);
    const { error } = await supabase.from("trades").insert({
      user_id: user.id,
      account_id: current.id,
      trade_date: f.trade_date,
      pair: f.pair,
      side: f.side,
      entry_price: entry,
      exit_price: exit || null,
      stop_loss: sl,
      take_profit: tp,
      lot_size: lot,
      risk_percent: f.risk_percent ? parseFloat(f.risk_percent) : null,
      pnl,
      rr_ratio: rr,
      setup: f.setup || null,
      market_condition: f.market_condition,
      session: f.session,
      emotion_before: f.emotion_before,
      emotion_after: f.emotion_after,
      mistakes: f.mistakes || null,
      lessons: f.lessons || null,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Trade saved");
    navigate({ to: "/trades" });
  };

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto animate-fade-in">
      <header className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">New Trade</h1>
        <p className="text-sm text-muted-foreground">Log every detail. The market rewards data.</p>
      </header>

      <form onSubmit={submit} className="space-y-6">
        <Section title="Trade Details">
          <Field label="Date"><input type="date" value={f.trade_date} onChange={(e) => set("trade_date", e.target.value)} className={input} /></Field>
          <Field label="Pair">
            <select value={f.pair} onChange={(e) => set("pair", e.target.value)} className={input}>
              {PAIRS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </Field>
          <Field label="Side">
            <div className="grid grid-cols-2 gap-2">
              {(["BUY","SELL"] as const).map((s) => (
                <button type="button" key={s} onClick={() => set("side", s)}
                  className={`py-2.5 rounded-lg border text-sm font-medium transition ${
                    f.side === s
                      ? s === "BUY" ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300" : "bg-rose-500/20 border-rose-500/40 text-rose-300"
                      : "border-border/60 text-muted-foreground hover:bg-white/5"
                  }`}>{s}</button>
              ))}
            </div>
          </Field>
          <Field label="Lot Size"><input type="number" step="0.01" value={f.lot_size} onChange={(e) => set("lot_size", e.target.value)} className={input} /></Field>
        </Section>

        <Section title="Prices">
          <Field label="Entry Price"><input type="number" step="0.00001" value={f.entry_price} onChange={(e) => set("entry_price", e.target.value)} className={input} required /></Field>
          <Field label="Exit Price"><input type="number" step="0.00001" value={f.exit_price} onChange={(e) => set("exit_price", e.target.value)} className={input} /></Field>
          <Field label="Stop Loss"><input type="number" step="0.00001" value={f.stop_loss} onChange={(e) => set("stop_loss", e.target.value)} className={input} /></Field>
          <Field label="Take Profit"><input type="number" step="0.00001" value={f.take_profit} onChange={(e) => set("take_profit", e.target.value)} className={input} /></Field>
          <Field label="Risk %"><input type="number" step="0.1" value={f.risk_percent} onChange={(e) => set("risk_percent", e.target.value)} className={input} /></Field>
          <div className="glass-gold rounded-xl p-4 col-span-full md:col-span-2 grid grid-cols-2 gap-4">
            <div>
              <div className="text-xs text-gold/80 uppercase tracking-wider">Estimated P/L</div>
              <div className={`text-2xl font-bold mt-1 ${pnl == null ? "" : pnl >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                {pnl == null ? "—" : `${pnl >= 0 ? "+" : "-"}${sym}${Math.abs(pnl).toFixed(2)}`}
              </div>
            </div>
            <div>
              <div className="text-xs text-gold/80 uppercase tracking-wider">R:R Ratio</div>
              <div className="text-2xl font-bold mt-1">{rr ?? "—"}</div>
            </div>
          </div>
        </Section>

        <Section title="Context">
          <Field label="Setup / Strategy"><input value={f.setup} onChange={(e) => set("setup", e.target.value)} placeholder="e.g. Breakout, Pullback" className={input} /></Field>
          <Field label="Market Condition">
            <select value={f.market_condition} onChange={(e) => set("market_condition", e.target.value)} className={input}>
              {CONDITIONS.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Session">
            <select value={f.session} onChange={(e) => set("session", e.target.value)} className={input}>
              {SESSIONS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
        </Section>

        <Section title="Psychology">
          <Field label="Emotion Before">
            <select value={f.emotion_before} onChange={(e) => set("emotion_before", e.target.value)} className={input}>
              {EMOTIONS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Emotion After">
            <select value={f.emotion_after} onChange={(e) => set("emotion_after", e.target.value)} className={input}>
              {EMOTIONS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Mistakes Made" full><textarea value={f.mistakes} onChange={(e) => set("mistakes", e.target.value)} rows={3} className={input} /></Field>
          <Field label="Lessons Learned" full><textarea value={f.lessons} onChange={(e) => set("lessons", e.target.value)} rows={3} className={input} /></Field>
        </Section>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate({ to: "/trades" })} className="px-4 py-2.5 rounded-xl border border-border/60 hover:bg-white/5 text-sm">Cancel</button>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium gold-glow disabled:opacity-50">
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save trade
          </button>
        </div>
      </form>
    </div>
  );
}

const input = "w-full px-3 py-2.5 rounded-lg glass focus:outline-none focus:ring-1 focus:ring-primary/60 bg-transparent text-sm";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl p-6">
      <h3 className="font-semibold mb-4">{title}</h3>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">{children}</div>
    </div>
  );
}
function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={full ? "md:col-span-2 lg:col-span-3" : ""}>
      <label className="text-xs text-muted-foreground uppercase tracking-wider mb-1.5 block">{label}</label>
      {children}
    </div>
  );
}
