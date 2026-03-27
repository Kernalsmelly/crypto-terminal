import useSWR from "swr";
import {
  fetchDefiProtocols,
  fetchChainTVL,
  type DefiProtocol,
} from "@/lib/api";

export function useDefiProtocols() {
  return useSWR<DefiProtocol[]>("defi-protocols", fetchDefiProtocols, {
    refreshInterval: 120_000,
    revalidateOnFocus: false,
  });
}

export function useChainTVL() {
  return useSWR<{ name: string; tvl: number }[]>("chain-tvl", fetchChainTVL, {
    refreshInterval: 120_000,
    revalidateOnFocus: false,
  });
}
