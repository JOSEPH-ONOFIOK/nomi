"use client";

import { useEffect, useRef, useState } from "react";

export type SignalReadout = {
  lock: number; // 0..100, converges toward 100 then resets on a new target
  snr: number; // signal-to-noise, dB-ish
  freq: number; // MHz, drifting
  bearing: number; // degrees, sweeping
  distance: number; // light-years, easing down as we "approach"
  locked: boolean;
};

// A live scanner that genuinely recomputes every tick: the lock value eases
// toward its target with damped noise, SNR climbs as lock rises, frequency
// drifts on a sine, bearing sweeps, distance eases down. `target` is a 0..1
// goal (e.g. per chapter); bump `seed` to re-scan from scratch (a new jump).
export function useSignalMath(target = 1, seed = 0) {
  const [r, setR] = useState<SignalReadout>({ lock: 0, snr: 2, freq: 404, bearing: 0, distance: 9.4, locked: false });
  const state = useRef({ lock: 0, dist: 9.4, t: 0 });

  useEffect(() => {
    // new scan target: drop the lock and distance so it visibly re-acquires
    state.current.lock = Math.min(state.current.lock, 12);
    state.current.dist = 6 + Math.random() * 6;
  }, [seed]);

  useEffect(() => {
    const goal = target * 100;
    let raf = 0;
    let prev = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const s = state.current;
      s.t += dt;
      // lock eases toward goal with a little damped jitter — self-calculating
      const noise = Math.sin(s.t * 7.3 + seed) * 2.2 + Math.sin(s.t * 2.1) * 1.4;
      s.lock += (goal - s.lock) * dt * 1.6;
      const lockShown = Math.max(0, Math.min(100, s.lock + noise * (1 - s.lock / 100)));
      // distance eases down toward a floor
      s.dist += (0.4 - s.dist) * dt * 0.5;
      const snr = 2 + (lockShown / 100) * 26 + Math.sin(s.t * 5) * 1.2;
      const freq = 404 + Math.sin(s.t * 0.9 + seed) * 6 + Math.sin(s.t * 3.7) * 1.3;
      const bearing = (s.t * 42 + seed * 57) % 360;
      setR({
        lock: lockShown,
        snr,
        freq,
        bearing,
        distance: Math.max(0.2, s.dist),
        locked: lockShown > 97,
      });
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [target, seed]);

  return r;
}
