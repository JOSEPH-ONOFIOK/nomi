"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { LuRocket, LuSkipForward, LuVolume2, LuVolumeX } from "react-icons/lu";
import { canvasDpr, isLite } from "@/lib/perf";
import { story } from "@/lib/site";
import { StoryAudio } from "@/lib/storyAudio";
import StorySetPiece from "@/components/StorySetPiece";
import SignalScanner from "@/components/SignalScanner";
import Decode from "@/components/Decode";

const N = story.length;

// A narrated cutscene: a Nyro tells the Nyro story as a ship flies world to
// world. Cinematic intro, synth sound, a real fly-through on each jump, and a
// distinct backdrop per world. Fully auto-playing.
export default function StoryVoyage() {
  const [phase, setPhase] = useState<"intro" | "play" | "end">("intro");
  const [ch, setCh] = useState(0);
  const [line, setLine] = useState(0);
  const [typed, setTyped] = useState("");
  const [lineDone, setLineDone] = useState(false);
  const [warp, setWarp] = useState(0); // 0..1 burst during a jump
  const [flash, setFlash] = useState(0); // white flash on arrival
  const [muted, setMuted] = useState(true);
  const speed = useRef(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const audio = useRef<StoryAudio | null>(null);

  const chapter = story[ch];
  const playing = phase === "play";
  const reduce = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const push = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };

  // audio lifecycle
  useEffect(() => {
    audio.current = new StoryAudio();
    return () => audio.current?.dispose();
  }, []);
  const toggleMute = async () => {
    const a = audio.current;
    if (!a) return;
    if (muted) { await a.enable(); setMuted(false); } else { a.disable(); setMuted(true); }
  };

  // fly to a chapter: streak the ship, flash, arrive
  const flyTo = useCallback((next: number) => {
    clearTimers();
    if (next >= N) {
      speed.current = 1; setWarp(1);
      audio.current?.whoosh();
      push(() => setPhase("end"), 650);
      return;
    }
    speed.current = 1; setWarp(1);
    audio.current?.whoosh();
    push(() => setFlash(1), 420); // flash as we punch through
    setCh(next);
    setLine(0); setTyped(""); setLineDone(false);
  }, []);

  const nextLine = useCallback(() => {
    if (line + 1 < chapter.lines.length) {
      setLine((l) => l + 1); setTyped(""); setLineDone(false);
    } else {
      flyTo(ch + 1);
    }
  }, [ch, line, chapter, flyTo]);

  // ---- cinematic intro: static → beep → first portal ----
  useEffect(() => {
    if (phase !== "intro") return;
    const red = reduce();
    const run = red ? 300 : 3800;
    audio.current?.beep(440);
    push(() => audio.current?.beep(660), red ? 0 : 1400);
    push(() => audio.current?.whoosh(), red ? 0 : 3000); // dive into the voyage
    push(() => { setPhase("play"); speed.current = 1; }, run);
    return clearTimers;
  }, [phase]);

  // type out the current line
  useEffect(() => {
    if (!playing) return;
    const full = chapter.lines[line];
    const red = reduce();
    let i = 0;
    const tick = () => {
      if (red) { setTyped(full); setLineDone(true); return; }
      i += 1;
      setTyped(full.slice(0, i));
      const c = full[i - 1];
      if (c && c !== " ") audio.current?.blip();
      if (i < full.length) push(tick, c === "." || c === "," || c === "—" ? 120 : 26);
      else setLineDone(true);
    };
    push(tick, red ? 0 : 400);
    return clearTimers;
  }, [ch, line, chapter, playing]);

  // auto-advance after a finished line
  useEffect(() => {
    if (!lineDone || !playing) return;
    const last = line + 1 >= chapter.lines.length;
    const id = setTimeout(nextLine, last ? 2400 : 1600);
    timers.current.push(id);
    return () => clearTimeout(id);
  }, [lineDone, line, chapter, nextLine, playing]);

  // warp + flash decay — eased (exponential) so it glides out, not a flat ramp
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      setWarp((w) => (w < 0.004 ? 0 : w * 0.955 - 0.004));
      setFlash((f) => (f < 0.01 ? 0 : f * 0.9 - 0.01));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // starfield
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const red = reduce();
    type S = { x: number; y: number; z: number; col: string };
    const COLORS = ["#ffffff", "#ffffff", "#3ef2ff", "#ff3df0", "#f0b90b"];
    const stars: S[] = Array.from({ length: isLite() ? 180 : 340 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random(), col: COLORS[(Math.random() * COLORS.length) | 0] }));
    let raf = 0; let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(c);
    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (!visible) return;
      const dpr = canvasDpr(isLite() ? 1 : 1.5);
      const w = c.clientWidth, h = c.clientHeight;
      if (c.width !== w * dpr) { c.width = w * dpr; c.height = h * dpr; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "rgba(7,5,26,0.22)";
      ctx.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;
      speed.current *= 0.94;
      // always cruising forward; a jump adds a surge on top
      const v = red ? 0.0012 : 0.009 + speed.current * 0.055;
      ctx.lineCap = "round";
      for (const s of stars) {
        const pz = s.z;
        s.z -= v;
        if (s.z <= 0.02) { s.x = Math.random() * 2 - 1; s.y = Math.random() * 2 - 1; s.z = 1; continue; }
        const k = 0.5 * Math.max(w, h);
        const x0 = cx + (s.x / pz) * k * 0.5, y0 = cy + (s.y / pz) * k * 0.5;
        const x1 = cx + (s.x / s.z) * k * 0.5, y1 = cy + (s.y / s.z) * k * 0.5;
        if (x1 < -50 || x1 > w + 50 || y1 < -50 || y1 > h + 50) { s.z = 0; continue; }
        ctx.strokeStyle = s.col;
        ctx.globalAlpha = Math.min(1, (1 - s.z) * 1.4);
        ctx.lineWidth = (1 - s.z) * 2.4;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  const hue = chapter.hue;
  const flyY = warp * -64; // ship rushes up into the portal

  return (
    <div className="story-smooth fixed inset-0 overflow-hidden bg-void">
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden />

      {/* per-world backdrop + colour wash */}
      {playing && (
        <>
          <div className="pointer-events-none absolute inset-0" aria-hidden style={{ background: `radial-gradient(circle at 50% 40%, ${hue}14, transparent 60%)` }} />
          <StorySetPiece phase={chapter.phase} hue={hue} />
          <SignalScanner hue={hue} seed={ch} />
        </>
      )}

      {/* destination portal */}
      {playing && (
        <div key={`p-${ch}`} className="portal-arrive pointer-events-none absolute left-1/2 top-[38%] aspect-square w-[min(72vmin,520px)] -translate-x-1/2 -translate-y-1/2" aria-hidden>
          <div className="spin absolute inset-0 rounded-full" style={{ animationDuration: "10s", background: `conic-gradient(from 0deg, ${hue}, transparent 25%, ${hue} 50%, transparent 75%, ${hue})`, WebkitMask: "radial-gradient(circle, transparent 64%, #000 65%, #000 71%, transparent 72%)", mask: "radial-gradient(circle, transparent 64%, #000 65%, #000 71%, transparent 72%)", filter: `drop-shadow(0 0 20px ${hue})` }} />
          <div className="absolute inset-[18%] rounded-full" style={{ background: `radial-gradient(circle, ${hue}22, transparent 70%)` }} />
          <span className="absolute inset-0 flex items-center justify-center font-display text-[17vmin] leading-none text-white/[.07]" style={{ WebkitTextStroke: `2px ${hue}` }}>{chapter.phase}</span>
        </div>
      )}

      {/* the ship */}
      {playing && (
        <div className="pointer-events-none absolute bottom-[30%] left-1/2 z-10 -translate-x-1/2" aria-hidden style={{ transform: `translateX(-50%) translateY(${flyY}px) scale(${1 + warp * 0.35})` }}>
          <div className="ship-float relative">
            <LuRocket className="rotate-45" style={{ fontSize: 50, color: hue, filter: `drop-shadow(0 0 18px ${hue})` }} />
            <span className="absolute left-1/2 top-full -translate-x-1/2 rounded-full" style={{ width: 6, height: 48 + warp * 90, background: `linear-gradient(${hue}, transparent)`, opacity: 0.3 + warp * 0.7 }} />
          </div>
        </div>
      )}

      {/* letterbox bars (cinematic framing while playing) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 bg-black transition-[height] duration-700" style={{ height: playing ? "clamp(14px,4vh,48px)" : 0 }} aria-hidden />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 bg-black transition-[height] duration-700" style={{ height: playing ? "clamp(14px,4vh,48px)" : 0 }} aria-hidden />

      {/* chromatic warp aberration + white flash on arrival */}
      {warp > 0.02 && (
        <div className="pointer-events-none absolute inset-0 z-40 mix-blend-screen" aria-hidden style={{ opacity: warp, background: `radial-gradient(circle at 48% 38%, #ff00c822, transparent 55%), radial-gradient(circle at 52% 42%, #00e5ff22, transparent 55%)` }} />
      )}
      <div className="pointer-events-none absolute inset-0 z-40 bg-white" style={{ opacity: flash * 0.85 }} aria-hidden />

      {/* ===== Gachiakuta-style adventure intro: push into the gold scene ===== */}
      {phase === "intro" && (
        <div className="absolute inset-0 z-40 overflow-hidden bg-black">
          <div className="intro-push absolute inset-0">
            <Image src="/art/scene-accent.jpg" alt="Three Nyro explorers in the wild" fill priority sizes="100vw" className="object-cover" />
            <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 42%, transparent 55%, #000 100%)" }} />
          </div>
          <div className="intro-copy absolute inset-x-0 bottom-[16%] text-center">
            <p className="font-mono text-[10px] tracking-[0.45em] text-lime sm:text-xs">· A SIGNAL FROM BNB CHAIN ·</p>
            <h1 className="comic mt-3 text-5xl leading-none sm:text-7xl" style={{ textShadow: "0 0 30px #f0b90b66" }}>
              <Decode text="THE NYRO" />
            </h1>
          </div>
        </div>
      )}

      {/* top HUD */}
      <div className="absolute inset-x-0 top-0 z-50 flex items-start justify-between px-5 pt-5 sm:px-8 sm:pt-6">
        <Link href="/" className="font-display text-lg tracking-wide text-white/80 hover:text-white">NYRO</Link>
        <div className="flex items-center gap-2">
          <button onClick={toggleMute} aria-label={muted ? "Unmute" : "Mute"} className="flex items-center gap-1.5 rounded-full border border-white/25 bg-black/40 px-3 py-1.5 font-mono text-[10px] tracking-[0.2em] text-white/70 backdrop-blur hover:border-white/60">
            {muted ? <LuVolumeX size={13} /> : <LuVolume2 size={13} />} {muted ? "SOUND" : "ON"}
          </button>
          {phase !== "end" && (
            <button onClick={() => flyTo(N)} className="flex items-center gap-1.5 rounded-full border border-white/25 bg-black/40 px-3.5 py-1.5 font-mono text-[10px] tracking-[0.2em] text-white/70 backdrop-blur hover:border-white/60">
              SKIP <LuSkipForward size={12} />
            </button>
          )}
        </div>
      </div>

      {/* chapter progress */}
      {playing && (
        <div className="absolute inset-x-0 top-16 z-50 flex justify-center gap-1.5 sm:top-20">
          {story.map((s, k) => (
            <button key={s.phase} onClick={() => flyTo(k)} aria-label={`Chapter ${s.phase}, ${s.place}`} className="h-1.5 w-8 rounded-full border border-black transition" style={{ background: k === ch ? s.hue : k < ch ? `${s.hue}66` : "#ffffff22", boxShadow: k === ch ? `0 0 10px ${s.hue}` : "none" }} />
          ))}
        </div>
      )}

      {/* ========== narration ========== */}
      {playing && (
        <div className="absolute inset-x-0 bottom-0 z-30 px-5 pb-[max(2.5rem,7vh)] sm:pb-[max(3.5rem,8vh)]">
          <div className="mx-auto flex max-w-2xl items-end gap-3 sm:gap-4">
            <div className="nyro-bob relative h-16 w-16 shrink-0 sm:h-20 sm:w-20">
              <Image src="/art/logo.png" alt="A Nyro" fill sizes="80px" className="object-contain drop-shadow-[0_0_18px_#f0b90b88]" />
            </div>
            <div className="ink relative flex-1 rounded-3xl bg-[#0b0820]/88 p-5 backdrop-blur-md sm:p-6" style={{ boxShadow: `0 0 0 3px #000, 0 0 44px ${hue}55, inset 0 0 30px ${hue}15` }}>
              <span className="absolute -left-2 bottom-7 h-4 w-4 rotate-45 border-b-[3px] border-l-[3px] border-black bg-[#0b0820]/88" aria-hidden />
              <p className="font-mono text-[11px] tracking-[0.25em]" style={{ color: hue }}>
                CH {chapter.phase} · <Decode key={`t-${ch}`} text={chapter.place.toUpperCase()} />
              </p>
              <p className="mt-2 min-h-[3.2em] text-lg leading-relaxed text-white/90 sm:text-xl">
                {typed}
                {!lineDone && <span className="type-caret ml-0.5 inline-block h-[1em] w-[2px] translate-y-[0.1em] align-middle" style={{ background: hue }} />}
              </p>
              <div className="mt-3 flex items-center gap-1" aria-hidden>
                {chapter.lines.map((_, k) => (
                  <span key={k} className="h-1 flex-1 rounded-full" style={{ background: k < line ? `${hue}aa` : k === line ? hue : "#ffffff1a", boxShadow: k === line ? `0 0 8px ${hue}` : "none" }} />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ending */}
      {phase === "end" && (
        <div className="absolute inset-0 z-30 flex items-center justify-center px-5">
          <div className="pop-in text-center">
            <div className="nyro-bob relative mx-auto h-28 w-28">
              <Image src="/art/logo.png" alt="A Nyro" fill sizes="112px" className="object-contain drop-shadow-[0_0_30px_#f0b90baa]" />
            </div>
            <h2 className="comic mt-5 text-4xl sm:text-5xl">So… you coming?</h2>
            <p className="mx-auto mt-3 max-w-sm text-white/65">Four worlds, one crew. Claim your spot on the Explorer List before the mint.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/signal" className="fx-btn ink rounded-full bg-lime px-7 py-3 font-display text-black shadow-[0_0_28px_#f0b90baa] transition hover:-translate-y-0.5">Get a Nyro</Link>
              <button onClick={() => { setPhase("play"); flyTo(0); }} className="fx-btn rounded-full border-[3px] border-white/30 bg-black/30 px-7 py-3 font-display text-white transition hover:border-white/70">Replay</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
