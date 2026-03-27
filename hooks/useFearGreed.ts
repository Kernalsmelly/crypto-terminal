import useSWR from "swr";
import {
  fetchFearGreed,
  fetchFearGreedHistory,
  type FearGreedData,
} from "@/lib/api";

export function useFearGreed() {
  return useSWR<FearGreedData>("fear-greed", fetchFearGreed, {
    refreshInterval: 60_000,
    revalidateOnFocus: false,
  });
}

export function useFearGreedHistory() {
  return useSWR<{ time: number; value: number }[]>(
    "fear-greed-history",
    fetchFearGreedHistory,
    { refreshInterval: 3_600_000, revalidateOnFocus: false }
  );
}
