"use client";
import { useState, useEffect } from "react";
import { SWRConfig } from "swr";

import { Header }          from "@/components/Header";
import { MetricsStrip }    from "@/components/MetricsStrip";
import { SentimentChart }  from "@/components/SentimentChart";
import { CrossMarket }     from "@/components/CrossMarket";
import { LongConditions }  from "@/components/LongConditions";
import { FearGreedGauge }  from "@/components/FearGreedGauge";
import { TopMovers }       from "@/components/TopMovers";
import { NewsCard }        from "@/components/NewsCard";
import { DefiTVL }         from "@/components/DefiTVL";
import { SectorHeatmap }   from "@/components/SectorHeatmap";
import { OnChainMetrics }  from "@/components/OnChainMetrics";
import { FlowsPanel }      from "@/components/FlowsPanel";
import { StablecoinPulse } from "@/components/StablecoinPulse";
import { OptionsPanel }    from "@/components/OptionsPanel";
import { AlertsFeed }      from "@/components/AlertsFeed";
import { Panel }           from "@/components/Panel";
import { cn }              from "@/lib/utils";

export default function Dashboard() {
  const [mounted, setMounted] = useState(false);
  const [terminalMode, setTerminalMode] = useState(false);

  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return (
    <SWRConfig value={{
      revalidateOnFocus: false,
      shouldRetryOnError: true,
      errorRetryCount: 3,
      errorRetryInterval: 10_000,
    }}>
      <div className={cn(
        "min-h-screen flex flex-col overflow-x-hidden",
        "bg-[#060608] text-white",
        terminalMode && "font-mono"
      )}>

        {/* Ambient glows */}
        <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
          <div className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-[#00ff9d]/[0.025] blur-[130px]" />
          <div className="absolute top-1/3 -right-60 w-[700px] h-[700px] rounded-full bg-[#a855f7]/[0.025] blur-[150px]" />
          <div className="absolute bottom-0 left-1/3 w-[600px] h-[500px] rounded-full bg-[#06b6d4]/[0.02] blur-[130px]" />
        </div>

        {terminalMode && (
          <div
            className="pointer-events-none fixed inset-0 z-50 opacity-[0.025]"
            style={{
              backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,0.15) 0px, transparent 1px, transparent 2px)",
              backgroundSize: "100% 3px",
            }}
          />
        )}

        <Header terminalMode={terminalMode} onToggleTerminal={() => setTerminalMode(p => !p)} />

        <div className="border-b border-white/[0.06]">
          <MetricsStrip />
        </div>

        <main className="flex-1 p-5 max-w-[1920px] w-full mx-auto">
          <div className="grid grid-cols-12 gap-4">

            {/* ── Row 1: Long Conditions + Fear & Greed ───────────── */}
            <Panel glow="green" className="col-span-12 lg:col-span-8 h-[215px]">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs font-mono text-white/35 uppercase tracking-widest">Long Conditions</span>
                <div className="h-px flex-1 bg-white/[0.05]" />
                <span className="text-[10px] font-mono text-white/20">6 signals · live</span>
              </div>
              <LongConditions />
            </Panel>

            <Panel glow="purple" className="col-span-12 lg:col-span-4 h-[215px]">
              <FearGreedGauge />
            </Panel>

            {/* ── Row 2: Chart + Top Movers ───────────────────────── */}
            <Panel glow="cyan" className="col-span-12 lg:col-span-8 h-[360px]">
              <SentimentChart />
            </Panel>

            <Panel glow="green" className="col-span-12 lg:col-span-4 h-[360px]">
              <TopMovers />
            </Panel>

            {/* ── Row 3: Cross-Market (full width) ────────────────── */}
            <Panel className="col-span-12">
              <CrossMarket />
            </Panel>

            {/* ── Row 4: DeFi TVL + Sector Heatmap + News ─────────── */}
            <Panel glow="cyan" className="col-span-12 lg:col-span-4">
              <DefiTVL />
            </Panel>

            <Panel glow="amber" className="col-span-12 lg:col-span-4">
              <SectorHeatmap />
            </Panel>

            <Panel className="col-span-12 lg:col-span-4">
              <NewsCard />
            </Panel>

            {/* ── Row 5: Flows + Stablecoin + Options ─────────────── */}
            <Panel glow="green" className="col-span-12 lg:col-span-5 h-[280px]">
              <FlowsPanel />
            </Panel>

            <Panel className="col-span-12 lg:col-span-3 h-[280px]">
              <StablecoinPulse />
            </Panel>

            <Panel glow="purple" className="col-span-12 lg:col-span-4 h-[280px]">
              <OptionsPanel />
            </Panel>

            {/* ── Row 6: On-Chain Metrics (full width) ────────────── */}
            <Panel glow="cyan" className="col-span-12 h-[240px]">
              <OnChainMetrics />
            </Panel>

          </div>
        </main>

        <AlertsFeed />

        <footer className="border-t border-white/[0.06] px-5 py-3 flex items-center justify-between">
          <span className="text-[10px] font-mono text-white/20">
            Data · CoinGecko · Alternative.me · DefiLlama · Yahoo Finance · Binance · Deribit
          </span>
          <span className="text-[10px] font-mono text-white/20">
            Auto-refresh 45s
          </span>
        </footer>

      </div>
    </SWRConfig>
  );
}
