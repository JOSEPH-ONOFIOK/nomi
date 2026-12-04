"use client";

import { useLayoutEffect, useRef } from "react";
import { transmission } from "@/lib/site";

// Full-screen "decoding" transition shown on arrival at /signal.
//
// - It is in the server HTML, so it covers the page from the first frame.
// - The exit is a CSS animation, so it clears itself even without JavaScript.
// - Next keeps visited pages mounted but hidden (cacheComponents / <Activity>)
//   and re-runs effects when one is shown again. So nothing here lives in
//   React state: a layout effect resets the overlay before paint on every
//   visit, and the text and percentage are written straight to the DOM.

const CHARS = "▓▒░#%&@$/<>01ΛΞΣ";
const LINE_1 = `DECODING TRANSMISSION ${transmission.id}`;
const LINE_2 = "SIGNAL LOCKED";
const DURATION = 2100; // ms until the tear-away starts (matches .decode-intro in CSS)

// Deterministic "hex" rows so the server and client render the same thing.
const ROWS = Array.from({ length: 14 }, (_, r) => {
  let x = (r + 1) * 2654435761;
  return Array.from({ length: 18 }, () => {
    x = (x * 1103515245 + 12345) >>> 0;
    return (x >>> 16).toString(16).padStart(4, "0").slice(0, 2).toUpperCase();
  }).join(" ");
});

const scramble = (text: string, done: number, frame: number) =>
  text
    .split("")
    .map((ch, i) => (i < done || ch === " " ? ch : CHARS[(i * 7 + frame) % CHARS.length]))
    .join("");

export default function DecodeIntro() {
  const root = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLParagraphElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const status = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el || !label.current || !bar.current || !pct.current || !status.current) return;
    const [lab, fill, num, stat] = [label.current, bar.current, pct.current, status.current];
    const html = document.documentElement;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.classList.add("decode-done");
      return;
    }

    // Reset to the start (this may be a return visit to a preserved page).
    const setLocked = (locked: boolean) => {
      lab.classList.toggle("text-lime", locked);
      lab.classList.toggle("text-white", !locked);
      fill.classList.toggle("decode-fill-locked", locked);
      stat.textContent = locked ? "SOURCE: PAST THE VEIL" : "CLEARING STATIC";
    };
    el.classList.remove("decode-done", "decode-leave");
    el.style.animation = "none";
    void el.offsetWidth; // restart the CSS fallback exit
    el.style.animation = "";
    setLocked(false);
    lab.textContent = scramble(LINE_1, 0, 0);
    fill.style.width = "0%";
    num.textContent = "000%";
    window.scrollTo(0, 0);
    html.style.overflow = "hidden";

    const start = performance.now();
    let frame = 0;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / (DURATION * 0.85));
      frame++;
      fill.style.width = `${p * 100}%`;
      num.textContent = `${String(Math.round(p * 100)).padStart(3, "0")}%`;
      if (p < 1) {
        lab.textContent = scramble(LINE_1, Math.floor(p * 1.15 * LINE_1.length), frame);
        raf = requestAnimationFrame(tick);
      } else {
        lab.textContent = LINE_2;
        setLocked(true);
      }
    };
    raf = requestAnimationFrame(tick);

    const finish = () => {
      el.classList.add("decode-done");
      html.style.overflow = "";
    };
    const leave = () => {
      if (el.classList.contains("decode-leave")) return;
      el.classList.add("decode-leave");
    };
    const onEnd = (e: AnimationEvent) => {
      if (e.target === el && e.animationName.startsWith("decodeOut")) finish();
    };
    const timer = window.setTimeout(leave, DURATION);
    el.addEventListener("animationend", onEnd);
    window.addEventListener("pointerdown", leave);
    window.addEventListener("keydown", leave);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      el.removeEventListener("animationend", onEnd);
      window.removeEventListener("pointerdown", leave);
      window.removeEventListener("keydown", leave);
      html.style.overflow = "";
    };
  }, []);

  return (
    <div ref={root} className="decode-intro fixed inset-0 z-[200] flex items-center justify-center overflow-hidden bg-void" role="status" aria-label="Decoding transmission">
      {/* faint data stream */}
      <div className="decode-stream pointer-events-none absolute inset-0 flex flex-col justify-center gap-2 px-4 font-mono text-[11px] leading-none tracking-[0.3em] text-cyan/15 sm:text-sm" aria-hidden>
        {ROWS.map((r, i) => (
          <div key={i} className="whitespace-nowrap" style={{ animationDelay: `${i * -0.37}s`, marginLeft: `${(i * 37) % 60}px` }}>
            {r} {r}
          </div>
        ))}
      </div>
      <div className="scanlines pointer-events-none absolute inset-0" />
      <div className="scan-sweep pointer-events-none absolute inset-x-0 top-0" />
      <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_120px_30px_#000]" />

      <div className="relative w-full max-w-xl px-6 text-center">
        <p className="font-mono text-[10px] tracking-[0.3em] text-magenta sm:text-xs">
          <span className="blink mr-2 inline-block h-2 w-2 rounded-full bg-lime align-middle" />
          INCOMING · {transmission.frequency.toFixed(1)} MHz · CH {transmission.id}
        </p>
        <p ref={label} className="comic mt-5 break-words text-3xl leading-tight text-white sm:text-5xl" aria-hidden>
          {scramble(LINE_1, 0, 0)}
        </p>
        <div className="mx-auto mt-7 h-2 max-w-sm overflow-hidden rounded-full border border-white/15 bg-white/5">
          <div ref={bar} className="decode-fill h-full rounded-full" style={{ width: "0%" }} />
        </div>
        <div className="mx-auto mt-3 flex max-w-sm justify-between font-mono text-[10px] tracking-[0.25em] text-white/40">
          <span ref={status}>CLEARING STATIC</span>
          <span ref={pct}>000%</span>
        </div>
        <p className="mt-10 font-mono text-[9px] tracking-[0.3em] text-white/25">TAP TO SKIP</p>
      </div>

      {/* bright line the screen collapses into on exit */}
      <div className="decode-line pointer-events-none absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2" />
    </div>
  );
}
