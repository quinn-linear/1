/** Tiny synth: blips on a rising pentatonic scale, so a good run sounds like it is climbing. */
const SCALE = [0, 2, 4, 7, 9];

export interface Sfx {
  launch(): void;
  capture(hop: number, bullseye: boolean): void;
  star(): void;
  crash(): void;
  muted: boolean;
}

export function createSfx(initiallyMuted: boolean): Sfx {
  let ctx: AudioContext | null = null;
  const sfx: Sfx = {
    muted: initiallyMuted,
    launch: () => tone(330, 0.11, "triangle", 0.05, 560),
    capture: (hop, bullseye) => {
      const n = SCALE[hop % SCALE.length] + 12 * Math.min(2, Math.floor(hop / SCALE.length) % 3);
      const f = 392 * Math.pow(2, n / 12);
      tone(f, 0.16, "square", 0.035);
      if (bullseye) tone(f * 2, 0.22, "triangle", 0.04, undefined, 0.06);
    },
    star: () => tone(1568, 0.09, "sine", 0.05, 2093),
    crash: () => {
      tone(180, 0.35, "sawtooth", 0.05, 50);
      noise(0.3, 0.06);
    },
  };

  function audio(): AudioContext | null {
    if (sfx.muted || typeof window === "undefined") return null;
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  }

  function tone(freq: number, dur: number, type: OscillatorType, gain: number, slideTo?: number, delay = 0) {
    const a = audio();
    if (!a) return;
    const t = a.currentTime + delay;
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(a.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur: number, gain: number) {
    const a = audio();
    if (!a) return;
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource();
    const g = a.createGain();
    g.gain.value = gain;
    src.buffer = buf;
    src.connect(g).connect(a.destination);
    src.start();
  }

  return sfx;
}
