"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RefreshCw, BarChart2, Globe, Cpu, DollarSign } from "lucide-react";
import { useTradFi, type TradFiQuote } from "@/hooks/useTradFi";
import { cn } from "@/lib/utils";

type Category = "all" | "index" | "stock" | "commodity" | "forex";

const CATEGORY_CONFIG: Record<Category, { label: string; icon: React.ReactNode }> = {
  all:       { label: "All",         icon: <Globe size={11} /> },
  index:     { label: "Indices",     icon: <BarChart2 size={11} /> },
  stock:     { label: "Stocks",      icon: <Cpu size={11} /> },
  commodity: { label: "Commodities", icon: <DollarSign size={11} /> },
  forex:     { label: "Forex",       icon: <Globe size={11} /> },
};

function fmtPrice(price: number, category: string): string {
  if (category === "forex") return price.toFixed(4);
  if (price >= 10000) return price.toLocaleString("en-US", { maximumFractionDigits: 0 });
  if (price >= 100)   return price.toLocaleString("en-US", { maximumFractionDigits: 2 });
  if (price >= 1)     return price.toFixed(2);
  return price.toFixed(4);
}

function Sparkline({ prices, pos }: { prices: number[]; pos: boolean }) {
  if (prices.length < 2) return <div className="w-16 h-6" />;
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;
  const w = 64, h = 24, pad = 2;
  const points = prices.map((p, i) => {
    const x = pad + (i / (prices.length - 1)) * (w - pad * 2);
    const y = pad + (1 - (p - min) / range) * (h - pad * 2);
    return `${x},${y}`;
  }).join(" ");
  return (
    <svg width={w} height={h} className="overflow-visible">
      <polyline points={points} fill="none"
        stroke={pos ? "#00ff9d" : "#ef4444"}
        strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity={0.7} />
    </svg>
  );
}

function MiniBar({ low, high, current }: { low: number; high: number; current: number }) {
  const range = high - low;
  const pct = range > 0 ? ((current - low) / range) * 100 : 50;
  return (
    <div className="relative w-16 h-px bg-white/10 overflow-visible">
      <div className="absolute inset-y-0 left-0 bg-white/20" style={{ width: `${pct}%` }} />
      <div
        className="absolute top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-[#00ff9d]"
        style={{ left: `calc(${pct}% - 3px)` }}
      />
    </div>
  );
}

function QuoteRow({ q, index }: { q: TradFiQuote; index: number }) {
  const pos = q.changePct >= 0;
  const color = pos ? "#00ff41" : "#ff3333";

  return (
    <motion.tr
      layout
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0 }}
      transition={{ delay: index * 0.02 }}
      className="border-b border-white/[0.05] hover:bg-white/[0.02] transition-colors"
    >
      <td className="px-3 py-2.5">
        <div className="flex items-center gap-2">
          <div className="w-1 h-1 flex-shrink-0" style={{ background: color }} />
          <div>
            <p className="text-[12px] font-mono font-semibold text-white/85">{q.label}</p>
            <p className="text-xs font-mono text-white/25 uppercase">{q.category}</p>
          </div>
        </div>
      </td>
      <td className="px-3 py-2.5 text-right">
        <span className="text-[12px] font-mono text-white/80 tabular-nums">
          {q.category !== "forex" && "$"}{fmtPrice(q.price, q.category)}
        </span>
      </td>
      <td className="px-3 py-2.5 text-right">
        <div className="flex flex-col items-end gap-0.5">
          <span className="text-xs font-mono font-semibold tabular-nums" style={{ color }}>
            {pos ? "+" : ""}{q.changePct.toFixed(2)}%
          </span>
          <span className="text-xs font-mono tabular-nums" style={{ color: `${color}99` }}>
            {pos ? "+" : ""}{q.category === "forex" ? q.change.toFixed(4) : q.change.toFixed(2)}
          </span>
        </div>
      </td>
      <td className="px-3 py-2.5">
        <div className="flex flex-col gap-1 items-end">
          <MiniBar low={q.dayLow} high={q.dayHigh} current={q.price} />
          <span className="text-xs font-mono text-white/20 tabular-nums">
            {q.category !== "forex" && "$"}{fmtPrice(q.dayLow, q.category)} – {q.category !== "forex" && "$"}{fmtPrice(q.dayHigh, q.category)}
          </span>
        </div>
      </td>
      <td className="px-3 py-2.5">
        <Sparkline prices={q.sparkline ?? []} pos={pos} />
      </td>
    </motion.tr>
  );
}

export function CrossMarket() {
  const { data, isLoading, mutate, isValidating } = useTradFi();
  const [cat, setCat] = useState<Category>("all");
  const filtered = (data ?? []).filter((q) => cat === "all" || q.category === cat);

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
        <div>
          <h2 className="text-xs font-mono text-white/40 uppercase tracking-widest">Cross-Market</h2>
          <p className="text-xs font-mono text-white/20 mt-0.5">Stocks · Indices · Commodities · Forex</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex border border-white/[0.09]">
            {(Object.keys(CATEGORY_CONFIG) as Category[]).map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={cn(
                  "px-2 py-1 text-xs font-mono transition-colors flex items-center gap-1",
                  cat === c
                    ? "bg-white/[0.06] text-[#00ff9d]"
                    : "text-white/30 hover:text-white/60"
                )}
              >
                {CATEGORY_CONFIG[c].icon}
                <span className="hidden sm:inline">{CATEGORY_CONFIG[c].label}</span>
              </button>
            ))}
          </div>
          <button
            onClick={() => mutate()}
            className="text-white/25 hover:text-[#00ff9d] transition-colors"
          >
            <RefreshCw size={10} className={isValidating ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <thead className="sticky top-0 bg-[#0b0b0f]">
            <tr className="border-b border-white/[0.07]">
              <th className="px-3 py-2 text-left text-xs font-mono uppercase tracking-widest text-white/25">Asset</th>
              <th className="px-3 py-2 text-right text-xs font-mono uppercase tracking-widest text-white/25">Price</th>
              <th className="px-3 py-2 text-right text-xs font-mono uppercase tracking-widest text-white/25">Change</th>
              <th className="px-3 py-2 text-right text-xs font-mono uppercase tracking-widest text-white/25">Range</th>
              <th className="px-3 py-2 w-8" />
            </tr>
          </thead>
          <tbody>
            <AnimatePresence mode="popLayout">
              {isLoading
                ? Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i} className="border-b border-[rgba(0,255,65,0.04)]">
                      {Array.from({ length: 5 }).map((_, j) => (
                        <td key={j} className="px-3 py-2.5">
                          <div className="h-3 bg-[rgba(0,255,65,0.04)] animate-pulse" />
                        </td>
                      ))}
                    </tr>
                  ))
                : filtered.map((q, i) => <QuoteRow key={q.symbol} q={q} index={i} />)}
            </AnimatePresence>
          </tbody>
        </table>

        {!isLoading && filtered.length === 0 && (
          <div className="flex items-center justify-center h-24 text-xs font-mono text-white/20">
            No data available
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between">
        <span className="text-xs font-mono text-white/20">Yahoo Finance · 15min delay</span>
        {data && (
          <span className="text-xs font-mono text-white/20">
            <span className="text-[#00ff9d]">{filtered.filter(q => q.changePct >= 0).length} up</span>
            {" · "}
            <span className="text-[#ef4444]">{filtered.filter(q => q.changePct < 0).length} down</span>
          </span>
        )}
      </div>
    </div>
  );
}


