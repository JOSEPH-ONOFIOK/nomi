"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useAccount, useConnect, useDisconnect, useChainId, useSwitchChain, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther } from "viem";
import { LuWallet, LuCircleCheck, LuTriangleAlert, LuExternalLink, LuLoader } from "react-icons/lu";
import { CHAIN, CLAIM_ADDRESS, NYRO_CLAIM_ABI, FCFS_PRICE_BNB, claimLive } from "@/lib/chain";
import Countdown from "@/components/Countdown";
import { site } from "@/lib/site";

type Tier = "gtd" | "fcfs" | "none" | "not_live" | "loading" | "idle";
type ProofRes = { tier: Exclude<Tier, "loading" | "idle">; proof?: `0x${string}`[]; spot?: string };

const box = "relative overflow-hidden rounded-2xl border-2 border-lime/30 bg-black/50 p-5 shadow-[0_0_50px_#00000080,inset_0_0_0_1px_#ffffff0a] backdrop-blur-sm sm:p-6";
const btnHot = "fx-btn ink inline-flex w-full items-center justify-center gap-2 rounded-full bg-lime px-6 py-3 font-display text-black shadow-[0_0_24px_#f0b90b66] transition hover:shadow-[0_0_38px_#f0b90b] disabled:opacity-40";
const btnGhost = "fx-btn inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-white/20 bg-white/5 px-6 py-3 font-mono text-sm tracking-[0.12em] text-white transition hover:border-lime hover:text-lime disabled:opacity-40";

