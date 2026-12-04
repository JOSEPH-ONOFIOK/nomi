"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { canvasDpr, isLite } from "@/lib/perf";
import { roadmap } from "@/lib/site";

const HUES = ["#3ef2ff", "#ff3df0", "#aaff00", "#7b5cff"];
const N = roadmap.length;

// Scroll-driven warp jump: the screen pins, stars streak past and you fly
// through one portal per phase. Each stop glitches in as you pass through.
export default function WarpRoadmap() {
  const outer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const speed = useRef(0);
  const [t, setT] = useState(0); // 0..N

  // scroll progress
  useEffect(() => {
    const el = outer.current;
    if (!el) return;
    let raf = 0;
    let last = 0;
    const update = () => {
      const r = el.getBoundingClientRect();
      const span = r.height - window.innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / span));
      const next = p * N;
      speed.current = Math.min(1, speed.current + Math.abs(next - last) * 6);
      last = next;
      setT(next);
    };
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, []);

  // warp stars
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    type S = { x: number; y: number; z: number; c: string };
    const COLORS = ["#ffffff", "#ffffff", "#3ef2ff", "#ff3df0", "#aaff00"];
    const stars: S[] = Array.from({ length: isLite() ? 200 : 360 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random(), c: COLORS[(Math.random() * COLORS.length) | 0] }));
    let raf = 0;
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(c);

    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (!visible) return;
      const dpr = canvasDpr(isLite() ? 1 : 1.5);
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (c.width !== w * dpr) { c.width = w * dpr; c.height = h * dpr; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "rgba(7,5,26,0.35)";
      ctx.fillRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      speed.current *= 0.94;
      const v = reduce ? 0 : 0.0025 + speed.current * 0.05;
      ctx.lineCap = "round";
      for (const s of stars) {
        const pz = s.z;
        s.z -= v;
        if (s.z <= 0.02) { s.x = Math.random() * 2 - 1; s.y = Math.random() * 2 - 1; s.z = 1; continue; }
        const k = 0.5 * Math.max(w, h);
        const x0 = cx + (s.x / pz) * k * 0.5;
        const y0 = cy + (s.y / pz) * k * 0.5;
        const x1 = cx + (s.x / s.z) * k * 0.5;
        const y1 = cy + (s.y / s.z) * k * 0.5;
        if (x1 < -50 || x1 > w + 50 || y1 < -50 || y1 > h + 50) { s.z = 0; continue; }
        ctx.strokeStyle = s.c;
        ctx.globalAlpha = Math.min(1, (1 - s.z) * 1.4);
        ctx.lineWidth = (1 - s.z) * 2.6;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  const active = Math.min(N - 1, Math.floor(t));
  const local = t - active;
  const cardVisible = local > 0.04 && (local < 0.9 || active === N - 1);
  const stop = roadmap[active];
  const hue = HUES[active];

  return (
    <div ref={outer} style={{ height: `${N * 55 + 100}svh` }} className="relative">
      <div className="sticky top-0 h-svh overflow-hidden">
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden />

        {/* portals — each one rushes toward you, you pass through, it's gone */}
        {roadmap.map((r, i) => {
          const d = t - i; // <0 ahead, 0..1 arriving/passing, >1 behind
          const scale = Math.exp(d * 2.3) * 0.32;
          const op = d < -1.6 ? 0 : d < -0.7 ? (d + 1.6) / 0.9 : d > 1.15 ? 0 : d > 0.75 ? 1 - (d - 0.75) / 0.4 : 1;
          if (op <= 0) return null;
          const c = HUES[i];
          return (
            <div key={r.phase} className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[min(80vmin,720px)]" style={{ transform: `translate(-50%,-50%) scale(${scale})`, opacity: op, zIndex: 10 - i }}>
              <div className="spin absolute inset-0 rounded-full" style={{ animationDuration: `${7 + i * 2}s`, background: `conic-gradient(from ${i * 40}deg, ${c}, transparent 25%, ${c} 50%, transparent 75%, ${c})`, WebkitMask: "radial-gradient(circle, transparent 64%, #000 65%, #000 71%, transparent 72%)", mask: "radial-gradient(circle, transparent 64%, #000 65%, #000 71%, transparent 72%)", filter: `drop-shadow(0 0 18px ${c})` }} />
              <div className="spin-rev absolute inset-[4%] rounded-full opacity-70" style={{ animationDuration: "20s", background: `repeating-conic-gradient(${c} 0 2deg, transparent 2deg 12deg)`, WebkitMask: "radial-gradient(circle, transparent 69%, #000 70%, #000 71%, transparent 72%)", mask: "radial-gradient(circle, transparent 69%, #000 70%, #000 71%, transparent 72%)" }} />
              <div className="absolute inset-[18%] rounded-full" style={{ background: `radial-gradient(circle, ${c}22, transparent 70%)` }} />
              {d < 0.15 && (
                <span className="absolute inset-0 flex items-center justify-center font-display text-[18vmin] leading-none text-white/10" style={{ WebkitTextStroke: `2px ${c}` }}>
                  {r.phase}
                </span>
              )}
            </div>
          );
        })}

        {/* HUD */}
        <div className="absolute inset-x-0 top-0 z-30 mx-auto flex max-w-6xl items-start justify-between px-5 pt-24 font-mono text-[10px] tracking-[0.12em] text-white/60 sm:pt-28 sm:text-[11px] sm:tracking-[0.2em]">
          <div>
            <div className="whitespace-nowrap text-white/40">THE ROUTE // WARP</div>
            <div className="mt-1 whitespace-nowrap" style={{ color: hue }}>STOP {stop.phase} OF 0{N}</div>
          </div>
          <div className="flex gap-1.5" aria-hidden>
            {roadmap.map((r, i) => (
              <span key={r.phase} className="h-1.5 w-6 rounded-full border border-black sm:w-12" style={{ background: i < active || (i === active && local > 0.04) ? HUES[i] : "#ffffff22", boxShadow: i === active ? `0 0 10px ${HUES[i]}` : "none" }} />
            ))}
          </div>
        </div>

        {/* active stop */}
        <div className="absolute inset-0 z-20 flex items-center justify-center px-5">
          {cardVisible && (
            <div key={stop.phase} className="glitch-in w-full max-w-md">
              <div className="ink relative rounded-3xl bg-[#0b0820]/85 p-6 backdrop-blur-md sm:p-8" style={{ boxShadow: `0 0 0 3px #000, 0 0 40px ${hue}55, inset 0 0 30px ${hue}18` }}>
                <div className="scanlines pointer-events-none absolute inset-0 rounded-3xl" />
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs tracking-[0.25em]" style={{ color: hue }}>STOP {stop.phase}</p>
                    <h3 className="comic mt-1 text-4xl leading-none sm:text-5xl">{stop.place}</h3>
                    <p className="mt-2 font-bold text-white/60">{stop.title}</p>
                  </div>
                  {stop.now && (
                    <div className="flex shrink-0 flex-col items-center">
                      <Image src="/art/logo.png" alt="" width={46} height={46} className="rounded-full border-[3px] border-black shadow-[0_0_16px_#aaff00]" />
                      <span className="mt-1.5 font-mono text-[10px] tracking-widest text-lime">YOU ARE HERE</span>
                    </div>
                  )}
                </div>
                <ul className="mt-5 space-y-2">
                  {stop.items.map((it) => (
                    <li key={it} className="flex items-start gap-3 text-[15px] text-white/85">
                      <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rotate-45 border-2 border-black" style={{ background: stop.now ? hue : "transparent", boxShadow: `0 0 8px ${hue}` }} aria-hidden />
                      {it}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* scroll cue */}
        <div className="absolute inset-x-0 bottom-6 z-30 text-center font-mono text-[11px] tracking-[0.3em] text-white/40">
          {t < N - 0.05 ? "SCROLL TO JUMP ↓" : "END OF KNOWN SPACE"}
        </div>
      </div>
    </div>
  );
}
