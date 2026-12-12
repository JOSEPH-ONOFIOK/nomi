"use client";

import Image from "next/image";
import { Children, useEffect, useRef, useState, type ReactElement } from "react";
import { readInvite, useSession } from "./Session";
import { canShareFiles, cardNomi, downloadExplorerCard, explorerCardFile } from "@/lib/card";
import { usePulse } from "@/lib/pulse";
import LockIn from "./LockIn";
import { XButton } from "./ui";
import { APP_STATUS, TASK_ORDER, WALLET, allClosed, appStatus, isComplete, listIsFull, type PublicEntry, type Spots, type TaskId } from "@/lib/entry";
import { PINNED_ID, X_HANDLE, listOpen, site, spotLabel, waitLabel } from "@/lib/site";
import { LuCheck, LuCircleCheck, LuClipboardPaste, LuRepeat2, LuDownload, LuEye, LuHeart, LuLock, LuRadioTower, LuShare2, LuSparkles, LuTriangleAlert } from "react-icons/lu";

const US = X_HANDLE.replace("@", "");
// The five tasks as people see them, in TASK_ORDER
const TASK_INFO = [
  { short: "FOLLOW", title: `Follow ${X_HANDLE || "our X"}` },
  { short: "ENGAGE", title: "Like and repost the pinned post" },
  { short: "TAG", title: "Tag a friend or two on the pinned tweet and drop your comment" },
  { short: "WALLET", title: "Add your EVM / BNB wallet" },
  { short: "LOCK IN", title: "Post your Explorer card and lock in" },
];

// One colour per task, in TASK_ORDER
const HUES = ["#3ef2ff", "#ff3df0", "#f0b90b", "#7b5cff", "#ff8a3d"];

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

type StepProps = { n: number; short: string; title: string; done: boolean; children: React.ReactNode };

// One task: a channel on the receiver. Only the active one is on screen.
function Step({ n, title, done, children }: StepProps) {
  const hue = HUES[n - 1];
  return (
    <div>
      <div className="flex items-center justify-between gap-3 font-mono text-[10px] tracking-[0.25em]">
        <span style={{ color: hue }}>
          CH 0{n} / 0{TASK_ORDER.length}
        </span>
        {done ? <span className="text-lime">● LOCKED</span> : <span className="blink text-white/50">● AWAITING SIGNAL</span>}
      </div>
      <h3 className="mt-2 font-display text-2xl leading-tight sm:text-3xl" style={{ textShadow: `0 0 22px ${hue}55` }}>
        {title}
      </h3>
      <div className="mt-4">{children}</div>
    </div>
  );
}

