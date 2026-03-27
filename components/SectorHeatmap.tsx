"use client";
import { motion } from "framer-motion";
import { useSectors } from "@/hooks/useMarketData";
import { fmtCompact } from "@/lib/api";

function heatColor(change: number): { bg: string; text: string; border: string } {
  if (change >= 10) return { bg: "rgba(0,255,65,0.22)",  text: "#00ff41", border: "rgba(0,255,65,0.4)" };
  if (change >= 5)  return { bg: "rgba(0,255,65,0.12)",  text: "#00ff41", border: "rgba(0,255,65,0.2)" };
  if (change >= 2)  return { bg: "rgba(0,179,0,0.09)",   text: "#00b300", border: "rgba(0,179,0,0.2)" };
  if (change >= 0)  return { bg: "rgba(0,92,0,0.07)",    text: "#005c00", border: "rgba(0,92,0,0.15)" };
  if (change >= -2) return { bg: "rgba(255,51,51,0.06)", text: "#ff6666", border: "rgba(255,51,51,0.15)" };
  if (change >= -5) return { bg: "rgba(255,51,51,0.12)", text: "#ff3333", border: "rgba(255,51,51,0.25)" };
  if (change >= -10)return { bg: "rgba(255,0,0,0.15)",   text: "#ff3333", border: "rgba(255,0,0,0.3)" };
  return               { bg: "rgba(204,0,0,0.2)",        text: "#ff2222", border: "rgba(204,0,0,0.4)" };
}

function shortName(name: string): string {
  const map: Record<string, string> = {
    "Layer 1 (L1)": "L1", "Layer 2 (L2)": "L2",
    "Decentralized Finance (DeFi)": "DeFi", "Non-Fungible Tokens (NFT)": "NFTs",
    "Artificial Intelligence (AI)": "AI", "Meme Token": "Memes",
    "Decentralized Exchange (DEX)": "DEX", "Liquid Staking Tokens": "Staking",
    "Real World Assets (RWA)": "RWA", "Gaming (GameFi)": "GameFi",
    "Wrapped-Tokens": "Wrapped", "Stablecoins": "Stables",
  };
  return map[name] ?? (name.length > 12 ? name.slice(0, 11) + "…" : name);
}

export function SectorHeatmap() {
  const { data: sectors, isLoading } = useSectors();

  return (
    <div>
      <h2 className="text-xs font-mono text-white/40 uppercase tracking-widest mb-3">
        Sector Heatmap
      </h2>

      {isLoading ? (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-14 bg-[rgba(0,255,65,0.03)] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
          {sectors?.map((s, i) => {
            const change = s.market_cap_change_24h ?? 0;
            const { bg, text, border } = heatColor(change);
            return (
              <motion.div
                key={s.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.03 }}
                className="p-2 flex flex-col gap-0.5 overflow-hidden cursor-default hover:brightness-110 transition-all"
                style={{ background: bg, border: `1px solid ${border}` }}
              >
                {s.top_3_coins && s.top_3_coins.length > 0 && (
                  <div className="flex gap-0.5 mb-0.5">
                    {s.top_3_coins.slice(0, 3).map((img, idx) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={idx} src={img} alt="" className="w-3 h-3 rounded-full"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                    ))}
                  </div>
                )}
                <p className="text-xs font-mono text-white/60 leading-tight">{shortName(s.name)}</p>
                <p className="text-[13px] font-mono font-bold leading-none tabular-nums" style={{ color: text }}>
                  {change >= 0 ? "+" : ""}{change.toFixed(1)}%
                </p>
                {s.market_cap > 0 && (
                  <p className="text-xs font-mono text-white/20">{fmtCompact(s.market_cap)}</p>
                )}
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}


