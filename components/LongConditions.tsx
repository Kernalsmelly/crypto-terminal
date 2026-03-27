"use client";
import { motion } from "framer-motion";
import { useGlobalMarket, useMarketChart, useSectors } from "@/hooks/useMarketData";
import { useFearGreed } from "@/hooks/useFearGreed";
import { useTradFi } from "@/hooks/useTradFi";

// ─── Scoring helpers ──────────────────────────────────────────────────────────

interface Signal {
  label: string;
  detail: string;
  score: number;   // 0–10
  raw: string;
}

function scoreFearGreed(value: number): number {
  // Sweet spot for longs: 35–65. Extreme fear or extreme greed = bad.
  if (value >= 45 && value <= 65) return 10;
  if (value >= 35 && value <= 75) return 7;
  if (value >= 25 && value <= 80) return 4;
  if (value >= 15)                return 2;
  return 0; // <15: extreme fear, panic — stay out
}

function scoreVix(vix: number): number {
  if (vix < 15)  return 10; // calm market, ideal
  if (vix < 18)  return 8;
  if (vix < 22)  return 5;
  if (vix < 27)  return 2;
  return 0;       // >27: volatile, don't size up
}

function scoreTrend(pct7d: number): number {
  // Momentum: being above recent lows helps longs
  if (pct7d > 8)   return 9;
  if (pct7d > 3)   return 10; // strong healthy uptrend
  if (pct7d > 0)   return 8;
  if (pct7d > -5)  return 4;
  if (pct7d > -12) return 2;
  return 0;
}

function scoreMacro(spxPct: number): number {
  if (spxPct > 1)   return 10;
  if (spxPct > 0)   return 8;
  if (spxPct > -1)  return 5;
  if (spxPct > -2)  return 2;
  return 0;
}

function scoreBreadth(greenPct: number): number {
  // What % of sectors are green
  if (greenPct >= 70) return 10;
  if (greenPct >= 50) return 7;
  if (greenPct >= 35) return 4;
  if (greenPct >= 20) return 2;
  return 0;
}

function scoreMarketMomentum(change24h: number): number {
  if (change24h > 3)  return 10;
  if (change24h > 1)  return 8;
  if (change24h > 0)  return 6;
  if (change24h > -2) return 3;
  return 0;
}

// ─── Verdict config ───────────────────────────────────────────────────────────

function getVerdict(score: number): {
  label: string;
  sub: string;
  color: string;
  bg: string;
} {
  if (score >= 78) return { label: "EASY LONGS",    sub: "High-probability long setups. Size normally.",              color: "#00ff9d", bg: "rgba(0,255,157,0.08)"  };
  if (score >= 60) return { label: "LEAN LONG",     sub: "Conditions favour bulls. Trade with normal discipline.",    color: "#4ade80", bg: "rgba(74,222,128,0.07)" };
  if (score >= 42) return { label: "NEUTRAL",       sub: "Mixed signals. Smaller size, tighter stops.",              color: "#94a3b8", bg: "rgba(148,163,184,0.06)"};
  if (score >= 25) return { label: "CAUTION",       sub: "Risk is elevated. Avoid chasing. Wait for confirmation.",  color: "#f59e0b", bg: "rgba(245,158,11,0.07)" };
  return           { label: "AVOID LONGS",   sub: "Market in fear/turmoil. Sit on hands or hedge.",          color: "#ef4444", bg: "rgba(239,68,68,0.07)"  };
}

// ─── Sub-signal card (grid cell) ─────────────────────────────────────────────

