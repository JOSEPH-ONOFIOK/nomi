import type { Metadata } from "next";
import Image from "next/image";
import Web3Provider from "@/components/Web3Provider";
import ClaimBox from "@/components/ClaimBox";
import ClaimProgress from "@/components/ClaimProgress";
import Countdown from "@/components/Countdown";
import { Kicker, SiteFooter, SiteNav } from "@/components/ui";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Claim your Nyro · ${site.name}`,
  description: "Explorer List holders claim their Nyro free. Waitlisters claim first come, first served.",
};

const NYROS = ["/art/n-shades.png", "/art/n-cyber.png", "/art/n-nerd.png", "/art/n-shift.png", "/art/n-tired.png"];

export default function ClaimPage() {
  return (
    <main className="overflow-x-clip">
      <SiteNav />

      {/* ---------- HERO ---------- */}
      <section className="relative pt-28 sm:pt-32">
        {/* gold-washed expedition backdrop */}
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <Image src="/art/scene-accent-bg.jpg" alt="" fill priority sizes="100vw"
            className="object-cover object-center opacity-[0.22] [mask-image:radial-gradient(ellipse_at_center,#000_30%,transparent_72%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#1b140033,transparent_60%)]" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[var(--color-void)]" />
        </div>

        <div className="mx-auto max-w-6xl px-5 pb-20">
          <div className="grid gap-10 lg:grid-cols-[1.05fr_minmax(380px,460px)] lg:items-center">
            {/* left: the pitch + a hero portrait */}
            <div>
              <Kicker color="text-lime">
                <span className="blink mr-2 inline-block h-2 w-2 rounded-full bg-lime align-middle" />
                CLAIM · {site.mintDate}
              </Kicker>
              <h1 className="mt-3 font-display text-5xl leading-[1.02] sm:text-6xl">
                Claim your <span className="text-lime drop-shadow-[0_0_24px_#f0b90b66]">Nyro</span>
              </h1>
              <p className="mt-4 max-w-md text-white/65">
                Connect the BNB Chain wallet you signed up with to see your spot now. Claiming opens at mint, guaranteed and free if you made the Explorer List.
              </p>
              <Countdown className="mt-6" />

              {/* framed nyro portrait strip */}
              <div className="mt-7 flex items-end gap-3">
                <div className="relative h-40 w-40 shrink-0 overflow-hidden rounded-2xl border-2 border-lime/50 bg-black/40 shadow-[0_0_40px_#f0b90b33]">
                  <Image src="/art/n-shades.png" alt="A Nyro explorer" fill sizes="160px" className="object-cover object-top scale-110" />
                  <div className="absolute inset-0 ring-1 ring-inset ring-white/10" />
                </div>
                <div className="hidden gap-2 sm:flex">
                  {NYROS.slice(1).map((src) => (
                    <div key={src} className="relative h-20 w-20 overflow-hidden rounded-xl border-2 border-white/15 bg-black/40">
                      <Image src={src} alt="" fill sizes="80px" className="object-cover object-top scale-110" />
                    </div>
                  ))}
                </div>
              </div>

              {/* tiers */}
              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                <Tier badge="GTD" badgeColor="text-lime border-lime/60" ring="border-lime/50 bg-lime/[.06] shadow-[0_0_30px_#f0b90b22]"
                  title="Explorer List" line="The first 500" price="FREE"
                  desc="Verified & guaranteed. You only pay gas." />
                <Tier badge="FCFS" badgeColor="text-[#ff8a3d] border-[#ff8a3d]/60" ring="border-[#ff8a3d]/40 bg-[#ff8a3d]/[.05]"
                  title="Waitlist" line="The next 1,000" price="CLAIM"
                  desc="First come, first served while supply lasts." />
              </div>

              <p className="mt-6 font-mono text-[11px] leading-relaxed text-white/35">
                Only trust the claim here and the official OpenSea link on {site.x ? "our X" : "our channels"}. Nyro will never DM you a mint link.
              </p>
            </div>

            {/* right: the live claim box */}
            <div className="relative">
              <div className="pointer-events-none absolute -inset-4 -z-10 rounded-[2rem] bg-[radial-gradient(ellipse_at_center,#f0b90b22,transparent_70%)]" />
              <Web3Provider>
                <ClaimBox />
                <ClaimProgress />
              </Web3Provider>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}

function Tier({ badge, badgeColor, ring, title, line, price, desc }: {
  badge: string; badgeColor: string; ring: string; title: string; line: string; price: string; desc: string;
}) {
  return (
    <div className={`rounded-xl border-2 p-4 ${ring}`}>
      <div className="flex items-center justify-between gap-2">
        <span className={`rounded-full border px-2 py-0.5 font-mono text-[10px] tracking-[0.18em] ${badgeColor}`}>{badge}</span>
        <span className="font-display text-lg text-lime">{price}</span>
      </div>
      <p className="mt-2 font-display leading-tight">{title}</p>
      <p className="font-mono text-[10px] tracking-[0.15em] text-white/40">{line.toUpperCase()}</p>
      <p className="mt-1.5 text-sm text-white/55">{desc}</p>
    </div>
  );
}
