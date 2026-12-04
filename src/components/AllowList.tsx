"use client";

import Image from "next/image";
import { useState } from "react";
import { useSession } from "./Session";
import LockIn from "./LockIn";
import { TASK_ORDER, WALLET, isComplete, type TaskId } from "@/lib/entry";
import { PINNED_ID, X_HANDLE, listOpen, site } from "@/lib/site";

const US = X_HANDLE.replace("@", "");
const HUES = ["#3ef2ff", "#ff3df0", "#aaff00", "#7b5cff"];

const openX = (url: string) => window.open(url, "_blank", "noopener,noreferrer");
const intent = (path: string, params: Record<string, string>) => `https://x.com/intent/${path}?${new URLSearchParams(params)}`;
const pinned = site.pinnedPost || site.x;

function XLogo({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} fill-current`} aria-hidden>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

const btn = "fx-btn inline-flex items-center gap-2 rounded-full border-2 border-white/20 bg-white/5 px-4 py-2 font-mono text-xs tracking-[0.15em] text-white transition hover:border-cyan hover:text-cyan disabled:opacity-40";
const btnHot = "fx-btn ink inline-flex items-center gap-2 rounded-full bg-magenta px-5 py-2 font-display text-black shadow-[0_0_20px_#ff3df066] transition hover:shadow-[0_0_32px_#ff3df0] disabled:opacity-40";
const field = "min-w-0 flex-1 rounded-xl border-2 border-white/15 bg-black/40 px-3 py-2 font-mono text-sm text-white outline-none placeholder:text-white/30 focus:border-cyan focus:shadow-[0_0_14px_#3ef2ff44] disabled:opacity-50";

// One task, as a channel on the receiver
function Step({ n, title, done, children }: { n: number; title: string; done: boolean; children: React.ReactNode }) {
  const hue = HUES[n - 1];
  return (
    <div className={`relative overflow-hidden rounded-2xl border-2 p-4 transition sm:p-5 ${done ? "border-lime/60 bg-lime/[.06]" : "border-white/10 bg-[#0b0820]/70"}`}>
      <div className="flex items-center gap-3">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 font-mono text-sm font-bold ${done ? "pop-in border-lime bg-lime text-black shadow-[0_0_16px_#aaff00]" : ""}`}
          style={done ? undefined : { borderColor: hue, color: hue, boxShadow: `0 0 12px ${hue}55` }}
        >
          {done ? "✓" : `0${n}`}
        </span>
        <h3 className="font-display text-lg leading-tight sm:text-xl">{title}</h3>
        {done && <span className="ml-auto font-mono text-[10px] tracking-[0.25em] text-lime">LOCKED</span>}
      </div>
      <div className="mt-3 sm:pl-[52px]">{children}</div>
    </div>
  );
}

// Link input + verify button, for the two post tasks
function LinkProof({ task, disabled }: { task: TaskId; disabled?: boolean }) {
  const { task: run } = useSession();
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const r = await run({ task, link });
        setBusy(false);
        if (r.error) setError(r.error);
      }}
      className="mt-3"
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://x.com/you/status/…" disabled={disabled} spellCheck={false} className={field} />
        <button type="submit" disabled={busy || disabled || !link.trim()} className={btnHot}>
          {busy ? "Scanning…" : "Verify"}
        </button>
      </div>
      {error && <p className="mt-2 font-mono text-xs text-magenta">⚠ {error}</p>}
    </form>
  );
}

function DevConnect() {
  const { devConnect } = useSession();
  const [handle, setHandle] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setError((await devConnect(handle)).error ?? null);
      }}
      className="mx-auto mt-6 max-w-sm rounded-xl border-2 border-dashed border-white/15 p-3 text-left"
    >
      <p className="font-mono text-[10px] tracking-[0.2em] text-white/40">LOCAL TESTING ONLY (X KEYS NOT SET)</p>
      <div className="mt-2 flex gap-2">
        <input value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="@yourhandle" className={field} />
        <button className={btn}>GO</button>
      </div>
      {error && <p className="mt-1 font-mono text-xs text-magenta">{error}</p>}
    </form>
  );
}