// The tasks as a receiver: channel tabs on top, one task in view. Tuning
// follows the first unfinished task; tapping a tab overrides that until the
// next task locks, then it moves on to the next unfinished one by itself.
function Receiver({ children }: { children: ReactElement<StepProps>[] }) {
  const steps = Children.toArray(children) as ReactElement<StepProps>[];
  const doneCount = steps.filter((s) => s.props.done).length;
  const firstOpen = steps.findIndex((s) => !s.props.done);
  // A tab pick stays until the done count changes
  const [picked, setPicked] = useState<{ i: number; at: number } | null>(null);
  const active = picked && picked.at === doneCount ? picked.i : firstOpen === -1 ? (picked?.i ?? steps.length - 1) : firstOpen;
  const go = (i: number) => setPicked({ i: Math.max(0, Math.min(steps.length - 1, i)), at: doneCount });
  const cur = steps[active];
  const hue = HUES[active];
  const nextOpen = steps.findIndex((s, i) => i > active && !s.props.done);

  // When a task locks and the receiver tunes on by itself, move keyboard and
  // screen-reader focus to the new task (never on first load: that would scroll)
  const panel = useRef<HTMLDivElement>(null);
  const seen = useRef({ doneCount, active });
  useEffect(() => {
    const prev = seen.current;
    seen.current = { doneCount, active };
    if (doneCount > prev.doneCount && active !== prev.active) panel.current?.focus({ preventScroll: true });
  }, [doneCount, active]);

  return (
    <div className="mt-5">
      {/* channel tabs */}
      <div role="tablist" aria-label="Explorer List tasks" className="grid gap-1.5 sm:gap-2" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((s, i) => {
          const on = i === active;
          const h = HUES[i];
          return (
            <button
              key={s.props.short}
              type="button"
              role="tab"
              aria-selected={on}
              aria-label={`Task ${i + 1}: ${s.props.title}${s.props.done ? " (done)" : ""}`}
              onClick={() => go(i)}
              className={`relative flex flex-col items-center gap-0.5 rounded-xl border-2 px-1 py-2 font-mono transition ${on ? "-translate-y-0.5 bg-black/50" : "border-white/10 bg-black/20 hover:border-white/25"}`}
              style={on ? { borderColor: h, boxShadow: `0 0 18px ${h}55, inset 0 0 14px ${h}22` } : undefined}
            >
              <span className={`text-base font-bold leading-none sm:text-lg ${s.props.done ? "text-lime" : ""}`} style={!s.props.done ? { color: on ? h : `${h}99` } : undefined}>
                {s.props.done ? <LuCheck className="mx-auto" strokeWidth={3} /> : `0${i + 1}`}
              </span>
              <span className={`hidden text-[9px] tracking-[0.18em] sm:block ${on ? "text-white" : "text-white/40"}`}>{s.props.short}</span>
              {on && <span className="absolute -bottom-[9px] left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-b-2 border-r-2 bg-[#0b0820]" style={{ borderColor: h }} />}
            </button>
          );
        })}
      </div>

      {/* the tuned channel */}
      <div className="relative mt-3 overflow-hidden rounded-2xl border-2 p-4 sm:p-6" style={{ borderColor: `${hue}88`, background: `linear-gradient(180deg, ${hue}12, #0b0820cc 40%)` }}>
        <div className="scanlines pointer-events-none absolute inset-0 opacity-50" />
        <div key={active} ref={panel} tabIndex={-1} className="glitch-in relative outline-none" role="tabpanel" aria-label={cur.props.title}>
          {cur}
        </div>
      </div>

      {/* tuning controls */}
      <div className="mt-3 flex items-center justify-between font-mono text-[11px] tracking-[0.2em]">
        <button type="button" onClick={() => go(active - 1)} disabled={active === 0} className="fx-link text-white/50 hover:text-white disabled:opacity-25">
          ← PREV
        </button>
        <span className="text-white/35">
          {doneCount}/{steps.length} LOCKED
        </span>
        <button
          type="button"
          onClick={() => go(cur.props.done && nextOpen !== -1 ? nextOpen : active + 1)}
          disabled={active === steps.length - 1}
          className={`fx-link hover:text-white disabled:opacity-25 ${cur.props.done && nextOpen !== -1 ? "text-lime" : "text-white/50"}`}
        >
          {cur.props.done && nextOpen !== -1 ? `NEXT: CH 0${nextOpen + 1} →` : "NEXT →"}
        </button>
      </div>
    </div>
  );
}

// Checks the address as they type, so mistakes show before they hit Save
function WalletHint({ value }: { value: string }) {
  const v = value.trim();
  if (!v) return null;
  const ok = WALLET.test(v);
  const msg = ok
    ? "LOOKS LIKE A VALID EVM ADDRESS"
    : !v.startsWith("0x")
      ? "STARTS WITH 0x"
      : !/^0x[0-9a-fA-F]*$/.test(v)
        ? "ONLY 0-9 AND A-F AFTER 0x"
        : `${v.length}/42 CHARACTERS`;
  return (
    <p id="wallet-hint" aria-live="polite" className={`mt-2 font-mono text-[10px] tracking-[0.15em] ${ok ? "text-lime" : "text-white/45"}`}>
      {ok && <LuCircleCheck className="inline-block align-[-0.15em]" />} {msg}
    </p>
  );
}

// On phones that can share files: send the card straight into the X app
function ShareCard({ handle }: { handle: string }) {
  const [state, setState] = useState<"idle" | "busy" | "shared">("idle");
  if (!canShareFiles()) return null;
  return (
    <button
      type="button"
      disabled={state === "busy"}
      onClick={async () => {
        setState("busy");
        const file = await explorerCardFile(handle);
        try {
          if (!file) throw new Error("no card");
          await navigator.share({ files: [file], text: `I answered the signal. Explorer @${handle} reporting in 📡 ${X_HANDLE}` });
          setState("shared");
        } catch {
          setState("idle");
        }
      }}
      className="fx-btn ink inline-flex w-full items-center justify-center gap-2 rounded-full bg-cyan px-5 py-2.5 font-display text-base text-black shadow-[0_0_20px_#3ef2ff66] sm:w-auto"
    >
      {state === "busy" ? "Preparing…" : state === "shared" ? <><LuCheck /> Shared</> : <><LuShare2 /> Share card to X</>}
    </button>
  );
}

