import Image from "next/image";
import Link from "next/link";
import Scramble from "@/components/Scramble";
import SignalAudio from "@/components/SignalAudio";
import { site } from "@/lib/site";
import { LuSparkles } from "react-icons/lu";

// Shared pieces for every page: nav, footer, glitch text, dividers.

export function XButton({ className = "" }: { className?: string }) {
  if (!site.x) {
    return (
      <span className={`inline-flex shrink-0 cursor-default items-center gap-2 whitespace-nowrap rounded-full border-2 border-white/15 px-4 py-1.5 font-mono text-xs tracking-widest text-white/40 ${className}`}>
        𝕏 SOON
      </span>
    );
  }
  return (
    <a href={site.x} target="_blank" rel="noreferrer" className={`fx-btn ink inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-1.5 font-bold text-black sm:gap-2 sm:px-4 transition hover:shadow-[0_0_20px_#3ef2ff] ${className}`}>
      𝕏 Follow
    </a>
  );
}

export function Glitch({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span className={`glitch ${className}`} data-text={text}>
      {text}
    </span>
  );
}

export function Tear({ label }: { label: string }) {
  return (
    <div className="relative mx-auto flex max-w-6xl items-center gap-4 px-5 py-2" aria-hidden>
      <div className="tear h-[3px] flex-1" />
      <span className="flicker font-mono text-[10px] tracking-[0.3em] text-white/40">{label}</span>
      <div className="tear h-[3px] flex-1" style={{ animationDelay: "-.7s" }} />
    </div>
  );
}

export function Kicker({ children, color = "text-cyan" }: { children: React.ReactNode; color?: string }) {
  return <p className={`font-mono text-xs tracking-[0.25em] ${color}`}>{children}</p>;
}

export function SiteNav() {
  return (
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:pt-4">
        <nav className="ink mx-auto flex max-w-6xl items-center justify-between rounded-full bg-[#0b0820]/75 py-1.5 pl-1.5 pr-2 backdrop-blur-md">
          <Link href="/" className="fx-logo flex shrink-0 items-center gap-2">
            <Image src="/art/logo.png" alt="" width={38} height={38} className="rounded-full shadow-[0_0_14px_#f0b90b88]" priority />
            <span className="font-display text-lg tracking-wide">NYRO</span>
          </Link>
          <div className="hidden items-center gap-7 font-mono text-xs tracking-[0.2em] text-white/60 md:flex">
            <Scramble href="/story" text="THE STORY" className="fx-link hover:text-lime" />
            <Scramble href="/signal" text="THE SIGNAL" className="fx-link hover:text-cyan" />
            <Scramble href="/claim" text="CLAIM" className="fx-link hover:text-lime" />
            <Scramble href="/#crew" text="THE CREW" className="fx-link hover:text-magenta" />
          </div>
          <div className="flex items-center gap-2">
            <SignalAudio />
            <XButton />
          </div>
        </nav>
        {site.notice && (
          <p role="status" className="mx-auto mt-2 flex w-fit max-w-[calc(100%-0.5rem)] items-center gap-2 rounded-full border-2 border-lime/70 bg-[#0f1a05]/90 px-3.5 py-1.5 text-center font-mono text-[10px] tracking-[0.12em] text-lime shadow-[0_0_18px_#f0b90b33] backdrop-blur-md sm:text-[11px]">
            <LuSparkles className="shrink-0" aria-hidden />
            <span>{site.notice.toUpperCase()}</span>
          </p>
        )}
      </header>
  );
}

export function SiteFooter() {
  return (
      <footer className="relative overflow-hidden pt-40">
        <div className="pointer-events-none absolute left-1/2 top-24 h-[900px] w-[1600px] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(ellipse_at_top,#1b1450,#07051a_60%)] shadow-[0_-4px_0_#3ef2ff,0_-20px_80px_#3ef2ff66,0_-60px_160px_#7b5cff55]" />
        {/* antennae peeking over the horizon */}
        <div className="pointer-events-none absolute left-1/2 top-[52px] flex -translate-x-1/2 gap-6" aria-hidden>
          {[0, 1].map((k) => (
            <div key={k} className={`wiggle h-16 w-2.5 rounded-t-full bg-black ${k ? "rotate-12" : "-rotate-12"}`} style={{ animationDelay: `${k * 0.4}s` }}>
              <div className="-ml-[7px] -mt-4 h-6 w-6 rounded-full bg-lime shadow-[0_0_20px_#f0b90b]" />
            </div>
          ))}
        </div>
        <div className="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 py-14">
          <div className="flex items-center gap-3">
            <Image src="/art/logo.png" alt="" width={52} height={52} className="rounded-full border-[3px] border-black shadow-[0_0_20px_#f0b90b66]" />
            <div>
              <div className="font-display text-2xl tracking-wide">NYRO</div>
              <div className="font-mono text-[10px] tracking-[0.3em] text-white/40">KEEP LISTENING</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <XButton />
            {site.opensea && (
              <a href={site.opensea} target="_blank" rel="noreferrer" className="fx-btn inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border-2 border-lime/60 px-4 py-1.5 font-mono text-xs tracking-[0.15em] text-lime transition hover:bg-lime/10 hover:shadow-[0_0_20px_#f0b90b66]">
                OPENSEA
              </a>
            )}
          </div>
          <p className="w-full font-mono text-[10px] tracking-[0.3em] text-white/30 sm:w-auto">© 2026 NYRO · SIGNAL 404</p>
        </div>
      </footer>
  );
}
