"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { canvasDpr, isLite } from "@/lib/perf";

// Deep space behind every page: three star layers that twinkle and drift at
// different speeds as you scroll, slow nebula clouds, and the odd shooting star.
export default function SpaceBackground() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pathname = usePathname();

  // Mark low-end devices so CSS can drop the costliest effects.
  useEffect(() => {
    if (isLite()) document.documentElement.classList.add("lite");
  }, []);

  // Glitch bursts: flag <html> briefly every few seconds; CSS plays the burst
  // only while the flag is set (see .glitch and .veil-g* in globals.css).
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    const timers: number[] = [];
    const burst = (attr: string, every: number, length: number, first: number) => {
      const fire = () => {
        if (!document.hidden) {
          root.setAttribute(attr, "");
          timers.push(window.setTimeout(() => root.removeAttribute(attr), length));
        }
      };
      timers.push(window.setTimeout(() => { fire(); timers.push(window.setInterval(fire, every)); }, first));
    };
    burst("data-glitch", 4200, 450, 3600);
    burst("data-veil", 5500, 580, 6600);
    return () => {
      timers.forEach((t) => { clearTimeout(t); clearInterval(t); });
      root.removeAttribute("data-glitch");
      root.removeAttribute("data-veil");
    };
  }, []);

  // Pause the CSS animations of any section that is off screen. Dozens of
  // looping glitches, flickers and sweeps otherwise run all the time. This goes
  // through the Web Animations API rather than an attribute on the section:
  // this effect can run before React has hydrated the page, and an attribute
  // React didn't render would be a hydration mismatch.
  useEffect(() => {
    const els = document.querySelectorAll("main > section, main > footer, main > div, footer");
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          for (const a of e.target.getAnimations({ subtree: true })) {
            if (!(a instanceof CSSAnimation)) continue;
            if (e.isIntersecting) {
              if (a.playState === "paused") a.play();
            } else if (a.playState === "running" && a.effect?.getTiming().iterations === Infinity) {
              a.pause(); // only endless loops: one-off entrances still finish normally
            }
          }
        }),
      { rootMargin: "200px 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const TINTS = ["#ffffff", "#ffffff", "#ffffff", "#cfe9ff", "#3ef2ff", "#ff9cf5", "#d4ff8a"];
    type Star = { x: number; y: number; r: number; layer: number; tw: number; ph: number; c: string };
    type Shoot = { x: number; y: number; vx: number; vy: number; life: number };
    let stars: Star[] = [];
    let shoots: Shoot[] = [];
    let lastScroll = -1;
    let w = 0, h = 0, raf = 0, last = 0, lastDraw = 0, nextShoot = 2000;
    const lite = isLite();

    const resize = () => {
      const dpr = canvasDpr(lite ? 1 : 1.5);
      w = window.innerWidth; h = window.innerHeight;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(lite ? 180 : 380, Math.round((w * h) / (lite ? 6000 : 3600)));
      stars = Array.from({ length: n }, () => {
        const layer = Math.random() < 0.6 ? 0 : Math.random() < 0.75 ? 1 : 2;
        return { x: Math.random() * w, y: Math.random() * h, r: [0.5, 0.9, 1.5][layer] * (0.7 + Math.random() * 0.6), layer, tw: 0.5 + Math.random() * 2, ph: Math.random() * 6.28, c: TINTS[(Math.random() * TINTS.length) | 0] };
      });
    };

    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      // Twinkling stars don't need 60fps: draw at ~30, or on scroll.
      const scrolled = window.scrollY !== lastScroll;
      if (!scrolled && t - lastDraw < 32) return;
      lastDraw = t;
      lastScroll = window.scrollY;
      const dt = Math.min(50, t - last); last = t;
      ctx.clearRect(0, 0, w, h);
      const scroll = window.scrollY;
      for (const s of stars) {
        const speed = [0.03, 0.08, 0.16][s.layer];
        const y = (((s.y - scroll * speed) % h) + h) % h;
        const a = reduce ? 0.8 : 0.45 + 0.55 * Math.abs(Math.sin(t * 0.001 * s.tw + s.ph));
        ctx.globalAlpha = a * [0.55, 0.8, 1][s.layer];
        ctx.fillStyle = s.c;
        if (s.layer === 2) {
          ctx.beginPath();
          ctx.arc(s.x, y, s.r, 0, 6.283);
          ctx.fill();
        } else {
          ctx.fillRect(s.x - s.r, y - s.r, s.r * 2, s.r * 2);
        }
        if (s.layer === 2 && a > 0.9) { // sparkle cross on the brightest
          ctx.globalAlpha = (a - 0.9) * 6;
          ctx.fillRect(s.x - s.r * 4, y - 0.4, s.r * 8, 0.8);
          ctx.fillRect(s.x - 0.4, y - s.r * 4, 0.8, s.r * 8);
        }
      }
      if (!reduce) {
        nextShoot -= dt;
        if (nextShoot <= 0) {
          nextShoot = 3500 + Math.random() * 6000;
          const ang = Math.PI * (0.15 + Math.random() * 0.15);
          const v = 0.9 + Math.random() * 0.6;
          shoots.push({ x: Math.random() * w * 0.8, y: Math.random() * h * 0.4, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, life: 1 });
        }
        shoots = shoots.filter((s) => s.life > 0);
        for (const s of shoots) {
          s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt / 900;
          const g = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 160, s.y - s.vy * 160);
          g.addColorStop(0, "#ffffff"); g.addColorStop(0.3, "#3ef2ffaa"); g.addColorStop(1, "transparent");
          ctx.globalAlpha = Math.max(0, s.life);
          ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 160, s.y - s.vy * 160); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    };

    resize();
    window.addEventListener("resize", resize);
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-void" aria-hidden>
      <div className="nebula nebula-a" />
      <div className="nebula nebula-b" />
      <div className="nebula nebula-c" />
      <div className="nebula nebula-d" />
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      {/* a distant planet low on the horizon */}
      <div className="absolute -right-[12vmin] top-[58%] aspect-square w-[34vmin] rounded-full opacity-60 bg-[radial-gradient(circle_at_30%_30%,#3b2a8a,#140e3a_55%,#07051a_75%)] shadow-[inset_-2vmin_-1vmin_4vmin_#000,0_0_6vmin_#7b5cff33]" />
    </div>
  );
}
