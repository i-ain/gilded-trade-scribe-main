import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export type Account = {
  id: string;
  user_id: string;
  name: string;
  broker: string | null;
  account_type: "Demo" | "Live" | "Funded";
  currency: string;
  starting_balance: number;
  is_default: boolean;
  created_at: string;
};

export const ACCOUNT_TYPES = ["Demo", "Live", "Funded"] as const;
export const CURRENCIES = ["USD", "EUR", "GBP", "JPY", "AUD", "CAD", "INR", "CHF"] as const;

const KEY = "snowfx.activeAccountId";

type Ctx = {
  accounts: Account[];
  current: Account | null;
  loading: boolean;
  setActive: (id: string) => void;
  refresh: () => void;
};

const AccountCtx = createContext<Ctx>({
  accounts: [], current: null, loading: true, setActive: () => {}, refresh: () => {},
});

export function AccountProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: accounts = [], isLoading, refetch } = useQuery({
    queryKey: ["accounts", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("accounts").select("*")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Account[];
    },
  });

  const [activeId, setActiveId] = useState<string | null>(
    typeof window !== "undefined" ? localStorage.getItem(KEY) : null
  );

  useEffect(() => {
    if (accounts.length === 0) return;
    if (!activeId || !accounts.find((a) => a.id === activeId)) {
      const def = accounts.find((a) => a.is_default) ?? accounts[0];
      setActiveId(def.id);
      localStorage.setItem(KEY, def.id);
    }
  }, [accounts, activeId]);

  const current = accounts.find((a) => a.id === activeId) ?? null;

  const setActive = (id: string) => {
    setActiveId(id);
    localStorage.setItem(KEY, id);
    // invalidate queries that depend on account
    qc.invalidateQueries({ queryKey: ["trades"] });
    qc.invalidateQueries({ queryKey: ["psychology"] });
  };

  return (
    <AccountCtx.Provider value={{ accounts, current, loading: isLoading, setActive, refresh: () => refetch() }}>
      {children}
    </AccountCtx.Provider>
  );
}

export const useAccounts = () => useContext(AccountCtx);

const SYMBOLS: Record<string, string> = {
  USD: "$", EUR: "€", GBP: "£", JPY: "¥", AUD: "A$", CAD: "C$", INR: "₹", CHF: "Fr",
};
export const currencySymbol = (c?: string | null) => SYMBOLS[c ?? "USD"] ?? "$";

export function fmtMoney(n: number, currency?: string | null) {
  const sym = currencySymbol(currency);
  const sign = n < 0 ? "-" : "";
  return `${sign}${sym}${Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}
