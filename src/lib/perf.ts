// Small helpers for keeping the visuals cheap on slower phones.

let lite: boolean | undefined;

/** True on low-end devices (few cores, little memory) or when Data Saver is on. */
export function isLite() {
  if (lite !== undefined) return lite;
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  lite = (nav.hardwareConcurrency || 8) <= 4 || (nav.deviceMemory || 8) <= 4 || !!nav.connection?.saveData;
  return lite;
}

/** Canvas pixel ratio: sharp enough, but never the full 3x of modern phones. */
export const canvasDpr = (max = 1.5) => Math.min(max, window.devicePixelRatio || 1);
