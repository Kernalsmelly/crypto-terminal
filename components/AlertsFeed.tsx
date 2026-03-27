"use client";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, TrendingUp, TrendingDown, Zap, Activity } from "lucide-react";
import { useTopCoins } from "@/hooks/useMarketData";
import { useFearGreed } from "@/hooks/useFearGreed";
import { fmt, fmtCompact } from "@/lib/api";
import { cn } from "@/lib/utils";

interface Alert {
  id: string;
  type: "spike" | "drop" | "news" | "gas" | "info";
  message: string;
  value?: string;
  time: Date;
}

const ICONS = {
  spike: TrendingUp,
  drop: TrendingDown,
  news: Activity,
  gas: Zap,
  info: AlertTriangle,
};

const COLORS = {
  spike: "#00ff41",
  drop: "#ff3333",
  news: "#00b300",
  gas: "#00b300",
  info: "#00ff41",
};

function generateAlerts(coins: ReturnType<typeof useTopCoins>["data"], fg: ReturnType<typeof useFearGreed>["data"]): Alert[] {
  const alerts: Alert[] = [];
  const now = new Date();

  if (!coins) return [];

  // Big movers
  coins.slice(0, 20).forEach((coin) => {
    const c = coin.price_change_percentage_24h ?? 0;
    if (c >= 10) {
      alerts.push({
        id: `spike-${coin.id}`,
        type: "spike",
        message: `${coin.symbol.toUpperCase()} surging`,
        value: `+${c.toFixed(1)}% · $${coin.current_price >= 1 ? fmt(coin.current_price) : coin.current_price.toPrecision(3)}`,
        time: new Date(now.getTime() - Math.random() * 300000),
      });
    } else if (c <= -10) {
      alerts.push({
        id: `drop-${coin.id}`,
        type: "drop",
        message: `${coin.symbol.toUpperCase()} tanking`,
        value: `${c.toFixed(1)}% · $${coin.current_price >= 1 ? fmt(coin.current_price) : coin.current_price.toPrecision(3)}`,
        time: new Date(now.getTime() - Math.random() * 300000),
      });
    }
  });

  // Volume spikes (top 5 by volume)
  const topVol = [...coins].sort((a, b) => b.total_volume - a.total_volume).slice(0, 3);
  topVol.forEach((coin) => {
    alerts.push({
      id: `vol-${coin.id}`,
      type: "info",
      message: `${coin.symbol.toUpperCase()} volume`,
      value: fmtCompact(coin.total_volume),
      time: new Date(now.getTime() - Math.random() * 600000),
    });
  });

  // F&G level
  if (fg) {
    const v = parseInt(fg.value);
    if (v >= 80 || v <= 20) {
      alerts.push({
        id: "fg-extreme",
        type: v >= 80 ? "spike" : "drop",
        message: `Market sentiment: ${fg.value_classification}`,
        value: `Score ${fg.value}/100`,
        time: new Date(now.getTime() - 120000),
      });
    }
  }

  return alerts.sort((a, b) => b.time.getTime() - a.time.getTime()).slice(0, 12);
}

export function AlertsFeed() {
  const { data: coins } = useTopCoins(30);
  const { data: fg } = useFearGreed();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  useEffect(() => {
    if (coins) {
      setAlerts(generateAlerts(coins, fg));
    }
  }, [coins, fg]);

  // Auto-scroll
  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      const el = scrollRef.current;
      const scroll = () => {
        if (el.scrollLeft >= el.scrollWidth - el.clientWidth) {
          el.scrollLeft = 0;
        } else {
          el.scrollLeft += 1;
        }
      };
      const id = setInterval(scroll, 40);
      return () => clearInterval(id);
    }
  }, [autoScroll, alerts]);

  if (alerts.length === 0) return null;

  return (
    <div
      className="relative border-t border-white/[0.07] bg-[#0b0b0f] overflow-hidden"
      onMouseEnter={() => setAutoScroll(false)}
      onMouseLeave={() => setAutoScroll(true)}
    >
      {/* Label */}
      <div className="absolute left-0 top-0 bottom-0 z-10 flex items-center px-3 bg-gradient-to-r from-black via-black/90 to-transparent w-24">
        <div className="flex items-center gap-1.5">
          <motion.div
            className="w-1.5 h-1.5 bg-[#00ff41]"
            animate={{ opacity: [1, 0.2, 1] }}
            transition={{ duration: 1.2, repeat: Infinity }}
          />
          <span className="text-xs font-mono text-white/60 uppercase tracking-widest whitespace-nowrap">
            Alerts
          </span>
        </div>
      </div>

      {/* Scrolling ticker */}
      <div
        ref={scrollRef}
        className="flex items-center gap-0 overflow-x-auto scrollbar-hide py-2 pl-24 pr-4 cursor-default"
        style={{ whiteSpace: "nowrap" }}
      >
        {[...alerts, ...alerts].map((alert, i) => {
          const Icon = ICONS[alert.type];
          const color = COLORS[alert.type];
          return (
            <div
              key={`${alert.id}-${i}`}
              className="inline-flex items-center gap-1.5 px-3 border-r border-white/[0.06]"
            >
              <Icon size={9} style={{ color }} />
              <span className="text-xs font-mono" style={{ color: "rgba(0,255,65,0.65)" }}>
                {alert.message}
              </span>
              {alert.value && (
                <span className="text-xs font-mono font-semibold" style={{ color }}>
                  {alert.value}
                </span>
              )}
              <span className="text-xs font-mono text-white/20 ml-1">
                {alert.time.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}


