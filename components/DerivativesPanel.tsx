"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useDerivatives, type DerivativesData } from "@/hooks/useDerivatives";
import { useTopCoins } from "@/hooks/useMarketData";
import { fmtCompact } from "@/lib/api";
import { cn } from "@/lib/utils";

// ─── Funding rate helpers ─────────────────────────────────────────────────────

function fundingLabel(rate: number): string {
  if (rate >  0.06) return "Overheated";
  if (rate >  0.02) return "Heated";
  if (rate >  0.005) return "Bullish";
  if (rate > -0.005) return "Neutral";
  if (rate > -0.02) return "Bearish";
  return "Short Squeeze";
}

function fundingColor(rate: number): string {
  if (rate >  0.06) return "#ef4444";
  if (rate >  0.02) return "#f97316";
  if (rate >  0.005) return "#f59e0b";
  if (rate > -0.005) return "#00ff9d";
  if (rate > -0.02) return "#a3e635";
  return "#06b6d4"; // very negative = potential long squeeze play
}

// ─── Countdown to next funding ────────────────────────────────────────────────

function FundingCountdown({ nextTime }: { nextTime: number | null }) {
  const [remaining, setRemaining] = useState("");
  useEffect(() => {
    if (!nextTime) return;
    const update = () => {
      const diff = nextTime - Date.now();
      if (diff <= 0) { setRemaining("Now"); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setRemaining(`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`);
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [nextTime]);
  return <span className="tabular-nums">{remaining || "—"}</span>;
}

// ─── Altcoin Season Index ─────────────────────────────────────────────────────

function useAltSeasonIndex() {
  const { data: coins } = useTopCoins();
  if (!coins || coins.length < 10) return null;

  const btc = coins.find(c => c.id === "bitcoin");
  if (!btc) return null;
  const btcChange = btc.price_change_percentage_7d_in_currency ?? 0;

  // % of top 50 (excl BTC/stables) outperforming BTC over 7d
  const alts = coins
    .filter(c => c.id !== "bitcoin" && !["usdt","usdc","dai","busd","tusd","usdd"].includes(c.symbol))
    .slice(0, 49);

  const outperforming = alts.filter(
    c => (c.price_change_percentage_7d_in_currency ?? 0) > btcChange
  ).length;

  return Math.round((outperforming / alts.length) * 100);
}

// ─── L/S Ratio bar ───────────────────────────────────────────────────────────

function LSBar({ longPct, shortPct }: { longPct: number; shortPct: number }) {
  return (
    <div className="flex rounded-full overflow-hidden h-1.5 w-full">
      <motion.div
        className="h-full"
        style={{ background: "#00ff9d" }}
        initial={{ width: 0 }}
        animate={{ width: `${longPct}%` }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      />
      <motion.div
        className="h-full"
        style={{ background: "#ef4444" }}
        initial={{ width: 0 }}
        animate={{ width: `${shortPct}%` }}
        transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }}
      />
    </div>
  );
}

// ─── Single asset card ────────────────────────────────────────────────────────

function AssetCard({ d, index }: { d: DerivativesData; index: number }) {
  const fr = d.fundingRate;
  const color = fr !== null ? fundingColor(fr) : "#888";
  const label = fr !== null ? fundingLabel(fr) : "—";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08 }}
      className="rounded-xl border bg-[#0b0b0f]/30 p-3 flex flex-col gap-2.5"
      style={{ borderColor: `${color}20` }}
    >
      {/* Top row */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-mono font-bold text-white">{d.symbol}</p>
          {d.markPrice && (
            <p className="text-xs font-mono text-white/30 mt-0.5">
              ${d.markPrice.toLocaleString("en-US", { maximumFractionDigits: 2 })}
            </p>
          )}
        </div>
        <div className="text-right">
          <p className="text-xs font-mono font-bold tabular-nums" style={{ color }}>
            {fr !== null ? `${fr >= 0 ? "+" : ""}${fr.toFixed(4)}%` : "—"}
          </p>
          <p className="text-xs font-mono mt-0.5" style={{ color: `${color}99` }}>{label}</p>
        </div>
      </div>

      {/* Funding countdown */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono text-white/25">Next funding</span>
        <span className="text-xs font-mono text-white/50">
          <FundingCountdown nextTime={d.nextFundingTime} />
        </span>
      </div>

      {/* L/S Ratio */}
      {d.longPct !== null && d.shortPct !== null && (
        <div className="flex flex-col gap-1">
          <LSBar longPct={d.longPct} shortPct={d.shortPct} />
          <div className="flex justify-between">
            <span className="text-xs font-mono text-[#00ff9d]">
              L {d.longPct.toFixed(1)}%
            </span>
            <span className="text-xs font-mono text-white/25">L/S {d.lsRatio?.toFixed(2)}</span>
            <span className="text-xs font-mono text-red-400">
              S {d.shortPct.toFixed(1)}%
            </span>
          </div>
        </div>
      )}

      {/* Open Interest */}
      {d.openInterest !== null && d.markPrice !== null && (
        <div className="flex items-center justify-between border-t border-white/5 pt-1.5">
          <span className="text-xs font-mono text-white/25">Open Interest</span>
          <span className="text-xs font-mono text-white/50">
            {fmtCompact(d.openInterest * d.markPrice)}
          </span>
        </div>
      )}
    </motion.div>
  );
}

// ─── Altcoin Season badge ─────────────────────────────────────────────────────

function AltSeasonBadge() {
  const score = useAltSeasonIndex();

  const color = score === null ? "#888"
    : score >= 75 ? "#a855f7"
    : score >= 50 ? "#f59e0b"
    : "#f97316";

  const label = score === null ? "Loading"
    : score >= 75 ? "Alt Season"
    : score >= 50 ? "Mixed"
    : "BTC Season";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="rounded-xl border bg-[#0b0b0f]/30 p-3 flex flex-col gap-2"
      style={{ borderColor: `${color}20` }}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-mono text-white/40 uppercase tracking-widest">
          Altcoin Season
        </p>
        <p className="text-xs font-mono font-bold" style={{ color }}>
          {score !== null ? `${score}/100` : "—"}
        </p>
      </div>

      {/* Score bar */}
      <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: `linear-gradient(90deg, #f59e0b, ${color})` }}
          initial={{ width: 0 }}
          animate={{ width: score !== null ? `${score}%` : "0%" }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs font-mono font-semibold" style={{ color }}>{label}</span>
        <span className="text-xs font-mono text-white/25">7d vs BTC</span>
      </div>

      {/* Zone labels */}
      <div className="flex justify-between text-xs font-mono text-white/20">
        <span>BTC dom</span>
        <span>{'≥75 = Alt season'}</span>
      </div>
    </motion.div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function DerivativesPanel() {
  const { data, isLoading } = useDerivatives();

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-xs font-mono text-white/40 uppercase tracking-widest">
            Derivatives
          </h2>
          <p className="text-xs font-mono text-white/20 mt-0.5">
            Funding · Long/Short · Open Interest
          </p>
        </div>
        <span className="text-xs font-mono text-white/20">Binance Futures</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1">
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-xl bg-white/5 animate-pulse" />
            ))
          : <>
              {data?.map((d, i) => <AssetCard key={d.symbol} d={d} index={i} />)}
              <AltSeasonBadge />
            </>
        }
      </div>
    </div>
  );
}


