"use client";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, Activity, Terminal } from "lucide-react";
import { useLiveClock } from "@/hooks/useLiveClock";
import { useEthGas } from "@/hooks/useEthGas";
import { cn } from "@/lib/utils";

interface HeaderProps {
  terminalMode: boolean;
  onToggleTerminal: () => void;
}

export function Header({ terminalMode, onToggleTerminal }: HeaderProps) {
  const { date, time } = useLiveClock();
  const { data: gas } = useEthGas();

  return (
    <header className="relative z-20 border-b border-white/[0.07] bg-[#07070a]/80 backdrop-blur-xl">
      {/* Accent line */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#00ff9d]/50 to-transparent" />

      <div className="flex items-center justify-between px-5 py-3 gap-4">
        {/* Logo */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative flex-shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#00ff9d]/10 border border-[#00ff9d]/30 flex items-center justify-center">
              <span className="text-[#00ff9d] font-mono font-bold text-lg leading-none">Ƀ</span>
            </div>
            <div className="absolute -inset-1 rounded-2xl bg-[#00ff9d]/8 blur-lg -z-10" />
          </div>
          <div className="min-w-0">
            <h1 className={cn(
              "font-bold text-white leading-none truncate",
              terminalMode ? "font-mono text-sm tracking-widest uppercase" : "text-base tracking-tight"
            )}>
              Crypto Sentiment Terminal
            </h1>
            <p className="text-xs text-[#00ff9d]/50 font-mono tracking-widest uppercase mt-0.5">
              Global Market Intelligence
            </p>
          </div>
        </div>

        {/* ETH Gas */}
        <div className="hidden md:flex items-center gap-2.5 bg-white/[0.04] border border-white/[0.07] rounded-xl px-3 py-2">
          <Zap size={11} className="text-[#f59e0b]/70" />
          <span className="text-xs font-mono text-white/35 uppercase tracking-wider">ETH Gas</span>
          <div className="w-px h-3 bg-white/10" />
          {gas ? (
            <div className="flex items-center gap-2.5">
              <GasChip label="Rapid" value={gas.rapid}    color="#ff5555" />
              <GasChip label="Fast"  value={gas.fast}     color="#f59e0b" />
              <GasChip label="Std"   value={gas.standard} color="#00ff9d" />
            </div>
          ) : (
            <span className="text-xs font-mono text-white/25 animate-pulse">Loading…</span>
          )}
        </div>

        {/* Right */}
        <div className="flex items-center gap-4 flex-shrink-0">
          {/* Live dot */}
          <div className="flex items-center gap-1.5">
            <motion.div
              className="w-2 h-2 rounded-full bg-[#00ff9d]"
              animate={{ opacity: [1, 0.25, 1], scale: [1, 0.75, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            />
            <span className="text-xs font-mono font-semibold text-[#00ff9d] tracking-widest uppercase">
              Live
            </span>
          </div>

          {/* Clock */}
          <div className="hidden sm:flex flex-col items-end">
            <AnimatePresence mode="wait">
              <motion.span
                key={time}
                className="text-sm font-mono text-white tabular-nums"
                initial={{ opacity: 0.5 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.1 }}
              >
                {time}
              </motion.span>
            </AnimatePresence>
            <span className="text-xs font-mono text-white/35">{date}</span>
          </div>

          {/* Terminal toggle */}
          <button
            onClick={onToggleTerminal}
            className={cn(
              "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono transition-all duration-200",
              terminalMode
                ? "bg-[#00ff9d]/12 border-[#00ff9d]/40 text-[#00ff9d]"
                : "bg-white/[0.04] border-white/[0.08] text-white/40 hover:text-white/70 hover:border-white/15"
            )}
          >
            <Terminal size={11} />
            <span className="hidden lg:inline">Terminal</span>
          </button>
        </div>
      </div>
    </header>
  );
}

function GasChip({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-1">
      <span className="text-xs font-mono text-white/25">{label}</span>
      <span className="text-xs font-mono font-semibold tabular-nums" style={{ color }}>{value}</span>
    </div>
  );
}


