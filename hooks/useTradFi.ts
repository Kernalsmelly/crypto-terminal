import useSWR from "swr";

export interface TradFiQuote {
  symbol: string;
  label: string;
  category: "index" | "stock" | "commodity" | "forex";
  price: number;
  change: number;
  changePct: number;
  volume: number;
  dayHigh: number;
  dayLow: number;
  week52High: number;
  week52Low: number;
  sparkline: number[];
}

async function fetchTradFi(): Promise<TradFiQuote[]> {
  const res = await fetch("/api/tradfi");
  if (!res.ok) throw new Error("tradfi " + res.status);
  return res.json();
}

export function useTradFi() {
  return useSWR<TradFiQuote[]>("tradfi", fetchTradFi, {
    refreshInterval: 60_000,
    dedupingInterval: 10_000,
    revalidateOnFocus: false,
  });
}