// Step 5's tick box + lock-in button
function LockInConfirm() {
  const { task: run } = useSession();
  const [posted, setPosted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="mt-4">
      <label className="flex cursor-pointer items-start gap-3 text-sm text-white/80">
        <input type="checkbox" checked={posted} onChange={(e) => setPosted(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-lime" />
        I posted my Explorer card on X and tagged {X_HANDLE || "you"} in the post.
      </label>
      <button
        type="button"
        disabled={!posted || busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          const r = await run({ task: "post", confirm: true });
          setBusy(false);
          if (r.error) setError(r.error);
        }}
        className="fx-btn ink mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-lime px-6 py-3 font-display text-lg text-black shadow-[0_0_24px_#f0b90b66] transition hover:shadow-[0_0_36px_#f0b90b] disabled:opacity-35 disabled:shadow-none sm:w-auto"
      >
        {busy ? "Locking in…" : <><LuLock /> Lock me in</>}
      </button>
      {error && <p className="mt-2 font-mono text-xs text-magenta"><LuTriangleAlert className="inline-block align-[-0.15em]" /> {error}</p>}
    </div>
  );
}

// Link input + verify button, for the reply task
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
      {error && <p className="mt-2 font-mono text-xs text-magenta"><LuTriangleAlert className="inline-block align-[-0.15em]" /> {error}</p>}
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

const fmt = (n: number) => n.toLocaleString("en-US");

// How many numbered spots are gone, plus the mint date. Once the list is
// full the bar switches to the waitlist.
function SpotsBar({ spots }: { spots: Spots }) {
  const onWait = listIsFull(spots) && !!spots.waitCap;
  return (
    <div className="mb-4 space-y-3">
      {/* Explorer List bar: show the mint line here; compact once the waitlist is open */}
      <Bar
        taken={spots.taken}
        cap={spots.cap}
        noun="SPOTS"
        kind="list"
        compact={onWait}
        showMint
        tag="GTD · FREE"
      />
      {/* Once the list is full, the waitlist bar sits right below it */}
      {onWait && (
        <>
          <p className="rounded-lg border border-[#ff8a3d]/50 bg-[#ff8a3d]/[.07] px-3 py-1.5 text-center font-mono text-[10px] tracking-[0.18em] text-[#ff8a3d]">
            {(spots.waitTaken ?? 0) >= spots.waitCap! ? <>THE LIST AND THE WAITLIST ARE FULL</> : <>EXPLORER LIST FULL · THE WAITLIST IS OPEN — JOIN IT BELOW</>}
          </p>
          <Bar taken={spots.waitTaken ?? 0} cap={spots.waitCap!} noun="WAITLIST SPOTS" kind="wait" tag="FCFS" />
        </>
      )}
    </div>
  );
}

// One progress bar — reused for the Explorer List and the waitlist.
function Bar({ taken, cap, noun, kind, compact = false, showMint = false, tag }: { taken: number; cap: number; noun: string; kind: "list" | "wait"; compact?: boolean; showMint?: boolean; tag?: string }) {
  const full = taken >= cap;
  const left = cap - taken;
  const pct = Math.min(100, (taken / cap) * 100);
  const onWait = kind === "wait";
  const last = !full && left <= Math.ceil(cap * 0.05);
  const low = !full && left <= Math.ceil(cap * 0.2);
  const col = full ? (onWait ? "#ff3df0" : "#aaff6a") : last ? "#ff3df0" : low || onWait ? "#ff8a3d" : "#3ef2ff";
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 font-mono text-[10px] tracking-[0.2em] sm:text-[11px]">
        <span className={full ? (onWait ? "text-magenta" : "font-bold text-[#aaff6a]") : "text-white/60"}>
          {full ? (
            onWait ? <>ALL {fmt(cap)} {noun} CLAIMED</> : <>✓ EXPLORER LIST FULL · ALL {fmt(cap)} SPOTS CLAIMED</>
          ) : (
            <>
              <span className="font-bold" style={{ color: col }}>{fmt(taken)}</span> / {fmt(cap)} {noun} CLAIMED
            </>
          )}
          {tag && (
            <span className={`ml-2 rounded-full border px-2 py-0.5 text-[9px] tracking-[0.18em] ${onWait ? "border-[#ff8a3d]/60 text-[#ff8a3d]" : "border-lime/60 text-lime"}`}>
              {tag}
            </span>
          )}
        </span>
        {showMint && (
          <span className="text-white/40">
            MINT: <span className="text-lime">{site.mintDate}</span>{site.mintPrice.toUpperCase() !== "TBA" && <> · <span className="text-lime">{site.mintPrice}</span></>}{site.mintSupply.toUpperCase() !== "TBA" && <> · <span className="text-lime">{site.mintSupply} SUPPLY</span></>} · {site.mintVenue.toUpperCase()}
          </span>
        )}
      </div>
      <div
        className={`mt-2 overflow-hidden rounded-full border-2 border-black bg-white/[.06] shadow-[0_0_0_1px_#ffffff14] ${compact ? "h-2" : "h-3"}`}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={cap}
        aria-valuenow={taken}
        aria-label={onWait ? "Waitlist spots claimed" : "Explorer List spots claimed"}
      >
        <div
          className="h-full rounded-full transition-[width,background] duration-700"
          style={{
            width: `${Math.max(pct, taken ? 1.5 : 0)}%`,
            background: full ? col : `repeating-linear-gradient(90deg, ${col} 0 10px, ${col}aa 10px 12px)`,
            boxShadow: `0 0 14px ${col}`,
          }}
        />
      </div>
      {!full && (
        <p className="mt-1.5 flex flex-wrap items-center justify-end gap-x-2 font-mono text-[10px] tracking-[0.2em] text-white/35">
          {last && <span className="blink rounded bg-magenta px-1.5 py-0.5 font-bold text-black">LAST {fmt(left)} {noun}</span>}
          {low && !last && <span className="font-bold text-[#ff8a3d]">FILLING UP ·</span>}
          <span>
            {fmt(left)} LEFT · {onWait ? `FINISH ALL ${TASK_ORDER.length} TASKS FOR A WAITLIST NUMBER` : `FIRST TO FINISH ALL ${TASK_ORDER.length} GET A NUMBER`}
          </span>
        </p>
      )}
    </div>
  );
}

