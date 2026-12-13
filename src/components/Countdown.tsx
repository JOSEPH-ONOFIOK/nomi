"use client";

import { useEffect, useState } from "react";
import { MINT_AT } from "@/lib/chain";

const target = new Date(MINT_AT).getTime();
const pad = (n: number) => String(n).padStart(2, "0");

export default function Countdown({ className = "" }: { className?: string }) {
  // Compute on mount (not during render) so SSR and first client paint agree.
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setLeft(Math.max(0, target - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  if (left === null) return <div className={className} aria-hidden style={{ minHeight: 56 }} />;

  if (left <= 0) {
    return <p className={`font-display text-xl text-lime ${className}`}>Mint is live — claim now.</p>;
  }

  const s = Math.floor(left / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const units = [
    ...(d > 0 ? [[d, "D"] as const] : []),
    [h, "H"] as const,
    [m, "M"] as const,
    [sec, "S"] as const,
  ];

  return (
    <div className={className}>
      <p className="mb-2 font-mono text-[10px] tracking-[0.25em] text-white/40">MINT OPENS IN</p>
      <div className="flex gap-2">
        {units.map(([val, label]) => (
          <div key={label} className="flex min-w-[52px] flex-col items-center rounded-xl border-2 border-lime/40 bg-black/40 px-2.5 py-1.5">
            <span className="font-display text-2xl leading-none text-lime tabular-nums drop-shadow-[0_0_12px_#f0b90b55]">{pad(val)}</span>
            <span className="mt-1 font-mono text-[9px] tracking-[0.2em] text-white/35">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
