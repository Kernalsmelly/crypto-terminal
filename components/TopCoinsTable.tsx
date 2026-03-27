"use client";
import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LineChart, Line, Tooltip } from "recharts";
import { ArrowUpDown, ArrowUp, ArrowDown, RefreshCw } from "lucide-react";
import Image from "next/image";
import { useTopCoins } from "@/hooks/useMarketData";
import { fmtCompact, fmt } from "@/lib/api";
import { pct, isPos, cn } from "@/lib/utils";
import type { Coin } from "@/lib/api";

type SortKey = "rank" | "price" | "change24h" | "change7d" | "volume" | "market_cap";
type SortDir = "asc" | "desc";

function Sparkline({ prices, positive }: { prices: number[]; positive: boolean }) {
  const data = prices.map((p, i) => ({ i, p }));
  const color = positive ? "#00ff9d" : "#ef4444";
  return (
    <LineChart width={72} height={28} data={data}>
      <Line
        type="monotone"
        dataKey="p"
        stroke={color}
        strokeWidth={1.5}
        dot={false}
        isAnimationActive={false}
      />
      <Tooltip contentStyle={{ display: "none" }} cursor={false} />
    </LineChart>
  );
}

function SortHeader({
  label,
  sortKey,
  current,
  dir,
  onSort,
  align = "right",
}: {
  label: string;
  sortKey: SortKey;
  current: SortKey;
  dir: SortDir;
  onSort: (k: SortKey) => void;
  align?: "left" | "right";
}) {
  const active = current === sortKey;
  return (
    <th
      className={cn(
        "px-3 py-2 text-xs font-mono uppercase tracking-widest cursor-pointer select-none whitespace-nowrap",
        align === "right" ? "text-right" : "text-left",
        active ? "text-[#00ff9d]" : "text-white/30 hover:text-white/60"
      )}
      onClick={() => onSort(sortKey)}
    >
      <span className="inline-flex items-center gap-1">
        {align === "left" && label}
        {active ? (
          dir === "desc" ? <ArrowDown size={9} /> : <ArrowUp size={9} />
        ) : (
          <ArrowUpDown size={9} className="opacity-40" />
        )}
        {align === "right" && label}
      </span>
    </th>
  );
}

