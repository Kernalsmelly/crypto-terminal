"use client";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown } from "lucide-react";
import Image from "next/image";
import { useTopCoins } from "@/hooks/useMarketData";
import { fmtCompact, fmt } from "@/lib/api";
import { pct } from "@/lib/utils";
import type { Coin } from "@/lib/api";

function MoverRow({ coin, index, positive }: { coin: Coin; index: number; positive: boolean }) {
  const change = coin.price_change_percentage_24h;
  const color  = positive ? "#00ff41" : "#ff3333";

  return (
    <motion.div
      initial={{ opacity: 0, x: positive ? -6 : 6 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04 }}
      className="flex items-center gap-2 py-1.5 px-2 hover:bg-[rgba(0,255,65,0.02)] transition-colors"
    >
      {coin.image && (
        <Image src={coin.image} alt={coin.symbol} width={20} height={20}
          className="rounded-full flex-shrink-0 opacity-80" />
      )}
      <div className="flex-1 min-w-0">
        <p className="text-xs font-mono font-semibold text-white/80">{coin.symbol.toUpperCase()}</p>
        <p className="text-xs font-mono text-white/30 tabular-nums">
          ${coin.current_price >= 1 ? fmt(coin.current_price) : coin.current_price.toPrecision(3)}
        </p>
      </div>
      <div className="text-right flex-shrink-0">
        <p className="text-[12px] font-mono font-bold tabular-nums" style={{ color }}>{pct(change)}</p>
        <p className="text-xs font-mono text-white/25 tabular-nums">{fmtCompact(coin.total_volume)}</p>
      </div>
      <div className="w-px self-stretch" style={{ background: `${color}25` }}>
        <motion.div
          className="w-full"
          style={{ background: color }}
          initial={{ height: 0 }}
          animate={{ height: `${Math.min(Math.abs(change ?? 0) * 4, 100)}%` }}
          transition={{ delay: index * 0.04 + 0.25, duration: 0.5 }}
        />
      </div>
    </motion.div>
  );
}

export function TopMovers() {
  const { data: coins, isLoading } = useTopCoins(50);

  const sorted  = [...(coins ?? [])].filter((c) => c.price_change_percentage_24h != null)
    .sort((a, b) => b.price_change_percentage_24h - a.price_change_percentage_24h);
  const gainers = sorted.slice(0, 5);
  const losers  = sorted.slice(-5).reverse();

  return (
    <div>
      <h2 className="text-xs font-mono text-white/40 uppercase tracking-widest mb-3">Top Movers 24h</h2>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <TrendingUp size={10} className="text-[#00ff9d]" />
            <span className="text-xs font-mono text-white/60 uppercase tracking-wider">Gainers</span>
          </div>
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-9 bg-[rgba(0,255,65,0.03)] animate-pulse mb-1" />)
            : gainers.map((c, i) => <MoverRow key={c.id} coin={c} index={i} positive={true} />)}
        </div>
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <TrendingDown size={10} className="text-[#ef4444]" />
            <span className="text-xs font-mono text-[#ef4444]/60 uppercase tracking-wider">Losers</span>
          </div>
          {isLoading
            ? Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-9 bg-[rgba(0,255,65,0.03)] animate-pulse mb-1" />)
            : losers.map((c, i) => <MoverRow key={c.id} coin={c} index={i} positive={false} />)}
        </div>
      </div>
    </div>
  );
}