// Live lock-ins, newest first, scrolling past like a news ticker
function LockTicker({ recent }: { recent: { handle: string; spot: number; at: number; wait?: boolean }[] }) {
  if (!recent.length) return null;
  const items = recent.map((r) => (
    <span key={`${r.handle}-${r.spot}`} className="mx-4 inline-flex items-center gap-1.5">
      <span className="h-1.5 w-1.5 rounded-full bg-lime shadow-[0_0_6px_#f0b90b]" />
      <span className="text-white/80">@{r.handle}</span> {r.wait ? "joined the waitlist" : "locked in"}{" "}
      <span className={`font-bold ${r.wait ? "text-[#ff8a3d]" : "text-lime"}`}>{r.wait ? waitLabel(r.spot) : spotLabel(r.spot)}</span>
      <span className="text-white/30">· {ago(r.at)}</span>
    </span>
  ));
  const runSecs = Math.max(14, recent.length * 5);
  return (
    <div className="mb-5 w-full min-w-0 max-w-full overflow-hidden rounded-lg border border-white/10 bg-black/30 py-1.5 font-mono text-[10px] tracking-[0.12em] text-white/50" aria-label="Latest lock-ins">
      {/* two copies so the loop is seamless */}
      <div className="ticker-run inline-flex whitespace-nowrap" style={{ animationDuration: `${runSecs}s` }}>
        <span>{items}</span>
        <span aria-hidden>{items}</span>
      </div>
    </div>
  );
}

