"use client";
import { motion } from "framer-motion";
import { ExternalLink, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { useNews } from "@/hooks/useNews";
import { timeAgo } from "@/lib/utils";
import type { NewsItem } from "@/lib/api";

const SENTIMENT_CONFIG = {
  positive: {
    color: "#00ff41",
    bg: "rgba(0,255,65,0.07)",
    border: "rgba(0,255,65,0.2)",
    icon: TrendingUp,
    label: "Bullish",
  },
  negative: {
    color: "#ff3333",
    bg: "rgba(255,51,51,0.07)",
    border: "rgba(255,51,51,0.2)",
    icon: TrendingDown,
    label: "Bearish",
  },
  neutral: {
    color: "#888888",
    bg: "rgba(136,136,136,0.06)",
    border: "rgba(136,136,136,0.15)",
    icon: Minus,
    label: "Neutral",
  },
};

function NewsRow({ item, index }: { item: NewsItem; index: number }) {
  const cfg = SENTIMENT_CONFIG[item.sentiment];
  const Icon = cfg.icon;

  return (
    <motion.a
      href={item.url !== "#" ? item.url : undefined}
      target="_blank"
      rel="noopener noreferrer"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className="group flex items-start gap-2.5 p-2 border border-[rgba(0,255,65,0.07)] transition-colors duration-150 hover:border-white/[0.12] hover:bg-[rgba(0,255,65,0.02)] cursor-pointer"
    >
      <div
        className="flex-shrink-0 mt-0.5 flex items-center gap-1 px-1.5 py-0.5"
        style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}
      >
        <Icon size={8} style={{ color: cfg.color }} />
        <span className="text-xs font-mono font-bold uppercase" style={{ color: cfg.color }}>
          {cfg.label}
        </span>
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-xs font-mono text-[#00ff9d]/75 leading-relaxed line-clamp-2 group-hover:text-[#00ff9d] transition-colors">
          {item.title}
        </p>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-xs font-mono text-white/30">{item.source}</span>
          <span className="text-xs font-mono text-white/15">·</span>
          <span className="text-xs font-mono text-white/25">{timeAgo(item.publishedAt)}</span>
        </div>
      </div>

      {item.url !== "#" && (
        <ExternalLink size={10} className="flex-shrink-0 text-white/15 group-hover:text-white/40 transition-colors mt-0.5" />
      )}
    </motion.a>
  );
}

export function NewsCard() {
  const { data: news, isLoading } = useNews();

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xs font-mono text-white/40 uppercase tracking-widest">
          Market Intelligence
        </h2>
        <div className="flex items-center gap-1">
          <motion.div
            className="w-1.5 h-1.5 bg-[#00ff41]"
            animate={{ opacity: [1, 0.2, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <span className="text-xs font-mono text-white/40 uppercase">Live</span>
        </div>
      </div>

      <div className="flex-1 flex flex-col gap-1 overflow-auto">
        {isLoading
          ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-14 bg-[rgba(0,255,65,0.03)] animate-pulse" />
            ))
          : news?.map((item, i) => (
              <NewsRow key={`${item.title}-${i}`} item={item} index={i} />
            ))}
      </div>
    </div>
  );
}


