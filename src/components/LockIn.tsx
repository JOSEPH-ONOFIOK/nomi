"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { spotLabel, waitLabel } from "@/lib/site";
import { createPortal } from "react-dom";

const HUES = ["#3ef2ff", "#ff3df0", "#aaff00", "#7b5cff"];

// A short code per explorer, the same every time for the same handle
function explorerId(handle: string) {
  let h = 2166136261;
  for (const ch of handle.toLowerCase()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return `NMI-${((h >>> 0) % 0xffff).toString(16).toUpperCase().padStart(4, "0")}`;
}

// The moment the last task locks: the screen glitches, a portal rips open,
// stars rush past and "LOCKED IN" slams down with their handle and explorer ID.
export default function LockIn({ handle, spot, wait, onDone }: { handle: string; spot?: number; wait?: number; onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  // warp streaks, then a burst of sparks when the title lands
  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth, h = window.innerHeight;
    c.width = w * dpr; c.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const COLORS = ["#ffffff", "#3ef2ff", "#ff3df0", "#aaff00", "#7b5cff"];
    const stars = Array.from({ length: 260 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random(), c: COLORS[(Math.random() * 5) | 0] }));
    type Spark = { x: number; y: number; vx: number; vy: number; life: number; c: string; s: number };
    let sparks: Spark[] = [];
    let burst = false;
    const t0 = performance.now();
    let raf = 0;

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const t = now - t0;
      ctx.fillStyle = "rgba(7,5,26,0.28)";
      ctx.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, k = Math.max(w, h) * 0.5;
      // speed ramps up, peaks as the portal opens, then settles to a drift
      const v = t < 1100 ? 0.004 + (t / 1100) ** 2 * 0.05 : 0.004 + Math.max(0, 0.05 - (t - 1100) / 20000);
      ctx.lineCap = "round";
      for (const s of stars) {
        const pz = s.z;
        s.z -= v;
        if (s.z <= 0.02) { s.x = Math.random() * 2 - 1; s.y = Math.random() * 2 - 1; s.z = 1; continue; }
        const x0 = cx + (s.x / pz) * k * 0.5, y0 = cy + (s.y / pz) * k * 0.5;
        const x1 = cx + (s.x / s.z) * k * 0.5, y1 = cy + (s.y / s.z) * k * 0.5;
        ctx.globalAlpha = Math.min(1, (1 - s.z) * 1.5);
        ctx.strokeStyle = s.c;
        ctx.lineWidth = (1 - s.z) * 2.8;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      }
      if (!burst && t > 1150) {
        burst = true;
        sparks = Array.from({ length: 160 }, () => {
          const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 9;
          return { x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c: COLORS[(Math.random() * 5) | 0], s: 1 + Math.random() * 3 };
        });
      }
      for (const p of sparks) {
        p.x += p.vx; p.y += p.vy; p.vx *= 0.965; p.vy = p.vy * 0.965 + 0.06; p.life -= 0.011;
        if (p.life <= 0) continue;
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.c;
        ctx.fillRect(p.x, p.y, p.s, p.s);
      }
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Escape closes; focus the button once it appears
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onDone();
    window.addEventListener("keydown", onKey);
    const f = setTimeout(() => button.current?.focus({ preventScroll: true }), 2300);
    return () => { window.removeEventListener("keydown", onKey); clearTimeout(f); };
  }, [onDone]);

  const ring = (a: number, b: number) => `radial-gradient(circle, transparent ${a}%, #000 ${a + 1}%, #000 ${b}%, transparent ${b + 1}%)`;

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`Locked in, @${handle}`} onClick={onDone} className="li-root fixed inset-0 z-[200] flex items-center justify-center overflow-hidden">
      <div className="li-backdrop absolute inset-0 bg-void/90 backdrop-blur-md" />
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden />

      {/* glitch bars on entry */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        {[12, 31, 47, 64, 82].map((top, i) => (
          <span key={top} className="li-bar absolute inset-x-0" style={{ top: `${top}%`, height: `${3 + (i % 3) * 3}%`, background: HUES[i % 4], animationDelay: `${i * 45}ms` }} />
        ))}
      </div>

      <div className="li-shake relative flex flex-col items-center px-6 text-center">
        {/* the portal */}
        <div className="li-portal relative aspect-square w-[min(70vmin,460px)]" aria-hidden>
          <div className="spin absolute inset-0 rounded-full" style={{ animationDuration: "3s", background: "conic-gradient(from 0deg,#3ef2ff,#7b5cff,#ff3df0,#aaff00,#3ef2ff)", WebkitMask: ring(64, 71), mask: ring(64, 71), filter: "drop-shadow(0 0 24px #7b5cff)" }} />
          <div className="spin-rev absolute inset-[6%] rounded-full opacity-80" style={{ animationDuration: "5s", background: "repeating-conic-gradient(#3ef2ff 0 3deg, transparent 3deg 14deg)", WebkitMask: ring(68, 70), mask: ring(68, 70) }} />
          <div className="absolute inset-[24%] rounded-full bg-[radial-gradient(circle,#3ef2ff44,#7b5cff22_50%,transparent_70%)]" />
          <div className="li-logo absolute inset-[34%] overflow-hidden rounded-full border-[4px] border-black shadow-[0_0_0_3px_#aaff00,0_0_50px_#aaff00]">
            <Image src="/art/logo.png" alt="" fill sizes="160px" className="object-cover" />
          </div>
          <span className="li-wave absolute inset-[20%] rounded-full border-[3px] border-white" />
        </div>

        {/* the slam */}
        <h2 className="li-title comic -mt-[12vmin] text-[clamp(3.2rem,12vw,7.5rem)] leading-none">
          <span className="glitch" data-text="LOCKED IN">LOCKED IN</span>
        </h2>
        <p className="li-handle mt-3 font-display text-2xl text-lime sm:text-3xl" style={{ textShadow: "0 0 18px #aaff0099" }}>@{handle}</p>
        <p className="li-id mt-2 font-mono text-xs tracking-[0.35em] text-white/60">{spot ? <>EXPLORER {spotLabel(spot)} · ON THE LIST</> : wait ? <>WAITLIST {waitLabel(wait)} · YOU&apos;RE NEXT IN LINE</> : <>EXPLORER ID · {explorerId(handle)} · ON THE LIST</>}</p>

        <div className="mt-5 flex items-end gap-2" aria-hidden>
          {HUES.map((c, i) => (
            <span key={c} className="li-meter w-7 rounded-sm border-2 border-black" style={{ height: 14 + i * 9, background: c, boxShadow: `0 0 16px ${c}`, animationDelay: `${1.45 + i * 0.12}s` }} />
          ))}
        </div>

        <button
          ref={button}
          onClick={(e) => {
            e.stopPropagation();
            onDone();
          }}
          className="li-cta fx-btn ink mt-8 rounded-full bg-magenta px-7 py-3 font-display text-lg text-black shadow-[0_0_30px_#ff3df088]"
        >
          Decode the signal
        </button>
        <p className="li-cta mt-3 font-mono text-[10px] tracking-[0.3em] text-white/35">THE RECEIVER IS UNLOCKED</p>
      </div>
    </div>,
    document.body,
  );
}
