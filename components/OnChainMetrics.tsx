"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from "recharts";
import { useMarketChart } from "@/hooks/useMarketData";
import { fmtCompact } from "@/lib/api";
import { cn } from "@/lib/utils";

type Tab = "volume" | "momentum" | "correlation";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function MetricTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0b0b0f] border border-white/[0.12] px-2 py-1.5">
      <p className="text-xs font-mono text-white/40">
        {new Date(label).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
      </p>
      <p className="text-xs font-mono text-[#00ff9d] font-bold tabular-nums">
        {fmtCompact(payload[0].value)}
      </p>
    </div>
  );
}

export function OnChainMetrics() {
  const [tab, setTab] = useState<Tab>("momentum");
  const { data: btcChart } = useMarketChart("bitcoin", 30);
  const { data: ethChart } = useMarketChart("ethereum", 30);

  const volumeData = btcChart
    ? btcChart.filter((_, i) => i % 4 === 0).map((p) => ({ time: p.time, value: p.price }))
    : [];

  const momentumData =
    btcChart && btcChart.length > 14
      ? btcChart.filter((_, i) => i % 4 === 0)
          .map((p, i, arr) => {
            if (i < 7) return { time: p.time, value: 0 };
            const past = arr[i - 7].price;
            return { time: p.time, value: ((p.price - past) / past) * 100 };
          })
          .slice(7)
      : [];

  const correlationData =
    btcChart && ethChart
      ? btcChart.filter((_, i) => i % 4 === 0).slice(0, 30).map((b, i) => {
          const e = ethChart[i * 4] ?? ethChart[ethChart.length - 1];
          return { time: b.time, value: parseFloat((e ? b.price / e.price : 0).toFixed(4)) };
        })
      : [];

  const datasets: Record<Tab, { data: { time: number; value: number }[]; label: string; unit: string }> = {
    volume:      { data: volumeData,      label: "BTC Price (30d)",          unit: "$" },
    momentum:    { data: momentumData,    label: "BTC Momentum % (7d ROC)",   unit: "%" },
    correlation: { data: correlationData, label: "BTC/ETH Ratio (30d)",       unit: "×" },
  };

  const { data: chartData, label, unit } = datasets[tab];
  const TABS: { key: Tab; label: string }[] = [
    { key: "volume",      label: "Price" },
    { key: "momentum",    label: "Momentum" },
    { key: "correlation", label: "BTC/ETH" },
  ];

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <h2 className="text-xs font-mono text-white/40 uppercase tracking-widest">Market Analytics</h2>
        <div className="flex border border-white/[0.09]">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "px-2.5 py-1 text-xs font-mono transition-colors",
                tab === t.key
                  ? "bg-white/[0.06] text-[#00ff9d]"
                  : "text-white/30 hover:text-white/60"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs font-mono text-white/25 mb-2 uppercase tracking-wider">{label}</p>

      <div className="flex-1 min-h-0" style={{ minHeight: 120 }}>
        {chartData.length === 0 ? (
          <div className="w-full h-full bg-[rgba(0,255,65,0.03)] animate-pulse" />
        ) : (
          <motion.div key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full h-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                <XAxis dataKey="time" hide />
                <YAxis
                  tickFormatter={(v) => unit === "$" ? fmtCompact(v).replace("$", "") : `${v.toFixed(1)}${unit}`}
                  tick={{ fill: "rgba(0,255,65,0.3)", fontSize: 9, fontFamily: "monospace" }}
                  tickLine={false} axisLine={false} width={45} tickCount={4}
                />
                <Tooltip content={<MetricTooltip />} cursor={{ fill: "rgba(0,255,65,0.03)" }} />
                <Bar dataKey="value" radius={[1, 1, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={tab === "momentum"
                        ? entry.value >= 0 ? "#00ff41" : "#ff3333"
                        : "#00ff41"
                      }
                      opacity={0.4 + (index / chartData.length) * 0.6}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        )}
      </div>
    </div>
  );
}


