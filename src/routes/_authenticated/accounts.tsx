import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useAccounts, ACCOUNT_TYPES, CURRENCIES, currencySymbol, type Account } from "@/lib/accounts";
import { toast } from "sonner";
import { Plus, Wallet, Star, Trash2, Save, X, Loader2, Building2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/accounts")({
  component: AccountsPage,
});

function AccountsPage() {
  const { user } = useAuth();
  const { accounts, current, setActive, refresh } = useAccounts();
  const [openCreate, setOpenCreate] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);

  const remove = async (id: string) => {
    if (accounts.length <= 1) return toast.error("You need at least one account");
    if (!confirm("Delete this account and all its trades & psychology data?")) return;
    const { error } = await supabase.from("accounts").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Account deleted");
    refresh();
  };

  const setDefault = async (id: string) => {
    if (!user) return;
    await supabase.from("accounts").update({ is_default: false }).eq("user_id", user.id);
    await supabase.from("accounts").update({ is_default: true }).eq("id", id);
    toast.success("Default account updated");
    refresh();
  };

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-6 animate-fade-in">
      <header className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Trading Accounts</h1>
          <p className="text-sm text-muted-foreground">Manage all your Snow Forex Trading portfolios.</p>
        </div>
        <button onClick={() => setOpenCreate(true)} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium gold-glow">
          <Plus className="size-4" /> New account
        </button>
      </header>

      <div className="grid md:grid-cols-2 gap-4">
        {accounts.map((a) => (
          <AccountCard key={a.id}
            a={a}
            active={current?.id === a.id}
            onUse={() => setActive(a.id)}
            onEdit={() => setEditing(a)}
            onRemove={() => remove(a.id)}
            onDefault={() => setDefault(a.id)}
          />
        ))}
        {accounts.length === 0 && (
          <div className="md:col-span-2 glass rounded-2xl p-10 text-center text-sm text-muted-foreground">
            No accounts yet. Create your first one to start journaling.
          </div>
        )}
      </div>

      {openCreate && <AccountModal onClose={() => setOpenCreate(false)} onSaved={() => { setOpenCreate(false); refresh(); }} />}
      {editing && <AccountModal account={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); refresh(); }} />}
    </div>
  );
}

function AccountCard({ a, active, onUse, onEdit, onRemove, onDefault }: {
  a: Account; active: boolean; onUse: () => void; onEdit: () => void; onRemove: () => void; onDefault: () => void;
}) {
  const sym = currencySymbol(a.currency);
  const typeColor =
    a.account_type === "Live" ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
    : a.account_type === "Funded" ? "bg-violet-500/15 text-violet-300 border-violet-500/30"
    : "bg-sky-500/15 text-sky-300 border-sky-500/30";
  return (
    <div className={`glass rounded-2xl p-6 hover-lift relative ${active ? "ring-1 ring-primary/40 gold-glow" : ""}`}>
      {a.is_default && (
        <div className="absolute top-4 right-4 inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-gold">
          <Star className="size-3 fill-current" /> Default
        </div>
      )}
      <div className="flex items-center gap-3">
        <div className="size-11 rounded-xl glass-gold grid place-items-center text-gold"><Wallet className="size-5" /></div>
        <div className="min-w-0">
          <div className="font-semibold tracking-tight truncate">{a.name}</div>
          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Building2 className="size-3" /> {a.broker || "—"}
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2 flex-wrap">
        <span className={`text-[10px] px-2 py-0.5 rounded border uppercase tracking-wider ${typeColor}`}>{a.account_type}</span>
        <span className="text-[10px] px-2 py-0.5 rounded border border-border/60 text-muted-foreground uppercase">{a.currency}</span>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Starting</div>
          <div className="font-semibold mt-0.5">{sym}{Number(a.starting_balance).toLocaleString()}</div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Status</div>
          <div className="font-semibold mt-0.5">{active ? <span className="text-gold">Active</span> : "Idle"}</div>
        </div>
      </div>
      <div className="mt-5 flex items-center gap-2 flex-wrap">
        {!active && <button onClick={onUse} className="px-3 py-1.5 rounded-lg glass-gold text-gold text-xs hover:opacity-90">Switch to</button>}
        <button onClick={onEdit} className="px-3 py-1.5 rounded-lg border border-border/60 text-xs hover:bg-white/5">Edit</button>
        {!a.is_default && <button onClick={onDefault} className="px-3 py-1.5 rounded-lg border border-border/60 text-xs hover:bg-white/5">Set default</button>}
        <button onClick={onRemove} className="ml-auto p-1.5 rounded hover:bg-rose-500/10 text-rose-400"><Trash2 className="size-3.5" /></button>
      </div>
    </div>
  );
}

function AccountModal({ account, onClose, onSaved }: { account?: Account; onClose: () => void; onSaved: () => void }) {
  const { user } = useAuth();
  const [f, setF] = useState({
    name: account?.name ?? "",
    broker: account?.broker ?? "",
    account_type: account?.account_type ?? "Demo",
    currency: account?.currency ?? "USD",
    starting_balance: String(account?.starting_balance ?? 10000),
  });
  const [saving, setSaving] = useState(false);
  const set = (k: string, v: any) => setF((p) => ({ ...p, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!f.name.trim()) return toast.error("Account name required");
    setSaving(true);
    const payload = {
      name: f.name.trim(),
      broker: f.broker.trim() || null,
      account_type: f.account_type,
      currency: f.currency,
      starting_balance: parseFloat(f.starting_balance) || 0,
    };
    const { error } = account
      ? await supabase.from("accounts").update(payload).eq("id", account.id)
      : await supabase.from("accounts").insert({ ...payload, user_id: user.id, is_default: false });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(account ? "Account updated" : "Account created");
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div className="w-full max-w-lg glass rounded-2xl p-6 animate-scale-in" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-xl font-bold tracking-tight">{account ? "Edit account" : "New trading account"}</h3>
            <p className="text-xs text-muted-foreground mt-0.5">All trades & psychology data are kept separate per account.</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-white/5"><X className="size-4" /></button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Account Name"><input value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. FTMO Challenge $50k" className={input} /></Field>
          <Field label="Broker"><input value={f.broker} onChange={(e) => set("broker", e.target.value)} placeholder="e.g. IC Markets, FTMO" className={input} /></Field>
          <div className="grid grid-cols-3 gap-3">
            {ACCOUNT_TYPES.map((t) => (
              <button key={t} type="button" onClick={() => set("account_type", t)}
                className={`py-2.5 rounded-lg border text-sm font-medium transition ${
                  f.account_type === t ? "bg-primary/15 border-primary/40 text-gold" : "border-border/60 text-muted-foreground hover:bg-white/5"
                }`}>{t}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Starting Balance"><input type="number" step="0.01" value={f.starting_balance} onChange={(e) => set("starting_balance", e.target.value)} className={input} /></Field>
            <Field label="Currency">
              <select value={f.currency} onChange={(e) => set("currency", e.target.value)} className={input}>
                {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl border border-border/60 hover:bg-white/5 text-sm">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-medium gold-glow disabled:opacity-50">
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} {account ? "Save" : "Create account"}
            </button>
          </div>
        </form>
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