export default function ClaimBox() {
  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending: connecting } = useConnect();
  const { disconnect } = useDisconnect();
  const chainId = useChainId();
  const { switchChain } = useSwitchChain();

  // "idle" with no wallet, "loading" while we look up a connected wallet's tier.
  const [lookup, setLookup] = useState<{ tier: Exclude<Tier, "idle">; proof: `0x${string}`[]; spot?: string } | null>(null);
  const tier: Tier = !address ? "idle" : lookup?.tier ?? "loading";
  const proof = lookup?.proof ?? [];
  const spot = lookup?.spot;

  // Look up the connected wallet's tier + proof. State only changes inside the
  // async callbacks; a disconnected wallet renders "idle" via the derived tier.
  useEffect(() => {
    if (!address) return;
    let live = true;
    fetch(`/api/claim-proof?wallet=${address}`)
      .then((r) => r.json() as Promise<ProofRes>)
      .then((d) => { if (live) setLookup({ tier: d.tier, proof: d.proof ?? [], spot: d.spot }); })
      .catch(() => { if (live) setLookup({ tier: "none", proof: [] }); });
    return () => { live = false; setLookup(null); };
  }, [address]);

  // Has this wallet already claimed on-chain?
  const { data: alreadyClaimed } = useReadContract({
    address: claimLive ? (CLAIM_ADDRESS as `0x${string}`) : undefined,
    abi: NYRO_CLAIM_ABI,
    functionName: "claimed",
    args: address ? [address] : undefined,
    query: { enabled: claimLive && !!address },
  });

  const { writeContract, data: txHash, isPending: signing, error: writeErr, reset } = useWriteContract();
  const { isLoading: confirming, isSuccess: claimed } = useWaitForTransactionReceipt({ hash: txHash });

  const wrongChain = isConnected && chainId !== CHAIN.id;

  const doClaim = () => {
    if (!claimLive) return;
    if (tier === "gtd") {
      writeContract({ address: CLAIM_ADDRESS as `0x${string}`, abi: NYRO_CLAIM_ABI, functionName: "claimGtd", args: [proof] });
    } else if (tier === "fcfs") {
      writeContract({ address: CLAIM_ADDRESS as `0x${string}`, abi: NYRO_CLAIM_ABI, functionName: "claimFcfs", args: [proof], value: parseEther(FCFS_PRICE_BNB) });
    }
  };

  // ---- not connected ----
  if (!isConnected) {
    const injected = connectors.find((c) => c.type === "injected") ?? connectors[0];
    return (
      <div className={box}>
        <TopAccent />
        <div className="mx-auto mb-4 flex justify-center gap-2.5">
          {["/art/n-shades.png", "/art/n-cyber.png", "/art/n-nerd.png"].map((src, i) => (
            <div key={src} className={`relative h-16 w-16 overflow-hidden rounded-xl border-2 bg-black/40 ${i === 0 ? "border-lime/60 shadow-[0_0_22px_#f0b90b55]" : "border-white/15 opacity-70"}`}>
              <Image src={src} alt="" fill sizes="64px" className="object-cover object-top scale-110" />
            </div>
          ))}
        </div>
        <p className="text-center font-display text-xl text-lime"><LuWallet className="inline-block align-[-0.15em]" /> Connect your wallet</p>
        <p className="mt-1 text-center text-sm text-white/55">Connect the BNB Chain wallet you added to your Explorer sign-up. That&apos;s the one on the list.</p>
        <button className={`${btnHot} mt-4`} disabled={connecting} onClick={() => injected && connect({ connector: injected })}>
          {connecting ? <><LuLoader className="animate-spin" /> CONNECTING…</> : <>CONNECT WALLET</>}
        </button>
        {!injected && <p className="mt-3 text-center font-mono text-[11px] text-white/40">No wallet detected. Install MetaMask or a BNB-compatible wallet.</p>}
      </div>
    );
  }

  const short = address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "";

  return (
    <div className={box}>
      <TopAccent />
      <div className="mb-3 flex items-center justify-between gap-3 font-mono text-[11px] tracking-[0.15em]">
        <span className="text-white/50">WALLET <span className="text-lime">{short}</span></span>
        <button className="text-white/40 underline-offset-2 hover:text-white hover:underline" onClick={() => disconnect()}>DISCONNECT</button>
      </div>
      {spot && (
        <div className="mb-4 flex items-center justify-between rounded-xl border-2 border-lime/40 bg-lime/[.06] px-4 py-2.5">
          <span className="font-mono text-[10px] tracking-[0.18em] text-white/55">YOUR SPOT</span>
          <span className="font-display text-xl text-lime drop-shadow-[0_0_14px_#f0b90b66]">{spot}</span>
        </div>
      )}

      {wrongChain ? (
        <Center icon={<LuTriangleAlert />} tone="warn" title="Wrong network">
          <p className="text-sm text-white/60">Your wallet is on the wrong chain. Nyro mints on <b className="text-lime">BNB Chain</b>.</p>
          <button className={`${btnHot} mt-4`} onClick={() => switchChain({ chainId: CHAIN.id })}>SWITCH TO BNB CHAIN</button>
        </Center>
      ) : !claimLive || tier === "not_live" ? (
        <div className="py-1 text-center">
          <p className="font-display text-xl text-lime">{spot ? "You’re on the list." : "Your claim is almost here."}</p>
          <p className="mt-1 text-sm text-white/60">
            {spot ? "Your spot is locked above. Claiming opens at mint:" : "The claim goes live at mint:"}
          </p>
          <div className="mt-4 flex justify-center">
            <Countdown />
          </div>
          {site.opensea && <a href={site.opensea} target="_blank" rel="noreferrer" className={`${btnGhost} mt-5`}>VIEW ON OPENSEA <LuExternalLink /></a>}
        </div>
      ) : claimed ? (
        <Center icon={<LuCircleCheck />} tone="ok" title="Nyro claimed 🎉">
          <p className="text-sm text-white/60">It&apos;s in your wallet. Welcome, Explorer.</p>
          {txHash && <a href={`https://bscscan.com/tx/${txHash}`} target="_blank" rel="noreferrer" className={`${btnGhost} mt-4`}>VIEW TRANSACTION <LuExternalLink /></a>}
        </Center>
      ) : alreadyClaimed ? (
        <Center icon={<LuCircleCheck />} tone="ok" title="Already claimed">
          <p className="text-sm text-white/60">This wallet has already claimed its Nyro. Check your wallet or OpenSea.</p>
          {site.opensea && <a href={site.opensea} target="_blank" rel="noreferrer" className={`${btnGhost} mt-4`}>VIEW ON OPENSEA <LuExternalLink /></a>}
        </Center>
      ) : tier === "loading" ? (
        <Center icon={<LuLoader className="animate-spin" />} title="Checking the list…">
          <p className="text-sm text-white/50">Looking up your wallet.</p>
        </Center>
      ) : tier === "gtd" ? (
        <TierClaim
          tag="GTD · GUARANTEED" tagClass="border-lime/60 text-lime"
          title="You’re on the Explorer List." price="FREE"
          sub="Your Nyro is reserved. Claim it, you only pay gas."
          signing={signing} confirming={confirming} err={writeErr?.message} onClaim={doClaim} onReset={reset}
        />
      ) : tier === "fcfs" ? (
        <TierClaim
          tag="FCFS · WAITLIST" tagClass="border-[#ff8a3d]/60 text-[#ff8a3d]"
          title="You’re on the waitlist."
          sub="First come, first served while supply lasts. Your wallet shows the exact amount when you claim."
          signing={signing} confirming={confirming} err={writeErr?.message} onClaim={doClaim} onReset={reset}
        />
      ) : (
        <Center icon={<LuTriangleAlert />} tone="warn" title="Not on the list">
          <p className="text-sm text-white/60">This wallet isn&apos;t on the Explorer List or the waitlist. If you signed up with a different wallet, disconnect and connect that one.</p>
          {site.opensea && <a href={site.opensea} target="_blank" rel="noreferrer" className={`${btnGhost} mt-4`}>MINT ON OPENSEA INSTEAD <LuExternalLink /></a>}
        </Center>
      )}
    </div>
  );
}

