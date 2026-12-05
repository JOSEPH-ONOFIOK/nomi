"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { TASK_ORDER, isComplete, stageOf, type Spots, type Stage, type TaskId } from "@/lib/entry";
import { site, spotLabel, waitLabel } from "@/lib/site";
import type { AdminEntry } from "@/app/api/admin/entries/route";
import { LuArrowUpRight, LuCheck, LuDownload, LuRefreshCw, LuRotateCcw, LuTriangleAlert, LuX } from "react-icons/lu";

// The registrations dashboard at /admin: sign in with ADMIN_KEY, then review,
// approve or reject everyone on the Explorer List.

type Data = { entries: AdminEntry[]; spots: Spots | null; database: boolean; production: boolean };
type Filter = Stage | "all";

const REFRESH_MS = 30_000;
const fmt = (n: number) => n.toLocaleString("en-US");
const TASK_NAMES: Record<TaskId, string> = { follow: "Follow", engage: "Like + repost", tag: "Tag reply", wallet: "Wallet", post: "Locked in (says they posted their card)" };
const STAGE: Record<Stage, { label: string; cls: string }> = {
  to_review: { label: "To review", cls: "border-cyan/60 text-cyan" },
  approved: { label: "Approved", cls: "border-lime bg-lime text-black" },
  rejected: { label: "Rejected", cls: "border-magenta/70 text-magenta" },
  in_progress: { label: "In progress", cls: "border-white/20 text-white/50" },
};
const FILTERS: Filter[] = ["to_review", "approved", "rejected", "in_progress", "all"];

