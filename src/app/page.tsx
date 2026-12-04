import Image from "next/image";
import Link from "next/link";
import WarpRoadmap from "@/components/WarpRoadmap";
import CrewScanner from "@/components/CrewScanner";
import HeroBanner from "@/components/HeroBanner";
import { Glitch, Kicker, SiteFooter, SiteNav, Tear } from "@/components/ui";
import Reveal from "@/components/Reveal";
import { site, roadmap, principles } from "@/lib/site";


export default function Home() {
  return (
    <main className="overflow-x-clip">
      <SiteNav />

      {/* ============ HERO / THE VEIL ============ */}
      <section id="top" className="relative overflow-hidden">
        <HeroBanner />

        <div className="relative z-10 mx-auto -mt-40 grid max-w-6xl gap-8 px-5 sm:-mt-48 lg:-mt-56 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-12 pb-16 lg:pb-20">
          <div>
            <Kicker>
              <span className="blink mr-2 inline-block h-2 w-2 rounded-full bg-magenta align-middle" />
              SIGNAL 404 · ORIGIN: PAST THE VEIL
            </Kicker>
            <h1 className="comic glitch-shake mt-4 text-[2.7rem] leading-[1.02] sm:text-6xl lg:text-[4.6rem]">
              <Glitch text="Something out there" />
              <br />
              <Glitch text="is calling." className="text-lime" />
            </h1>
          </div>
          <div className="lg:pb-2">
            <p className="max-w-lg text-lg text-white/80">{site.description}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/signal" className="fx-btn ink rounded-full bg-magenta px-6 py-3 font-display text-black shadow-[0_0_28px_#ff3df088] transition hover:-translate-y-0.5 hover:shadow-[0_0_40px_#ff3df0]">
                Answer the signal
              </Link>
              <a href="#crew" className="fx-btn rounded-full border-[3px] border-cyan/70 bg-black/30 px-6 py-3 font-display text-cyan transition hover:bg-cyan hover:text-black">
                Meet the crew
              </a>
            </div>
          </div>
        </div>

      </section>

      <Tear label="CREW SIGNALS DETECTED" />

      {/* ============ THE CREW ============ */}
      <section id="crew" className="relative scroll-mt-20 overflow-hidden">
        {/* the first Nōmi sketch, faint behind the crew */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center lg:justify-start" aria-hidden>
          <div className="relative aspect-square h-[115%] max-h-[900px] opacity-[0.13] mix-blend-screen lg:-ml-[6%]">
            <Image src="/art/sketch.jpg" alt="" fill sizes="900px" className="object-contain" style={{ filter: "invert(1) sepia(1) saturate(6) hue-rotate(130deg) brightness(1.1)" }} />
          </div>
        </div>
        <div className="relative mx-auto max-w-6xl px-5 py-20">
          <Reveal>
            <CrewScanner />
          </Reveal>
        </div>
      </section>

      <Tear label="PREPARE FOR JUMP" />

      {/* ============ THE ROUTE — WARP ============ */}
      <section id="route" className="relative">
        <div className="mx-auto max-w-6xl px-5 pt-16 text-center">
          <Reveal>
            <Kicker color="text-lime">THE ROUTE // 4 PORTALS</Kicker>
            <h2 className="comic mt-3 text-4xl sm:text-6xl">
              <Glitch text="Jump through the Veil." />
            </h2>
            <p className="mx-auto mt-4 max-w-md text-white/60">Four portals, one per phase. Scroll to make the jump.</p>
          </Reveal>
        </div>
        {/* full roadmap for screen readers (the warp shows one stop at a time) */}
        <ol className="sr-only">
          {roadmap.map((r) => (
            <li key={r.phase}>Stop {r.phase}, {r.place}: {r.title}. {r.items.join(", ")}.</li>
          ))}
        </ol>
        <div aria-hidden>
          <WarpRoadmap />
        </div>
      </section>

      {/* ============ VEIL PROTOCOL ============ */}
      <section className="relative">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <Reveal>
            <p className="text-center font-mono text-xs tracking-[0.25em] text-magenta">VEIL PROTOCOL // THE EXPLORER&apos;S CODE</p>
          </Reveal>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {principles.map((p, i) => (
              <Reveal key={p.t} delay={i * 100}>
                <div className="ink flex h-full items-start gap-4 rounded-2xl bg-panel/80 p-5 shadow-[0_0_0_3px_#000,0_0_30px_#7b5cff33]">
                  <span className="font-display text-4xl leading-none text-transparent" style={{ WebkitTextStroke: "2px #3ef2ff" }}>0{i + 1}</span>
                  <div>
                    <h3 className="font-display text-lg leading-tight">{p.t}</h3>
                    <p className="mt-1 text-sm text-white/60">{p.d}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
