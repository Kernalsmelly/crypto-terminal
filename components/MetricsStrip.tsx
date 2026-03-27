"use client";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, BarChart2, Activity, DollarSign, Cpu, Globe, Zap } from "lucide-react";
import { useGlobalMarket } from "@/hooks/useMarketData";
import { useFearGreed }    from "@/hooks/useFearGreed";
import { fmtCompact, fmt } from "@/lib/api";
import { pct, isPos, cn }  from "@/lib/utils";

interface MetricCardProps {
  label: string;
  value: string;
  sub?: string;
  change?: number;
  icon: React.ReactNode;
  loading?: boolean;
  index: number;
  highlight?: boolean;
}

function MetricCard({ label, value, sub, change, icon, loading, index, highlight }: MetricCardProps) {
  const pos = change != null ? isPos(change) : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.3 }}
      className="relative flex-shrink-0 min-w-[160px] flex-1"
    >
      <div className="h-full rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-3 overflow-hidden hover:border-white/[0.12] hover:bg-white/[0.03] transition-all duration-200">
        <div className={cn(
          "absolute top-0 left-0 right-0 h-px",
          highlight ? "bg-[#00ff9d]/40" : "bg-white/[0.06]"
        )} />

        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-mono text-white/35 uppercase tracking-widest mb-1.5">{label}</p>

            {loading ? (
              <div className="h-5 w-20 rounded bg-white/[0.05] animate-pulse" />
            ) : (
              <p className={cn(
                "text-base font-bold leading-none truncate tabular-nums",
                highlight ? "text-[#00ff9d]" : "text-white"
              )}>
                {value}
              </p>
            )}

            {sub && !loading && (
              <p className="text-xs font-mono text-white/40 mt-1.5 truncate">{sub}</p>
            )}

            {change != null && !loading && (
              <p className={cn(
                "text-xs font-mono font-medium mt-1 tabular-nums",
                pos ? "text-[#00ff9d]" : "text-[#ef4444]"
              )}>
                {pct(change)}
              </p>
            )}
          </div>

          <div className={cn("flex-shrink-0 mt-0.5", highlight ? "text-[#00ff9d]/40" : "text-white/20")}>
            {icon}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function MetricsStrip() {
  const { data: global, isLoading: gLoading } = useGlobalMarket();
  const { data: fg,     isLoading: fgLoading } = useFearGreed();

  const fgValue = fg ? parseInt(fg.value) : null;
  const up = isPos(global?.market_cap_change_percentage_24h_usd ?? 0);

  const metrics = [
    {
      label: "Market Cap",
      value: global ? fmtCompact(global.total_market_cap.usd) : "—",
      sub: global ? `${pct(global.market_cap_change_percentage_24h_usd)} 24h` : undefined,
      change: global?.market_cap_change_percentage_24h_usd,
      icon: <Globe size={13} />,
      loading: gLoading,
    },
    {
      label: "24h Volume",
      value: global ? fmtCompact(global.total_volume.usd) : "—",
      icon: <BarChart2 size={13} />,
      loading: gLoading,
    },
    {
      label: "BTC Dom",
      value: global ? `${global.market_cap_percentage.btc.toFixed(1)}%` : "—",
      sub: global ? `ETH ${global.market_cap_percentage.eth.toFixed(1)}%` : undefined,
      icon: <Activity size={13} />,
      loading: gLoading,
    },
    {
      label: "Fear & Greed",
      value: fgValue != null ? String(fgValue) : "—",
      sub: fg?.value_classification,
      icon: <Zap size={13} />,
      loading: fgLoading,
      highlight: true,
    },
    {
      label: "Active Cryptos",
      value: global ? fmt(global.active_cryptocurrencies, 0) : "—",
      icon: <Cpu size={13} />,
      loading: gLoading,
    },
    {
      label: "ETH Dom",
      value: global ? `${global.market_cap_percentage.eth.toFixed(1)}%` : "—",
      icon: <TrendingUp size={13} />,
      loading: gLoading,
    },
    {
      label: "Mkt Change",
      value: global ? pct(global.market_cap_change_percentage_24h_usd) : "—",
      sub: "24h",
      change: global?.market_cap_change_percentage_24h_usd,
      icon: up ? <TrendingUp size={13} /> : <TrendingDown size={13} />,
      loading: gLoading,
    },
    {
      label: "Sentiment",
      value: fgValue == null ? "—" : fgValue >= 60 ? "Bullish" : fgValue >= 40 ? "Neutral" : "Bearish",
      sub: fg ? `Score: ${fg.value}/100` : undefined,
      icon: <DollarSign size={13} />,
      loading: fgLoading,
    },
  ];

  return (
    <div className="flex gap-2 overflow-x-auto scrollbar-hide px-4 py-3">
      {metrics.map((m, i) => (
        <MetricCard key={m.label} {...m} index={i} />
      ))}
    </div>
  );
}

