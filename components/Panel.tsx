"use client";
import { cn } from "@/lib/utils";

interface PanelProps {
  children: React.ReactNode;
  className?: string;
  glow?: "green" | "purple" | "amber" | "cyan" | "none";
  noPad?: boolean;
}

const GLOW: Record<string, string> = {
  green:  "border-[#00ff9d]/20 shadow-[0_0_40px_rgba(0,255,157,0.06)]",
  purple: "border-[#a855f7]/20 shadow-[0_0_40px_rgba(168,85,247,0.06)]",
  amber:  "border-[#f59e0b]/20 shadow-[0_0_40px_rgba(245,158,11,0.06)]",
  cyan:   "border-[#06b6d4]/20 shadow-[0_0_40px_rgba(6,182,212,0.06)]",
  none:   "border-white/[0.07]",
};

export function Panel({ children, className, glow = "none", noPad }: PanelProps) {
  return (
    <div
      className={cn(
        "relative rounded-2xl border overflow-hidden",
        "bg-[#0b0b0f]",
        GLOW[glow],
        noPad ? "" : "p-5",
        className
      )}
    >
      {/* Subtle top shine */}
      <div className="absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-white/8 to-transparent pointer-events-none" />
      {children}
    </div>
  );
}


