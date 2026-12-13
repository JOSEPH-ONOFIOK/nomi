"use client";

import { useReadContract } from "wagmi";
import { CLAIM_ADDRESS, NYRO_CLAIM_ABI, claimLive } from "@/lib/chain";
import { site } from "@/lib/site";

const fmt = (n: number) => n.toLocaleString("en-US");

export default function ClaimProgress() {
  const { data } = useReadContract({
    address: claimLive ? (CLAIM_ADDRESS as `0x${string}`) : undefined,
    abi: NYRO_CLAIM_ABI,
    functionName: "progress",
    query: { enabled: claimLive, refetchInterval: 10_000 }, // live-ish poll
  });

  const tuple = (data as readonly bigint[] | undefined) ?? [];
  const num = (v: bigint | undefined) => (v === undefined ? 0 : Number(v));
  // Fall back to the site caps before the contract sets them.
  const gtdCap = num(tuple[1]) || site.listCap;
  const fcfsCap = num(tuple[3]) || site.waitlistCap;

  return (
    <div className="mt-4 space-y-3 rounded-2xl border-2 border-white/12 bg-black/35 p-4 backdrop-blur-sm">
      <p className="font-mono text-[10px] tracking-[0.2em] text-white/40">LIVE CLAIMS</p>
      <Bar label="GTD · FREE" taken={num(tuple[0])} cap={gtdCap} color="#f0b90b" />
      <Bar label="FCFS · WAITLIST" taken={num(tuple[2])} cap={fcfsCap} color="#ff8a3d" />
      {!claimLive && <p className="font-mono text-[10px] tracking-[0.15em] text-white/30">Claims open at mint · {site.mintDate}</p>}
    </div>
  );
}

function Bar({ label, taken, cap, color }: { label: string; taken: number; cap: number; color: string }) {
  const pct = cap ? Math.min(100, (taken / cap) * 100) : 0;
  const full = cap > 0 && taken >= cap;
  return (
    <div>
      <div className="flex items-baseline justify-between font-mono text-[10px] tracking-[0.15em] sm:text-[11px]">
        <span style={{ color }}>{label}</span>
        <span className={full ? "font-bold" : "text-white/55"} style={full ? { color } : undefined}>
          {full ? <>ALL {fmt(cap)} CLAIMED</> : <><span className="font-bold" style={{ color }}>{fmt(taken)}</span> / {fmt(cap)}</>}
        </span>
      </div>
      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full border-2 border-black bg-white/[.06] shadow-[0_0_0_1px_#ffffff14]">
        <div className="h-full rounded-full transition-[width] duration-700 ease-out"
          style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}, ${color}cc)`, boxShadow: `0 0 12px ${color}99` }} />
      </div>
    </div>
  );
}
