"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { canvasDpr, isLite } from "@/lib/perf";

// A living portal: spinning energy rings, particles spiralling into the rim,
// and a glimpse of the other side through the middle (parallax on pointer move).
export default function Portal({ src, alt, focus = "50% 35%" }: { src: string; alt: string; focus?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  // pointer parallax
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) / r.width;
      const y = (e.clientY - (r.top + r.height / 2)) / r.height;
      el.style.setProperty("--px", `${Math.max(-1, Math.min(1, x))}`);
      el.style.setProperty("--py", `${Math.max(-1, Math.min(1, y))}`);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // particles spiralling inward
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const COLORS = ["#3ef2ff", "#ff3df0", "#aaff00", "#ffffff", "#7b5cff"];
    type P = { a: number; r: number; v: number; s: number; c: string };
    const ps: P[] = [];
    const spawn = (p?: P): P => {
      const n = p ?? ({} as P);
      n.a = Math.random() * Math.PI * 2;
      n.r = 1.25 + Math.random() * 0.55; // in units of portal radius
      n.v = 0.002 + Math.random() * 0.004;
      n.s = 0.6 + Math.random() * 1.8;
      n.c = COLORS[(Math.random() * COLORS.length) | 0];
      return n;
    };
    for (let i = 0, n = isLite() ? 80 : 150; i < n; i++) ps.push(spawn());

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
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const R = Math.min(w, h) * 0.34;
      ctx.globalCompositeOperation = "lighter";
      for (const p of ps) {
        const pa = p.a;
        const pr = p.r;
        p.a += p.v * (2.2 / p.r);
        p.r -= 0.0016 * p.s;
        if (p.r < 0.98) spawn(p);
        const x0 = cx + Math.cos(pa) * pr * R;
        const y0 = cy + Math.sin(pa) * pr * R * 0.96;
        const x1 = cx + Math.cos(p.a) * p.r * R;
        const y1 = cy + Math.sin(p.a) * p.r * R * 0.96;
        const fade = Math.min(1, (1.8 - p.r) * 1.6) * Math.min(1, (p.r - 0.98) * 8);
        ctx.strokeStyle = p.c;
        ctx.globalAlpha = Math.max(0, fade) * 0.9;
        ctx.lineWidth = p.s;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1 + (x1 - x0) * 3, y1 + (y1 - y0) * 3);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  const ring = (a: number, b: number, c: number, d: number) => `radial-gradient(circle, transparent ${a}%, #000 ${b}%, #000 ${c}%, transparent ${d}%)`;

  return (
    <div ref={wrap} className="relative aspect-square w-full select-none" style={{ ["--px" as string]: 0, ["--py" as string]: 0 }}>
      <div className="breathe absolute inset-[8%] rounded-full bg-[radial-gradient(circle,#7b5cff66_0%,#ff3df033_45%,transparent_70%)] blur-2xl" />
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden />
      <div className="spin absolute inset-[13%] rounded-full opacity-90 blur-[2px]" style={{ animationDuration: "9s", background: "conic-gradient(from 0deg,#3ef2ff,#7b5cff,#ff3df0,#aaff00,#3ef2ff)", WebkitMask: ring(62, 63, 70, 71), mask: ring(62, 63, 70, 71) }} />
      <div className="spin-rev absolute inset-[11%] rounded-full opacity-70" style={{ animationDuration: "14s", background: "conic-gradient(from 90deg,transparent 0 20%,#3ef2ff 25%,transparent 30% 55%,#ff3df0 60%,transparent 66% 85%,#aaff00 90%,transparent 95%)", WebkitMask: ring(66, 67, 69, 70), mask: ring(66, 67, 69, 70) }} />
      <div className="spin absolute inset-[6%] rounded-full opacity-40" style={{ animationDuration: "26s", background: "repeating-conic-gradient(#fff 0 1deg, transparent 1deg 9deg)", WebkitMask: ring(68, 69, 70, 71), mask: ring(68, 69, 70, 71) }} />
      <div className="absolute inset-[22%] overflow-hidden rounded-full border-[4px] border-black shadow-[0_0_0_3px_#3ef2ff,0_0_60px_#3ef2ffaa,inset_0_0_50px_#000]">
        <div className="absolute -inset-[12%]" style={{ transform: "translate(calc(var(--px) * -5%), calc(var(--py) * -5%)) scale(1.05)", transition: "transform .2s ease-out" }}>
          <Image src={src} alt={alt} fill priority sizes="(min-width:1024px) 30vw, 70vw" className="object-cover" style={{ objectPosition: focus }} />
        </div>
        <div className="spin pointer-events-none absolute -inset-1/4 opacity-40 mix-blend-screen" style={{ animationDuration: "18s", background: "conic-gradient(from 0deg, transparent, #7b5cff55, transparent 30%, #3ef2ff44, transparent 60%, #ff3df044, transparent)" }} />
        <div className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_60px_25px_#07051acc]" />
        <div className="scanlines pointer-events-none absolute inset-0 opacity-60" />
      </div>
    </div>
  );
}
