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
    limit = length / (20 + index);
  // Place hazards just off the clean racing line, with room to steer either side.
  const hazards = (index < 2 ? [] : index === 2 ? [6] : [6, 9]).map((n, i) => {
    const a = gates[n],
      b = gates[n + 1],
      angle = Math.atan2(b.y - a.y, b.x - a.x) + (Math.PI / 2) * (i ? -1 : 1);
    return {
      z: (a.z + b.z) / 2,
      x:
        (a.x + b.x) / 2 +
        (index === 3 && i === 0 ? 3.7 : 2.55) * Math.cos(angle),
      y:
        (a.y + b.y) / 2 +
        (index === 3 && i === 0 ? 3.7 : 2.55) * Math.sin(angle),
      radius: 2.2,
      passed: false,
    };
  });
  // Each cavern narrows around a pair of rings. Test the moving aperture
  // continuously, charging at most one scrape per passage.
  const caves = (
    index === 0 ? [] : index === 1 ? [3] : index === 2 ? [2, 7] : [2, 5, 10]
  ).map((i) => ({
    a: gates[i],
    b: gates[i + 1],
    radius: 7.3 - index * 0.85,
    scraped: false,
  }));
  const s = {
    caves,
    scrapes: 0,
    slowReason: "Urchin",
    drift: 0,
    tide:
      index >= 2
        ? {
            start: gates[3].z + 8,
            end: gates[4].z + 18,
            force: index === 2 ? 3.4 : -3.7,
          }
        : null,
    gates,
    required: 6 + index,
    hazards,
    slow: 0,
    length,
    limit,
    time: 0,
    x: 0,
    y: 0,
    z: 0,
    speed: 14,
    vx: 0,
    vy: 0,
    phase: 0,
    wake: [],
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
    const norm = Math.max(1, Math.hypot(dx, dy));
    dx /= norm;
    dy /= norm;
    s.slow = Math.max(0, s.slow - dt);
    s.flash = Math.max(0, s.flash - dt);
    const clamp = (a, max) => Math.min(max, Math.max(-max, a));
    // A short ease in and quicker release keep the sight precise on touch.
    for (const [axis, control, bound] of [
      ["x", dx, 14],
      ["y", dy, 11],
    ]) {
      const key = "v" + axis,
        target = clamp(control, 1);
      s[key] += (target - s[key]) * (target * s[key] > 0 ? 0.16 : 0.28);
      s[axis] = clamp(s[axis] + s[key] * dt * 16, bound);
    }
    // A tidal cross-current between the early and late passages.
    s.drift =
      s.tide && s.z > s.tide.start && s.z < s.tide.end ? s.tide.force : 0;
    s.x = clamp(s.x + s.drift * dt, 14);
    s.phase += dt * (2.7 + 0.054 * s.speed);
    // Store samples at simulation frequency, independent of display frame rate.
    s.wake.push({ x: s.x, y: s.y, phase: s.phase, bank: s.vx, lift: s.vy });
    if (s.wake.length > 38) s.wake.shift();
    s.z += s.speed * dt;
    s.speed = Math.max(14, s.speed - dt * 1.65);
    for (const cave of caves) {
      if (cave.scraped || s.z < cave.a.z || s.z > cave.b.z) continue;
      const section = caveAt(cave, s.z);
      if (Math.hypot(s.x - section.x, s.y - section.y) > section.radius) {
        cave.scraped = true;
        s.scrapes++;
        s.speed = Math.max(14, s.speed - 15);
        s.flash = 0;
        s.slow = 0.75;
        s.slowReason = "Coral";
        s.streak = 0;
      }
    }
    for (const hazard of hazards) {
      if (hazard.passed || s.z < hazard.z) continue;
      hazard.passed = true;
      if (Math.hypot(s.x - hazard.x, s.y - hazard.y) <= hazard.radius) {
        s.speed = Math.max(14, s.speed - 12);
        s.slowReason = "Urchin";
        s.slow = 0.6;
        s.flash = 0;
      }
    }
    const g = gates[s.passed];
    if (g && s.z >= g.z) {
      s.passed++;
      s.flash = 0.65;
      if (Math.hypot(s.x - g.x, s.y - g.y) <= g.radius) {
        s.hits++;
        s.streak++;
        s.slow = 0;
        s.speed = Math.min(44, s.speed + 15 + Math.min(4, s.streak));
      } else {
        s.streak = 0;
        s.speed = Math.max(14, s.speed - 3);
      }
    }
    if (s.z >= length || s.time >= limit) {
      s.done = true;
      s.won = s.z >= length && s.time <= limit + 1e-8 && s.hits >= s.required;
    }
  }
  return s;
}
export function caveAt({ a, b, radius }, z) {
  const p = Math.max(0, Math.min(1, (z - a.z) / (b.z - a.z)));
  return {
    x: a.x + (b.x - a.x) * p,
    y: a.y + (b.y - a.y) * p,
    radius: radius + 1.6 * Math.sin(p * Math.PI),
  };
}
export function medal(s) {
  return !s.won
    ? 0
    : s.hits === s.gates.length
      ? 3
      : s.hits >= s.gates.length * 0.85
        ? 2
        : 1;
}
