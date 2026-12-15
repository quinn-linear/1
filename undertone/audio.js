// Call unlock directly from a tap or keypress, before the first drop.
export function createAudio() {
  let ctx, master, mix, noise, round;
  let muted = false;
  let nextBloom = 0;
  const scale = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];

  function gain(value, output) {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(output);
    return node;
  }

  function pan(position, output) {
    if (!ctx.createStereoPanner) return output;
    const node = ctx.createStereoPanner();
    node.pan.value = position;
    node.connect(output);
    return node;
  }

  function band(hz, q, output) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = hz;
    filter.Q.value = q;
    filter.connect(output);
    return filter;
  }

  function drift(param, rate, range) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = rate;
    lfo.connect(gain(range, param));
    lfo.start();
  }

  function ocean() {
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    // Independent currents: slow pressure swells underneath a moving wash of grit.
    for (const side of [-1, 1]) {
      const current = ctx.createBufferSource();
      current.buffer = noise;
      current.loop = true;
      current.playbackRate.value = 0.84 + side * 0.07;
      const swell = gain(0.12, pan(side * 0.68, mix));
      drift(swell.gain, 0.061 + side * 0.017, 0.052);
      const low = band(126, 1.4, swell);
      drift(low.frequency, 0.038 + side * 0.01, 58);
      const wash = band(760, 2, gain(0.15, swell));
      drift(wash.frequency, 0.085 - side * 0.02, 450);
      current.connect(low);
      current.connect(wash);
      current.start(0, side + 1);

      const call = ctx.createOscillator();
      call.frequency.value = side < 0 ? 73.42 : 110;
      drift(call.detune, 0.11, 9);
      const breath = gain(0.032, swell);
      drift(breath.gain, 0.033 + side * 0.008, 0.03);
      call.connect(breath);
      call.start();
    }
  }

  let music,
    musicOff = false,
    restartScore;
  function score() {
    music = gain(musicOff ? 0 : 0.78, mix);
    const left = pan(-0.42, music),
      right = pan(0.42, music);
    // D minor pentatonic: leave the upper register for each live bloom.
    const chords = [
      [0, 7, 14, 17],
      [-5, 2, 10, 12],
      [-2, 5, 12, 15],
      [-9, 0, 7, 15],
      [-5, 5, 10, 14],
      [0, 7, 12, 17],
    ];
    const melody = [19, 22, 24, 17, 26, 19, 15, 24, 22, 17, 14, 12];
    let bar = 0,
      next = ctx.currentTime + 0.05;
    function note(bus, semi, at, length, attack, volume, detune) {
      const o = ctx.createOscillator(),
        env = gain(0, bus);
      o.frequency.value = 146.83 * 2 ** (semi / 12);
      o.detune.value = detune;
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(volume, at + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, at + length);
      o.connect(env);
      o.start(at);
      o.stop(at + length + 0.02);
    }
    function schedule() {
      if (
        musicOff ||
        muted ||
        ctx.state === 'closed' ||
        ctx.state === 'suspended' ||
        document.hidden
      )
        return;
      if (next < ctx.currentTime - 0.1) next = ctx.currentTime + 0.05;
      if (next > ctx.currentTime + 1) return;
      const chord = chords[bar % chords.length];
      chord.forEach((n, i) => {
        const when = next + i * 0.18;
        note(i % 2 ? left : right, n, when, 12, 3.3, 0.061 - i * 0.007, -3);
        note(i % 2 ? right : left, n, when + 0.08, 11, 3.6, 0.027, 4);
      });
      for (let i = 0; i < 2; i++)
        note(
          i ? right : left,
          melody[(bar * 2 + i) % melody.length],
          next + 1.2 + i * 2.4,
          4.8,
          0.16,
          0.019,
          0,
        );
      bar++;
      next += 6.4;
    }
    restartScore = () => {
      next = ctx.currentTime + 0.05;
      schedule();
    };
    schedule();
    setInterval(schedule, 400);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) ctx.suspend().catch(() => {});
      else ctx.resume().catch(() => {});
    });
  }
  function setMusic(off) {
    const resume = musicOff && !off;
    musicOff = off;
    if (resume) restartScore?.();
    if (music) {
      music.gain.cancelScheduledValues(ctx.currentTime);
      music.gain.setTargetAtTime(off ? 0 : 0.78, ctx.currentTime, 0.15);
    }
  }
  function reset() {
    nextBloom = 0;
    if (!ctx) return;
    if (round) {
      const old = round;
      old.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.006);
      // Stop scheduled notes too, without cutting the continuous ocean bed.
      for (const source of old.sources) source.stop(ctx.currentTime + 0.045);
      setTimeout(() => old.bus.disconnect(), 80);
    }
    const bus = gain(1, mix);
    const input = gain(1, bus);
    // Two dark, uneven reflections suggest depth without a feedback loop.
    for (const [seconds, side] of [
      [0.143, -0.6],
      [0.317, 0.6],
    ]) {
      const delay = ctx.createDelay();
      delay.delayTime.value = seconds;
      input.connect(delay);
      delay.connect(band(820, 0.55, gain(0.21, pan(side, bus))));
    }
    round = { input, bus, sources: new Set() };
  }

  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!ctx) {
      try {
        ctx = new Audio();
      } catch {
        return;
      }
      master = gain(0, ctx.destination);
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -17;
      compressor.knee.value = 9;
      compressor.ratio.value = 8;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.24;
      compressor.connect(master);
      mix = gain(1, compressor);
      ocean();
      score();
      reset();
      mute(muted);
    }
    if (ctx.state !== 'running') return ctx.resume().catch(() => {});
  }

  function mute(value) {
    const resume = muted && !value;
    muted = Boolean(value);
    if (resume) restartScore?.();
    if (!master) return;
    const level = master.gain;
    const now = ctx.currentTime;
    const current = level.value;
    level.cancelScheduledValues(now);
    level.setValueAtTime(current, now);
    level.linearRampToValueAtTime(
      muted ? 0 : 0.54,
      now + (muted ? 0.018 : 0.08),
    );
  }

  function voice(source, output, time, attack, length, volume) {
    const envelope = gain(0, output);
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(volume, time + attack);
    envelope.gain.exponentialRampToValueAtTime(0.00005, time + length);
    source.connect(envelope);
    const { sources } = round;
    sources.add(source);
    source.onended = () => sources.delete(source);
    source.start(time);
    source.stop(time + length);
  }

  function ring(output, time, from, to, attack, length, volume) {
    const tone = ctx.createOscillator();
    tone.frequency.setValueAtTime(from, time);
    tone.frequency.exponentialRampToValueAtTime(to, time + length * 0.36);
    voice(tone, output, time, attack, length, volume);
  }

  function spray(output, time, hz, length, volume) {
    const burst = ctx.createBufferSource();
    burst.buffer = noise;
    burst.playbackRate.value = 0.8 + Math.random() * 0.4;
    const filter = band(hz, 0.8, output);
    filter.frequency.exponentialRampToValueAtTime(hz / 5, time + length);
    voice(burst, filter, time, 0.006, length, volume);
  }

  function sonar(x) {
    if (!ctx || muted) return;
    const out = pan((x * 2 - 1) * 0.8, round.input),
      t = ctx.currentTime;
    [0, 0.085, 0.152, 0.204, 0.245, 0.28, 0.31, 0.337].forEach((delay, i) => {
      const pitch = 2200 + i * 210;
      ring(out, t + delay, pitch, pitch * 0.46, 0.001, 0.021, 0.108);
      spray(out, t + delay, 4400, 0.001, 0.014, 0.075);
    });
    ring(out, t + 0.35, 587.33, 1174.66, 0.045, 0.72, 0.049);
    ring(out, t + 0.49, 440, 880, 0.06, 1, 0.041);
  }
  function drop() {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    ring(round.input, t, 245, 62, 0.005, 0.49, 0.31);
    spray(round.input, t, 3200, 0.24, 0.38);
    spray(round.input, t + 0.043, 670, 0.64, 0.35);
    for (let i = 0; i < 5; i++) {
      const f = 260 + Math.random() * 580;
      const out = pan(Math.random() - 0.5, round.input);
      ring(
        out,
        t + 0.035 * i + Math.random() * 0.03,
        f,
        f * 1.46,
        0.007,
        0.14,
        0.056,
      );
    }
  }

  function bloom(chainDepth = 0, xNormalized = 0.5) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    // Group simultaneous collisions into one accent; bound mobile polyphony.
    if (t < nextBloom || round.sources.size >= 60) return;
    nextBloom = t + 0.036;
    if (!musicOff) {
      const level = music.gain;
      level.cancelScheduledValues(t);
      level.setTargetAtTime(0.38, t, 0.08);
      level.setTargetAtTime(0.78, t + 0.5, 0.6);
    }
    const depth = Math.max(0, Math.floor(chainDepth));
    const step = depth < scale.length ? depth : 6 + ((depth - 6) % 5);
    const f = 146.83 * 2 ** (scale[step] / 12);
    const out = pan(
      Math.max(-1, Math.min(1, xNormalized * 2 - 1)) * 0.8,
      round.input,
    );
    ring(out, t, f * 1.045, f, 0.009, 1.34, 0.135);
    ring(out, t + 0.012, f * 2.018, f * 1.997, 0.021, 0.74, 0.056);
    ring(out, t, f * 3.53, f * 3.49, 0.004, 0.22, 0.036);
    spray(out, t, f * 4, 0.18, 0.12);
    if (depth >= 3)
      ring(out, t + 0.064, f * 0.749, f * 0.75, 0.07, 1.52, 0.055);
  }

  function finish() {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    [73.42, 146.83, 220, 329.63, 440, 587.33].forEach((f, i) => {
      const out = pan(((i % 2 ? 1 : -1) * i) / 10, round.input);
      const start = t + i * 0.105;
      ring(out, start, f * 0.992, f, 0.095, 3.6, 0.14 - i * 0.014);
      ring(out, start, f * 2.012, f * 2, 0.18, 2.1, 0.035);
    });
    spray(round.input, t, 1300, 1.8, 0.16);
  }

  function cue(shot) {
    if (!ctx || muted) return;
    const t = ctx.currentTime,
      out = round.input;
    if (shot === 1) {
      spray(out, t, 165, 0.12, 3, 0.29);
      ring(out, t, 95, 42, 0.25, 3.7, 0.13);
    } else if (shot === 2) {
      ring(out, t, 220, 329.63, 0.32, 2.4, 0.095);
      ring(out, t + 1.25, 329.63, 146.83, 0.4, 2.7, 0.077);
    } else if (shot === 4) finish();
    else bloom(shot === 0 ? 2 : 5, 0.5);
  }
  return { unlock, mute, drop, bloom, finish, reset, setMusic, cue, sonar };
}
