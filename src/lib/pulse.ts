"use client";

import { useSyncExternalStore } from "react";
import type { Spots } from "./entry";

// The list's live side (spots, latest lock-ins, top inviters), fetched from
// /api/pulse. One poll is shared by every component that asks for it, and it
// only runs while something is listening and the tab is visible.

export type Pulse = {
  spots: Spots | null;
  recent: { handle: string; spot: number; at: number }[];
  leaders: { handle: string; count: number }[];
};

const EVERY_MS = 20_000;
let data: Pulse | null = null;
let timer: number | undefined;
const listeners = new Set<() => void>();

async function load() {
  if (document.hidden) return;
  try {
    data = (await (await fetch("/api/pulse", { cache: "no-store" })).json()) as Pulse;
    listeners.forEach((l) => l());
  } catch {}
}

/** Fetch now, outside the regular poll (e.g. right after someone locks in). */
export const refreshPulse = () => void load();

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (listeners.size === 1) {
    void load();
    timer = window.setInterval(load, EVERY_MS);
    document.addEventListener("visibilitychange", load);
  }
  return () => {
    listeners.delete(cb);
    if (!listeners.size) {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    }
  };
}

export const usePulse = () => useSyncExternalStore(subscribe, () => data, () => null);
