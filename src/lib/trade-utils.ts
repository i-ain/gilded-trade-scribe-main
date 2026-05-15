import { supabase } from "@/integrations/supabase/client";

export type Trade = {
  id: string;
  user_id: string;
  account_id: string | null;
  trade_date: string;
  pair: string;
  side: "BUY" | "SELL";
  entry_price: number;
  exit_price: number | null;
  stop_loss: number | null;
  take_profit: number | null;
  lot_size: number;
  risk_percent: number | null;
  pnl: number | null;
  rr_ratio: number | null;
  setup: string | null;
  market_condition: string | null;
  session: string | null;
  emotion_before: string | null;
  emotion_after: string | null;
  mistakes: string | null;
  lessons: string | null;
  screenshot_url: string | null;
  created_at: string;
};

export const PAIRS = [
  "EUR/USD","GBP/USD","USD/JPY","USD/CHF","AUD/USD","USD/CAD","NZD/USD",
  "EUR/GBP","EUR/JPY","GBP/JPY","XAU/USD","BTC/USD","ETH/USD",
];

export const SESSIONS = ["Asian", "London", "New York", "Overlap"];
export const CONDITIONS = ["Trending", "Ranging", "Volatile", "News"];
export const EMOTIONS = ["Calm", "Confident", "Anxious", "Greedy", "Fearful", "Focused", "Tired"];

function pipSize(pair: string) {
  return pair.includes("JPY") ? 0.01 : 0.0001;
}
function pipValue(pair: string) {
  if (pair === "XAU/USD") return 10;
  if (pair.includes("JPY")) return 9.1;
  return 10;
}

export function calcPnL(side: "BUY" | "SELL", entry: number, exit: number, lot: number, pair: string) {
  const pips = (side === "BUY" ? exit - entry : entry - exit) / pipSize(pair);
  return +(pips * pipValue(pair) * lot).toFixed(2);
}

export function calcRR(side: "BUY" | "SELL", entry: number, sl: number | null, tp: number | null) {
  if (!sl || !tp) return null;
  const risk = Math.abs(entry - sl);
  const reward = Math.abs(tp - entry);
  if (!risk) return null;
  return +(reward / risk).toFixed(2);
}

export async function fetchTrades(accountId?: string | null) {
  if (!accountId) return [] as Trade[];
  const { data, error } = await supabase
    .from("trades")
    .select("*")
    .eq("account_id", accountId)
    .order("trade_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Trade[];
}
