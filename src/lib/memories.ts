"use client";

import { useMemo, useSyncExternalStore } from "react";

// Decoded transmissions ("memories") live in localStorage; read them as an external store.
const STORE = "nomi:memories";
const STORE_EVENT = "nomi:memories-changed";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(STORE_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(STORE_EVENT, cb);
  };
}
const readRaw = () => localStorage.getItem(STORE) || "[]";
function parse(raw: string): string[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function saveMemory(id: string) {
  const mem = parse(readRaw());
  if (!mem.includes(id)) localStorage.setItem(STORE, JSON.stringify([...mem, id]));
  window.dispatchEvent(new Event(STORE_EVENT));
}

export function useMemories() {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "[]");
  return useMemo(() => parse(raw), [raw]);
}
