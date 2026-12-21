import { inLibrary, inCinema } from "./distance.js";

export function roomTone({ x, z }, music, riding) {
  return !music && !riding && !inLibrary(x, z) && !inCinema(x, z) &&
    x >= -35 && x <= 21 && z >= -21 && z <= 21;
}

// Share the music context, but keep these sounds off the beat compressor and
// the distance attenuator: the wind travels with the rider, not the DJ.
export function soundscape(ctx) {
  const room = ctx.createGain();
  room.gain.value = 0;
  room.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  function air(out, hz, pan, offset) {
    const wind = ctx.createBufferSource();
    wind.buffer = noise;
    wind.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = hz;
    filter.Q.value = 0.75;
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    wind.connect(filter).connect(stereo).connect(out);
    wind.start(ctx.currentTime, offset);
    return { wind, filter };
  }

  // Ventilation moves slowly across the room above a gently beating hull hum.
  for (const side of [-1, 1]) {
    const { filter } = air(room, 370, side * 0.65, side + 1);
    const breath = ctx.createOscillator();
    const depth = ctx.createGain();
    breath.frequency.value = side < 0 ? 0.067 : 0.093;
    depth.gain.value = 145;
    breath.connect(depth).connect(filter.frequency);
    breath.start();
    const hum = ctx.createOscillator();
    const level = ctx.createGain();
    hum.frequency.value = 109.8 + side * 0.24;
    level.gain.value = 0.095;
    hum.connect(level).connect(room);
    hum.start();
  }

  let inRoom = false, flight;
  function ambience(on) {
    if (on === inRoom) return;
    inRoom = on;
    room.gain.setTargetAtTime(on ? 0.085 : 0, ctx.currentTime, on ? 0.45 : 0.08);
  }

  function stop() {
    if (!flight) return;
    const now = ctx.currentTime;
    flight.gain.cancelScheduledValues(now);
    flight.gain.setTargetAtTime(0, now, 0.012);
    flight = null;
  }

  function launch() {
    stop();
    const t = ctx.currentTime;
    const bus = ctx.createGain();
    flight = bus;
    bus.connect(ctx.destination);
    bus.gain.value = 0.8;
    function sweep(at, from, to, length, peak, pan = 0, endPan = pan) {
      const osc = ctx.createOscillator();
      const level = ctx.createGain();
      const stereo = ctx.createStereoPanner();
      const begin = t + at, end = begin + length;
      osc.frequency.setValueAtTime(from, begin);
      osc.frequency.exponentialRampToValueAtTime(to, end);
      stereo.pan.setValueAtTime(pan, begin);
      stereo.pan.linearRampToValueAtTime(endPan, end);
      level.gain.setValueAtTime(0, begin);
      level.gain.linearRampToValueAtTime(peak, begin + length * 0.16);
      level.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(level).connect(stereo).connect(bus);
      osc.start(begin);
      osc.stop(end);
    }

    // Two independent air streams widen and brighten with the camera's FOV.
    for (const side of [-1, 1]) {
      const level = ctx.createGain();
      level.connect(bus);
      const { wind, filter } = air(level, 180, side * 0.78, side + 1.5);
      for (const [at, hz, gain] of [
        [0, 180, 0], [0.65, 700, 0.34], [2.7, 1050, 0.24],
        [3.5, 390, 0.12], [4.45, 3200, 0.43], [5.65, 2300, 0.36],
        [6.65, 530, 0.2], [8.1, 800, 0.24], [9, 1600, 0.34], [9.96, 180, 0],
      ]) {
        filter.frequency.linearRampToValueAtTime(hz * (1 + side * 0.12), t + at);
        level.gain.linearRampToValueAtTime(gain, t + at);
      }
      wind.stop(t + 10);
    }
    // Airlock release, glass chimes and passing meteors.
    sweep(0, 165, 48, 0.65, 0.24);
    for (const [i, hz] of [440, 660, 880].entries())
      sweep(0.08 + i * 0.09, hz * 0.95, hz, 0.65, 0.085, (i - 1) * 0.4);
    for (const at of [0.9, 1.62, 2.34, 3.06, 6.66, 7.38, 8.1]) {
      sweep(at, 1480, 380, 0.56, 0.052, 0.95, -0.95);
      sweep(at + 0.09, 2220, 570, 0.43, 0.018, 0.7, -0.85);
    }
    // Warp charge, jump, braking and a two-note touchdown confirmation.
    sweep(3.35, 95, 930, 1.12, 0.18);
    sweep(4.35, 185, 42, 1.55, 0.32);
    sweep(4.42, 880, 110, 1.7, 0.11, -0.75, 0.75);
    sweep(5.78, 580, 75, 1.12, 0.13, 0.6, -0.6);
    sweep(8.55, 330, 82, 1.1, 0.105);
    sweep(9.83, 140, 45, 0.43, 0.24);
    sweep(9.92, 659, 659, 0.48, 0.078, -0.2);
    sweep(10.04, 880, 880, 0.55, 0.065, 0.2);
  }
  return { ambience, launch, stop };
}