function ago(t: number) {
  const s = Math.max(1, Math.round((Date.now() - t) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
}

async function call(url: string, init?: RequestInit) {
  const res = await fetch(url, { ...init, headers: { "content-type": "application/json" }, cache: "no-store" });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, json };
}

const btn = "rounded-lg border-2 px-3 py-1.5 font-mono text-[11px] tracking-[0.12em] transition disabled:opacity-40";

export default function AdminPanel() {
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [data, setData] = useState<Data | null>(null);
  const [loadedAt, setLoadedAt] = useState(0);
  const [filter, setFilter] = useState<Filter>("to_review");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await call("/api/admin/entries");
    if (r.status === 401) return setAdmin(false);
    if (!r.ok) return setError("Couldn't load registrations.");
    setData(r.json as Data);
    setLoadedAt(Date.now());
    setError(null);
  }, []);

  useEffect(() => {
    call("/api/admin/session").then((r) => {
      setEnabled(r.json.enabled !== false);
      setAdmin(!!r.json.admin);
    });
  }, []);

  useEffect(() => {
    if (!admin) return;
    const first = setTimeout(load, 0);
    const id = setInterval(() => !document.hidden && load(), REFRESH_MS);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [admin, load]);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { to_review: 0, approved: 0, rejected: 0, in_progress: 0, all: 0 };
    for (const e of data?.entries ?? []) {
      c[stageOf(e)]++;
      c.all++;
    }
    return c;
  }, [data]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^@/, "");
    return (data?.entries ?? []).filter(
      (e) => (filter === "all" || stageOf(e) === filter) && (!q || e.handle.toLowerCase().includes(q) || e.wallet?.toLowerCase().includes(q) || (e.spot && spotLabel(e.spot).includes(q)) || (e.wait && waitLabel(e.wait).toLowerCase().includes(q))),
    );
  }, [data, filter, query]);

  const decide = async (handles: string[], review: "approved" | "rejected" | "clear") => {
    if (!handles.length) return;
    if (review === "rejected" && handles.length > 1 && !confirm(`Reject ${handles.length} registrations?`)) return;
    setBusy(true);
    const r = await call("/api/admin/review", { method: "POST", body: JSON.stringify({ handles, review }) });
    setBusy(false);
    if (!r.ok) return setError(r.json.error ?? "That didn't save. Try again.");
    setSelected(new Set());
    await load();
  };

  const toggle = (h: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(h)) n.delete(h);
      else n.add(h);
      return n;
    });
  const allShown = rows.length > 0 && rows.every((e) => selected.has(e.handle));

  // ---------- sign in ----------
  if (admin === null) return <Shell><p className="py-24 text-center font-mono text-sm tracking-[0.3em] text-white/40">LOADING…</p></Shell>;
  if (!admin) return <Shell><Login enabled={enabled} onIn={() => setAdmin(true)} /></Shell>;

  const spots = data?.spots;
  const noList = data && !data.database && data.production;

  return (
    <Shell
      right={
        <div className="flex flex-wrap items-center gap-2">
          <span className="hidden font-mono text-[10px] tracking-[0.2em] text-white/35 sm:inline">{loadedAt ? `UPDATED ${ago(loadedAt).toUpperCase()}` : ""}</span>
          <button onClick={load} className={`${btn} border-white/15 text-white/70 hover:border-cyan hover:text-cyan`}><LuRefreshCw /> REFRESH</button>
          <a href="/api/admin/export" className={`${btn} border-white/15 text-white/70 hover:border-lime hover:text-lime`}><LuDownload /> CSV</a>
          <button
            onClick={async () => {
              await call("/api/admin/session", { method: "DELETE" });
              setAdmin(false);
              setData(null);
            }}
            className={`${btn} border-white/15 text-white/50 hover:border-magenta hover:text-magenta`}
          >
            SIGN OUT
          </button>
        </div>
      }
    >
      {noList && (
        <p className="mb-5 rounded-xl border-2 border-magenta/50 bg-magenta/10 px-4 py-3 text-sm text-magenta">
          No database is connected, so there&apos;s no shared list to show. Add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in your hosting settings.
        </p>
      )}
      {data && !data.database && !data.production && (
        <p className="mb-5 rounded-xl border-2 border-dashed border-white/15 px-4 py-2 font-mono text-[11px] text-white/45">
          LOCAL TESTING: registrations are kept in memory and clear when the dev server restarts.
        </p>
      )}
      {error && <p className="mb-5 rounded-xl border-2 border-magenta/50 bg-magenta/10 px-4 py-2 font-mono text-xs text-magenta"><LuTriangleAlert className="inline-block align-[-0.15em]" /> {error}</p>}

      {/* ---------- stats ---------- */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Registered" value={fmt(counts.all)} />
        <Stat label="Finished all tasks" value={fmt(counts.all - counts.in_progress)} />
        <Stat label="Spots claimed" value={spots ? `${fmt(spots.taken)} / ${fmt(spots.cap)}` : "Off"} hint={spots ? (spots.taken >= spots.cap && spots.waitCap ? `waitlist ${fmt(spots.waitTaken ?? 0)} / ${fmt(spots.waitCap)}` : `${fmt(spots.cap - spots.taken)} left`) : "needs database"} />
        <Stat label="To review" value={fmt(counts.to_review)} tone="text-cyan" />
        <Stat label="Approved" value={fmt(counts.approved)} tone="text-lime" />
        <Stat label="Rejected" value={fmt(counts.rejected)} tone="text-magenta" />
      </div>
      {spots && (
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[.06]">
          <div className="h-full rounded-full bg-cyan shadow-[0_0_10px_#3ef2ff]" style={{ width: `${Math.min(100, (spots.taken / spots.cap) * 100)}%` }} />
        </div>
      )}

      {/* ---------- filters + search ---------- */}
      <div className="mt-7 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => {
                setFilter(f);
                setSelected(new Set());
              }}
              className={`shrink-0 rounded-full border-2 px-3.5 py-1.5 font-mono text-[11px] tracking-[0.12em] transition ${filter === f ? "border-white bg-white text-black" : "border-white/10 text-white/60 hover:border-white/30"}`}
            >
              {f === "all" ? "All" : STAGE[f].label} <span className="opacity-60">{fmt(counts[f])}</span>
            </button>
          ))}
        </div>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search @handle, 0x wallet or #spot"
          spellCheck={false}
          className="w-full rounded-xl border-2 border-white/15 bg-black/40 px-3 py-2 font-mono text-sm outline-none placeholder:text-white/30 focus:border-cyan lg:w-80"
        />
      </div>

      {/* ---------- bulk actions ---------- */}
      <div className={`sticky top-0 z-20 mt-3 flex flex-wrap items-center gap-2 rounded-xl border-2 px-3 py-2 backdrop-blur ${selected.size ? "border-cyan/50 bg-[#0b0820]/95" : "border-transparent"}`}>
        <label className="flex cursor-pointer items-center gap-2 font-mono text-[11px] tracking-[0.12em] text-white/60">
          <input
            type="checkbox"
            checked={allShown}
            onChange={() => setSelected(allShown ? new Set() : new Set(rows.map((e) => e.handle)))}
            className="h-4 w-4 accent-cyan"
          />
          {selected.size ? `${selected.size} SELECTED` : `SELECT ALL ${fmt(rows.length)}`}
        </label>
        {selected.size > 0 && (
          <div className="ml-auto flex gap-2">
            <button disabled={busy} onClick={() => decide([...selected], "approved")} className={`${btn} border-lime bg-lime text-black`}><LuCheck /> APPROVE</button>
            <button disabled={busy} onClick={() => decide([...selected], "rejected")} className={`${btn} border-magenta text-magenta`}><LuX /> REJECT</button>
            <button disabled={busy} onClick={() => decide([...selected], "clear")} className={`${btn} border-white/20 text-white/60`}>RESET</button>
          </div>
        )}
      </div>

      {/* ---------- list ---------- */}
      {!data ? (
        <p className="py-16 text-center font-mono text-sm tracking-[0.3em] text-white/40">LOADING…</p>
      ) : rows.length === 0 ? (
        <p className="py-16 text-center font-mono text-sm tracking-[0.2em] text-white/40">{query ? "NO MATCHES." : "NOTHING HERE YET."}</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {rows.map((e) => (
            <Row key={e.handle} e={e} checked={selected.has(e.handle)} onCheck={() => toggle(e.handle)} onDecide={(r) => decide([e.handle], r)} busy={busy} />
          ))}
        </ul>
      )}
    </Shell>
  );
}

