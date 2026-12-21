import { musicGain } from "./distance.js";
import { roomTone, soundscape } from "./soundscape.js";
export function club(button, progress, position = { x: 0, z: 0 }) {
  let effects, enabled = true, playing = false, riding = false;
  let gain,
    volume,
    party = 0,
    epoch = 0,
    muted = false,
    personal = false;
  const elapsed = () => Math.max(0, performance.now() / 1000 - epoch);
  const audible = () => (party ? !muted : personal);
  function display() {
    button.textContent = party
      ? muted || ctx?.state !== "running"
        ? "♫ Unmute"
        : "♫ Mute"
      : personal
        ? "♫ On"
        : "♫ Off";
  }
  const kicks = [];
  let ctx,
    bus,
    filter,
    noise,
    next = 0,
    count = 0;
  function init() {
    ctx = new AudioContext();
    if (ctx.createStereoPanner) effects = soundscape(ctx);
    bus = ctx.createDynamicsCompressor();
    bus.threshold.value = -16;
    bus.ratio.value = 5;
    gain = ctx.createGain();
    gain.gain.value = volume = 0;
    bus.connect(gain).connect(ctx.destination);
    filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 1.8;
    filter.connect(bus);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    let data = noise.getChannelData(0);
    for (let j = 0; j < data.length; j++) data[j] = Math.random() * 2 - 1;
  }
  function note(t, hz, end, duration, volume, type = "sine", out = bus) {
    let source =
        type === "noise" ? ctx.createBufferSource() : ctx.createOscillator(),
      gain = ctx.createGain();
    if (type === "noise") {
      source.buffer = noise;
      let hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = hz;
      source.connect(hp).connect(gain);
    } else {
      source.type = type;
      source.frequency.setValueAtTime(hz, t);
      source.frequency.exponentialRampToValueAtTime(end, t + duration * 0.48);
      source.connect(gain);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    gain.connect(out);
    source.start(t);
    source.stop(t + duration + 0.01);
  }
  const pitch = (n) => 440 * 2 ** ((n - 69) / 12);
  function step(t, n) {
    let k = n % 16,
      bar = Math.floor(n / 16) % 16,
      breakdown = bar === 7 || bar === 15,
      root = [38, 34, 41, 36][bar % 4],
      swing = t + (k % 2 ? 0.016 : 0);
    filter.frequency.setTargetAtTime(
      700 + (party ? 4 : progress()) * 125 + 1100 * (1 + Math.sin(n * 0.052)),
      t,
      0.04,
    );
    if (!breakdown && k % 4 === 0) {
      kicks.push(t);
      if (kicks.length > 8) kicks.shift();
      note(t, 169, 44, 0.32, 0.62);
      note(t, 57, 45, 0.39, 0.32);
      note(t, 5200, 1, 0.028, 0.09, "noise");
    }
    if (k === 4 || k === 12)
      for (let offset of [0, 0.012, 0.025])
        note(t + offset, 1300, 1, 0.14, 0.105, "noise");
    if (k % 4 === 2) note(t, 7600, 1, 0.17, 0.12, "noise");
    else if (k % 2) note(swing, 8600, 1, 0.053, 0.055, "noise");
    if (breakdown && k > 9)
      note(swing, 2200, 1, 0.09, (k - 9) * 0.025, "noise");
    if (!breakdown && [2, 3, 6, 9, 10, 14, 15].includes(k)) {
      let f = pitch(root + (k === 15 ? 7 : k === 3 ? 12 : 0));
      note(swing, f, f, 0.225, 0.24, "triangle");
      note(swing, f * 2, f * 2, 0.15, 0.06, "sawtooth", filter);
    }
    if ([1, 6, 11, 14].includes(k)) {
      let chord = bar % 4 === 0 ? [12, 15, 19, 22, 26] : [12, 16, 19, 23];
      for (let v of chord) {
        let f = pitch(root + v + 12);
        note(swing, f, f, 0.26, 0.044, "sawtooth", filter);
        note(swing, f * 1.004, f * 1.004, 0.24, 0.025, "triangle", filter);
        note(swing + 0.363, f, f, 0.16, 0.009, "sawtooth", filter);
      }
    }
    if (
      (bar % 4 === 3 || party || progress() > 3) &&
      [2, 5, 8, 10, 13].includes(k)
    ) {
      let f = pitch([74, 77, 81, 79, 76][[2, 5, 8, 10, 13].indexOf(k)]);
      note(swing, f * 0.983, f, 0.22, 0.047, "square", filter);
    }
  }
  setInterval(() => {
    if (ctx?.state !== "running") return;
    const level = audible() ? musicGain(position) * (riding && enabled ? 0.35 : 1) : 0;
    effects?.ambience(playing && enabled && !document.hidden &&
      roomTone(position, audible(), riding));
    if (level !== volume) {
      volume = level;
      gain.gain.setTargetAtTime(level, ctx.currentTime, 0.06);
    }
    if (!audible()) return;
    if (party) {
      const period = 15 / 124,
        phase = elapsed(),
        base = ctx.currentTime - phase;
      count = Math.max(count, Math.ceil((phase + 0.005) / period));
      while (count * period < phase + 0.16) {
        step(base + count * period, count++);
      }
      return;
    }
    next = Math.max(next, ctx.currentTime + 0.006);
    while (next < ctx.currentTime + 0.16) {
      step(next, count++);
      next += 15 / 124;
    }
  }, 40);
  function unlock() {
    if (!window.AudioContext) return;
    if (!ctx) {
      try {
        init();
      } catch {
        ctx?.close().catch(() => {});
        ctx = undefined;
        return;
      }
      ctx.onstatechange = display;
    }
    if (ctx.state !== "running") ctx.resume().catch(display);
  }
  function toggle() {
    if (party) muted = ctx?.state === "running" ? !muted : false;
    else {
      personal = !personal;
      muted = !personal;
    }
    unlock();
    display();
  }
  toggle.unlock = unlock;
  toggle.start = () => {
    playing = true;
    unlock();
  };
  toggle.effects = (on) => {
    enabled = on;
    if (on) unlock();
    else {
      effects?.ambience(false);
      effects?.stop();
    }
  };
  Object.defineProperty(toggle, "effectsOn", { get: () => enabled });
  toggle.ride = (active) => {
    if (riding === active) return;
    riding = active;
    if (active && enabled && !document.hidden && ctx?.state === "running") {
      effects?.ambience(false);
      effects?.launch();
    }
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      effects?.ambience(false);
      effects?.stop();
    }
  });
  toggle.sync = (stamp, seconds) => {
    if (stamp === party) {
      if (party && Math.abs(elapsed() - seconds) > 0.22) {
        epoch = performance.now() / 1000 - seconds;
        count = 0;
      }
      return;
    }
    party = stamp;
    personal = false;
    epoch = performance.now() / 1000 - seconds;
    count = 0;
    next = 0;
    kicks.length = 0;
    display();
  };
  Object.defineProperty(toggle, "active", { get: () => !!party });
  toggle.time = () => (party ? elapsed() : -1);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  // Kick times use the same audio timeline as the drum envelopes, not the render clock.
  toggle.pulse = () => {
    if (party) {
      if (reduced.matches) return 0;
      const beats = (elapsed() * 124) / 60,
        age = ((beats % 1) * 60) / 124;
      return Math.floor(beats / 4) % 8 === 7
        ? 0
        : Math.min(1, (1 - Math.exp(-age * 90)) * Math.exp(-age * 8.2) * 1.35);
    }
    if (!personal) return 0;
    if (!ctx || ctx.state !== "running" || reduced.matches) return 0;
    const now = ctx.getOutputTimestamp?.().contextTime ?? ctx.currentTime;
    let value = 0;
    for (const stamp of kicks) {
      const age = now - stamp;
      if (age >= 0 && age < 0.46)
        value = Math.max(
          value,
          (1 - Math.exp(-age * 90)) * Math.exp(-age * 8.2) * 1.35,
        );
    }
    return Math.min(value, 1);
  };
  button.onclick = toggle;
  return toggle;
}
