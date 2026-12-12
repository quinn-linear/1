import type { BodyKind } from "@/lib/sling/course";

/**
 * Everything you hear is synthesised on the spot: an ambient bed that changes key in each sector, and bell-like
 * hops that climb the sector's scale, so a good run sounds like a tune going up.
 */

interface Key {
  /** Tonic in Hz. */
  root: number;
  scale: readonly number[];
  /** Pad chord, in semitones from the tonic. */
  pad: readonly number[];
  /** Pad brightness. */
  cutoff: number;
  /** Seconds between ambient twinkles, min and max. */
  twinkle: readonly [number, number];
  /** How much space wind you hear. */
  wind: number;
  /** How much the pad breathes in and out. */
  breath: number;
}

/** One key per sector theme: warm major at home, a breathing dorian in the Swell, glassy lydian in the Shard belt, low minor in the Deep field. */
const KEYS: readonly Key[] = [
  { root: 261.63, scale: [0, 2, 4, 7, 9], pad: [-24, -17, -8, -5], cutoff: 900, twinkle: [2.6, 5], wind: 0.5, breath: 0.12 },
  { root: 293.66, scale: [0, 2, 3, 7, 9], pad: [-24, -17, -9, -2], cutoff: 650, twinkle: [3.5, 6.5], wind: 0.8, breath: 0.45 },
  { root: 311.13, scale: [0, 2, 4, 6, 9], pad: [-24, -12, -5, 6], cutoff: 1500, twinkle: [1.3, 2.8], wind: 0.3, breath: 0.15 },
  { root: 220, scale: [0, 3, 5, 7, 10], pad: [-24, -17, -12, -9], cutoff: 480, twinkle: [4, 8], wind: 1, breath: 0.25 },
];

/** Bell character per body: the FM ratio, how bright the strike is, the octave and how long it rings. */
const TIMBRE: Record<BodyKind, { ratio: number; index: number; octave: number; dur: number }> = {
  globe: { ratio: 2, index: 1.2, octave: 0, dur: 1.1 },
  hatched: { ratio: 2, index: 1, octave: 0, dur: 1.1 },
  ringed: { ratio: 3, index: 1.1, octave: 0, dur: 1.2 },
  giant: { ratio: 1, index: 1.6, octave: -1, dur: 1.8 },
  pulsar: { ratio: 2, index: 1.4, octave: 0, dur: 1.3 },
  shard: { ratio: 3.5, index: 2.2, octave: 0, dur: 0.9 },
  dwarf: { ratio: 4, index: 1.3, octave: 1, dur: 0.6 },
  hole: { ratio: 1, index: 0.8, octave: -1, dur: 1.6 },
};

const semi = (n: number) => Math.pow(2, n / 12);
const degree = (k: Key, d: number) => k.scale[((d % k.scale.length) + k.scale.length) % k.scale.length] + 12 * Math.floor(d / k.scale.length);
const rnd = (a: number, b: number) => a + (b - a) * Math.random();

export interface Sfx {
  readonly muted: boolean;
  /** Call from a tap or key press: browsers only start audio from a user gesture. Starts the ambient bed. */
  unlock(): void;
  setMuted(muted: boolean): void;
  /** Moves the ambient bed into a sector's key. */
  setTheme(theme: number): void;
  launch(): void;
  /** `step` climbs the scale: how far into the sector this planet is. */
  capture(step: number, kind: BodyKind, bullseye: boolean, streak: number): void;
  star(): void;
  warn(stage: number): void;
  crash(cause: "crash" | "drift"): void;
  warp(): void;
  arrive(): void;
  /** A body charted in the atlas for the first time. */
  chart(): void;
  /** Time slows (true) or speeds back up (false): the music sags like a tape slowing down. */
  dilate(on: boolean): void;
}

interface Bed {
  voices: OscillatorNode[];
  filter: BiquadFilterNode;
  sweep: GainNode;
  breath: GainNode;
  wind: GainNode;
}

interface Send {
  pan?: number;
  verb?: number;
  echo?: number;
}