function SignalCard({ signal, index }: { signal: Signal; index: number }) {
  const pct = (signal.score / 10) * 100;
  const color =
    signal.score >= 7 ? "#00ff9d" :
    signal.score >= 4 ? "#94a3b8" : "#ef4444";

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + index * 0.05 }}
      className="flex flex-col gap-1 min-w-0"
    >
      <div className="flex items-center justify-between gap-1">
        <p className="text-xs font-mono text-white/50 truncate leading-none">{signal.label}</p>
        <p className="text-xs font-mono font-semibold flex-shrink-0" style={{ color }}>{signal.raw}</p>
      </div>
      <div className="h-1 rounded-full bg-white/[0.04] overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: `linear-gradient(90deg, ${color}50, ${color})` }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ delay: 0.15 + index * 0.05, duration: 0.6, ease: "easeOut" }}
        />
      </div>
    </motion.div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function LongConditions() {
  const { data: fg }       = useFearGreed();
  const { data: global }   = useGlobalMarket();
  const { data: btcChart } = useMarketChart("bitcoin", 7);
  const { data: sectors }  = useSectors();
  const { data: tradfi }   = useTradFi();

  // Derive individual signal values
  const fgValue   = fg     ? parseInt(fg.value) : null;
  const vix       = tradfi?.find(q => q.symbol === "^VIX")?.price ?? null;
  const spxPct    = tradfi?.find(q => q.symbol === "^GSPC")?.changePct ?? null;
  const change24h = global?.market_cap_change_percentage_24h_usd ?? null;
  const btc7dPct = (() => {
    if (!btcChart || btcChart.length < 2) return null;
    const first = btcChart[0].price;
    const last  = btcChart[btcChart.length - 1].price;
    return first ? ((last - first) / first) * 100 : null;
  })();

  const greenPct = (() => {
    if (!sectors || sectors.length === 0) return null;
    const green = sectors.filter(s => (s.market_cap_change_24h ?? 0) > 0).length;
    return (green / sectors.length) * 100;
  })();

  const loading =
    fgValue === null && vix === null && btc7dPct === null;

  // Build signals array
  const signals: Signal[] = [
    {
      label: "Fear & Greed",
      score: fgValue !== null ? scoreFearGreed(fgValue) : 5,
      raw:   fgValue !== null ? `${fgValue} — ${fg?.value_classification}` : "—",
      detail: "Sweet spot: 35–65",
    },
    {
      label: "Volatility (VIX)",
      score: vix !== null ? scoreVix(vix) : 5,
      raw:   vix !== null ? `${vix.toFixed(1)}` : "—",
      detail: "Lower = calmer market",
    },
    {
      label: "BTC 7d Trend",
      score: btc7dPct !== null ? scoreTrend(btc7dPct) : 5,
      raw:   btc7dPct !== null ? `${btc7dPct >= 0 ? "+" : ""}${btc7dPct.toFixed(1)}%` : "—",
      detail: "Momentum direction",
    },
    {
      label: "S&P 500",
      score: spxPct !== null ? scoreMacro(spxPct) : 5,
      raw:   spxPct !== null ? `${spxPct >= 0 ? "+" : ""}${spxPct.toFixed(2)}%` : "—",
      detail: "Macro risk appetite",
    },
    {
      label: "Sector Breadth",
      score: greenPct !== null ? scoreBreadth(greenPct) : 5,
      raw:   greenPct !== null ? `${greenPct.toFixed(0)}% sectors green` : "—",
      detail: "Width of the move",
    },
    {
      label: "24h Momentum",
      score: change24h !== null ? scoreMarketMomentum(change24h) : 5,
      raw:   change24h !== null ? `${change24h >= 0 ? "+" : ""}${change24h.toFixed(2)}%` : "—",
      detail: "Total market cap change",
    },
  ];

  // Weighted scoring: Fear/Greed and VIX carry more weight as leading indicators
  const WEIGHTS = [1.5, 1.5, 1.2, 1.0, 0.8, 1.0];
  const totalScore = loading
    ? null
    : Math.round(
        signals.reduce((sum, s, i) => sum + s.score * WEIGHTS[i], 0) /
        WEIGHTS.reduce((s, w) => s + w, 0) * 10
      );

  const verdict = totalScore !== null ? getVerdict(totalScore) : null;

  return (
    <div className="flex gap-6 h-full">

      {/* ── Left: Big verdict ─────────────────────────── */}
      <div className="flex flex-col justify-center items-start w-52 flex-shrink-0">
        {loading || !verdict ? (
          <div className="space-y-2">
            <div className="h-6 w-40 rounded bg-white/[0.04] animate-pulse" />
            <div className="h-4 w-32 rounded bg-white/[0.04] animate-pulse" />
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            {/* Score arc */}
            <div className="relative w-24 h-24 mb-3">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(0,255,65,0.08)" strokeWidth="8" />
                <motion.circle
                  cx="50" cy="50" r="42"
                  fill="none"
                  stroke={verdict.color}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 42}`}
                  initial={{ strokeDashoffset: 2 * Math.PI * 42 }}
                  animate={{ strokeDashoffset: 2 * Math.PI * 42 * (1 - totalScore! / 100) }}
                  transition={{ duration: 1.2, ease: "easeOut" }}
                  style={{ filter: `drop-shadow(0 0 6px ${verdict.color})` }}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-2xl font-mono font-bold text-[#00ff9d]">{totalScore}</span>
              </div>
            </div>

            <p
              className="text-sm font-mono font-bold tracking-widest uppercase mb-1"
              style={{ color: verdict.color }}
            >
              {verdict.label}
            </p>
            <p className="text-xs font-mono text-white/40 leading-relaxed max-w-[180px]">
              {verdict.sub}
            </p>
          </motion.div>
        )}
      </div>

      {/* ── Divider ───────────────────────────────────── */}
      <div className="w-px bg-white/[0.04] self-stretch flex-shrink-0" />

      {/* ── Right: Signal grid (2 × 3) ───────────────── */}
      <div className="flex-1 flex flex-col justify-center gap-2">
        <p className="text-xs font-mono text-white/25 uppercase tracking-widest">
          Signal Breakdown
        </p>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2.5">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-6 rounded bg-white/[0.04] animate-pulse" />
              ))
            : signals.map((s, i) => <SignalCard key={s.label} signal={s} index={i} />)}
        </div>
      </div>

    </div>
  );
}


