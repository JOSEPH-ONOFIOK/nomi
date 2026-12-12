"use client";

import { useSignalMath } from "@/lib/useSignalMath";

// A thin always-scanning telemetry strip for the home hero: live readouts that
// keep re-acquiring a lock, so the landing feels like it's hunting a signal.
export default function SignalStrip() {
  const r = useSignalMath(1, 0);
  return (
    <div className="mt-8 flex max-w-lg items-center gap-4 rounded-full border border-white/10 bg-black/30 px-4 py-2 font-mono text-[10px] tracking-wider text-white/50 backdrop-blur sm:text-[11px]">
      <span className="flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-lime" style={{ boxShadow: "0 0 8px #f0b90b" }} />
        {r.locked ? "LOCKED" : "SCANNING"}
      </span>
      <span className="hidden sm:inline">{r.freq.toFixed(2)} MHz</span>
      <span>SNR {r.snr.toFixed(0)}dB</span>
      <span className="flex-1 text-right text-lime">{r.lock.toFixed(1)}%</span>
      <span className="hidden h-1 w-16 overflow-hidden rounded-full bg-white/10 sm:block">
        <span className="block h-full rounded-full bg-lime transition-[width] duration-75" style={{ width: `${r.lock}%`, boxShadow: "0 0 8px #f0b90b" }} />
      </span>
    </div>
  );
}
