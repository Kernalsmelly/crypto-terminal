"use client";
import { motion } from "framer-motion";
import { useTopCoins } from "@/hooks/useMarketData";
import { useGlobalMarket } from "@/hooks/useMarketData";
import { fmtCompact } from "@/lib/api";

const STABLES = ["tether", "usd-coin", "dai", "first-digital-usd", "ethena-usde"];
const STABLE_LABELS: Record<string, string> = {
  "tether":          "USDT",
  "usd-coin":        "USDC",
  "dai":             "DAI",
  "first-digital-usd": "FDUSD",
  "ethena-usde":     "USDe",
};

function FlowBar({ change }: { change: number }) {
  const maxAbsChange = 2e9; // scale: ±$2B
  const pct = Math.min(Math.abs(change) / maxAbsChange * 50, 50);
  const color = change >= 0 ? "#00ff41" : "#ff3333";
  return (
    <div className="relative w-full h-1 bg-[rgba(0,255,65,0.04)] rounded-none overflow-hidden">
      {change >= 0 ? (
        <motion.div
          className="absolute left-1/2 h-full rounded-none"
          style={{ background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      ) : (
        <motion.div
          className="absolute right-1/2 h-full rounded-none"
          style={{ background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      )}
      <div className="absolute left-1/2 top-0 h-full w-px bg-white/20" />
    </div>
  );
}

export function StablecoinPulse() {
  const { data: coins }  = useTopCoins();
  const { data: global } = useGlobalMarket();

  const stables = (coins ?? [])
    .filter(c => STABLES.includes(c.id))
    .map(c => {
      const change = c.market_cap_change_24h ?? null;
      const prevMcap = c.market_cap - (change ?? 0);
      const changePct = change !== null && prevMcap > 0 ? (change / prevMcap) * 100 : null;
      return {
        id:        c.id,
        label:     STABLE_LABELS[c.id] ?? c.symbol.toUpperCase(),
        mcap:      c.market_cap,
        change,
        changePct,
        hasData:   c.market_cap_change_24h !== undefined,
      };
    })
    .sort((a, b) => b.mcap - a.mcap);

  const netChange    = stables.every(t => t.hasData)
    ? stables.reduce((s, t) => s + (t.change ?? 0), 0)
    : null;
  const totalStable  = stables.reduce((s, t) => s + t.mcap,   0);
  const totalMcap    = global?.total_market_cap.usd ?? 0;
  const stableDom    = totalMcap > 0 ? (totalStable / totalMcap) * 100 : 0;

  const isInflow = netChange !== null && netChange >= 0;
  const netColor = netChange === null ? "#555" : isInflow ? "#00ff41" : "#ff3333";

  const isLoading = !coins;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-3 flex-shrink-0">
        <div>
          <h2 className="text-xs font-mono text-white/40 uppercase tracking-widest">
            Stablecoin Pulse
          </h2>
          <p className="text-xs font-mono text-white/20 mt-0.5">
            24h supply change · capital inflows/outflows
          </p>
        </div>
        {!isLoading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-right">
            <p className="text-sm font-mono font-bold tabular-nums" style={{ color: netColor }}>
              {netChange === null ? "—" : `${isInflow ? "+" : "-"}${fmtCompact(Math.abs(netChange))}`}
            </p>
            <p className="text-xs font-mono text-white/25">
              net 24h · dom {stableDom.toFixed(1)}%
            </p>
          </motion.div>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3 flex-1">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-8 rounded bg-[rgba(0,255,65,0.04)] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3 flex-1 justify-center">
          {stables.map((s, i) => {
            const color = (s.change ?? 0) >= 0 ? "#00ff41" : "#ff3333";
            return (
              <motion.div
                key={s.id}
                initial={{ opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.05 + i * 0.05 }}
                className="flex flex-col gap-1"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-semibold text-white/60 w-12">{s.label}</span>
                    <span className="text-xs font-mono text-white/25 tabular-nums">{fmtCompact(s.mcap)}</span>
                  </div>
                  {s.hasData && s.change !== null ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono tabular-nums" style={{ color: s.change >= 0 ? "#00ff41" : "#ff3333" }}>
                        {s.change >= 0 ? "+" : "-"}{fmtCompact(Math.abs(s.change))}
                      </span>
                      <span className="text-xs font-mono tabular-nums w-12 text-right" style={{ color: s.change >= 0 ? "#00ff41" : "#ff3333" }}>
                        {(s.changePct ?? 0) >= 0 ? "+" : ""}{(s.changePct ?? 0).toFixed(2)}%
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs font-mono text-white/20">awaiting data</span>
                  )}
                </div>
                {s.hasData && <FlowBar change={s.change ?? 0} />}
              </motion.div>
            );
          })}

          {/* Net summary bar */}
          <div className="mt-1 pt-2 border-t border-white/[0.06]">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-mono text-white/25 uppercase tracking-widest">Net flow</span>
              <span className="text-xs font-mono text-white/25">
                {netChange === null ? "Live data loading…"
                  : isInflow ? "↑ Capital entering crypto"
                  : "↓ Capital leaving crypto"}
              </span>
            </div>
            {netChange !== null && <FlowBar change={netChange} />}
          </div>
        </div>
      )}
    </div>
  );
}


