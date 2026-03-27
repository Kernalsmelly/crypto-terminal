import useSWR from "swr";

export interface DerivativesData {
  symbol: string;
  fundingRate: number | null;
  fundingRateAnnualized: number | null;
  nextFundingTime: number | null;
  markPrice: number | null;
  longPct: number | null;
  shortPct: number | null;
  lsRatio: number | null;
  openInterest: number | null;
}

async function fetchDerivatives(): Promise<DerivativesData[]> {
  const res = await fetch("/api/derivatives");
  if (!res.ok) throw new Error("derivatives " + res.status);
  return res.json();
}

export function useDerivatives() {
  return useSWR<DerivativesData[]>("derivatives", fetchDerivatives, {
    refreshInterval: 30_000,
    dedupingInterval: 10_000,
    revalidateOnFocus: false,
  });
}
