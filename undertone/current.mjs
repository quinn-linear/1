export const routes = [
  "The Green Thread",
  "Glasswater Run",
  "Rose Passage",
  "The Last Descent",
];
export function course(index) {
  const gates = Array.from({ length: 9 + index }, (_, i) => ({
    z: 42 + i * 43,
    x: i === 0 ? 0 : Math.sin(i * (0.88 + index * 0.16)) * (6 + index),
    y: i === 0 ? 0 : Math.cos(i * 0.91 + index) * (4 + index),
    radius: 4.5 - index * 0.32,
  }));
  const length = gates.at(-1).z + 32,
    limit = length / 18.6;
  const s = {
    gates,
    length,
    limit,
    time: 0,
    x: 0,
    y: 0,
    z: 0,
    speed: 14,
    hits: 0,
    passed: 0,
    streak: 0,
    flash: 0,
    done: false,
    won: false,
    step,
  };
  function step(dx, dy) {
    if (s.done) return;
    const dt = 1 / 60;
    s.time += dt;
    s.flash = Math.max(0, s.flash - dt);
    const clamp = (a, max) => Math.min(max, Math.max(-max, a));
    s.x = clamp(s.x + clamp(dx, 1) * dt * 16, 14);
    s.y = clamp(s.y + clamp(dy, 1) * dt * 16, 11);
    s.z += s.speed * dt;
    s.speed = Math.max(14, s.speed - dt * 1.65);
    const g = gates[s.passed];
    if (g && s.z >= g.z) {
      s.passed++;
      s.flash = 0.65;
      if (Math.hypot(s.x - g.x, s.y - g.y) <= g.radius) {
        s.hits++;
        s.streak++;
        s.speed = Math.min(36, s.speed + 8 + Math.min(3, s.streak));
      } else {
        s.streak = 0;
        s.speed = Math.max(14, s.speed - 3);
      }
    }
    if (s.z >= length || s.time >= limit) {
      s.done = true;
      s.won = s.z >= length && s.hits >= Math.ceil(gates.length / 2);
    }
  }
  return s;
}
export function medal(s) {
  return !s.won
    ? 0
    : s.hits === s.gates.length
      ? 3
      : s.hits >= s.gates.length * 0.75
        ? 2
        : 1;
}
