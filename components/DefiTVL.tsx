"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { useDefiProtocols, useChainTVL } from "@/hooks/useDefiTVL";
import { fmtCompact } from "@/lib/api";
import { pct, isPos, cn } from "@/lib/utils";

type Tab = "protocols" | "chains";

export function DefiTVL() {
  const [tab, setTab] = useState<Tab>("protocols");
  const { data: protocols, isLoading: pLoad } = useDefiProtocols();
  const { data: chains,    isLoading: cLoad }  = useChainTVL();

  const maxTvl =
    tab === "protocols"
      ? Math.max(...(protocols?.map((p) => p.tvl) ?? [1]))
      : Math.max(...(chains?.map((c) => c.tvl) ?? [1]));

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xs font-mono text-white/40 uppercase tracking-widest">DeFi TVL</h2>
        <div className="flex border border-white/[0.09]">
          {(["protocols", "chains"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                "px-2.5 py-1 text-xs font-mono capitalize transition-colors",
                tab === t
                  ? "bg-white/[0.06] text-[#00ff9d]"
                  : "text-white/35 hover:text-white/60"
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col gap-1.5 overflow-auto">
        {(tab === "protocols" ? pLoad : cLoad)
          ? Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-7 bg-[rgba(0,255,65,0.03)] animate-pulse" />
            ))
          : tab === "protocols"
          ? protocols?.map((p, i) => (
              <TVLRow key={p.name} index={i} name={p.name} symbol={p.symbol} tvl={p.tvl} change={p.change_1d} maxTvl={maxTvl} />
            ))
          : chains?.map((c, i) => (
              <TVLRow key={c.name} index={i} name={c.name} tvl={c.tvl} maxTvl={maxTvl} />
            ))}
      </div>
    </div>
  );
}

function TVLRow({ name, symbol, tvl, change, maxTvl, index }: {
  name: string; symbol?: string; tvl: number; change?: number; maxTvl: number; index: number;
}) {
  const bar = (tvl / maxTvl) * 100;
  return (
    <motion.div
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.035 }}
    >
      <div className="flex items-center gap-2 mb-0.5">
        <span className="text-xs font-mono text-white/20 w-4 flex-shrink-0">{index + 1}</span>
        <span className="text-xs font-mono text-white/80 flex-1 truncate">
          {name}
          {symbol && <span className="text-white/30 ml-1 text-xs">{symbol.toUpperCase()}</span>}
        </span>
        <span className="text-xs font-mono text-white/60 flex-shrink-0 tabular-nums">{fmtCompact(tvl)}</span>
        {change != null && (
          <span className={cn("text-xs font-mono flex-shrink-0 w-12 text-right tabular-nums",
            isPos(change) ? "text-[#00ff9d]" : "text-[#ef4444]"
          )}>
            {pct(change, 1)}
          </span>
        )}
      </div>
      <div className="ml-6 h-px bg-[rgba(0,255,65,0.08)] overflow-hidden">
        <motion.div
          className="h-full"
          style={{ background: "linear-gradient(90deg, rgba(0,255,65,0.3), rgba(0,255,65,0.7))" }}
          initial={{ width: 0 }}
          animate={{ width: `${bar}%` }}
          transition={{ delay: index * 0.035 + 0.15, duration: 0.7, ease: "easeOut" }}
        />
      </div>
    </motion.div>
  );
}


