import type { Metadata } from "next";
import AllowList from "@/components/AllowList";
import DecodeIntro from "@/components/DecodeIntro";
import Leaderboard from "@/components/Leaderboard";
import Portal from "@/components/Portal";
import ReceiverGate from "@/components/ReceiverGate";
import Reveal from "@/components/Reveal";
import Transmission from "@/components/Transmission";
import { Glitch, Kicker, SiteFooter, SiteNav, Tear } from "@/components/ui";
import { site, transmission } from "@/lib/site";

export const metadata: Metadata = {
  title: `Incoming transmission — ${site.name}`,
  description: `Decode Transmission ${transmission.id} from past the Veil and join the Nōmi Explorer List.`,
};

export default function SignalPage() {
  return (
    <main className="overflow-x-clip">
      <DecodeIntro />
      <SiteNav />

      {/* ============ THE PORTAL + THE LIST (all above the fold) ============ */}
      <section className="relative pt-24 sm:pt-28">
        <div className="mx-auto max-w-6xl px-5 pb-16">
          {/* intro: heading on the left, copy + steps on the right */}
          <div className="relative z-10 grid gap-5 lg:grid-cols-[1fr_1fr] lg:items-end lg:gap-12">
            <div>
              <Kicker color="text-magenta">
                <span className="blink mr-2 inline-block h-2 w-2 rounded-full bg-lime align-middle" />
                INCOMING · {transmission.frequency.toFixed(1)} MHz<span className="hidden sm:inline"> · CH {transmission.id}</span>
              </Kicker>
              <h1 className="comic glitch-shake mt-3 text-[2.4rem] leading-[1.02] sm:text-5xl lg:text-6xl">
                <Glitch text="Answer the" /> <Glitch text="signal." className="text-lime" />
              </h1>
            </div>
            <div>
              <p className="max-w-lg text-white/75 sm:text-lg">
                Something came through the Veil. Put your name on the Explorer List, then unlock the receiver and decode what it says.
              </p>
              <ol className="mt-4 grid max-w-md grid-cols-2 gap-3 font-mono text-[11px] tracking-[0.15em]">
                <li>
                  <a href="#list" className="fx-btn flex items-center gap-3 rounded-xl border-2 border-magenta/40 bg-magenta/5 px-3 py-2.5 text-magenta transition hover:bg-magenta/15">
                    <span className="font-display text-xl">01</span> JOIN THE LIST
                  </a>
                </li>
                <li>
                  <a href="#receiver" className="fx-btn flex items-center gap-3 rounded-xl border-2 border-cyan/40 bg-cyan/5 px-3 py-2.5 text-cyan transition hover:bg-cyan/15">
                    <span className="font-display text-xl">02</span> DECODE
                  </a>
                </li>
              </ol>
            </div>
          </div>

          {/* portal beside the list */}
          <div className="mt-6 grid gap-4 sm:mt-8 sm:gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:grid-rows-[auto_1fr] lg:gap-x-10">
            <div className="relative mx-auto w-full max-w-[300px] self-center sm:max-w-[380px] lg:col-start-1 lg:row-start-1 lg:max-w-[480px]">
              <Portal src="/art/expedition.png" alt="Through the portal: the crew's world on the other side of the Veil" focus="50% 40%" />
              <span className="flicker absolute left-[6%] top-[12%] font-mono text-[10px] tracking-[0.25em] text-cyan/70">VEIL-02 ▸ OPEN</span>
              <span className="absolute bottom-[10%] right-[4%] font-mono text-[10px] tracking-[0.25em] text-magenta/70">SOURCE: UNKNOWN</span>
            </div>
            <div id="list" className="min-w-0 scroll-mt-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
              <p className="mb-3 font-mono text-xs tracking-[0.25em] text-magenta">01 // JOIN THE EXPLORER LIST</p>
              <AllowList />
            </div>
            <div className="self-start lg:col-start-1 lg:row-start-2">
              <Leaderboard />
            </div>
          </div>
        </div>
      </section>

      <Tear label="INCOMING TRANSMISSION" />

      {/* ============ 01 · THE RECEIVER ============ */}
      <section id="receiver" className="relative scroll-mt-20">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-20 md:grid-cols-2">
          <Reveal>
            <Kicker>02 // DECODE</Kicker>
            <h2 className="comic mt-3 text-4xl leading-tight sm:text-5xl">
              <Glitch text="A message from past the Veil." />
            </h2>
            <p className="mt-5 text-lg text-white/70">Three cycles ago the crews went dark. Then this started repeating on a frequency nobody uses.</p>
            <ol className="mt-8 space-y-4 font-mono text-sm text-white/70">
              {["Turn the dial until the static clears.", "Hold steady. It locks on by itself.", "Keep what it prints, and share your card."].map((s, i) => (
                <li key={s} className="flex items-center gap-4">
                  <span className="ink flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#161135] font-display text-cyan shadow-[0_0_14px_#3ef2ff55]">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
          </Reveal>
          <Reveal delay={120}>
            <ReceiverGate>
              <Transmission />
            </ReceiverGate>
          </Reveal>
        </div>
      </section>


      <SiteFooter />
    </main>
  );
}