export function createSfx(initiallyMuted: boolean): Sfx {
  let muted = initiallyMuted;
  let ctx: AudioContext | null = null;
  let master: GainNode;
  let bus: GainNode;
  let verbIn: GainNode;
  let echoIn: GainNode;
  let noiseBuf: AudioBuffer;
  let bed: Bed | null = null;
  let theme = 0;
  let twinkleTimer: ReturnType<typeof setTimeout> | null = null;

  const key = () => KEYS[theme];

  function build(a: AudioContext) {
    const comp = a.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 3;
    comp.connect(a.destination);
    master = a.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(comp);
    bus = a.createGain();
    bus.connect(master);

    // A long, soft room made from decaying noise.
    const verb = a.createConvolver();
    const len = Math.floor(a.sampleRate * 2.8);
    const ir = a.createBuffer(2, len, a.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    verb.buffer = ir;
    verbIn = a.createGain();
    verbIn.gain.value = 0.55;
    verbIn.connect(verb).connect(master);

    // A dark echo that repeats a few times, like a call bouncing back.
    const delay = a.createDelay(1);
    delay.delayTime.value = 0.33;
    const fb = a.createGain();
    fb.gain.value = 0.38;
    const tone = a.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 2200;
    echoIn = a.createGain();
    echoIn.connect(delay);
    delay.connect(tone).connect(fb).connect(delay);
    tone.connect(master);

    noiseBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    document.addEventListener("visibilitychange", () => {
      if (!ctx) return;
      if (document.hidden) void ctx.suspend();
      else if (!muted) void ctx.resume();
    });
  }

  function audio(): AudioContext | null {
    if (muted || typeof window === "undefined") return null;
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
      build(ctx);
    }
    if (ctx.state === "suspended" && !document.hidden) void ctx.resume();
    return ctx;
  }

  function route(a: AudioContext, node: AudioNode, s: Send) {
    let out = node;
    if (s.pan && typeof a.createStereoPanner === "function") {
      const p = a.createStereoPanner();
      p.pan.value = s.pan;
      node.connect(p);
      out = p;
    }
    out.connect(bus);
    if (s.verb) {
      const g = a.createGain();
      g.gain.value = s.verb;
      out.connect(g).connect(verbIn);
    }
    if (s.echo) {
      const g = a.createGain();
      g.gain.value = s.echo;
      out.connect(g).connect(echoIn);
    }
  }

  /** An FM bell: a quick bright strike that mellows as it rings out. */
  function bell(freq: number, o: { gain?: number; dur?: number; ratio?: number; index?: number; delay?: number; detune?: number } & Send = {}) {
    const a = audio();
    if (!a) return;
    const { gain = 0.06, dur = 1.1, ratio = 2, index = 1.2, delay = 0, detune = 0 } = o;
    const t = a.currentTime + delay;
    const car = a.createOscillator();
    car.frequency.value = freq;
    car.detune.value = detune;
    const mod = a.createOscillator();
    mod.frequency.value = freq * ratio;
    const depth = a.createGain();
    depth.gain.setValueAtTime(freq * index, t);
    depth.gain.exponentialRampToValueAtTime(Math.max(1, freq * 0.02), t + dur * 0.45);
    mod.connect(depth).connect(car.frequency);
    const env = a.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(gain, t + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    car.connect(env);
    route(a, env, o);
    car.start(t);
    mod.start(t);
    car.stop(t + dur + 0.05);
    mod.stop(t + dur + 0.05);
  }

  function tone(freq: number, dur: number, type: OscillatorType, gain: number, slideTo?: number, delay = 0, s: Send = {}) {
    const a = audio();
    if (!a) return;
    const t = a.currentTime + delay;
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    route(a, g, s);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  /** Filtered noise whose filter sweeps from f0 to f1: whooshes, rushes and crunches. */
  function sweep(dur: number, gain: number, type: BiquadFilterType, f0: number, f1: number, q = 1, delay = 0, s: Send = {}) {
    const a = audio();
    if (!a) return;
    const t = a.currentTime + delay;
    const src = a.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = a.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.03, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g);
    route(a, g, s);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  /** The ambient bed: a slow, filtered chord with a breath, a little space wind, and the odd twinkle. */
  function startBed(a: AudioContext) {
    if (bed) return;
    const k = key();
    const filter = a.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = k.cutoff;
    filter.Q.value = 0.8;
    const sweepLfo = a.createOscillator();
    sweepLfo.frequency.value = 0.06;
    const sweepAmt = a.createGain();
    sweepAmt.gain.value = k.cutoff * 0.4;
    sweepLfo.connect(sweepAmt).connect(filter.frequency);
    const out = a.createGain();
    out.gain.value = 0.0001;
    out.gain.setTargetAtTime(0.055, a.currentTime, 2.5);
    const breathLfo = a.createOscillator();
    breathLfo.frequency.value = 0.22;
    const breath = a.createGain();
    breath.gain.value = 0.055 * k.breath;
    breathLfo.connect(breath).connect(out.gain);
    const voices: OscillatorNode[] = [];
    k.pad.forEach((n, i) => {
      for (const [type, cents] of [
        ["triangle", -6],
        ["sine", 7],
      ] as const) {
        const o = a.createOscillator();
        o.type = type;
        o.frequency.value = k.root * semi(n);
        o.detune.value = cents;
        const g = a.createGain();
        g.gain.value = i === 0 ? 0.32 : 0.2;
        o.connect(g).connect(filter);
        o.start();
        voices.push(o);
      }
    });
    filter.connect(out);
    route(a, out, { verb: 0.6 });

    const wsrc = a.createBufferSource();
    wsrc.buffer = noiseBuf;
    wsrc.loop = true;
    const wf = a.createBiquadFilter();
    wf.type = "bandpass";
    wf.frequency.value = 520;
    wf.Q.value = 0.9;
    const wLfo = a.createOscillator();
    wLfo.frequency.value = 0.035;
    const wAmt = a.createGain();
    wAmt.gain.value = 320;
    wLfo.connect(wAmt).connect(wf.frequency);
    const wind = a.createGain();
    wind.gain.value = 0.0001;
    wind.gain.setTargetAtTime(0.02 * k.wind, a.currentTime, 3);
    wsrc.connect(wf).connect(wind);
    route(a, wind, { verb: 0.4 });
    for (const n of [sweepLfo, breathLfo, wLfo, wsrc]) n.start();

    bed = { voices, filter, sweep: sweepAmt, breath, wind };
    scheduleTwinkle();
  }

  function scheduleTwinkle() {
    if (twinkleTimer) clearTimeout(twinkleTimer);
    const [lo, hi] = key().twinkle;
    twinkleTimer = setTimeout(() => {
      twinkleTimer = null;
      if (!muted && ctx?.state === "running") {
        const k = key();
        const d = Math.floor(rnd(0, k.scale.length * 2));
        bell(k.root * 4 * semi(degree(k, d)), { gain: 0.016, dur: 2.2, ratio: theme === 2 ? 3.5 : 2, index: 0.6, pan: rnd(-0.8, 0.8), verb: 0.9, echo: 0.35 });
      }
      scheduleTwinkle();
    }, rnd(lo, hi) * 1000);
  }

  /** Muffles the bed for a moment, like your ears ringing after a hit. */
  function muffle(depth: number, hold: number) {
    if (!ctx || !bed) return;
    const t = ctx.currentTime;
    const p = bed.filter.frequency;
    p.cancelScheduledValues(t);
    p.setTargetAtTime(depth, t, 0.05);
    p.setTargetAtTime(key().cutoff, t + hold, 0.9);
  }

  const sfx: Sfx = {
    get muted() {
      return muted;
    },
    unlock() {
      const a = audio();
      if (a) startBed(a);
    },
    setMuted(m) {
      muted = m;
      if (!ctx) return;
      const t = ctx.currentTime;
      master.gain.setTargetAtTime(m ? 0 : 0.9, t, 0.08);
      if (!m) {
        void ctx.resume();
        startBed(ctx);
      }
    },
    setTheme(next) {
      if (next === theme) return;
      theme = next;
      if (!ctx || !bed) return;
      const k = key();
      const t = ctx.currentTime;
      // Glide every voice into the new chord.
      bed.voices.forEach((o, i) => o.frequency.setTargetAtTime(k.root * semi(k.pad[Math.floor(i / 2)]), t, 1.4));
      bed.filter.frequency.setTargetAtTime(k.cutoff, t + 0.4, 1.2);
      bed.sweep.gain.setTargetAtTime(k.cutoff * 0.4, t, 1.5);
      bed.breath.gain.setTargetAtTime(0.055 * k.breath, t, 1.5);
      bed.wind.gain.setTargetAtTime(0.02 * k.wind, t, 2);
      scheduleTwinkle();
    },
    launch() {
      // A short "fwip" and a soft push.
      sweep(0.19, 0.11, "bandpass", 520, 2800, 1.4, 0, { pan: 0 });
      tone(150, 0.12, "sine", 0.09, 55);
    },
    capture(step, kind, bullseye, streak) {
      const k = key();
      const tb = TIMBRE[kind];
      const d = step + Math.min(4, streak);
      const f = k.root * 2 * semi(degree(k, d)) * Math.pow(2, tb.octave);
      bell(f, { gain: 0.075, dur: tb.dur, ratio: tb.ratio, index: tb.index, verb: 0.35, echo: 0.16 });
      // Pulsars shimmer: a second bell a hair out of tune.
      if (kind === "pulsar") bell(f, { gain: 0.035, dur: tb.dur, ratio: tb.ratio, index: 0.8, detune: 14, delay: 0.012, pan: 0.4, verb: 0.5 });
      // A body under the bell, and the bump of landing.
      tone(f / 2, 0.28, "sine", 0.045);
      tone(95, 0.1, "sine", 0.07, 48);
      if (bullseye) {
        // An arpeggio up from the note, one step longer for every bullseye in a row.
        const steps = [2, 4, 7, 9].slice(0, 2 + Math.min(2, streak - 1));
        steps.forEach((s, i) => {
          bell(k.root * 2 * semi(degree(k, d + s)) * Math.pow(2, Math.max(0, tb.octave)), { gain: 0.04, dur: 0.9, ratio: 3, index: 0.9, delay: 0.07 * (i + 1), pan: i % 2 ? 0.35 : -0.35, verb: 0.5, echo: 0.3 });
        });
      }
    },
    star() {
      const k = key();
      bell(k.root * 8 * semi(degree(k, 2)), { gain: 0.035, dur: 0.6, ratio: 3.5, index: 1, pan: -0.25, verb: 0.5 });
      bell(k.root * 8 * semi(degree(k, 4)), { gain: 0.03, dur: 0.8, ratio: 3.5, index: 1, delay: 0.07, pan: 0.25, verb: 0.6, echo: 0.25 });
    },
    warn(stage) {
      tone(stage > 1 ? 1700 : 1250, 0.04, "square", 0.014);
      if (stage > 1) tone(1700, 0.04, "square", 0.014, undefined, 0.09);
    },
    crash(cause) {
      if (cause === "crash") {
        tone(120, 0.5, "sine", 0.14, 36);
        sweep(0.4, 0.09, "lowpass", 2600, 180, 0.8);
        muffle(220, 0.6);
      } else {
        // Lost in space: a note drifting down and away.
        const k = key();
        tone(k.root * 2, 1, "sine", 0.05, k.root / 2, 0, { echo: 0.5, verb: 0.5 });
        muffle(320, 0.9);
      }
    },
    warp() {
      // Pulled in: a sub swoop, a rush closing down, and the bed holding its breath.
      tone(220, 1.3, "sine", 0.12, 30);
      sweep(1.25, 0.08, "lowpass", 5000, 120, 3);
      tone(55, 1.2, "triangle", 0.05, 110, 0, { verb: 0.6 });
      muffle(160, 1.1);
    },
    arrive() {
      // Out the other side in a new key: a rising arpeggio and a bright rush.
      const k = key();
      [0, 2, 4, 5, 7].forEach((s, i) => {
        bell(k.root * 2 * semi(degree(k, s)), { gain: 0.045, dur: 1.4, ratio: 2, index: 1, delay: 0.08 * i, pan: (i - 2) * 0.2, verb: 0.6, echo: 0.25 });
      });
      sweep(0.7, 0.05, "highpass", 300, 7000, 0.7, 0, { verb: 0.5 });
    },
    dilate(on) {
      if (on) tone(440, 0.4, "sine", 0.05, 130, 0, { verb: 0.4 });
      else tone(130, 0.25, "sine", 0.04, 440);
      if (!ctx || !bed) return;
      const t = ctx.currentTime;
      bed.voices.forEach((o, i) => o.detune.setTargetAtTime((i % 2 ? 7 : -6) + (on ? -300 : 0), t, on ? 0.12 : 0.25));
      const p = bed.filter.frequency;
      p.cancelScheduledValues(t);
      p.setTargetAtTime(on ? key().cutoff * 0.4 : key().cutoff, t, on ? 0.08 : 0.3);
    },
    chart() {
      const k = key();
      [5, 7, 9].forEach((s, i) => bell(k.root * 2 * semi(degree(k, s)), { gain: 0.035, dur: 1, ratio: 3, index: 0.7, delay: 0.32 + i * 0.11, verb: 0.6 }));
    },
  };
  return sfx;
}
