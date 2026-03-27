"use client";
import { motion } from "framer-motion";
import { useLiquidations, type FlowAsset } from "@/hooks/useLiquidations";
import { fmtCompact } from "@/lib/api";

// ─── Taker sparkline (24 hourly bars) ────────────────────────────────────────

function TakerSpark({ values }: { values: number[] }) {
  if (values.length < 2) return <div className="w-20 h-5" />;
  const min = Math.min(...values, 0.8);
  const max = Math.max(...values, 1.2);
  const range = max - min || 0.01;
  const w = 80, h = 20;
  const barW = w / values.length - 0.5;
  return (
    <svg width={w} height={h}>
      {values.map((v, i) => {
        const barH = ((v - min) / range) * h;
        const color = v >= 1 ? "#00ff9d" : "#ef4444";
        return (
          <rect
            key={i}
            x={i * (w / values.length)}
            y={h - barH}
            width={Math.max(barW, 1)}
            height={barH}
            fill={color}
            opacity={0.6}
          />
        );
      })}
      {/* midline at ratio=1 */}
      <line
        x1={0} y1={h - ((1 - min) / range) * h}
        x2={w} y2={h - ((1 - min) / range) * h}
        stroke="rgba(255,255,255,0.15)" strokeWidth="0.5" strokeDasharray="2,2"
      />
    </svg>
  );
}

// ─── Asset row ────────────────────────────────────────────────────────────────

function AssetRow({ asset, index }: { asset: FlowAsset; index: number }) {
  const ratio = asset.buySellRatio;
  const bullish = ratio >= 1;
  const flowColor = ratio >= 1.1 ? "#00ff9d" : ratio <= 0.9 ? "#ef4444" : "#f59e0b";
  const oiColor = asset.oiChangePct === null ? "#555"
    : asset.oiChangePct > 0 ? "#00ff9d" : "#ef4444";

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 + index * 0.06 }}
      className="flex items-center gap-3 py-1.5 border-b border-white/[0.04] last:border-0"
    >
      <span className="text-xs font-mono text-white/50 w-6 flex-shrink-0">{asset.symbol}</span>

      {/* Taker spark */}
      <TakerSpark values={asset.takerSpark} />

      {/* Buy/sell ratio */}
      <div className="flex flex-col items-end w-14 flex-shrink-0">
        <span className="text-xs font-mono font-semibold tabular-nums" style={{ color: flowColor }}>
          {ratio.toFixed(3)}
        </span>
        <span className="text-xs font-mono text-white/20">B/S ratio</span>
      </div>

      {/* OI change */}
      <div className="flex flex-col items-end w-16 flex-shrink-0">
        {asset.oiChangePct !== null ? (
          <>
            <span className="text-xs font-mono font-semibold tabular-nums" style={{ color: oiColor }}>
              {asset.oiChangePct >= 0 ? "+" : ""}{asset.oiChangePct.toFixed(1)}%
            </span>
            <span className="text-xs font-mono text-white/20">OI 24h</span>
          </>
        ) : (
          <span className="text-xs font-mono text-white/20">—</span>
        )}
      </div>
    </motion.div>
  );
}

// ─── Main component ────────────────────────────────────────────────────────────

export function LiquidationsPanel() {
  const { data, isLoading } = useLiquidations();

  // Overall market flow: average taker buy/sell ratio across assets
  const avgRatio = data?.assets.length
    ? data.assets.reduce((s, a) => s + a.buySellRatio, 0) / data.assets.length
    : null;

  const totalBuy  = data?.assets.reduce((s, a) => s + a.totalBuyVol,  0) ?? 0;
  const totalSell = data?.assets.reduce((s, a) => s + a.totalSellVol, 0) ?? 0;

  const label = avgRatio === null ? "—"
    : avgRatio >= 1.05 ? "BUY PRESSURE"
    : avgRatio <= 0.95 ? "SELL PRESSURE"
    : "BALANCED";
  const labelColor = avgRatio === null ? "#555"
    : avgRatio >= 1.05 ? "#00ff9d"
    : avgRatio <= 0.95 ? "#ef4444"
    : "#f59e0b";

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-2 flex-shrink-0">
        <div>
          <h2 className="text-xs font-mono text-white/40 uppercase tracking-widest">Futures Flow</h2>
          <p className="text-xs font-mono text-white/20 mt-0.5">Taker volume · OI change · Binance</p>
        </div>
        {avgRatio !== null && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-right">
            <p className="text-sm font-mono font-bold" style={{ color: labelColor }}>{label}</p>
            <p className="text-xs font-mono text-white/25 tabular-nums">
              {fmtCompact(totalBuy)} buy / {fmtCompact(totalSell)} sell
            </p>
          </motion.div>
        )}
      </div>

      {/* Legend */}
      <div className="flex gap-4 mb-2 flex-shrink-0">
        <span className="text-xs font-mono text-white/20">
          B/S ratio &gt;1 = buyers aggressive &nbsp;·&nbsp; OI = open interest 24h change
        </span>
      </div>

      {isLoading ? (
        <div className="space-y-2 flex-1">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-8 rounded bg-white/5 animate-pulse" />)}
        </div>
      ) : (
        <div className="flex-1">
          {data?.assets.map((a, i) => <AssetRow key={a.symbol} asset={a} index={i} />)}
        </div>
      )}
    </div>
  );
}


