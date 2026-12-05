"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { canvasDpr } from "@/lib/perf";
import { transmission } from "@/lib/site";
import { saveMemory, useMemories } from "@/lib/memories";
import { LuCheck, LuRotateCcw } from "react-icons/lu";

type Status = "searching" | "close" | "locking" | "decoding" | "done";
type Phase = "tuning" | "decoding" | "done";

const TOL = 6; // MHz either side that counts as "on signal"
const LOCK_MS = 1100; // hold on signal this long to lock
const GLYPHS = "▓▒░#%&@$/\\<>01ΛΞΣ";

const [MIN, MAX] = transmission.range;
const TARGET = transmission.frequency;
const FULL = transmission.lines.join("\n");

export default function Transmission() {
  const collected = useMemories().includes(transmission.id);

  const [tuned, setTuned] = useState(212);
  const [phase, setPhase] = useState<Phase>("tuning");
  const [replaying, setReplaying] = useState(false);
  const [revealed, setRevealed] = useState(0);
  const [tick, setTick] = useState(0);

  // A returning explorer who already decoded it sees the message straight away.
  const view: Phase = phase === "tuning" && collected && !replaying ? "done" : phase;
  const live = view !== "tuning";
  const freq = live ? TARGET : tuned;
  const dist = Math.abs(freq - TARGET);
  const status: Status = live ? view : dist <= TOL ? "locking" : dist <= 60 ? "close" : "searching";
  const strength = Math.max(0, 1 - dist / 220); // 0..1 for the meter
  const shownCount = view === "done" ? FULL.length : revealed;

  const freqRef = useRef(freq);
  const statusRef = useRef<Status>(status);
  const lockTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    freqRef.current = freq;
    statusRef.current = status;
  });

  const startDecode = useCallback(() => {
    setRevealed(0);
    setPhase("decoding");
  }, []);

  // Tune, and (re)arm the lock timer whenever we land on the signal
  const tune = useCallback(
    (next: number) => {
      const f = Math.min(MAX, Math.max(MIN, Math.round(next * 10) / 10));
      setTuned(f);
      if (lockTimer.current) clearTimeout(lockTimer.current);
      lockTimer.current = null;
      if (Math.abs(f - TARGET) <= TOL) {
        lockTimer.current = setTimeout(startDecode, LOCK_MS);
      }
    },
    [startDecode]
  );

  useEffect(() => () => { if (lockTimer.current) clearTimeout(lockTimer.current); }, []);

  // Decode text with a scramble effect
  useEffect(() => {
    if (phase !== "decoding") return;
    const id = setInterval(() => {
      setTick((n) => n + 1);
      setRevealed((r) => Math.min(FULL.length, r + 2));
    }, 28);
    return () => clearInterval(id);
  }, [phase]);

  // Finish once every character is out
  useEffect(() => {
    if (phase !== "decoding" || revealed < FULL.length) return;
    const t = setTimeout(() => {
      saveMemory(transmission.id);
      setPhase("done");
      setReplaying(false);
    }, 0);
    return () => clearTimeout(t);
  }, [phase, revealed]);

  // Oscilloscope
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(c);

    const draw = (t: number) => {
      if (!visible) {
        if (!reduce) raf = requestAnimationFrame(draw);
        return;
      }
      const dpr = canvasDpr(2);
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (c.width !== w * dpr || c.height !== h * dpr) {
        c.width = w * dpr;
        c.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const s = statusRef.current;
      const d = Math.abs(freqRef.current - TARGET);
      const clean = s === "decoding" || s === "done" ? 1 : Math.max(0, 1 - d / 140);
      const noise = 1 - clean;
      const time = reduce ? 0 : t / 1000;

      // grid
      ctx.strokeStyle = "#3ef2ff14";
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

      // wave
      const mid = h / 2;
      const amp = h * 0.32;
      const col = clean > 0.95 ? "#aaff00" : "#3ef2ff";
      ctx.beginPath();
      for (let x = 0; x <= w; x += 3) {
        const p = x / w;
        const carrier = Math.sin(p * Math.PI * 6 + time * 3) * Math.sin(p * Math.PI * 1.5 + time) * clean;
        const jitter = (Math.random() * 2 - 1) * noise * 0.9 + Math.sin(p * 80 + time * 20) * noise * 0.25;
        const y = mid + (carrier + jitter) * amp;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      // glow: a wide faint stroke under the line (shadowBlur is far costlier)
      ctx.strokeStyle = col + "40";
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    if (reduce) {
      // redraw on changes only
      const id = setInterval(() => draw(0), 150);
      return () => { cancelAnimationFrame(raf); clearInterval(id); io.disconnect(); };
    }
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  const nudge = (delta: number) => {
    if (!live) tune(tuned + delta);
  };

  const replay = () => {
    setReplaying(true);
    startDecode();
  };

  // Scrambled text: revealed chars are real, the next few flicker
  const shown = FULL.split("").map((ch, i) => {
    if (i < shownCount || ch === "\n" || ch === " ") return ch;
    if (i < shownCount + 14) return GLYPHS[(i * 7 + tick) % GLYPHS.length];
    return "";
  }).join("");

  const label: Record<Status, string> = {
    searching: "NO SIGNAL",
    close: "SOMETHING'S THERE",
    locking: "HOLD STEADY…",
    decoding: "LOCKED · DECODING",
    done: "RECEIVED",
  };

  const hint: Record<Status, string> = {
    searching: "Nothing but static. Keep turning.",
    close: "Ooh — getting warmer…",
    locking: "Don't move! Locking on…",
    decoding: "Got it. Printing…",
    done: "Message logged.",
  };

  return (
    <div className="relative mx-auto w-full max-w-md">
      {/* portal that flares open behind the device once locked */}
      <div
        className={`pointer-events-none absolute left-1/2 top-[38%] -z-0 aspect-square w-[140%] -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-1000 ${live ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}
        aria-hidden
      >
        <div className="spin absolute inset-0 rounded-full blur-[1px]" style={{ animationDuration: "6s", background: "conic-gradient(#3ef2ff,#7b5cff,#ff3df0,#aaff00,#3ef2ff)", WebkitMask: "radial-gradient(circle, transparent 60%, #000 61%, #000 66%, transparent 67%)", mask: "radial-gradient(circle, transparent 60%, #000 61%, #000 66%, transparent 67%)" }} />
        <div className="absolute inset-[16%] rounded-full bg-[radial-gradient(circle,#7b5cff44,transparent_70%)] blur-xl" />
      </div>

      {/* antenna */}
      <div className="relative ml-auto mr-14 h-20 w-4">
        <div className={`absolute inset-0 ${live ? "wiggle-fast" : "wiggle"}`}>
          <div className="mx-auto h-full w-3 rounded-t-full border-[3px] border-black bg-[#2a2550]" />
          <div className={`absolute -left-2.5 -top-4 h-9 w-9 rounded-full border-[3px] border-black ${live ? "bg-lime shadow-[0_0_22px_#aaff00]" : "bg-magenta shadow-[0_0_18px_#ff3df0] blink"}`} />
        </div>
      </div>

      {/* body */}
      <div className="glow-cyan relative -mt-1 rounded-[2.5rem] bg-panel p-5 sm:p-6">
        <div className="scanlines pointer-events-none absolute inset-0 rounded-[2.5rem]" />
        <div className="relative mb-4 flex items-center justify-between">
          <div className="grid grid-cols-8 gap-1.5" aria-hidden>
            {Array.from({ length: 16 }).map((_, i) => <span key={i} className="h-2 w-2 rounded-full bg-black shadow-[inset_0_0_0_1px_#3ef2ff33]" />)}
          </div>
          <span className="font-mono text-[11px] tracking-[0.2em] text-white/50">NŌMI-TALK · CH {transmission.id}</span>
        </div>

        {/* screen */}
        <div className="ink relative overflow-hidden rounded-2xl bg-[#050414]">
          <div className="flex items-center justify-between px-3 pt-2 font-mono text-[11px] tracking-widest">
            <span className={`flex items-center gap-1.5 ${live ? "text-lime" : "text-cyan"}`}>
              <span className={`h-2 w-2 rounded-full ${live ? "bg-lime" : "bg-magenta"} ${status === "locking" || status === "decoding" ? "blink" : ""}`} />
              {label[status]}
            </span>
            <span className="text-cyan">{freq.toFixed(1)} MHz</span>
          </div>
          <canvas ref={canvasRef} className="block h-32 w-full sm:h-36" aria-hidden />
          <div className="px-3 pb-2 font-mono text-[11px] tracking-widest text-cyan/70">
            SIG {"■".repeat(Math.round(strength * 10)).padEnd(10, "□")}
          </div>
          <div className="scan-sweep pointer-events-none absolute inset-x-0 top-0" />
        </div>

        {/* controls */}
        <div className="relative mt-5 flex items-center gap-3">
          <button type="button" onClick={() => nudge(-1)} disabled={live} className="fx-btn ink h-11 w-11 shrink-0 rounded-full bg-[#221c4a] text-2xl font-black leading-none text-cyan transition hover:shadow-[0_0_14px_#3ef2ff] disabled:opacity-30" aria-label="Tune down 1 MHz">−</button>
          <input
            type="range"
            className="dial"
            min={MIN}
            max={MAX}
            step={0.5}
            value={freq}
            disabled={live}
            onChange={(e) => tune(parseFloat(e.target.value))}
            aria-label="Tuning frequency in MHz"
            aria-valuetext={`${freq.toFixed(1)} megahertz, ${label[status]}`}
          />
          <button type="button" onClick={() => nudge(1)} disabled={live} className="fx-btn ink h-11 w-11 shrink-0 rounded-full bg-[#221c4a] text-2xl font-black leading-none text-cyan transition hover:shadow-[0_0_14px_#3ef2ff] disabled:opacity-30" aria-label="Tune up 1 MHz">+</button>
        </div>
        <p className="relative mt-3 text-center font-hand text-xl text-white/60" aria-live="polite">{hint[status]}</p>
        <div className="relative mx-auto mt-3 h-2.5 w-3/4 rounded-full bg-black shadow-[0_0_10px_#3ef2ff55]" aria-hidden />
      </div>

      {/* printed tape */}
      {live && (
        <div className="print relative mx-auto w-[86%]">
          <div
            className="border-x-[3px] border-black bg-cream px-5 pb-8 pt-4 font-mono text-[13px] leading-relaxed text-[#1a1530]"
            style={{ clipPath: "polygon(0 0,100% 0,100% calc(100% - 10px),95% 100%,90% calc(100% - 10px),85% 100%,80% calc(100% - 10px),75% 100%,70% calc(100% - 10px),65% 100%,60% calc(100% - 10px),55% 100%,50% calc(100% - 10px),45% 100%,40% calc(100% - 10px),35% 100%,30% calc(100% - 10px),25% 100%,20% calc(100% - 10px),15% 100%,10% calc(100% - 10px),5% 100%,0 calc(100% - 10px))" }}
          >
            <pre className="min-h-[10rem] whitespace-pre-wrap font-mono">
              {status === "done" ? FULL : shown}
              {status === "decoding" && <span className="blink">▌</span>}
            </pre>
          </div>
          {status === "done" && (
            <div className="pop-in absolute -right-4 bottom-6 rounded-xl border-[3px] border-magenta bg-[#0b0820] px-3 py-1.5 text-center font-display text-sm uppercase leading-tight text-magenta shadow-[0_0_18px_#ff3df088] [--r:-10deg] sm:-right-10">
              Memory {transmission.id}
              <br />
              <span className="font-hand text-base normal-case text-white/80">{collected ? <>logged <LuCheck className="inline-block align-[-0.15em]" /></> : "logged"}</span>
            </div>
          )}
          {status === "done" && (
            <button type="button" onClick={replay} className="fx-link mx-auto mt-3 block w-fit text-center font-mono text-xs tracking-[0.2em] text-white/50 hover:text-cyan">
              <LuRotateCcw className="inline-block align-[-0.15em]" /> REPLAY TRANSMISSION
            </button>
          )}
        </div>
      )}
    </div>
  );
}
