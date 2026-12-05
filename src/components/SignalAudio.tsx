"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

// An original, generative ambient bed built from Web Audio: slow detuned pads
// through a long reverb, a sub, vinyl crackle, radio hiss and the odd
// far-off signal ping. No audio files: everything is synthesised here.

const CHORD_SECONDS = 9;
const VOLUME = 0.42;
// Midi notes. Root (sub) first, then the pad voicing.
const CHORDS: number[][] = [
  [41, 57, 60, 64, 67], // Fmaj7
  [40, 55, 59, 62, 66], // Em7(add9-ish)
  [38, 53, 57, 60, 64], // Dm9
  [36, 55, 59, 62, 64], // Cmaj9
];
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

type Engine = { ctx: AudioContext; master: GainNode; stop: () => void };

function noiseBuffer(ctx: AudioContext, seconds: number, fill: (i: number, last: number) => number) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let last = 0;
    for (let i = 0; i < len; i++) last = d[i] = fill(i, last);
  }
  return buf;
}

function startEngine(): Engine {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);

  // Dark reverb from a decaying noise impulse.
  const verb = ctx.createConvolver();
  // 3.5s tail: still long and dark, at about half the CPU of a 6s one.
  const irLen = 3.5 * ctx.sampleRate;
  verb.buffer = noiseBuffer(ctx, 3.5, (i) => (Math.random() * 2 - 1) * (1 - i / irLen) ** 2.5);
  const verbOut = ctx.createGain();
  verbOut.gain.value = 0.9;
  verb.connect(verbOut).connect(master);

  // Pad bus: a breathing low-pass, half dry, half into the reverb.
  const padFilter = ctx.createBiquadFilter();
  padFilter.type = "lowpass";
  padFilter.frequency.value = 900;
  padFilter.Q.value = 0.7;
  const lfo = ctx.createOscillator();
  const lfoAmt = ctx.createGain();
  lfo.frequency.value = 0.05;
  lfoAmt.gain.value = 450;
  lfo.connect(lfoAmt).connect(padFilter.frequency);
  lfo.start();
  const padDry = ctx.createGain();
  padDry.gain.value = 0.35;
  padFilter.connect(padDry).connect(master);
  padFilter.connect(verb);

  const timers: number[] = [];

  function playChord(notes: number[], at: number) {
    const end = at + CHORD_SECONDS + 4; // overlap into the next chord
    const [root, ...pad] = notes;
    pad.forEach((m, k) => {
      const env = ctx.createGain();
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(0.05, at + 3);
      env.gain.setValueAtTime(0.05, end - 4);
      env.gain.linearRampToValueAtTime(0, end);
      env.connect(padFilter);
      for (const detune of [-8, 7]) {
        const o = ctx.createOscillator();
        o.type = k % 2 ? "triangle" : "sawtooth";
        o.frequency.value = hz(m);
        o.detune.value = detune;
        o.connect(env);
        o.start(at);
        o.stop(end);
      }
    });
    // Sub bass, dry.
    const sub = ctx.createOscillator();
    const subEnv = ctx.createGain();
    sub.type = "sine";
    sub.frequency.value = hz(root - 12);
    subEnv.gain.setValueAtTime(0, at);
    subEnv.gain.linearRampToValueAtTime(0.22, at + 2.5);
    subEnv.gain.setValueAtTime(0.22, end - 4);
    subEnv.gain.linearRampToValueAtTime(0, end);
    sub.connect(subEnv).connect(master);
    sub.start(at);
    sub.stop(end);
  }

  // Schedule chords a little ahead of time, forever.
  let step = 0;
  let nextAt = ctx.currentTime + 0.1;
  const tick = () => {
    while (nextAt < ctx.currentTime + CHORD_SECONDS) {
      playChord(CHORDS[step % CHORDS.length], nextAt);
      nextAt += CHORD_SECONDS;
      step++;
    }
  };
  tick();
  timers.push(window.setInterval(tick, 2000));

  // Vinyl crackle: sparse clicks, looped.
  const crackle = ctx.createBufferSource();
  crackle.buffer = noiseBuffer(ctx, 5, () => (Math.random() < 0.0004 ? (Math.random() * 2 - 1) * 0.9 : 0));
  crackle.loop = true;
  const crackleHp = ctx.createBiquadFilter();
  crackleHp.type = "highpass";
  crackleHp.frequency.value = 1200;
  const crackleGain = ctx.createGain();
  crackleGain.gain.value = 0.22;
  crackle.connect(crackleHp).connect(crackleGain).connect(master);
  crackle.start();

  // Radio hiss: brown-ish noise in a band, slowly drifting in and out.
  const hiss = ctx.createBufferSource();
  hiss.buffer = noiseBuffer(ctx, 4, (_, last) => (last + (Math.random() * 2 - 1) * 0.08) * 0.98);
  hiss.loop = true;
  const hissBand = ctx.createBiquadFilter();
  hissBand.type = "bandpass";
  hissBand.frequency.value = 2400;
  hissBand.Q.value = 0.6;
  const hissGain = ctx.createGain();
  hissGain.gain.value = 0.05;
  const hissLfo = ctx.createOscillator();
  const hissLfoAmt = ctx.createGain();
  hissLfo.frequency.value = 0.08;
  hissLfoAmt.gain.value = 0.035;
  hissLfo.connect(hissLfoAmt).connect(hissGain.gain);
  hiss.connect(hissBand).connect(hissGain).connect(master);
  hiss.start();
  hissLfo.start();

  // A far-off signal ping every so often, mostly reverb.
  const ping = () => {
    const t = ctx.currentTime + 0.05;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(hz(CHORDS[(step + 3) % CHORDS.length][2] + 24), t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.06, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    o.connect(g).connect(verb);
    o.start(t);
    o.stop(t + 1.3);
    timers.push(window.setTimeout(ping, 11000 + Math.random() * 9000));
  };
  timers.push(window.setTimeout(ping, 6000));

  return {
    ctx,
    master,
    stop: () => {
      timers.forEach((t) => (clearInterval(t), clearTimeout(t)));
      void ctx.close();
    },
  };
}

