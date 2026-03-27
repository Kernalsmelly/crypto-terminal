import useSWR from "swr";

export interface FlowAsset {
  symbol: string;
  buySellRatio: number;    // 24h aggregate taker buy/sell
  latestRatio: number | null; // most recent 1h
  totalBuyVol: number;
  totalSellVol: number;
  oiNow: number | null;
  oiChange: number | null;
  oiChangePct: number | null;
  takerSpark: number[];    // hourly taker ratios for sparkline
}

export interface FlowData {
  assets: FlowAsset[];
  updatedAt: number;
}

export function useLiquidations() {
  return useSWR<FlowData>(
    "liquidations",
    () => fetch("/api/liquidations").then(r => { if (!r.ok) throw new Error("flow " + r.status); return r.json(); }),
    { refreshInterval: 60_000, dedupingInterval: 30_000, revalidateOnFocus: false }
  );
}
