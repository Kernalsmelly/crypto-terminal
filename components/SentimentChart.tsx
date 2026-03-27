"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { useMarketChart } from "@/hooks/useMarketData";
import { fmtCompact } from "@/lib/api";
import { pct, isPos } from "@/lib/utils";

const PERIODS = [{ label: "1D", days: 1 }, { label: "7D", days: 7 }, { label: "30D", days: 30 }];
const COINS   = [{ label: "BTC", id: "bitcoin" }, { label: "ETH", id: "ethereum" }, { label: "SOL", id: "solana" }];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  const date = new Date(d.time);
  const pos = d.price >= (payload[0].payload?.open ?? d.price);
  return (
    <div className="bg-[#0b0b0f] border border-white/[0.15] px-3 py-2">
      <p className="text-xs font-mono text-white/40 mb-1">
        {date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}{" "}
        {date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
      </p>
      <p className="text-sm font-mono font-bold" style={{ color: pos ? "#00ff9d" : "#ef4444" }}>
        {fmtCompact(d.price)}
      </p>
    </div>
  );
}

export function SentimentChart() {
  const [period, setPeriod]   = useState(7);
  const [coinId, setCoinId]   = useState("bitcoin");
  const { data: chart, isLoading } = useMarketChart(coinId, period);

  const first    = chart?.[0]?.price ?? 0;
  const last     = chart?.[chart.length - 1]?.price ?? 0;
  const change   = first ? ((last - first) / first) * 100 : 0;
  const positive = isPos(change);
  const color    = positive ? "#00ff9d" : "#ef4444";
  const gradId   = positive ? "greenGrad" : "redGrad";

  const points =
    chart && chart.length > 200
      ? chart.filter((_, i) => i % Math.ceil(chart.length / 200) === 0)
      : chart ?? [];

  const tabClass = (active: boolean) =>
    `px-2.5 py-1 text-xs font-mono transition-colors ${
      active ? "bg-white/[0.06] text-[#00ff9d]" : "text-white/30 hover:text-white/60"
    }`;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
        <div>
          <h2 className="text-xs font-mono text-white/40 uppercase tracking-widest">Price Action</h2>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="text-xl font-mono font-bold text-white">{fmtCompact(last)}</span>
            <span className="text-xs font-mono font-semibold tabular-nums" style={{ color }}>{pct(change)}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex border border-white/[0.09]">
            {COINS.map((c) => (
              <button key={c.id} onClick={() => setCoinId(c.id)} className={tabClass(coinId === c.id)}>
                {c.label}
              </button>
            ))}
          </div>
          <div className="flex border border-white/[0.09]">
            {PERIODS.map((p) => (
              <button key={p.days} onClick={() => setPeriod(p.days)} className={tabClass(period === p.days)}>
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0" style={{ minHeight: 180 }}>
        {isLoading ? (
          <div className="w-full h-full bg-[rgba(0,255,65,0.03)] animate-pulse" />
        ) : (
          <motion.div className="w-full h-full" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={points} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity={0.2} />
                    <stop offset="100%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="2 4" stroke="rgba(0,255,65,0.04)" vertical={false} />
                <XAxis
                  dataKey="time" type="number" domain={["dataMin", "dataMax"]}
                  tickFormatter={(v) => {
                    const d = new Date(v);
                    return period === 1
                      ? d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
                      : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
                  }}
                  tick={{ fill: "rgba(0,255,65,0.3)", fontSize: 9, fontFamily: "monospace" }}
                  tickLine={false} axisLine={false} minTickGap={60}
                />
                <YAxis
                  domain={["auto", "auto"]}
                  tickFormatter={(v) => fmtCompact(v).replace("$", "")}
                  tick={{ fill: "rgba(0,255,65,0.3)", fontSize: 9, fontFamily: "monospace" }}
                  tickLine={false} axisLine={false} width={50} tickCount={5}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="price"
                  stroke={color} strokeWidth={1.5}
                  fill={`url(#${gradId})`} dot={false}
                  activeDot={{ r: 3, fill: color, strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>
        )}
      </div>
    </div>
  );
}