const PREF_KEY = "nomi-signal-audio";
// Any of these counts as the "user gesture" browsers need before audio can start.
const UNLOCK_EVENTS = ["pointerdown", "mousedown", "click", "keydown", "touchend"] as const;

const PREF_EVENT = "nomi-signal-audio-change";
const subscribePref = (cb: () => void) => {
  window.addEventListener(PREF_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(PREF_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};
const setPref = (v: "on" | "off") => {
  localStorage.setItem(PREF_KEY, v);
  window.dispatchEvent(new Event(PREF_EVENT));
};

function fadeTo(e: Engine, value: number, seconds: number) {
  const g = e.master.gain;
  const now = e.ctx.currentTime;
  g.cancelScheduledValues(now);
  g.setValueAtTime(g.value, now);
  g.linearRampToValueAtTime(value, now + seconds);
}

// On by default. Browsers only allow sound after the visitor interacts, so it
// starts on their first click, tap or key press anywhere (or right away where
// the browser already allows it). Until then the button says TAP FOR SOUND,
// and clicking it starts the sound rather than muting it. Turning it off is
// remembered.
// One engine for the whole visit. Every page renders its own nav, so the
// button remounts on navigation; the music must not restart when it does.
let shared: Engine | null = null;

/**
 * A short "signal locked" chirp through the music, for when a task locks.
 * Plays only if the sound is already running: it never starts audio itself.
 * final = the last task: a brighter three-note rise.
 */
export function blip(final = false) {
  const e = shared;
  if (!e || e.ctx.state !== "running") return;
  const t0 = e.ctx.currentTime + 0.02;
  const notes = final ? [76, 81, 88] : [81, 88];
  notes.forEach((m, i) => {
    const t = t0 + i * 0.09;
    const o = e.ctx.createOscillator();
    const g = e.ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(hz(m), t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(final ? 0.16 : 0.11, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (final ? 0.7 : 0.35));
    o.connect(g).connect(e.master);
    o.start(t);
    o.stop(t + 0.8);
  });
}
let fadeTimer: number | undefined;

export default function SignalAudio() {
  const on = useSyncExternalStore(subscribePref, () => localStorage.getItem(PREF_KEY) !== "off", () => true);
  // Is the AudioContext actually running? (Already true when arriving from another page.)
  const [live, setLive] = useState(() => shared?.ctx.state === "running");

  const makeEngine = () => {
    // iOS: play even with the silent switch on (Safari 17+).
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = "playback";
    return startEngine();
  };

  useEffect(() => {
    if (shared) shared.ctx.onstatechange = () => setLive(shared?.ctx.state === "running");
    if (localStorage.getItem(PREF_KEY) === "off") return;
    const fresh = !shared;
    const e = (shared ??= makeEngine());
    e.ctx.onstatechange = () => setLive(e.ctx.state === "running");
    if (fresh) fadeTo(e, VOLUME, 3);
    const unlock = () => {
      if (!document.hidden && e.ctx.state !== "running") void e.ctx.resume().then(() => e.ctx.state === "running" && removeListeners());
    };
    const removeListeners = () => UNLOCK_EVENTS.forEach((t) => window.removeEventListener(t, unlock, true));
    UNLOCK_EVENTS.forEach((t) => window.addEventListener(t, unlock, true));
    unlock();
    return () => removeListeners(); // the engine itself lives on
  }, []);

  const toggle = () => {
    clearTimeout(fadeTimer);
    const e = shared;
    // Waiting on the browser: this click is the go-ahead, so start, don't mute.
    if (on && e && !live) {
      void e.ctx.resume();
      fadeTo(e, VOLUME, 2);
      return;
    }
    if (!on) {
      const en = (shared ??= makeEngine());
      en.ctx.onstatechange = () => setLive(en.ctx.state === "running");
      void en.ctx.resume();
      fadeTo(en, VOLUME, 3);
      setPref("on");
    } else {
      setPref("off");
      if (!e) return;
      fadeTo(e, 0, 1.2);
      fadeTimer = window.setTimeout(() => void e.ctx.suspend(), 1300);
    }
  };

  const waiting = on && !live;
  const label = !on ? "SIGNAL OFF" : waiting ? "TAP FOR SOUND" : "SIGNAL ON";

  // Go quiet while the tab is hidden; pick back up when it returns.
  useEffect(() => {
    const onVis = () => {
      const e = shared;
      if (!e || !on) return;
      void (document.hidden ? e.ctx.suspend() : e.ctx.resume());
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [on]);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on && !waiting ? "Mute signal audio" : "Play signal audio"}
      title={on && !waiting ? "Mute signal audio" : "Play signal audio"}
      className={`fx-btn flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border-2 px-3 font-mono text-[10px] tracking-[0.2em] transition ${waiting ? "audio-wait border-magenta/70 text-magenta" : on ? "border-cyan/70 text-cyan shadow-[0_0_14px_#3ef2ff55]" : "border-white/15 text-white/55 hover:text-white"}`}
    >
      <span className="flex h-3.5 items-end gap-[2px]" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`w-[3px] rounded-sm bg-current ${live && on ? "audio-bar" : ""}`} style={{ height: live && on ? undefined : "30%", animationDelay: `${i * -0.27}s` }} />
        ))}
      </span>
      {/* phones: just "TAP" while waiting, otherwise bars only; full label from sm up */}
      {waiting && <span className="sm:hidden">TAP</span>}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
