"use client";
import { motion } from "framer-motion";
import { useDefiProtocols } from "@/hooks/useDefiTVL";
import { fmtCompact } from "@/lib/api";
import type { DefiProtocol } from "@/lib/api";

// ─── Derive inflow/outflow from DefiLlama protocol TVL changes ────────────────

interface FlowEntry extends DefiProtocol {
  delta: number; // absolute USD change
}

function useFlows() {
  const { data, isLoading } = useDefiProtocols();

  if (!data) return { inflows: [], outflows: [], netChange: null, isLoading };

  const withFlow: FlowEntry[] = data
    .filter((p) => p.change_1d != null && p.tvl > 5_000_000)
    .map((p) => ({ ...p, delta: (p.tvl * p.change_1d) / 100 }));

  const inflows = withFlow
    .filter((p) => p.delta > 0)
    .sort((a, b) => b.delta - a.delta)
    .slice(0, 6);

  const outflows = withFlow
    .filter((p) => p.delta < 0)
    .sort((a, b) => a.delta - b.delta)
    .slice(0, 6);

  const netChange = withFlow.reduce((sum, p) => sum + p.delta, 0);

  return { inflows, outflows, netChange, isLoading };
}

// ─── Flow row ─────────────────────────────────────────────────────────────────

function FlowRow({
  entry,
  index,
  side,
}: {
  entry: FlowEntry;
  index: number;
  side: "in" | "out";
}) {
  const color = side === "in" ? "#00ff41" : "#ff3333";
  const sign  = side === "in" ? "+" : "";

  return (
    <motion.div
      initial={{ opacity: 0, x: side === "in" ? -6 : 6 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.05 + index * 0.04 }}
      className="flex items-center justify-between gap-2 py-1 border-b border-white/[0.04] last:border-0"
    >
      <div className="flex items-center gap-1.5 min-w-0">
        {entry.logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={entry.logo} alt="" className="w-3.5 h-3.5 rounded-none flex-shrink-0" />
        )}
        <span className="text-xs font-mono text-white/60 truncate">{entry.name}</span>
      </div>
      <div className="text-right flex-shrink-0">
        <p className="text-xs font-mono font-semibold tabular-nums" style={{ color }}>
          {sign}{fmtCompact(Math.abs(entry.delta))}
        </p>
        <p className="text-xs font-mono text-white/25 tabular-nums">
          {sign}{entry.change_1d.toFixed(1)}%
        </p>
      </div>
    </motion.div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function FlowsPanel() {
  const { inflows, outflows, netChange, isLoading } = useFlows();
  const isPositive = netChange !== null && netChange >= 0;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-3 flex-shrink-0">
        <div>
          <h2 className="text-xs font-mono text-white/40 uppercase tracking-widest">
            DeFi Capital Flows
          </h2>
          <p className="text-xs font-mono text-white/20 mt-0.5">
            24h TVL inflows · outflows
          </p>
        </div>
        {netChange !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-right"
          >
            <p
              className="text-sm font-mono font-bold tabular-nums"
              style={{ color: isPositive ? "#00ff41" : "#ff3333" }}
            >
              {isPositive ? "+" : "-"}{fmtCompact(Math.abs(netChange))}
            </p>
            <p className="text-xs font-mono text-white/20">net 24h</p>
          </motion.div>
        )}
      </div>

      {/* Columns */}
      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 flex-1">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-5 rounded bg-[rgba(0,255,65,0.04)] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 flex-1 overflow-hidden">
          {/* Inflows */}
          <div>
            <p className="text-xs font-mono text-white/50 uppercase tracking-widest mb-1.5">
              ↑ Inflows
            </p>
            {inflows.map((e, i) => (
              <FlowRow key={e.name} entry={e} index={i} side="in" />
            ))}
          </div>
          {/* Outflows */}
          <div>
            <p className="text-xs font-mono text-red-400/50 uppercase tracking-widest mb-1.5">
              ↓ Outflows
            </p>
            {outflows.map((e, i) => (
              <FlowRow key={e.name} entry={e} index={i} side="out" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


