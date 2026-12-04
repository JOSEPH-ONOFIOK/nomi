import Image from "next/image";
import Link from "next/link";
import WarpRoadmap from "@/components/WarpRoadmap";
import HeroBanner from "@/components/HeroBanner";
import { Glitch, Kicker, SiteFooter, SiteNav, Tear } from "@/components/ui";
import Reveal from "@/components/Reveal";
import { site, nomis, roadmap, principles } from "@/lib/site";

const optimized = (src: string) => `/_next/image?url=${encodeURIComponent(src)}&w=640&q=75`;

function Bubble({ children, className, tail = "left" }: { children: React.ReactNode; className: string; tail?: "left" | "right" }) {
  return (
    <div className={`absolute z-10 max-w-[48%] ${className}`}>
      <div className="ink relative rounded-[1.4rem] bg-white px-3 py-1.5 font-hand text-base leading-snug text-black shadow-[0_0_20px_#3ef2ff66] sm:px-4 sm:py-2 sm:text-xl">
        {children}
        <span className={`absolute -bottom-[11px] h-5 w-5 rotate-45 border-b-[3px] border-r-[3px] border-black bg-white ${tail === "left" ? "left-6" : "right-6"}`} />
      </div>
    </div>
  );
}

const CARD_GLOW = ["glow-lime", "glow-cyan", "glow-cyan", "glow-magenta", "glow-magenta"];