export function TopCoinsTable() {
  const { data: coins, isLoading, mutate, isValidating } = useTopCoins(30);
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 10;

  const handleSort = useCallback(
    (key: SortKey) => {
      if (key === sortKey) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
      else { setSortKey(key); setSortDir("desc"); }
      setPage(0);
    },
    [sortKey]
  );

  const sorted = [...(coins ?? [])].sort((a, b) => {
    const vals: Record<SortKey, number> = {
      rank: a.market_cap_rank - b.market_cap_rank,
      price: a.current_price - b.current_price,
      change24h: (a.price_change_percentage_24h ?? 0) - (b.price_change_percentage_24h ?? 0),
      change7d:
        (a.price_change_percentage_7d_in_currency ?? 0) -
        (b.price_change_percentage_7d_in_currency ?? 0),
      volume: a.total_volume - b.total_volume,
      market_cap: a.market_cap - b.market_cap,
    };
    return sortDir === "asc" ? vals[sortKey] : -vals[sortKey];
  });

  const pageCoins = sorted.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil((coins?.length ?? 0) / PAGE_SIZE);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xs font-mono text-white/40 uppercase tracking-widest">
          Top Assets
        </h2>
        <button
          onClick={() => mutate()}
          className="flex items-center gap-1 text-xs font-mono text-white/30 hover:text-[#00ff9d] transition-colors"
        >
          <RefreshCw size={10} className={isValidating ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full min-w-[620px] text-sm">
          <thead className="sticky top-0 bg-[#0b0b0f]/80 backdrop-blur-sm">
            <tr className="border-b border-white/5">
              <SortHeader label="#" sortKey="rank" current={sortKey} dir={sortDir} onSort={handleSort} align="left" />
              <th className="px-3 py-2 text-left text-xs font-mono uppercase tracking-widest text-white/30">
                Asset
              </th>
              <SortHeader label="Price" sortKey="price" current={sortKey} dir={sortDir} onSort={handleSort} />
              <SortHeader label="24h" sortKey="change24h" current={sortKey} dir={sortDir} onSort={handleSort} />
              <SortHeader label="7d" sortKey="change7d" current={sortKey} dir={sortDir} onSort={handleSort} />
              <SortHeader label="Volume" sortKey="volume" current={sortKey} dir={sortDir} onSort={handleSort} />
              <th className="px-3 py-2 text-right text-xs font-mono uppercase tracking-widest text-white/30">
                7d Chart
              </th>
            </tr>
          </thead>
          <tbody>
            <AnimatePresence mode="popLayout">
              {isLoading
                ? Array.from({ length: 10 }).map((_, i) => (
                    <tr key={i} className="border-b border-white/5">
                      {Array.from({ length: 7 }).map((_, j) => (
                        <td key={j} className="px-3 py-2.5">
                          <div className="h-3.5 rounded bg-white/5 animate-pulse" />
                        </td>
                      ))}
                    </tr>
                  ))
                : pageCoins.map((coin, i) => (
                    <CoinRow key={coin.id} coin={coin} index={i} />
                  ))}
            </AnimatePresence>
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 border-t border-white/5 mt-1">
          <span className="text-xs font-mono text-white/30">
            {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, coins?.length ?? 0)} of {coins?.length}
          </span>
          <div className="flex gap-1">
            {Array.from({ length: totalPages }).map((_, i) => (
              <button
                key={i}
                onClick={() => setPage(i)}
                className={cn(
                  "w-5 h-5 rounded text-xs font-mono transition-colors",
                  i === page
                    ? "bg-[#00ff9d]/20 text-[#00ff9d]"
                    : "text-white/30 hover:text-white/60"
                )}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function CoinRow({ coin, index }: { coin: Coin; index: number }) {
  const c24 = coin.price_change_percentage_24h;
  const c7d = coin.price_change_percentage_7d_in_currency;
  const sparkPrices = coin.sparkline_in_7d?.price ?? [];
  const positive7d = isPos(c7d ?? 0);

  return (
    <motion.tr
      layout
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0 }}
      transition={{ delay: index * 0.03 }}
      className="border-b border-white/5 hover:bg-white/[0.03] transition-colors group"
    >
      <td className="px-3 py-2.5 text-xs font-mono text-white/30">
        {coin.market_cap_rank}
      </td>
      <td className="px-3 py-2.5">
        <div className="flex items-center gap-2">
          {coin.image && (
            <Image
              src={coin.image}
              alt={coin.name}
              width={20}
              height={20}
              className="rounded-full flex-shrink-0"
            />
          )}
          <div className="min-w-0">
            <p className="text-[12px] font-mono font-semibold text-white truncate">
              {coin.symbol.toUpperCase()}
            </p>
            <p className="text-xs font-mono text-white/30 truncate hidden sm:block">
              {coin.name}
            </p>
          </div>
        </div>
      </td>
      <td className="px-3 py-2.5 text-right text-[12px] font-mono text-white tabular-nums">
        {coin.current_price >= 1
          ? `$${fmt(coin.current_price)}`
          : `$${coin.current_price.toPrecision(4)}`}
      </td>
      <td className="px-3 py-2.5 text-right">
        <span
          className={cn(
            "text-xs font-mono font-semibold tabular-nums",
            isPos(c24) ? "text-[#00ff9d]" : "text-red-400"
          )}
        >
          {pct(c24)}
        </span>
      </td>
      <td className="px-3 py-2.5 text-right">
        <span
          className={cn(
            "text-xs font-mono font-semibold tabular-nums",
            isPos(c7d ?? 0) ? "text-[#00ff9d]" : "text-red-400"
          )}
        >
          {pct(c7d)}
        </span>
      </td>
      <td className="px-3 py-2.5 text-right text-xs font-mono text-white/50 tabular-nums">
        {fmtCompact(coin.total_volume)}
      </td>
      <td className="px-3 py-2.5">
        <div className="flex justify-end">
          {sparkPrices.length > 0 ? (
            <Sparkline prices={sparkPrices} positive={positive7d} />
          ) : (
            <div className="w-[72px] h-7 rounded bg-white/5" />
          )}
        </div>
      </td>
    </motion.tr>
  );
}


