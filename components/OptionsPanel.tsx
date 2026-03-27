"use client";
import { motion } from "framer-motion";
import { useOptions } from "@/hooks/useOptions";

function pcSentiment(ratio: number): { label: string; color: string } {
  if (ratio < 0.5) return { label: "Very Bullish", color: "#00ff41" };
  if (ratio < 0.7) return { label: "Bullish",      color: "#a3e635" };
  if (ratio < 0.9) return { label: "Neutral",      color: "#888888" };
  if (ratio < 1.2) return { label: "Bearish",      color: "#ff6666" };
  return              { label: "Very Bearish",  color: "#ff3333" };
}

export function OptionsPanel() {
  const { data, isLoading } = useOptions();

  const ratio = data?.pcRatioOI ?? null;
  const { label: sentiment, color: sentColor } = ratio !== null
    ? pcSentiment(ratio)
    : { label: "—", color: "#555" };

  const totalOI = (data?.totalCallOI ?? 0) + (data?.totalPutOI ?? 0);
  const callPct = totalOI > 0 ? ((data?.totalCallOI ?? 0) / totalOI) * 100 : 50;

  const maxPain = data?.maxPain ?? null;
  const spot    = data?.spotPrice ?? null;
  const pctDiff = maxPain && spot ? ((maxPain - spot) / spot) * 100 : null;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3 flex-shrink-0">
        <div>
          <h2 className="text-xs font-mono text-white/40 uppercase tracking-widest">BTC Options</h2>
          <p className="text-xs font-mono text-white/20 mt-0.5">Open interest · Deribit</p>
        </div>
        {ratio !== null && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-right">
            <p className="text-sm font-mono font-bold" style={{ color: sentColor }}>{sentiment}</p>
            <p className="text-xs font-mono text-white/25">P/C {ratio.toFixed(2)}</p>
          </motion.div>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3 flex-1">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-6 rounded bg-[rgba(0,255,65,0.04)] animate-pulse" />)}
        </div>
      ) : (
        <div className="flex flex-col gap-3 flex-1">
          {/* Call/Put bar */}
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs font-mono">
              <span className="text-white/60">Calls {callPct.toFixed(0)}%</span>
              <span className="text-white/20">OI split</span>
              <span className="text-red-400/60">Puts {(100 - callPct).toFixed(0)}%</span>
            </div>
            <div className="flex rounded-none overflow-hidden h-1.5">
              <motion.div
                style={{ background: "#00ff41" }}
                initial={{ width: 0 }}
                animate={{ width: `${callPct}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="h-full"
              />
              <motion.div
                style={{ background: "#ff3333" }}
                initial={{ width: 0 }}
                animate={{ width: `${100 - callPct}%` }}
                transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }}
                className="h-full"
              />
            </div>
          </div>

          {/* Max pain */}
          {maxPain !== null && (
            <div className="rounded-sm border border-white/[0.06] bg-[rgba(0,255,65,0.02)] px-3 py-2 flex items-center justify-between">
              <div>
                <p className="text-xs font-mono text-white/25 uppercase tracking-wider">
                  Max Pain · {data?.nearestExpiry}
                </p>
                <p className="text-sm font-mono font-bold text-white/80 tabular-nums mt-0.5">
                  ${maxPain.toLocaleString("en-US")}
                </p>
              </div>
              {pctDiff !== null && (
                <div className="text-right">
                  <p
                    className="text-xs font-mono font-semibold tabular-nums"
                    style={{ color: pctDiff >= 0 ? "#00ff41" : "#ff3333" }}
                  >
                    {pctDiff >= 0 ? "+" : ""}{pctDiff.toFixed(1)}%
                  </p>
                  <p className="text-xs font-mono text-white/20">
                    {pctDiff >= 0 ? "above spot" : "below spot"}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* By expiry */}
          <div>
            <p className="text-xs font-mono text-white/20 uppercase tracking-widest mb-1.5">
              By expiry
            </p>
            <div className="space-y-1.5">
              {data?.byExpiry.map((exp, i) => {
                const tot = exp.callOI + exp.putOI;
                const cPct = tot > 0 ? (exp.callOI / tot) * 100 : 50;
                return (
                  <motion.div
                    key={exp.expiryStr}
                    initial={{ opacity: 0, x: 4 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + i * 0.04 }}
                    className="flex items-center gap-2"
                  >
                    <span className="text-xs font-mono text-white/35 w-16 flex-shrink-0">
                      {exp.expiryStr}
                    </span>
                    <div className="flex flex-1 rounded-none overflow-hidden h-1">
                      <div style={{ background: "#00ff4140", width: `${cPct}%` }} className="h-full" />
                      <div style={{ background: "#ff333340", width: `${100 - cPct}%` }} className="h-full" />
                    </div>
                    <span className="text-xs font-mono text-white/25 tabular-nums w-14 text-right">
                      {(exp.totalOI / 1000).toFixed(1)}K OI
                    </span>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


