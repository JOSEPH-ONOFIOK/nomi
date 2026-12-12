// Tiny WebAudio kit for the story cutscene — all synth, no asset files.
// A low drone bed, a warp whoosh on jumps, and soft blips while typing.
// Everything is gated behind an explicit unmute (browsers block autoplay).

export class StoryAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private reverb: ConvolverNode | null = null;
  private wet: GainNode | null = null;
  private pad: { oscs: OscillatorNode[]; lfo: OscillatorNode } | null = null;
  private arpTimer: ReturnType<typeof setInterval> | null = null;
  private arpStep = 0;
  private lastBlip = 0;
  on = false;

  // A-minor-ish interstellar scale (Hz), spacey and hopeful.
  private pentatonic = [220, 261.63, 293.66, 329.63, 392, 440, 523.25];

  private ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0001;
    this.master.connect(this.ctx.destination);
    // a simple reverb bus for depth/space
    this.reverb = this.ctx.createConvolver();
    this.reverb.buffer = this.makeImpulse(2.6, 2.4);
    this.wet = this.ctx.createGain();
    this.wet.gain.value = 0.9;
    this.reverb.connect(this.wet).connect(this.master);
    return this.ctx;
  }

  private makeImpulse(seconds: number, decay: number) {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  async enable() {
    const ctx = this.ensure();
    if (ctx.state === "suspended") await ctx.resume();
    this.on = true;
    this.master!.gain.cancelScheduledValues(ctx.currentTime);
    this.master!.gain.setTargetAtTime(0.8, ctx.currentTime, 0.8); // gentle fade-in
    this.startPad();
    this.startArp();
  }

  disable() {
    if (!this.ctx || !this.master) return;
    this.on = false;
    this.master.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.6);
    if (this.arpTimer) { clearInterval(this.arpTimer); this.arpTimer = null; }
  }

  // a warm, wide chord pad with a slow filter sweep — the interstellar bed
  private startPad() {
    if (!this.ctx || !this.master || this.pad) return;
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.gain.value = 0.09;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 700;
    filter.Q.value = 0.8;
    filter.connect(gain);
    gain.connect(this.master);
    gain.connect(this.reverb!);
    // chord: low root, fifth, octave, a soft shimmer — slightly detuned for width
    const voices = [55, 82.41, 110, 164.81, 220];
    const oscs: OscillatorNode[] = [];
    voices.forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i < 2 ? "sawtooth" : "sine";
      o.frequency.value = f;
      o.detune.value = (i - 2) * 4;
      const vg = ctx.createGain();
      vg.gain.value = i < 2 ? 1 : 0.5;
      o.connect(vg).connect(filter);
      o.start();
      oscs.push(o);
    });
    // slow filter breathing
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.05;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 260;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();
    this.pad = { oscs, lfo };
  }

  // sparse, slow arpeggio floating over the pad
  private startArp() {
    if (this.arpTimer) return;
    this.arpTimer = setInterval(() => {
      if (!this.on) return;
      // play a note roughly every other beat, with rests
      if (Math.random() < 0.55) this.arpNote();
      this.arpStep++;
    }, 900);
  }

  private arpNote() {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const f = this.pentatonic[(this.arpStep + (Math.random() * 3 | 0)) % this.pentatonic.length] * 2;
    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    o.connect(g);
    g.connect(this.master);
    g.connect(this.reverb!);
    o.start(t);
    o.stop(t + 1.7);
  }

  // a rising whoosh when the ship jumps through a portal
  whoosh() {
    if (!this.on || !this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    // noise burst
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.9, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(300, t);
    bp.frequency.exponentialRampToValueAtTime(3200, t + 0.5);
    bp.frequency.exponentialRampToValueAtTime(400, t + 0.9);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    src.connect(bp).connect(g); g.connect(this.master); g.connect(this.reverb!);
    src.start(t);
    src.stop(t + 0.95);
    // sub thump on arrival
    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.setValueAtTime(140, t + 0.45);
    sub.frequency.exponentialRampToValueAtTime(48, t + 0.9);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, t + 0.45);
    sg.gain.exponentialRampToValueAtTime(0.6, t + 0.52);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    sub.connect(sg).connect(this.master);
    sub.start(t + 0.45);
    sub.stop(t + 1.15);
  }

  // a short blip as characters type (throttled so it reads as a transmission)
  blip() {
    if (!this.on || !this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    if (t - this.lastBlip < 0.045) return;
    this.lastBlip = t;
    const osc = ctx.createOscillator();
    osc.type = "square";
    osc.frequency.value = 820 + Math.random() * 180;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.045, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  // a clean tuning beep for the intro
  beep(freq = 660) {
    if (!this.on || !this.ctx || !this.master) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.42);
  }

  dispose() {
    if (this.arpTimer) { clearInterval(this.arpTimer); this.arpTimer = null; }
    try { this.pad?.oscs.forEach((o) => o.stop()); this.pad?.lfo.stop(); } catch { /* already stopped */ }
    this.ctx?.close();
    this.ctx = null;
    this.pad = null;
  }
}