export default function Home() {
  return (
    <main className="overflow-x-clip">
      <SiteNav />

      {/* ============ HERO / THE VEIL ============ */}
      <section id="top" className="relative overflow-hidden">
        <HeroBanner />

        <div className="relative z-10 mx-auto -mt-40 grid max-w-6xl gap-8 px-5 sm:-mt-48 lg:-mt-56 lg:grid-cols-[1.25fr_1fr] lg:items-end lg:gap-12">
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
              <Link href="/signal#list" className="fx-btn ink rounded-full bg-magenta px-6 py-3 font-display text-black shadow-[0_0_28px_#ff3df088] transition hover:-translate-y-0.5 hover:shadow-[0_0_40px_#ff3df0]">
                Answer the signal
              </Link>
              <a href="#crew" className="fx-btn rounded-full border-[3px] border-cyan/70 bg-black/30 px-6 py-3 font-display text-cyan transition hover:bg-cyan hover:text-black">
                Meet the crew
              </a>
            </div>
          </div>
        </div>

        <dl className="relative mx-auto grid max-w-6xl grid-cols-3 gap-4 px-5 pb-16 pt-12 font-mono text-[10px] tracking-[0.2em] text-white/40 lg:pb-20">
          <div><dt>VEIL STATUS</dt><dd className="mt-1 text-sm text-lime">UNSTABLE</dd></div>
          <div className="text-center"><dt>CREWS DARK</dt><dd className="mt-1 text-sm text-magenta">3 CYCLES</dd></div>
          <div className="text-right"><dt>EXPLORER LIST</dt><dd className="mt-1 text-sm text-cyan">OPEN</dd></div>
        </dl>
      </section>

      <Tear label="LOG RECOVERED" />

      {/* ============ LOG DAY 1 ============ */}
      <section className="relative">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-24 md:grid-cols-[1.1fr_1fr]">
          <Reveal>
            <div className="relative">
              <div className="ink relative aspect-square overflow-hidden rounded-[2rem] shadow-[0_0_0_3px_#000,0_0_50px_#7b5cff55]">
                <Image src="/art/expedition.png" alt="Three Nōmi explorers reading a map in a forest clearing" fill sizes="(min-width:768px) 55vw, 100vw" className="flicker object-cover" />
                <div className="scanlines pointer-events-none absolute inset-0" />
                <div className="scan-sweep pointer-events-none absolute inset-x-0 top-0" />
                <span className="absolute left-4 top-4 rounded-full border-2 border-black bg-black/70 px-3 py-1 font-mono text-[10px] tracking-[0.2em] text-magenta">● REC · LOG 001</span>
              </div>
              <Bubble className="left-[30%] top-[8%]" tail="left">This map is wrong.</Bubble>
              <Bubble className="left-[3%] top-[32%]" tail="right">Or the universe is.</Bubble>
              <Bubble className="right-[3%] top-[46%]" tail="left">I&apos;ll go first.</Bubble>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <Kicker color="text-lime">LOG // DAY 1</Kicker>
            <h2 className="comic mt-3 text-4xl leading-tight sm:text-5xl">They found a map that shouldn&apos;t exist.</h2>
            <p className="mt-5 text-lg text-white/70">
              One reads the map. One carries the pickaxe. One goes ahead with the light. They&apos;re following the signal through the Veil to
              planets no chart has ever shown.
            </p>
            <p className="mt-4 text-white/55">
              Next comes the universe map: abandoned civilizations, strange places and dimensions nobody has charted. Every location has
              its own story and its own discoveries.
            </p>
          </Reveal>
        </div>
      </section>

      <Tear label="CREW SIGNALS DETECTED" />

      {/* ============ THE CREW ============ */}
      <section id="crew" className="relative scroll-mt-20">
        <div className="mx-auto max-w-6xl px-5 py-24">
          <Reveal className="flex flex-wrap items-end justify-between gap-8">
            <div>
              <Kicker color="text-cyan">CREW // 5 SIGNALS LOCKED</Kicker>
              <h2 className="comic mt-3 text-4xl sm:text-6xl">
                <Glitch text="Meet the Nōmi." />
              </h2>
              <p className="mt-4 max-w-md text-white/60">Hover a signal to boost it.</p>
            </div>
            {/* the original sketch, as a glowing origin file */}
            <div className="w-36 rotate-[4deg] sm:w-44">
              <div className="ink overflow-hidden rounded-xl bg-black shadow-[0_0_0_3px_#000,0_0_24px_#3ef2ff44]">
                <Image src="/art/sketch.jpg" alt="The first pencil sketch of a Nōmi" width={400} height={400} className="flicker h-auto w-full opacity-90" style={{ filter: "invert(1) sepia(1) saturate(6) hue-rotate(130deg) brightness(1.1)" }} />
              </div>
              <p className="mt-2 text-center font-mono text-[10px] tracking-[0.2em] text-white/40">ORIGIN FILE · FIRST SKETCH</p>
            </div>
          </Reveal>

          <div className="mt-14 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-5">
            {nomis.map((n, i) => (
              <Reveal key={n.name} delay={i * 80} className={i === nomis.length - 1 ? "col-span-2 md:col-span-1" : ""}>
                <article tabIndex={0} className={`group h-full overflow-hidden rounded-3xl bg-panel outline-none transition duration-300 hover:-translate-y-2 focus-visible:-translate-y-2 ${CARD_GLOW[i]}`}>
                  <div className="holo relative aspect-square border-b-[3px] border-black" style={{ ["--img" as string]: `url(${optimized(n.img)})` }}>
                    <Image src={n.img} alt={n.name} fill sizes="(min-width:1024px) 20vw, (min-width:768px) 33vw, 50vw" className="object-cover saturate-[.85] transition duration-300 group-hover:saturate-125" />
                    <div className="scanlines pointer-events-none absolute inset-0 z-[3]" />
                    <div className="scan-sweep pointer-events-none absolute inset-x-0 top-0 z-[3] opacity-0 transition group-hover:opacity-100" />
                    <span className="absolute left-2.5 top-2.5 z-[4] rounded-full bg-black/70 px-2 py-0.5 font-mono text-[9px] tracking-[0.2em] text-white/70">SIG·0{i + 1}</span>
                  </div>
                  <div className="px-4 py-3">
                    <h3 className="font-display text-2xl">{n.name}</h3>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <Tear label="PREPARE FOR JUMP" />

      {/* ============ THE ROUTE — WARP ============ */}
      <section id="route" className="relative">
        <div className="mx-auto max-w-6xl px-5 pt-24 text-center">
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
        <div className="mx-auto max-w-4xl px-5 py-28">
          <Reveal className="text-center">
            <Kicker color="text-magenta">VEIL PROTOCOL</Kicker>
            <h2 className="comic mt-3 text-4xl sm:text-5xl">The Explorer&apos;s Code</h2>
          </Reveal>
          <div className="mt-12 space-y-5">
            {principles.map((p, i) => (
              <Reveal key={p.t} delay={i * 120}>
                <div className="ink flex flex-col gap-2 rounded-2xl bg-panel/80 p-6 shadow-[0_0_0_3px_#000,0_0_30px_#7b5cff33] sm:flex-row sm:items-center sm:gap-8">
                  <span className="font-display text-5xl text-transparent" style={{ WebkitTextStroke: "2px #3ef2ff" }}>0{i + 1}</span>
                  <div>
                    <h3 className="font-display text-2xl"><Glitch text={p.t} /></h3>
                    <p className="mt-1 text-white/60">{p.d}</p>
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
