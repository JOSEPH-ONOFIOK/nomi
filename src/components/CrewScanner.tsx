"use client";

import Image from "next/image";
import { useState } from "react";
import { nomis } from "@/lib/site";

const CYCLE_MS = 4500;
const freq = (i: number) => (212.4 + i * 97.3).toFixed(1);
const optimized = (src: string) => `/_next/image?url=${encodeURIComponent(src)}&w=828&q=75`;

// The crew as a signal scanner: one Nōmi on the big holo screen at a time,
// switching with a glitch. It cycles on its own (paused on hover) and the
// channel buttons tune straight to anyone.
export default function CrewScanner() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = nomis[active];
  const next = () => setActive((a) => (a + 1) % nomis.length);

  return (
    <div
      className="grid gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-x-14 lg:gap-y-8"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      style={{ ["--accent" as string]: n.accent }}
    >
      {/* ---- heading (first on phones; top-left on desktop) ---- */}
      <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
        <p className="font-mono text-xs tracking-[0.25em] text-cyan">CREW // 5 SIGNALS LOCKED</p>
        <h2 className="comic mt-3 text-4xl sm:text-6xl">
          <span className="glitch" data-text="Meet the Nōmi.">Meet the Nōmi.</span>
        </h2>
      </div>

      {/* ---- the screen ---- */}
      <div className="relative mx-auto w-full max-w-[460px] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
        {/* radar rings behind */}
        <div className="pointer-events-none absolute -inset-[8%] rounded-full opacity-60" aria-hidden>
          <div className="spin absolute inset-0 rounded-full" style={{ animationDuration: "6s", background: "conic-gradient(from 0deg, transparent 0 75%, var(--accent) 100%)", WebkitMask: "radial-gradient(circle, transparent 58%, #000 59%, #000 70.5%, transparent 71%)", mask: "radial-gradient(circle, transparent 58%, #000 59%, #000 70.5%, transparent 71%)", transition: "background .4s" }} />
          <div className="absolute inset-[6%] rounded-full border border-dashed border-white/15" />
          <div className="absolute inset-[18%] rounded-full border border-white/10" />
        </div>

        <div className="crew-screen relative aspect-square overflow-hidden rounded-[2rem] bg-black" style={{ boxShadow: `0 0 0 3px #000, 0 0 0 5px ${n.accent}88, 0 0 60px ${n.accent}55` }}>
          <div key={active} className="crew-in absolute inset-0">
            <Image src={n.img} alt={n.name} fill priority={active === 0} sizes="(min-width:1024px) 460px, 90vw" className="object-cover" />
            {/* RGB-split ghosts that flash on each switch */}
            <div className="crew-ghost crew-ghost-a absolute inset-0" style={{ backgroundImage: `url(${optimized(n.img)})` }} />
            <div className="crew-ghost crew-ghost-b absolute inset-0" style={{ backgroundImage: `url(${optimized(n.img)})` }} />
          </div>
          <div className="scanlines pointer-events-none absolute inset-0" />
          <div className="scan-sweep pointer-events-none absolute inset-x-0 top-0" />
          <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_60px_10px_#000c]" />
          {/* HUD */}
          <span className="absolute left-4 top-4 rounded-full bg-black/70 px-2.5 py-1 font-mono text-[10px] tracking-[0.2em] text-white/80">
            <span className="blink mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ background: n.accent }} />
            SIG·0{active + 1} LIVE
          </span>
          <span className="absolute right-4 top-4 rounded-full bg-black/70 px-2.5 py-1 font-mono text-[10px] tracking-[0.2em]" style={{ color: n.accent }}>
            {freq(active)} MHz
          </span>
          {["left-3 top-3 border-l-2 border-t-2", "right-3 top-3 border-r-2 border-t-2", "left-3 bottom-3 border-l-2 border-b-2", "right-3 bottom-3 border-r-2 border-b-2"].map((c) => (
            <span key={c} className={`pointer-events-none absolute h-6 w-6 ${c}`} style={{ borderColor: n.accent }} />
          ))}
        </div>
      </div>

      {/* ---- the readout ---- */}
      <div className="lg:col-start-1 lg:row-start-2 lg:self-start">
        <div className="rounded-2xl border-2 border-white/10 bg-[#0b0820]/70 p-5 backdrop-blur-sm">
          <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.25em] text-white/40">
            <span>NOW RECEIVING</span>
            <span>CH 0{active + 1} / 0{nomis.length}</span>
          </div>
          <p key={active} className="glitch-in comic mt-2 text-5xl leading-none sm:text-6xl" aria-live="polite">
            <span className="glitch" data-text={n.name} style={{ color: n.accent }}>
              {n.name}
            </span>
          </p>
          {/* live waveform in the crew member's colour */}
          <svg viewBox="0 0 300 30" className="mt-4 h-7 w-full" preserveAspectRatio="none" aria-hidden>
            <path d="M0 15 Q 7.5 2 15 15 T 30 15 T 45 15 T 60 15 T 75 15 T 90 15 T 105 15 T 120 15 T 135 15 T 150 15 T 165 15 T 180 15 T 195 15 T 210 15 T 225 15 T 240 15 T 255 15 T 270 15 T 285 15 T 300 15" fill="none" stroke={n.accent} strokeWidth="2" className="wave-run" style={{ filter: `drop-shadow(0 0 4px ${n.accent})` }} />
          </svg>
          {/* progress to the next channel; the bar's animation ending is what advances it */}
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
            <div key={active} className="crew-progress h-full rounded-full" style={{ background: n.accent, animationDuration: `${CYCLE_MS}ms`, animationPlayState: paused ? "paused" : "running" }} onAnimationEnd={next} />
          </div>
        </div>

        {/* channel buttons */}
        <div className="mt-5 grid grid-cols-5 gap-2 sm:gap-3" role="group" aria-label="Choose a crew member">
          {nomis.map((m, i) => (
            <button
              key={m.name}
              onClick={() => setActive(i)}
              aria-pressed={i === active}
              aria-label={m.name}
              className={`fx-btn relative aspect-square overflow-hidden rounded-xl border-2 bg-black transition ${i === active ? "scale-105" : "border-white/10 opacity-55 grayscale-[.5] hover:opacity-100 hover:grayscale-0"}`}
              style={i === active ? { borderColor: m.accent, boxShadow: `0 0 18px ${m.accent}88` } : undefined}
            >
              <Image src={m.img} alt="" fill sizes="96px" className="object-cover" />
              <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1 font-mono text-[8px] tracking-wider text-white/80 sm:text-[9px]">0{i + 1}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
