import useSWR from "swr";
import { fetchEthGas, type EthGas } from "@/lib/api";

export function useEthGas() {
  return useSWR<EthGas>("eth-gas", fetchEthGas, {
    refreshInterval: 30_000,
    revalidateOnFocus: false,
  });
}
