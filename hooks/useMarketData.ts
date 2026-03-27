import useSWR from "swr";
import {
  fetchGlobalMarket,
  fetchTopCoins,
  fetchMarketChart,
  fetchSectors,
  type GlobalMarket,
  type Coin,
  type MarketChartPoint,
  type SectorData,
} from "@/lib/api";

const REFRESH = 45_000;
const DEDUP  = 10_000; // collapse burst requests within 10s into one

export function useGlobalMarket() {
  return useSWR<GlobalMarket>("global-market", fetchGlobalMarket, {
    refreshInterval: REFRESH,
    dedupingInterval: DEDUP,
    revalidateOnFocus: false,
  });
}

// Always fetch 50 coins; callers can slice. One shared cache key = one request.
export function useTopCoins(_limit = 50) {
  return useSWR<Coin[]>("top-coins", () => fetchTopCoins(50), {
    refreshInterval: REFRESH,
    dedupingInterval: DEDUP,
    revalidateOnFocus: false,
  });
}

export function useMarketChart(coinId = "bitcoin", days = 7) {
  return useSWR<MarketChartPoint[]>(
    `chart-${coinId}-${days}`,
    () => fetchMarketChart(coinId, days),
    { refreshInterval: 120_000, dedupingInterval: DEDUP, revalidateOnFocus: false }
  );
}

export function useSectors() {
  return useSWR<SectorData[]>("sectors", fetchSectors, {
    refreshInterval: 120_000,
    dedupingInterval: DEDUP,
    revalidateOnFocus: false,
  });
}
