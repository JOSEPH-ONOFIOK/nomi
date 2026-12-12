"use client";

import { useSignalMath } from "@/lib/useSignalMath";

// A self-calculating scanner HUD for the story cutscene: a sweeping reticle and
// live telemetry that visibly re-acquires a lock on each portal. `seed` changes
// per chapter to trigger a fresh scan.
export default function SignalScanner({ hue, seed }: { hue: string; seed: number }) {
  const r = useSignalMath(1, seed);
  const pct = r.lock.toFixed(1);

  return (
    <div className="pointer-events-none absolute inset-0 z-20" aria-hidden>
      {/* corner telemetry */}
      <div className="absolute left-4 top-24 font-mono text-[10px] leading-relaxed tracking-wider text-white/55 sm:left-8 sm:top-28 sm:text-[11px]">
        <Row label="FREQ" value={`${r.freq.toFixed(2)} MHz`} hue={hue} />
        <Row label="BEARING" value={`${r.bearing.toFixed(1)}°`} hue={hue} />
        <Row label="RANGE" value={`${r.distance.toFixed(2)} ly`} hue={hue} />
        <Row label="SNR" value={`${r.snr.toFixed(1)} dB`} hue={hue} />
      </div>

      {/* lock meter, top-right under the HUD buttons */}
      <div className="absolute right-4 top-24 w-40 font-mono text-[10px] tracking-wider text-white/55 sm:right-8 sm:top-28 sm:text-[11px]">
        <div className="flex justify-between">
          <span>{r.locked ? "SIGNAL LOCKED" : "ACQUIRING…"}</span>
          <span style={{ color: hue }}>{pct}%</span>
        </div>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full transition-[width] duration-75" style={{ width: `${r.lock}%`, background: hue, boxShadow: `0 0 10px ${hue}` }} />
        </div>
      </div>

      {/* sweeping reticle around the portal */}
      <svg className="absolute left-1/2 top-[38%] h-[min(80vmin,580px)] w-[min(80vmin,580px)] -translate-x-1/2 -translate-y-1/2" viewBox="0 0 200 200">
        <g stroke={hue} fill="none" strokeWidth="0.6" opacity="0.5">
          <circle cx="100" cy="100" r="96" strokeDasharray="2 6" />
          {/* crosshairs */}
          <line x1="100" y1="2" x2="100" y2="18" />
          <line x1="100" y1="182" x2="100" y2="198" />
          <line x1="2" y1="100" x2="18" y2="100" />
          <line x1="182" y1="100" x2="198" y2="100" />
          {/* corner brackets */}
          {[[10,10,0],[190,10,90],[190,190,180],[10,190,270]].map(([x,y,rot],i)=>(
            <path key={i} d="M0 14 L0 0 L14 0" transform={`translate(${x} ${y}) rotate(${rot})`} strokeWidth="1.2" opacity="0.8" />
          ))}
        </g>
        {/* radar sweep */}
        <g transform={`rotate(${r.bearing} 100 100)`}>
          <line x1="100" y1="100" x2="100" y2="6" stroke={hue} strokeWidth="1" opacity="0.7" />
          <circle cx="100" cy="6" r="2" fill={hue} />
        </g>
        {/* lock ring thickens as lock rises */}
        <circle cx="100" cy="100" r="88" fill="none" stroke={hue} strokeWidth={0.4 + (r.lock / 100) * 2} strokeDasharray={`${(r.lock / 100) * 553} 553`} opacity="0.9" style={{ filter: `drop-shadow(0 0 4px ${hue})` }} transform="rotate(-90 100 100)" />
      </svg>
    </div>
  );
}

function Row({ label, value, hue }: { label: string; value: string; hue: string }) {
  return (
    <div className="flex gap-2">
      <span className="w-16 text-white/35">{label}</span>
      <span style={{ color: hue }}>{value}</span>
    </div>
  );
}
