import Image from "next/image";

// A distinct backdrop behind the portal for each world. Pure CSS/SVG so it's
// cheap. phase: "00" signal · "01" base camp · "02" map room · "03" gathering
// · "04" vault.
export default function StorySetPiece({ phase, hue }: { phase: string; hue: string }) {
  if (phase === "01") {
    // Base Camp — a planet rising on the horizon with a camp flare
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute -bottom-[45%] left-1/2 h-[80vmin] w-[80vmin] -translate-x-1/2 rounded-full" style={{ background: `radial-gradient(circle at 50% 35%, ${hue}44, ${hue}18 45%, transparent 70%)`, boxShadow: `inset 0 20px 80px ${hue}55` }} />
        <div className="absolute bottom-[18%] left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full" style={{ background: "#fff", boxShadow: `0 0 20px 6px ${hue}` }} />
      </div>
    );
  }
  if (phase === "02") {
    // Map Room — a drifting perspective grid
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden [perspective:600px]" aria-hidden>
        <div className="grid-drift absolute inset-x-[-50%] bottom-0 h-[70%] [transform-origin:bottom]" style={{ transform: "rotateX(70deg)", backgroundImage: `linear-gradient(${hue}55 1px, transparent 1px), linear-gradient(90deg, ${hue}55 1px, transparent 1px)`, backgroundSize: "48px 48px", maskImage: "linear-gradient(transparent, #000 60%)" }} />
      </div>
    );
  }
  if (phase === "03") {
    // The Gathering — a row of little Nyro silhouettes along the horizon
    return (
      <div className="pointer-events-none absolute inset-x-0 bottom-[14%] flex items-end justify-center gap-5 opacity-70" aria-hidden>
        {[0, 1, 2, 3, 4].map((k) => (
          <div key={k} className="nyro-bob relative h-10 w-10 sm:h-14 sm:w-14" style={{ animationDelay: `${k * 0.3}s`, filter: `brightness(0) drop-shadow(0 0 8px ${hue})`, opacity: 0.5 + (k % 2) * 0.3 }}>
            <Image src="/art/logo.png" alt="" fill sizes="56px" className="object-contain" />
          </div>
        ))}
      </div>
    );
  }
  if (phase === "04") {
    // The Vault — floating collectible cards
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        {[
          { l: "18%", t: "26%", d: "0s", r: "-12deg" },
          { l: "72%", t: "32%", d: "0.6s", r: "10deg" },
          { l: "30%", t: "62%", d: "1.1s", r: "8deg" },
          { l: "64%", t: "66%", d: "1.5s", r: "-7deg" },
        ].map((c, k) => (
          <div key={k} className="vault-float absolute h-20 w-14 rounded-lg border-2 sm:h-28 sm:w-20" style={{ left: c.l, top: c.t, animationDelay: c.d, ["--r" as string]: c.r, borderColor: `${hue}aa`, background: `linear-gradient(160deg, ${hue}33, transparent)`, boxShadow: `0 0 18px ${hue}55` }} />
        ))}
      </div>
    );
  }
  // "00" The Signal — faint radiating rings
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden>
      {[0, 1, 2].map((k) => (
        <span key={k} className="signal-ring absolute rounded-full border" style={{ width: "30vmin", height: "30vmin", borderColor: `${hue}55`, animationDelay: `${k * 1.1}s` }} />
      ))}
    </div>
  );
}