const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? "just now" : m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`;
};

// What the five tasks are, shown before someone connects
function StepsPreview() {
  return (
    <ol className="mx-auto mt-6 grid max-w-md gap-1.5 text-left">
      {TASK_INFO.slice(0, 2).map((t, i) => (
        <li key={t.short} className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/25 px-3 py-2">
          <span className="font-mono text-sm font-bold" style={{ color: HUES[i] }}>0{i + 1}</span>
          <span className="text-sm text-white/75">{t.title}</span>
          <LuLock className="ml-auto text-xs opacity-50" aria-hidden />
        </li>
      ))}
    </ol>
  );
}

// Shown to someone who arrived through a friend's invite link
function InvitedBy() {
  const ref = readInvite();
  if (!ref) return null;
  return (
    <p className="pop-in mx-auto mb-1 mt-6 max-w-md rounded-xl border-2 border-lime/50 bg-lime/[.07] px-4 py-2 text-center text-sm" style={{ ["--r" as string]: "0deg" }}>
      <b className="text-lime">@{ref}</b> invited you to answer the signal. <LuRadioTower className="inline-block align-[-0.15em] text-lime" aria-hidden />
    </p>
  );
}

// Their invite link, as on Mochi: a friend counts once they connect X and add a wallet
// After locking in: nudge to turn on browser notifications so they hear about
// the mint / their spot. Uses the native Notification API — opt-in, no server.
function NotifyNudge() {
  const [state, setState] = useState<"idle" | "on" | "blocked" | "unsupported">(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
    return Notification.permission === "granted" ? "on" : Notification.permission === "denied" ? "blocked" : "idle";
  });
  if (state === "unsupported") return null;
  const ask = async () => {
    try {
      const p = await Notification.requestPermission();
      if (p === "granted") {
        setState("on");
        new Notification("Nyro notifications on 🛸", { body: "We'll ping you about the mint and your spot.", icon: "/art/logo.png" });
      } else setState(p === "denied" ? "blocked" : "idle");
    } catch { /* ignore */ }
  };
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-cyan/40 bg-cyan/[.06] p-4">
      <div className="min-w-0">
        <p className="font-display text-cyan"><LuRadioTower className="inline-block align-[-0.15em]" /> {state === "on" ? "Notifications on" : "Turn on notifications"}</p>
        <p className="mt-0.5 text-xs text-white/55">
          {state === "on" ? "You're set — we'll ping you about the mint and your spot."
            : state === "blocked" ? "Blocked. Allow notifications for this site in your browser settings."
            : "Get pinged the moment the mint goes live and when your spot is approved."}
        </p>
      </div>
      {state === "idle" && (
        <button onClick={ask} className="fx-btn ink shrink-0 rounded-full bg-cyan px-5 py-2 font-display text-sm text-black transition hover:-translate-y-0.5">
          Turn on
        </button>
      )}
      {state === "on" && <LuCircleCheck className="shrink-0 text-cyan" size={22} />}
    </div>
  );
}

function InviteLink({ handle, count }: { handle: string; count: number }) {
  const [copied, setCopied] = useState(false);
  const link = `${location.origin}/signal?ref=${handle.toLowerCase()}`;
  const text = `Something out there is calling. I answered the signal, join the ${site.name} Explorer List with me ${X_HANDLE}\n\n${link}`;
  return (
    <div className="mt-4 rounded-xl border-2 border-dashed border-cyan/40 bg-cyan/[.04] p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[11px] tracking-[0.2em] text-cyan">YOUR INVITE LINK</p>
        <p className="font-mono text-[11px] tracking-[0.15em] text-white/60">
          FRIENDS JOINED: <span className="font-bold text-lime">{count}</span>
        </p>
      </div>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <code className="min-w-0 flex-1 truncate rounded-xl border-2 border-white/15 bg-black/40 px-3 py-2 font-mono text-xs text-white/80">{link}</code>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard?.writeText(link).catch(() => {});
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className={`${btn} flex-1 justify-center`}
          >
            {copied ? "COPIED" : "COPY"}
          </button>
          <button type="button" onClick={() => openX(intent("post", { text }))} className={`${btnHot} flex-1 justify-center`}>
            <XLogo /> Share
          </button>
        </div>
      </div>
      <p className="mt-2 font-mono text-[10px] leading-relaxed text-white/40">A friend counts once they connect X and add their wallet. Friends on your own connection don&apos;t count.</p>
    </div>
  );
}

// Where their application stands (same wording as the floating badge)
function StatusBadge({ entry }: { entry: Pick<PublicEntry, "done" | "review"> }) {
  const st = APP_STATUS[appStatus(entry)];
  return (
    <span className="ml-1.5 rounded-md border px-1.5 py-0.5 text-[11px] tracking-[0.15em]" style={{ color: st.color, borderColor: `${st.color}99` }}>
      {st.label}
      {st.icon && <LuCircleCheck className="ml-1 inline-block align-[-0.15em]" />}
    </span>
  );
}

// One signal bar per task, lighting up as tasks lock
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
  const session = useSession();
  const { ready, auth, entry, referrals, notice, connect, disconnect, task, justLocked, clearLocked } = session;
  const pulse = usePulse();
  // The pulse is shared and cached for a few seconds, so after someone's own
  // lock-in their session count can be newer: show whichever is higher
  const spots = pulse?.spots && session.spots ? (pulse.spots.taken >= session.spots.taken ? pulse.spots : session.spots) : (pulse?.spots ?? session.spots);
  const [downloaded, setDownloaded] = useState(false);
  const [walletDraft, setWallet] = useState<string | null>(null);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [walletSaved, setWalletSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const wallet = walletDraft ?? entry?.wallet ?? "";
  const done = (t: TaskId) => !!entry?.done[t];
  const count = entry ? TASK_ORDER.filter((t) => entry.done[t]).length : 0;
  const complete = !!entry && isComplete(entry);
  const open = listOpen(auth);
  const full = listIsFull(spots);
  // The list and the waitlist are both full
  const closed = allClosed(spots);
  // Registered, but both filled up before they got a number
  const pending = !!entry && !entry.spot && !entry.wait && closed;

  const saveWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!WALLET.test(wallet.trim())) {
      setWalletError("That isn't a valid EVM address. It starts with 0x followed by 40 characters.");
      return;
    }
    setSaving(true);
    const first = !entry?.wallet;
    const r = await task({ task: "wallet", wallet: wallet.trim(), ref: readInvite() ?? undefined });
    setSaving(false);
    setWalletError(r.error ?? null);
    if (!r.error) setWalletSaved(!first);
  };

  return (
    <>
    {justLocked && entry && (
      <LockIn
        handle={entry.handle}
        spot={entry.spot}
        wait={entry.wait}
        onDone={() => {
          clearLocked();
          document.getElementById("receiver")?.scrollIntoView({ behavior: "smooth" });
        }}
      />
    )}
    <div className="relative overflow-hidden rounded-[2rem] bg-[#0b0820]/80 p-5 backdrop-blur-md glow-cyan sm:p-8">
      <div className="scanlines pointer-events-none absolute inset-0" />
      <div className="relative">
        {ready && open && spots && <SpotsBar spots={spots} />}
        {ready && open && <LockTicker recent={pulse?.recent ?? []} />}
        {!entry && <Meter count={count} />}

        {notice && <p className="pop-in mt-5 rounded-xl border-2 border-cyan/50 bg-cyan/10 px-4 py-2 text-center font-mono text-sm text-cyan">{notice}</p>}

        {!ready ? (
          <p className="flicker mt-8 text-center font-mono text-sm tracking-[0.3em] text-white/40">SCANNING…</p>
        ) : !open ? (
          <div className="mt-8 text-center">
            <p className="font-display text-2xl">Follow us on X and turn on notis.</p>
            <XButton className="mt-5" />
          </div>
        ) : !entry && closed ? (
          <div className="mt-8 text-center">
            <p className="comic text-3xl text-magenta">The list is full.</p>
            <p className="mx-auto mt-2 max-w-sm text-white/60">All {fmt(spots!.cap)} Explorer List spots and the waitlist are claimed. Follow us on X and turn on notis for what comes next.</p>
            <XButton className="mt-5" />
          </div>
        ) : !entry ? (
          <div className="mt-8 text-center">
            <button onClick={connect} disabled={auth !== "x"} className="fx-btn ink inline-flex items-center gap-3 rounded-full bg-white px-7 py-3 font-display text-xl text-black shadow-[0_0_30px_#3ef2ff66] transition hover:shadow-[0_0_44px_#3ef2ff] disabled:opacity-40">
              <XLogo className="h-5 w-5" /> Connect X
            </button>
            <p className="mt-3 font-mono text-[11px] tracking-[0.15em] text-white/40">WE ONLY READ YOUR PUBLIC HANDLE. WE NEVER POST FOR YOU.</p>
            {auth === "dev" && <DevConnect />}
            <InvitedBy />
            <p className="mt-6 font-mono text-[10px] tracking-[0.25em] text-white/40">YOUR FIRST STEPS</p>
            <StepsPreview />
          </div>
        ) : (
          <>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-violet/50 bg-violet/10 px-4 py-2">
              <p className="font-mono text-sm text-white/70">
                EXPLORER <span className="font-display text-lg text-white">@{entry.handle}</span>
                {entry.spot ? (
                  <>
                    <span className="ml-2 rounded-md bg-lime px-1.5 py-0.5 font-bold text-black">{spotLabel(entry.spot)}</span>
                    <StatusBadge entry={entry} />
                  </>
                ) : entry.wait ? (
                  <>
                    <span className="ml-2 rounded-md bg-[#ff8a3d] px-1.5 py-0.5 font-bold text-black">{waitLabel(entry.wait)}</span>
                    <StatusBadge entry={entry} />
                  </>
                ) : pending ? (
                  <span className="ml-2 rounded-md border border-magenta/60 px-1.5 py-0.5 text-[11px] tracking-[0.2em] text-magenta">PENDING</span>
                ) : null}
              </p>
              <button onClick={disconnect} className="fx-link font-mono text-xs tracking-[0.15em] text-white/50 hover:text-magenta">
                DISCONNECT
              </button>
            </div>
            {!X_HANDLE && <p className="mt-3 font-mono text-[11px] text-lime/70">DEV: set site.x in src/lib/site.ts so the follow/tag tasks point at your account.</p>}

            {pending ? (
              <div className="pop-in mt-6 rounded-2xl border-2 border-magenta/60 bg-magenta/[.07] p-6 text-center">
                <p className="font-mono text-[11px] tracking-[0.3em] text-magenta">STATUS · PENDING</p>
                <p className="comic mt-2 text-3xl">The list and the waitlist are full.</p>
                <p className="mx-auto mt-2 max-w-sm text-white/60">You&apos;re registered, @{entry.handle}, but both filled up before you got a number. Keep notis on for what&apos;s next.</p>
                <XButton className="mt-5" />
              </div>
            ) : (
            <Receiver>
              <Step n={1} short="FOLLOW" title={`Follow ${X_HANDLE || "our X"}`} done={done("follow")}>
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

              <Step n={2} short="ENGAGE" title="Like and repost the pinned post" done={done("engage")}>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      if (pinned) openX(PINNED_ID ? intent("like", { tweet_id: PINNED_ID }) : pinned);
                      task({ task: "engage", action: "like" });
                    }}
                    className={`${btn} ${entry.liked ? "border-magenta! text-magenta!" : ""}`}
                  >
                    <LuHeart className={entry.liked ? "fill-current" : ""} /> {entry.liked ? "LIKED" : "LIKE"}
                  </button>
                  <button
                    onClick={() => {
                      if (pinned) openX(PINNED_ID ? intent("retweet", { tweet_id: PINNED_ID }) : pinned);
                      task({ task: "engage", action: "repost" });
                    }}
                    className={`${btn} ${entry.reposted ? "border-lime! text-lime!" : ""}`}
                  >
                    <LuRepeat2 /> {entry.reposted ? "REPOSTED" : "REPOST"}
                  </button>
                  {pinned && (
                    <a href={pinned} target="_blank" rel="noreferrer" className="fx-link font-mono text-xs text-white/50">
                      view post
                    </a>
                  )}
                </div>
              </Step>

              <Step n={3} short="TAG" title="Tag a friend or two on the pinned tweet and drop your comment" done={done("tag")}>
                {done("tag") ? (
                  <a href={entry.tagLink} target="_blank" rel="noreferrer" className="fx-link font-mono text-xs text-cyan">
                    see your reply →
                  </a>
                ) : (
                  <>
                    <p className="text-sm text-white/60">
                      {PINNED_ID ? "Reply under the pinned post and tag at least one friend" : `Post tagging ${X_HANDLE || "us"} and at least one friend`}, then paste your reply&apos;s link.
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

              <Step n={4} short="WALLET" title="Add your EVM / BNB wallet" done={done("wallet")}>
                <p className="mb-2 font-mono text-[10px] leading-relaxed text-white/40">The mint is on BNB Chain. Paste your BNB (BSC) wallet — any EVM address works, since BNB uses the same 0x format.</p>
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
                      aria-describedby="wallet-hint"
                      className={field}
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const t = (await navigator.clipboard.readText()).trim();
                          if (t) {
                            setWallet(t);
                            setWalletSaved(false);
                            setWalletError(null);
                          }
                        } catch {
                          setWalletError("Couldn't read your clipboard. Long-press the box and paste instead.");
                        }
                      }}
                      className={btn}
                    >
                      <LuClipboardPaste /> PASTE
                    </button>
                    <button type="submit" disabled={saving || wallet.trim() === entry.wallet} className={btnHot}>
                      {saving ? "Saving…" : entry.wallet ? "Update" : "Save"}
                    </button>
                  </div>
                  <WalletHint value={wallet} />
                  {walletError && <p className="mt-2 font-mono text-xs text-magenta"><LuTriangleAlert className="inline-block align-[-0.15em]" /> {walletError}</p>}
                  {walletSaved && <p className="pop-in mt-2 font-mono text-xs text-lime">WALLET UPDATED.</p>}
                </form>
              </Step>

              <Step n={5} short="LOCK IN" title="Post your Explorer card and lock in" done={done("post")}>
                {done("post") ? (
                  <>
                  <div className="rounded-xl border-2 border-lime/60 bg-lime/[.07] p-4">
                    <p className="font-display text-xl text-lime"><LuLock className="inline-block align-[-0.15em]" /> You&apos;re locked in.</p>
                    <p className="mt-1 text-sm text-white/60">Your post is on record. The team reviews every Explorer card post before approving spots.</p>
                  </div>
                  <div className="mt-3 rounded-xl border-2 border-lime/40 bg-black/30 p-4">
                    <p className="font-display text-lime"><LuSparkles className="inline-block align-[-0.15em]" /> What happens at mint</p>
                    <ul className="mt-2 space-y-1.5 text-sm text-white/70">
                      <li>• It&apos;s a <b className="text-white">public mint on OpenSea</b> ({site.mintDate}).</li>
                      <li>• The <b className="text-lime">first {fmt(site.listCap)} (the Explorer List) are GTD — guaranteed and FREE.</b> Your spot is reserved; just claim it.</li>
                      <li>• The <b className="text-white">next {fmt(site.waitlistCap)} (the waitlist) are FCFS</b> — first come, first served when the public mint opens.</li>
                      <li>• The <b className="text-white">official OpenSea link</b> will be posted on {X_HANDLE || "our X"} — only trust that one.</li>
                      <li>• <b className="text-white">Turn on notifications below</b> so you don&apos;t miss it.</li>
                    </ul>
                    {site.opensea && (
                      <a href={site.opensea} target="_blank" rel="noopener noreferrer" className={`${btn} mt-3`}>
                        VIEW THE COLLECTION ON OPENSEA
                      </a>
                    )}
                  </div>
                  <NotifyNudge />
                  <InviteLink handle={entry.handle} count={referrals} />
                  </>
                ) : TASK_ORDER.some((t) => t !== "post" && !done(t)) ? (
                  <p className="rounded-xl border-2 border-dashed border-white/15 p-4 text-sm text-white/55">
                    <LuLock className="inline-block align-[-0.15em]" /> This is the final step. Finish steps 1 to 4 first, then post your card here to lock in your spot.
                  </p>
                ) : (
                  <>
                    <p className="rounded-xl border-2 border-cyan/40 bg-cyan/[.06] px-3 py-2 text-sm text-white/80">
                      <b className="text-cyan"><LuLock className="inline-block align-[-0.15em]" /> Final step.</b> Locking in claims your {full ? "number on the waitlist" : "numbered spot on the Explorer List"}. It can&apos;t be undone.
                    </p>
                    <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-white/65">
                      <li>
                        Download your Explorer card. Your signal partner is <b style={{ color: cardNomi(entry.handle).accent }}>{cardNomi(entry.handle).name}</b>.
                      </li>
                      <li>
                        Post it on X and <b className="text-white">tag {X_HANDLE || "us"}</b> in the post.
                      </li>
                      <li>Come back here and lock in.</li>
                    </ol>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <ShareCard handle={entry.handle} />
                      <button
                        type="button"
                        onClick={async () => setDownloaded(await downloadExplorerCard(entry.handle))}
                        className={`${btn} ${downloaded ? "border-lime! text-lime!" : ""}`}
                      >
                        <LuDownload /> {downloaded ? "DOWNLOADED" : "DOWNLOAD CARD"}
                      </button>
                      <button
                        type="button"
                        onClick={() => openX(intent("post", { text: `I answered the signal. Explorer @${entry.handle} reporting in 📡 ${X_HANDLE}` }))}
                        className={btnHot}
                      >
                        <XLogo /> Post on X
                      </button>
                    </div>
                    <InviteLink handle={entry.handle} count={referrals} />
                    <p className="mt-4 rounded-xl border-2 border-[#ff8a3d]/60 bg-[#ff8a3d]/[.07] px-3 py-2 text-sm text-[#ff8a3d]">
                      <LuEye className="inline-block align-[-0.15em]" /> <b>We&apos;re watching.</b> Lock in without posting your card and tagging {X_HANDLE || "us"}, and your spot is gone.
                    </p>
                    <LockInConfirm />
                  </>
                )}
              </Step>
            </Receiver>
            )}

            {complete && entry.wait && !entry.spot && (
              <div className="pop-in mt-6 flex flex-col items-center gap-3 rounded-2xl border-2 border-[#ff8a3d] bg-[#ff8a3d]/10 p-6 text-center shadow-[0_0_40px_#ff8a3d44]">
                <Image src="/art/logo.png" alt="" width={56} height={56} className="rounded-full border-[3px] border-black shadow-[0_0_20px_#ff8a3d]" />
                <p className="font-mono text-[11px] tracking-[0.3em] text-[#ff8a3d]">EXPLORER WAITLIST</p>
                <p className="comic text-6xl leading-none text-[#ff8a3d] sm:text-7xl" style={{ textShadow: "0 0 24px #ff8a3d88" }}>{waitLabel(entry.wait)}</p>
                <p className="comic text-2xl">You&apos;re on the waitlist, @{entry.handle}.</p>
                <p className="max-w-sm text-sm text-white/60">The {fmt(spots?.cap ?? site.listCap)} list spots went first. If spots open up, the waitlist moves up in order.</p>
                <p className="rounded-full border px-3 py-1 font-mono text-[11px] tracking-[0.2em]" style={{ color: APP_STATUS[appStatus(entry)].color, borderColor: APP_STATUS[appStatus(entry)].color }}>
                  APPLICATION · {APP_STATUS[appStatus(entry)].label}
                </p>
                <a href="#receiver" className={`${btnHot} mt-1`}>
                  Now decode the signal ↓
                </a>
              </div>
            )}

            {complete && (entry.spot || !spots) && (
              <div className="pop-in mt-6 flex flex-col items-center gap-3 rounded-2xl border-2 border-lime bg-lime/10 p-6 text-center shadow-[0_0_40px_#f0b90b44]">
                <Image src="/art/logo.png" alt="" width={56} height={56} className="rounded-full border-[3px] border-black shadow-[0_0_20px_#f0b90b]" />
                {entry.spot && (
                  <>
                    <p className="font-mono text-[11px] tracking-[0.3em] text-lime">EXPLORER LIST · SPOT</p>
                    <p className="comic text-6xl leading-none text-lime sm:text-7xl" style={{ textShadow: "0 0 24px #f0b90b88" }}>{spotLabel(entry.spot)}</p>
                  </>
                )}
                <p className="comic text-2xl">You&apos;re on the list, @{entry.handle}.</p>
                <p className="font-mono text-xs tracking-[0.15em] text-white/60">
                  {entry.spot ? `SPOT ${fmt(entry.spot)} OF ${fmt(spots?.cap ?? site.listCap)}.` : "ALL SIGNALS LOCKED."} THE RECEIVER IS UNLOCKED.
                </p>
                <p className="rounded-full border px-3 py-1 font-mono text-[11px] tracking-[0.2em]" style={{ color: APP_STATUS[appStatus(entry)].color, borderColor: APP_STATUS[appStatus(entry)].color }}>
                  APPLICATION · {APP_STATUS[appStatus(entry)].label}
                </p>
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