function TierClaim({ tag, tagClass, title, price, sub, signing, confirming, err, onClaim, onReset }: {
  tag: string; tagClass: string; title: string; price?: string; sub: string;
  signing: boolean; confirming: boolean; err?: string; onClaim: () => void; onReset: () => void;
}) {
  const busy = signing || confirming;
  return (
    <div>
      <div className="flex items-start gap-4">
        <div className={`relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-2 bg-black/40 ${tag.startsWith("GTD") ? "border-lime/60 shadow-[0_0_28px_#f0b90b55]" : "border-[#ff8a3d]/60 shadow-[0_0_24px_#ff8a3d44]"}`}>
          <Image src="/art/n-shades.png" alt="Your Nyro" fill sizes="96px" className="object-cover object-top scale-110" />
        </div>
        <div>
          <span className={`inline-block rounded-full border px-2.5 py-0.5 font-mono text-[10px] tracking-[0.18em] ${tagClass}`}>{tag}</span>
          <p className="mt-2 font-display text-2xl leading-tight">{title}</p>
        </div>
      </div>
      <p className="mt-3 text-sm text-white/55">{sub}</p>
      {price && (
        <div className="mt-4 flex items-baseline justify-between rounded-xl border-2 border-white/10 bg-white/[.03] px-4 py-3">
          <span className="font-mono text-[11px] tracking-[0.15em] text-white/50">YOUR PRICE</span>
          <span className="font-display text-xl text-lime">{price}</span>
        </div>
      )}
      <button className={`${btnHot} mt-4`} disabled={busy} onClick={onClaim}>
        {signing ? <><LuLoader className="animate-spin" /> CONFIRM IN WALLET…</> : confirming ? <><LuLoader className="animate-spin" /> MINTING…</> : <>CLAIM YOUR NYRO</>}
      </button>
      {err && (
        <p className="mt-3 rounded-lg border border-magenta/40 bg-magenta/[.08] px-3 py-2 font-mono text-[11px] text-magenta">
          {/user rejected|denied/i.test(err) ? "You cancelled the transaction." : err.slice(0, 160)}
          <button className="ml-2 underline" onClick={onReset}>retry</button>
        </p>
      )}
    </div>
  );
}

function TopAccent() {
  return <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lime/70 to-transparent" />;
}

function Center({ icon, title, children, tone }: { icon: React.ReactNode; title: string; children: React.ReactNode; tone?: "ok" | "warn" }) {
  const c = tone === "ok" ? "text-lime" : tone === "warn" ? "text-[#ff8a3d]" : "text-cyan";
  return (
    <div className="py-2 text-center">
      <div className={`mx-auto mb-2 text-3xl ${c}`}>{icon}</div>
      <p className="font-display text-xl">{title}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}
