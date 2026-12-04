"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

const SRC = "/art/banner.png";
const GLITCH_URL = `url(/_next/image?url=${encodeURIComponent(SRC)}&w=1920&q=75)`;

// Glowing gadgets in the art (percent of the banner): shoulder light, eyepiece, magnifier.
const GLOWS = [
  { x: 31.2, y: 46.5, s: 7, c: "#3ef2ff", d: "0s" },
  { x: 72.2, y: 30.5, s: 8, c: "#3ef2ff", d: "1.3s" },
  { x: 70.5, y: 67.5, s: 4, c: "#3ef2ff", d: "2.1s" },
];

// The full crew banner, seen through a tear in the Veil: it rips open on load,
// glitches every few seconds, gadgets pulse, and it drifts with the pointer.
export default function HeroBanner() {
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
      const y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
      el.style.setProperty("--px", x.toFixed(3));
      el.style.setProperty("--py", y.toFixed(3));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <div ref={wrap} className="relative w-full" style={{ ["--px" as string]: 0, ["--py" as string]: 0 }}>
      <div className="veil-open veil-fade relative aspect-[4/5] w-full overflow-hidden sm:aspect-[16/9] lg:aspect-[3/1] lg:min-h-[480px]">
        {/* the art, drifting with the pointer */}
        <div className="absolute -inset-[3%]" style={{ transform: "translate(calc(var(--px) * -1.2%), calc(var(--py) * -1.6%))", transition: "transform .25s ease-out" }}>
          <Image src={SRC} alt="Three Nōmi explorers, the Digger, the Seeker and the Scout, looking back at you through the Veil" fill priority sizes="(min-width:1024px) 100vw, (min-width:640px) 180vw, 260vw" className="object-cover object-[50%_30%]" />
          {GLOWS.map((g) => (
            <span key={g.x} className="gadget absolute rounded-full" style={{ left: `${g.x}%`, top: `${g.y}%`, width: `${g.s}%`, aspectRatio: "1", background: `radial-gradient(circle, ${g.c}cc, ${g.c}33 40%, transparent 70%)`, animationDelay: g.d }} />
          ))}
          <span className="lens absolute left-[48.2%] top-[38.5%] aspect-square w-[15%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full" />
        </div>

        {/* periodic glitch: RGB-split slices of the same art */}
        <div className="veil-glitch veil-g1 pointer-events-none absolute inset-0" style={{ backgroundImage: GLITCH_URL }} />
        <div className="veil-glitch veil-g2 pointer-events-none absolute inset-0" style={{ backgroundImage: GLITCH_URL }} />
        <div className="veil-bar pointer-events-none absolute inset-x-0 h-[6%]" />

        {/* screen texture, and fades into space top and bottom */}
        <div className="scanlines pointer-events-none absolute inset-0 opacity-60" />
        <div className="scan-sweep pointer-events-none absolute inset-x-0 top-0" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/60 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%] bg-gradient-to-t from-black/80 via-black/40 to-transparent" />

        {/* HUD */}
        <div className="pointer-events-none absolute inset-x-0 top-24 mx-auto flex max-w-6xl justify-between px-5 font-mono text-[10px] tracking-[0.25em] sm:top-28">
          <span className="flicker rounded bg-black/50 px-2 py-1 text-cyan">● VEIL-01 ▸ OPEN</span>
          <span className="hidden rounded bg-black/50 px-2 py-1 text-white/70 sm:block">404.0 MHz · THEY CAN SEE YOU</span>
        </div>
      </div>

      {/* the rip flash that plays as the Veil opens */}
      <div className="veil-flash pointer-events-none absolute inset-0" />
    </div>
  );
}
