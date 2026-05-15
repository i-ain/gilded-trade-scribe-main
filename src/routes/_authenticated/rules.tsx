import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Plus, Trash2, Loader2 } from "lucide-react";

type Rule = { id: string; rule: string; position: number };

export const Route = createFileRoute("/_authenticated/rules")({
  component: Rules,
});

function Rules() {
  const { user } = useAuth();
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("trading_rules").select("*").order("position");
    setRules(data ?? []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const add = async () => {
    if (!user || !text.trim()) return;
    const { error } = await supabase.from("trading_rules").insert({ user_id: user.id, rule: text.trim(), position: rules.length + 1 });
    if (error) return toast.error(error.message);
    setText(""); load();
  };
  const remove = async (id: string) => {
    await supabase.from("trading_rules").delete().eq("id", id);
    load();
  };

  return (
    <div className="p-6 md:p-10 max-w-3xl mx-auto space-y-6 animate-fade-in">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Trading Rules</h1>
        <p className="text-sm text-muted-foreground">Your edge, codified. Read these before every session.</p>
      </header>

      <div className="glass rounded-2xl p-6">
        {loading ? (
          <div className="text-center py-8"><Loader2 className="size-5 animate-spin text-gold mx-auto" /></div>
        ) : (
          <ol className="space-y-3">
            {rules.map((r, i) => (
              <li key={r.id} className="flex items-center gap-4 p-4 rounded-xl bg-white/[0.02] border border-border/40 group">
                <div className="size-9 rounded-lg glass-gold grid place-items-center text-gold font-bold">{i + 1}</div>
                <div className="flex-1 text-sm">{r.rule}</div>
                <button onClick={() => remove(r.id)} className="opacity-0 group-hover:opacity-100 p-1.5 rounded hover:bg-rose-500/10 text-rose-400 transition">
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ol>
        )}

        <div className="mt-6 flex gap-2">
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a new rule…"
            onKeyDown={(e) => e.key === "Enter" && add()}
            className="flex-1 px-3 py-2.5 rounded-lg glass bg-transparent focus:outline-none focus:ring-1 focus:ring-primary/60 text-sm" />
          <button onClick={add} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium">
            <Plus className="size-4" /> Add
          </button>
        </div>
      </div>
    </div>
  );
}
