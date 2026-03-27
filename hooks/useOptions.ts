import useSWR from "swr";

export interface OptionsData {
  pcRatioOI: number | null;
  pcRatioVol: number | null;
  totalCallOI: number;
  totalPutOI: number;
  maxPain: number | null;
  nearestExpiry: string | null;
  spotPrice: number | null;
  byExpiry: Array<{ expiryStr: string; callOI: number; putOI: number; totalOI: number }>;
  updatedAt: number;
}

export function useOptions() {
  return useSWR<OptionsData>(
    "options",
    () => fetch("/api/options").then(r => { if (!r.ok) throw new Error("options " + r.status); return r.json(); }),
    { refreshInterval: 300_000, dedupingInterval: 120_000, revalidateOnFocus: false }
  );
}
