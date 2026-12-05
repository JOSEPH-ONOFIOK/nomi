"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { TASK_ORDER, isComplete, type PublicEntry, type Spots } from "@/lib/entry";
import { blip } from "./SignalAudio";
import { refreshPulse } from "@/lib/pulse";

type Auth = "x" | "dev" | "off";
type Result = { error?: string };

type SessionValue = {
  ready: boolean;
  auth: Auth;
  entry: PublicEntry | null;
  // Numbered spots claimed so far, out of the list size (null until loaded / no data)
  spots: Spots | null;
  // Friends who joined through this person's invite link and counted
  referrals: number;
  notice: string | null;
  connect: () => void;
  devConnect: (handle: string) => Promise<Result>;
  disconnect: () => Promise<void>;
  task: (body: Record<string, unknown>) => Promise<Result>;
  // True right after the last task locks (not on a later visit), for the lock-in animation
  justLocked: boolean;
  clearLocked: () => void;
};

const Ctx = createContext<SessionValue | null>(null);

export const useSession = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSession outside SessionProvider");
  return v;
};

const AUTH_ERRORS: Record<string, string> = {
  cancelled: "You cancelled Connect X. Try again whenever you're ready.",
  expired: "That took too long. Please connect again.",
  handle_taken: "That handle is linked to a different X account.",
  list_full: "The Explorer List and the waitlist are both full.",
  rate_limited: "Too many tries. Wait a few minutes and try again.",
  unavailable: "Connect X isn't switched on yet.",
  x_failed: "X didn't respond properly. Please try again.",
};

async function post(url: string, body?: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  return (await res.json().catch(() => ({ error: "Something went wrong. Please try again." }))) as { entry?: PublicEntry; spots?: Spots; referrals?: number; error?: string };
}

// A friend's invite (?ref=handle), kept until this visitor adds their wallet
const INVITE = "nomi_ref";
export function readInvite() {
  try {
    return localStorage.getItem(INVITE);
  } catch {
    return null;
  }
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [auth, setAuth] = useState<Auth>("off");
  const [entry, setEntry] = useState<PublicEntry | null>(null);
  const [spots, setSpots] = useState<Spots | null>(null);
  const [referrals, setReferrals] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [justLocked, setJustLocked] = useState(false);
  const current = useRef<PublicEntry | null>(null);
  const apply = useCallback((e: PublicEntry | null) => {
    current.current = e;
    setEntry(e);
  }, []);

  useEffect(() => {
    // Messages from the X redirect, then tidy the address bar
    const q = new URLSearchParams(location.search);
    const err = q.get("auth_error");
    let msg: string | null = err ? (AUTH_ERRORS[err] ?? AUTH_ERRORS.x_failed) : null;
    const ref = q.get("ref")?.toLowerCase();
    try {
      if (ref && /^\w{1,15}$/.test(ref)) localStorage.setItem(INVITE, ref);
    } catch {}
    if (q.has("auth_error") || q.has("connected") || q.has("ref")) history.replaceState(null, "", `${location.pathname}${location.hash}`);

    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => {
        setAuth(d.auth);
        apply(d.entry);
        if (d.spots) setSpots(d.spots);
        setReferrals(d.referrals ?? 0);
        if (q.has("connected") && d.entry) msg = `Signal locked. Connected as @${d.entry.handle}.`;
      })
      .catch(() => {})
      .finally(() => {
        setNotice(msg);
        setReady(true);
      });
  }, [apply]);

  // Full page navigation: the route redirects to X's consent screen
  const connect = useCallback(() => {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- an API route that redirects to X, not a page
    location.href = "/api/auth/x/start";
  }, []);

  const devConnect = useCallback(async (handle: string) => {
    const d = await post("/api/auth/dev", { handle });
    if (d.entry) apply(d.entry);
    return { error: d.error };
  }, [apply]);

  const disconnect = useCallback(async () => {
    await post("/api/auth/logout");
    apply(null);
  }, [apply]);

  const task = useCallback(async (body: Record<string, unknown>) => {
    const before = current.current;
    const d = await post("/api/task", body);
    if (d.spots) setSpots(d.spots);
    if (typeof d.referrals === "number") setReferrals(d.referrals);
    if (d.entry) {
      const count = (e: PublicEntry | null) => (e ? TASK_ORDER.filter((t) => e.done[t]).length : 0);
      // A task just locked: chirp (if the sound is on) and a short buzz on phones
      if (count(d.entry) > count(before)) {
        const final = isComplete(d.entry);
        blip(final);
        navigator.vibrate?.(final ? [40, 60, 90] : 35);
        if (final) refreshPulse();
      }
      if (before && !isComplete(before) && isComplete(d.entry)) setJustLocked(true);
      apply(d.entry);
    }
    return { error: d.error };
  }, [apply]);

  const clearLocked = useCallback(() => setJustLocked(false), []);

  return <Ctx.Provider value={{ ready, auth, entry, spots, referrals, notice, connect, devConnect, disconnect, task, justLocked, clearLocked }}>{children}</Ctx.Provider>;
}