function Row({ e, checked, onCheck, onDecide, busy }: { e: AdminEntry; checked: boolean; onCheck: () => void; onDecide: (r: "approved" | "rejected" | "clear") => void; busy: boolean }) {
  const stage = stageOf(e);
  const complete = isComplete(e);
  return (
    <li className={`grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 rounded-xl border-2 p-3 transition md:grid-cols-[auto_5rem_minmax(9rem,1.2fr)_6.5rem_minmax(9rem,1fr)_auto] md:items-center ${checked ? "border-cyan/60 bg-cyan/[.06]" : "border-white/[.07] bg-[#0b0820]/70"}`}>
      <input type="checkbox" checked={checked} onChange={onCheck} aria-label={`Select @${e.handle}`} className="row-span-2 mt-1 h-4 w-4 accent-cyan md:row-span-1 md:mt-0" />

      {/* spot */}
      <div className="hidden font-display text-lg text-lime md:block">{e.spot ? spotLabel(e.spot) : e.wait ? <span className="text-base text-[#f2d43a]">{waitLabel(e.wait)}</span> : <span className="font-mono text-xs text-white/25">—</span>}</div>

      {/* who */}
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          {e.spot && <span className="font-display text-lime md:hidden">{spotLabel(e.spot)}</span>}
          {!e.spot && e.wait && <span className="font-display text-[#f2d43a] md:hidden">{waitLabel(e.wait)}</span>}
          <a href={`https://x.com/${e.handle}`} target="_blank" rel="noreferrer" className="truncate font-display text-lg hover:text-cyan">@{e.handle}</a>
          <span className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] tracking-[0.12em] ${STAGE[stage].cls}`}>{STAGE[stage].label.toUpperCase()}</span>
          {complete && !e.spot && !e.wait && <span className="rounded-md border border-magenta/50 px-1.5 py-0.5 font-mono text-[10px] text-magenta">NO SPOT</span>}
        </div>
        <p className="mt-0.5 font-mono text-[10px] tracking-[0.1em] text-white/35">
          joined {ago(e.createdAt)}
          {e.spotAt ? ` · finished ${ago(e.spotAt)}` : ""}
          {e.reviewedAt ? ` · reviewed ${ago(e.reviewedAt)}` : ""}
        </p>
        {(e.referrals > 0 || e.referredBy) && (
          <p className="mt-0.5 font-mono text-[10px] text-white/45">
            {e.referrals > 0 && <span className="text-lime">invited {e.referrals}</span>}
            {e.referrals > 0 && e.referredBy && " · "}
            {e.referredBy && <>invited by @{e.referredBy}</>}
          </p>
        )}
        {e.sameNetwork.length > 0 && (
          <p className="mt-1 font-mono text-[10px] text-[#f2d43a]" title="Added their wallet from the same network: could be bots, or just people sharing Wi-Fi">
            <LuTriangleAlert className="inline-block align-[-0.15em]" /> same network as {e.sameNetwork.slice(0, 3).map((h) => `@${h}`).join(", ")}
            {e.sameNetwork.length > 3 ? ` +${e.sameNetwork.length - 3}` : ""}
          </p>
        )}
      </div>

      {/* tasks */}
      <div className="col-start-2 flex items-center gap-1.5 md:col-start-auto" aria-label={`${TASK_ORDER.filter((t) => e.done[t]).length} of ${TASK_ORDER.length} tasks done`}>
        {TASK_ORDER.map((t) => (
          <span key={t} title={`${TASK_NAMES[t]}: ${e.done[t] ? "done" : "not yet"}`} className={`h-3 w-3 rounded-sm border ${e.done[t] ? "border-lime bg-lime shadow-[0_0_6px_#aaff00]" : "border-white/20"}`} />
        ))}
        {e.tagLink && (
          <a href={e.tagLink} target="_blank" rel="noreferrer" className="ml-1 whitespace-nowrap font-mono text-[10px] text-cyan hover:underline" title={e.unchecked?.includes("tag") ? "Not checked against X: open it to confirm" : "Checked against X"}>
            reply{e.unchecked?.includes("tag") ? " ?" : ""} <LuArrowUpRight className="inline-block align-[-0.15em]" />
          </a>
        )}
        {e.postLink && (
          <a href={e.postLink} target="_blank" rel="noreferrer" className="ml-1 whitespace-nowrap font-mono text-[10px] text-magenta hover:underline" >
            card <LuArrowUpRight className="inline-block align-[-0.15em]" />
          </a>
        )}
        {!!e.unchecked?.length && <span className="ml-1 rounded border border-[#f2d43a]/60 px-1 font-mono text-[9px] tracking-[0.1em] text-[#f2d43a]">UNCHECKED</span>}
      </div>

      {/* wallet */}
      <div className="col-start-2 min-w-0 md:col-start-auto">
        {e.wallet ? (
          <button onClick={() => navigator.clipboard?.writeText(e.wallet!)} title="Copy wallet" className="max-w-full truncate font-mono text-xs text-white/70 hover:text-cyan">
            {e.wallet.slice(0, 8)}…{e.wallet.slice(-6)} ⧉
          </button>
        ) : (
          <span className="font-mono text-xs text-white/25">no wallet</span>
        )}
      </div>

      {/* actions */}
      <div className="col-start-2 flex gap-2 md:col-start-auto md:justify-end">
        {stage !== "approved" && (
          <button disabled={busy || !complete} title={complete ? "" : "They haven't finished every task"} onClick={() => onDecide("approved")} className={`${btn} border-lime/70 text-lime hover:bg-lime hover:text-black`} aria-label="Approve"><LuCheck /></button>
        )}
        {stage !== "rejected" && (
          <button disabled={busy} onClick={() => onDecide("rejected")} className={`${btn} border-magenta/60 text-magenta hover:bg-magenta hover:text-black`} aria-label="Reject"><LuX /></button>
        )}
        {e.review && (
          <button disabled={busy} onClick={() => onDecide("clear")} title="Back to To review" className={`${btn} border-white/15 text-white/50 hover:text-white`} aria-label="Back to To review"><LuRotateCcw /></button>
        )}
      </div>
    </li>
  );
}

function Stat({ label, value, hint, tone = "text-white" }: { label: string; value: string; hint?: string; tone?: string }) {
  return (
    <div className="rounded-xl border-2 border-white/[.07] bg-[#0b0820]/70 p-3">
      <p className="font-mono text-[10px] tracking-[0.2em] text-white/45">{label.toUpperCase()}</p>
      <p className={`mt-1 font-display text-2xl ${tone}`}>{value}</p>
      {hint && <p className="font-mono text-[10px] text-white/35">{hint}</p>}
    </div>
  );
}

function Shell({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <main className="mx-auto min-h-svh max-w-6xl px-4 py-6 sm:px-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-display text-xl tracking-wide">
            {site.name.toUpperCase()} <span className="text-cyan">· ADMIN</span>
          </p>
          <p className="font-mono text-[10px] tracking-[0.25em] text-white/40">EXPLORER LIST REGISTRATIONS</p>
        </div>
        {right}
      </header>
      {children}
    </main>
  );
}

function Login({ enabled, onIn }: { enabled: boolean; onIn: () => void }) {
  const [key, setKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (!enabled) return <p className="py-24 text-center text-white/60">The admin panel is off. Set ADMIN_KEY in your hosting settings to turn it on.</p>;
  return (
    <form
      onSubmit={async (ev) => {
        ev.preventDefault();
        setBusy(true);
        const r = await call("/api/admin/session", { method: "POST", body: JSON.stringify({ key }) });
        setBusy(false);
        if (r.ok) onIn();
        else setError(r.json.error ?? "Couldn't sign in.");
      }}
      className="mx-auto mt-16 max-w-sm rounded-2xl border-2 border-white/10 bg-[#0b0820]/80 p-6"
    >
      <label htmlFor="admin-key" className="font-mono text-[11px] tracking-[0.25em] text-white/50">ADMIN KEY</label>
      <input
        id="admin-key"
        type="password"
        value={key}
        onChange={(e) => setKey(e.target.value)}
        autoFocus
        autoComplete="current-password"
        className="mt-2 w-full rounded-xl border-2 border-white/15 bg-black/40 px-3 py-2 font-mono text-sm outline-none focus:border-cyan"
      />
      {error && <p className="mt-2 font-mono text-xs text-magenta"><LuTriangleAlert className="inline-block align-[-0.15em]" /> {error}</p>}
      <button disabled={busy || !key} className="fx-btn ink mt-4 w-full rounded-full bg-cyan py-2.5 font-display text-black disabled:opacity-40">
        {busy ? "Checking…" : "Sign in"}
      </button>
    </form>
  );
}
