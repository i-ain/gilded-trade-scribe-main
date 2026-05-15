import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useAccounts } from "@/lib/accounts";
import { toast } from "sonner";
import { Save, Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/psychology")({
  component: Psychology,
});

const FIELDS = [
  { k: "fear", label: "Fear Level", desc: "Lower is better" },
  { k: "confidence", label: "Confidence", desc: "Trust in your edge" },
  { k: "discipline", label: "Discipline", desc: "Followed your plan" },
  { k: "stability", label: "Emotional Stability", desc: "Calm under pressure" },
  { k: "overtrading", label: "Overtrading", desc: "Lower is better" },
] as const;

function Psychology() {
  const { user } = useAuth();
  const { current } = useAccounts();
  const today = new Date().toISOString().slice(0, 10);
  const [vals, setVals] = useState<Record<string, number>>({ fear: 5, confidence: 5, discipline: 5, stability: 5, overtrading: 5 });
  const [notes, setNotes] = useState("");
  const [history, setHistory] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!user || !current) return;
    const { data } = await supabase.from("psychology_logs").select("*").eq("account_id", current.id).order("log_date", { ascending: false });
    setHistory(data ?? []);
    const todays = data?.find((d: any) => d.log_date === today);
    if (todays) {
      setVals({ fear: todays.fear, confidence: todays.confidence, discipline: todays.discipline, stability: todays.stability, overtrading: todays.overtrading });
      setNotes(todays.notes ?? "");
    } else {
      setVals({ fear: 5, confidence: 5, discipline: 5, stability: 5, overtrading: 5 });
      setNotes("");
    }
  };
  useEffect(() => { load(); }, [user, current?.id]);

  const save = async () => {
    if (!user || !current) return;
    setSaving(true);
    const { error } = await supabase.from("psychology_logs").upsert(
      { user_id: user.id, account_id: current.id, log_date: today, ...vals, notes },
      { onConflict: "account_id,log_date" }
    );
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Logged for today");
    load();
  };

  return (
    <div className="p-6 md:p-10 space-y-6 animate-fade-in max-w-5xl mx-auto">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Psychology Tracker</h1>
        <p className="text-sm text-muted-foreground">Daily check-in. Master your mind, master the markets.</p>
      </header>

      <div className="glass rounded-2xl p-6 space-y-5">
        {FIELDS.map((f) => (
          <div key={f.k}>
            <div className="flex items-center justify-between mb-2">
              <div>
                <div className="font-medium text-sm">{f.label}</div>
                <div className="text-xs text-muted-foreground">{f.desc}</div>
              </div>
              <div className="text-2xl font-bold gold-gradient">{vals[f.k]}</div>
            </div>
            <input
              type="range" min={1} max={10} value={vals[f.k]}
              onChange={(e) => setVals((p) => ({ ...p, [f.k]: parseInt(e.target.value) }))}
              className="w-full accent-[oklch(0.82_0.14_86)]"
            />
          </div>
        ))}
        <div>
          <label className="text-xs uppercase tracking-wider text-muted-foreground block mb-2">Emotional Notes</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4}
            placeholder="What was on your mind today?"
            className="w-full px-3 py-2.5 rounded-lg glass focus:outline-none focus:ring-1 focus:ring-primary/60 bg-transparent text-sm" />
        </div>
        <button onClick={save} disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium gold-glow disabled:opacity-50">
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save today's check-in
        </button>
      </div>

      {history.length > 0 && (
        <div className="glass rounded-2xl p-6">
          <h3 className="font-semibold mb-4">Recent Check-ins</h3>
          <div className="space-y-2">
            {history.slice(0, 7).map((h) => (
              <div key={h.id} className="grid grid-cols-7 gap-3 text-xs items-center p-3 rounded-lg bg-white/[0.02]">
                <div className="text-muted-foreground">{h.log_date}</div>
                <Pill label="Fear" v={h.fear} invert />
                <Pill label="Conf" v={h.confidence} />
                <Pill label="Disc" v={h.discipline} />
                <Pill label="Stab" v={h.stability} />
                <Pill label="Over" v={h.overtrading} invert />
                <div className="text-muted-foreground truncate">{h.notes ?? ""}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Pill({ label, v, invert }: { label: string; v: number; invert?: boolean }) {
  const good = invert ? v <= 4 : v >= 7;
  const bad = invert ? v >= 7 : v <= 4;
  const cls = good ? "text-emerald-400" : bad ? "text-rose-400" : "text-gold";
  return (
    <div>
      <div className="text-[10px] text-muted-foreground uppercase">{label}</div>
      <div className={`font-semibold ${cls}`}>{v}/10</div>
    </div>
  );
}
