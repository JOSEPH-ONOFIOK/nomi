"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { isComplete, type PublicEntry } from "@/lib/entry";

type Auth = "x" | "dev" | "off";
type Result = { error?: string };

type SessionValue = {
  ready: boolean;
  auth: Auth;
  entry: PublicEntry | null;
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
  return (await res.json().catch(() => ({ error: "Something went wrong. Please try again." }))) as { entry?: PublicEntry; error?: string };
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [auth, setAuth] = useState<Auth>("off");
  const [entry, setEntry] = useState<PublicEntry | null>(null);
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
    if (q.has("auth_error") || q.has("connected")) history.replaceState(null, "", `${location.pathname}${location.hash}`);

    fetch("/api/me")
      .then((r) => r.json())
      .then((d) => {
        setAuth(d.auth);
        apply(d.entry);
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
    if (d.entry) {
      if (before && !isComplete(before) && isComplete(d.entry)) setJustLocked(true);
      apply(d.entry);
    }
    return { error: d.error };
  }, [apply]);

  const clearLocked = useCallback(() => setJustLocked(false), []);

  return <Ctx.Provider value={{ ready, auth, entry, notice, connect, devConnect, disconnect, task, justLocked, clearLocked }}>{children}</Ctx.Provider>;
}
