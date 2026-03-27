"use client";
import { motion } from "framer-motion";
import { useFearGreed, useFearGreedHistory } from "@/hooks/useFearGreed";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

// ─── Color helpers ────────────────────────────────────────────────────────────

function getFgColor(value: number) {
  if (value >= 75) return "#00ff41"; // Extreme Greed
  if (value >= 55) return "#00b300"; // Greed
  if (value >= 45) return "#005c00"; // Neutral
  if (value >= 25) return "#ff6666"; // Fear
  return "#ff3333"; // Extreme Fear
}

// ─── SVG Arc Gauge ────────────────────────────────────────────────────────────

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? 0 : 1;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

function GaugeSVG({ value, color }: { value: number; color: string }) {
  const size = 200;
  const cx = size / 2;
  const cy = size / 2 + 20;
  const r = 80;
  const startAngle = -140;
  const endAngle = 140;
  const range = endAngle - startAngle;
  const needleAngle = startAngle + (value / 100) * range;

  const trackPath = describeArc(cx, cy, r, startAngle, endAngle);
  // Clamp to avoid degenerate zero-length arc (NaN in SVG)
  const clampedNeedle = Math.max(startAngle + 0.5, Math.min(needleAngle, endAngle));
  const fillPath = describeArc(cx, cy, r, startAngle, clampedNeedle);

  // Needle
  const needle = polarToCartesian(cx, cy, r - 12, needleAngle);

  // Zone colors
  const zones = [
    { label: "Ext Fear", from: -140, to: -84, color: "#ff3333" },
    { label: "Fear", from: -84, to: -28, color: "#ff6666" },
    { label: "Neutral", from: -28, to: 28, color: "#005c00" },
    { label: "Greed", from: 28, to: 84, color: "#00b300" },
    { label: "Ext Greed", from: 84, to: 140, color: "#00ff41" },
  ];

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[200px]">
      {/* Background track */}
      <path
        d={trackPath}
        fill="none"
        stroke="rgba(0,255,65,0.08)"
        strokeWidth={12}
        strokeLinecap="round"
      />

      {/* Zone arcs */}
      {zones.map((z) => (
        <path
          key={z.label}
          d={describeArc(cx, cy, r, z.from, z.to)}
          fill="none"
          stroke={z.color}
          strokeWidth={12}
          strokeLinecap="butt"
          opacity={0.15}
        />
      ))}

      {/* Filled arc */}
      <motion.path
        d={fillPath}
        fill="none"
        stroke={color}
        strokeWidth={12}
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.5, ease: "easeOut" }}
        style={{ filter: `drop-shadow(0 0 6px ${color})` }}
      />

      {/* Needle dot */}
      <motion.circle
        cx={needle.x}
        cy={needle.y}
        r={5}
        fill={color}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 1.2, duration: 0.4, ease: "backOut" }}
        style={{ filter: `drop-shadow(0 0 8px ${color})` }}
      />

      {/* Center hub */}
      <circle cx={cx} cy={cy} r={6} fill="rgba(0,255,65,0.1)" />
      <circle cx={cx} cy={cy} r={3} fill={color} />

      {/* Value text */}
      <text
        x={cx}
        y={cy - 20}
        textAnchor="middle"
        fill={color}
        fontSize={28}
        fontFamily="monospace"
        fontWeight="bold"
      >
        {value}
      </text>

      {/* Zone labels */}
      <text x={18} y={cy + 28} textAnchor="middle" fill="#ff3333" fontSize={8} fontFamily="monospace" opacity={0.7}>
        Fear
      </text>
      <text x={size - 18} y={cy + 28} textAnchor="middle" fill="#00ff41" fontSize={8} fontFamily="monospace" opacity={0.7}>
        Greed
      </text>
    </svg>
  );
}

// ─── Mini history chart tooltip ───────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function FgTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0b0b0f] border border-white/[0.12] px-2 py-1">
      <p className="text-xs font-mono text-[#00ff9d]">{payload[0].value}</p>
      <p className="text-xs font-mono text-white/40">
        {new Date(payload[0].payload.time).toLocaleDateString()}
      </p>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function FearGreedGauge() {
  const { data: fg, isLoading } = useFearGreed();
  const { data: history } = useFearGreedHistory();

  const value = fg ? parseInt(fg.value) : 50;
  const color = getFgColor(value);
  const label = fg?.value_classification ?? "Loading...";

  return (
    <div className="flex flex-col items-center h-full">
      <h2 className="text-xs font-mono text-xs font-mono text-white/40 uppercase tracking-widest mb-2 self-start">
        Fear &amp; Greed Index
      </h2>

      {isLoading ? (
        <div className="w-[180px] h-[180px] bg-[rgba(0,255,65,0.03)] animate-pulse mt-4" />
      ) : (
        <div className="flex flex-col items-center gap-2 w-full">
          <GaugeSVG value={value} color={color} />

          <motion.div
            className="text-center"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
          >
            <p
              className="text-sm font-mono font-bold uppercase tracking-widest"
              style={{ color }}
            >
              {label}
            </p>
            <p className="text-xs font-mono text-white/30 mt-0.5">
              Updated daily
            </p>
          </motion.div>

          {/* 30-day mini chart */}
          {history && history.length > 0 && (
            <div className="w-full mt-2">
              <p className="text-xs font-mono text-white/30 uppercase tracking-widest mb-1">
                30-day history
              </p>
              <ResponsiveContainer width="100%" height={50} minWidth={10}>
                <AreaChart data={history} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                  <defs>
                    <linearGradient id="fgGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                      <stop offset="100%" stopColor={color} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="time" hide />
                  <YAxis domain={[0, 100]} hide />
                  <Tooltip content={<FgTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke={color}
                    strokeWidth={1.5}
                    fill="url(#fgGrad)"
                    dot={false}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}
    </div>
  );
}