// Four signal bars that light up as tasks lock
function Meter({ count }: { count: number }) {
  return (
    <div className="flex items-end justify-center gap-2" aria-label={`${count} of ${HUES.length} tasks done`}>
      {HUES.map((h, i) => (
        <span
          key={i}
          className="w-6 rounded-sm border-2 border-black transition-all duration-500 sm:w-8"
          style={{ height: 14 + i * 9, background: i < count ? h : "#ffffff14", boxShadow: i < count ? `0 0 14px ${h}` : "none" }}
        />
      ))}
      <span className="ml-3 font-mono text-xs tracking-[0.2em] text-white/50">{count}/{HUES.length} LOCKED</span>
    </div>
  );
}

export default function AllowList() {
  const { ready, auth, entry, notice, connect, disconnect, task, justLocked, clearLocked } = useSession();
  const [walletDraft, setWallet] = useState<string | null>(null);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [walletSaved, setWalletSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const wallet = walletDraft ?? entry?.wallet ?? "";
  const done = (t: TaskId) => !!entry?.done[t];
  const count = entry ? TASK_ORDER.filter((t) => entry.done[t]).length : 0;
  const complete = !!entry && isComplete(entry);
  const open = listOpen(auth);

  const saveWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!WALLET.test(wallet.trim())) {
      setWalletError("That isn't a valid EVM address. It starts with 0x followed by 40 characters.");
      return;
    }
    setSaving(true);
    const first = !entry?.wallet;
    const r = await task({ task: "wallet", wallet: wallet.trim() });
    setSaving(false);
    setWalletError(r.error ?? null);
    if (!r.error) setWalletSaved(!first);
  };

  return (
    <>
    {justLocked && entry && (
      <LockIn
        handle={entry.handle}
        onDone={() => {
          clearLocked();
          document.getElementById("receiver")?.scrollIntoView({ behavior: "smooth" });
        }}
      />
    )}
    <div className="relative overflow-hidden rounded-[2rem] bg-[#0b0820]/80 p-5 backdrop-blur-md glow-cyan sm:p-8">
      <div className="scanlines pointer-events-none absolute inset-0" />
      <div className="relative">
        <Meter count={count} />

        {notice && <p className="pop-in mt-5 rounded-xl border-2 border-cyan/50 bg-cyan/10 px-4 py-2 text-center font-mono text-sm text-cyan">{notice}</p>}

        {!ready ? (
          <p className="flicker mt-8 text-center font-mono text-sm tracking-[0.3em] text-white/40">SCANNING…</p>
        ) : !open ? (
          <div className="mt-8 text-center">
            <p className="font-display text-2xl">The list opens when our X goes live.</p>
            <p className="mt-2 font-mono text-xs tracking-[0.2em] text-white/40">KEEP LISTENING</p>
          </div>
        ) : !entry ? (
          <div className="mt-8 text-center">
            <button onClick={connect} disabled={auth !== "x"} className="fx-btn ink inline-flex items-center gap-3 rounded-full bg-white px-7 py-3 font-display text-xl text-black shadow-[0_0_30px_#3ef2ff66] transition hover:shadow-[0_0_44px_#3ef2ff] disabled:opacity-40">
              <XLogo className="h-5 w-5" /> Connect X
            </button>
            <p className="mt-3 font-mono text-[11px] tracking-[0.15em] text-white/40">WE ONLY READ YOUR PUBLIC HANDLE. WE NEVER POST FOR YOU.</p>
            {auth === "dev" && <DevConnect />}
          </div>
        ) : (
          <>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-violet/50 bg-violet/10 px-4 py-2">
              <p className="font-mono text-sm text-white/70">
                EXPLORER <span className="font-display text-lg text-white">@{entry.handle}</span>
              </p>
              <button onClick={disconnect} className="fx-link font-mono text-xs tracking-[0.15em] text-white/50 hover:text-magenta">
                DISCONNECT
              </button>
            </div>
            {!X_HANDLE && <p className="mt-3 font-mono text-[11px] text-lime/70">DEV: set site.x in src/lib/site.ts so the follow/tag tasks point at your account.</p>}

            <div className="mt-5 flex flex-col gap-3">
              <Step n={1} title={`Follow ${X_HANDLE || "our X"}`} done={done("follow")}>
                <button
                  onClick={() => {
                    if (US) openX(intent("follow", { screen_name: US }));
                    task({ task: "follow" });
                  }}
                  className={btn}
                >
                  <XLogo /> {done("follow") ? "FOLLOWED" : "FOLLOW ON X"}
                </button>
              </Step>

              <Step n={2} title="Like and repost the pinned post" done={done("engage")}>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      if (pinned) openX(PINNED_ID ? intent("like", { tweet_id: PINNED_ID }) : pinned);
                      task({ task: "engage", action: "like" });
                    }}
                    className={`${btn} ${entry.liked ? "border-magenta! text-magenta!" : ""}`}
                  >
                    ♥ {entry.liked ? "LIKED" : "LIKE"}
                  </button>
                  <button
                    onClick={() => {
                      if (pinned) openX(PINNED_ID ? intent("retweet", { tweet_id: PINNED_ID }) : pinned);
                      task({ task: "engage", action: "repost" });
                    }}
                    className={`${btn} ${entry.reposted ? "border-lime! text-lime!" : ""}`}
                  >
                    ⟲ {entry.reposted ? "REPOSTED" : "REPOST"}
                  </button>
                  {pinned && (
                    <a href={pinned} target="_blank" rel="noreferrer" className="fx-link font-mono text-xs text-white/50">
                      view post
                    </a>
                  )}
                </div>
              </Step>

              <Step n={3} title="Tag a friend under the pinned post" done={done("tag")}>
                {done("tag") ? (
                  <a href={entry.tagLink} target="_blank" rel="noreferrer" className="fx-link font-mono text-xs text-cyan">
                    see your reply →
                  </a>
                ) : (
                  <>
                    <p className="text-sm text-white/60">
                      {PINNED_ID ? "Reply under the pinned post and tag at least one friend" : `Post tagging ${X_HANDLE || "us"} and at least one friend`}, then paste your post&apos;s link.
                    </p>
                    {pinned && (
                      <button onClick={() => openX(pinned)} className={`${btn} mt-3`}>
                        <XLogo /> GO TO PINNED POST
                      </button>
                    )}
                    <LinkProof task="tag" />
                  </>
                )}
              </Step>

              <Step n={4} title="Add your EVM wallet" done={done("wallet")}>
                <form onSubmit={saveWallet}>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      value={wallet}
                      onChange={(e) => {
                        setWallet(e.target.value);
                        setWalletSaved(false);
                      }}
                      placeholder="0x…"
                      spellCheck={false}
                      autoComplete="off"
                      className={field}
                    />
                    <button type="submit" disabled={saving || wallet.trim() === entry.wallet} className={btnHot}>
                      {saving ? "Saving…" : entry.wallet ? "Update" : "Save"}
                    </button>
                  </div>
                  {walletError && <p className="mt-2 font-mono text-xs text-magenta">⚠ {walletError}</p>}
                  {walletSaved && <p className="pop-in mt-2 font-mono text-xs text-lime">WALLET UPDATED.</p>}
                </form>
              </Step>
            </div>

            {complete && (
              <div className="pop-in mt-6 flex flex-col items-center gap-3 rounded-2xl border-2 border-lime bg-lime/10 p-6 text-center shadow-[0_0_40px_#aaff0044]">
                <Image src="/art/logo.png" alt="" width={56} height={56} className="rounded-full border-[3px] border-black shadow-[0_0_20px_#aaff00]" />
                <p className="comic text-3xl">You&apos;re on the list, @{entry.handle}.</p>
                <p className="font-mono text-xs tracking-[0.15em] text-white/60">ALL FOUR SIGNALS LOCKED. THE RECEIVER IS UNLOCKED.</p>
                <a href="#receiver" className={`${btnHot} mt-1`}>
                  Now decode the signal ↓
                </a>
              </div>
            )}
          </>
        )}
      </div>
    </div>
    </>
  );
}
