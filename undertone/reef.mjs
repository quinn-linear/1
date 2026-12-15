export function random(seed) {
  let n = 2166136261;
  for (const c of seed) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
export const bonusDepth = 8,
  baseDrops = 5;
export const duration = 60 * 25,
  radius = 91,
  size = 600;
export const habitats = [
  { name: "Sunlit Shoal", goal: 1000 },
  { name: "Kelp Cathedral", goal: 2400 },
  { name: "Lantern Strait", goal: 4200 },
  { name: "Coral Labyrinth", goal: 7000 },
  { name: "Midnight Trench", goal: 11000 },
];
export function reef(seed, level = 0) {
  const rand = random(seed),
    animals = [],
    waves = [],
    hits = [],
    drops = [];
  // Stratify the shoal so no daily starts with a deserted quadrant.
  for (let i = 0; i < 64; i++) {
    const a = {
      x: 36 + 75 * (i % 8) + 30 * (rand() - 0.5),
      y: 36 + 75 * Math.floor(i / 8) + 30 * (rand() - 0.5),
      phase: rand() * 6.28,
      speed: 0.013 + rand() * 0.017,
      type: rand() < 0.1 ? 2 : i % 3 === 0 ? 1 : 0,
    };
    // Interleave new species across the reef without changing Daily's random sequence.
    if (level && i % 3 === 1) a.type = 3 + (Math.floor(i / 3) % level);
    animals.push(a);
  }
  // Inverse projection keeps circles round on screen and preserves their
  // area in reef coordinates. The square board uses a scale of one.
  const game = {
    ringScale: 1,
    inRange(dx, dy, reach) {
      return (
        (dx / game.ringScale) ** 2 + (dy * game.ringScale) ** 2 <= reach ** 2
      );
    },
    level,
    animals,
    waves,
    hits,
    drops,
    t: 0,
    score: 0,
    depth: 0,
    bonus: false,
    get remaining() {
      return baseDrops + Number(game.bonus) - drops.length;
    },
    get canDrop() {
      return !game.done && game.remaining > 0 && game.t < duration;
    },
    done: false,
    drop,
    step,
  };
  function move() {
    for (const a of animals) {
      const angle = game.t * a.speed + a.phase;
      if (a.type === 3 || a.type === 5) {
        a.px = a.x;
        a.py = a.y;
        a.bright = Math.cos(angle) > 0.68;
        continue;
      }
      a.px = Math.max(14, Math.min(586, a.x + 30 * Math.sin(angle)));
      a.py = Math.max(14, Math.min(586, a.y + 25 * Math.cos(angle * 0.77)));
      a.bright = Math.cos(angle) > 0.68;
    }
  }
  move();
  function wave(x, y, depth, reach, type = -1) {
    waves.push({ x, y, depth, reach, type, start: game.t });
  }
  function drop(x, y) {
    if (!game.canDrop) return false;
    drops.push({ x, y, t: game.t });
    wave(x, y, 1, radius);
    return true;
  }
  function step() {
    if (game.done) return;
    game.t++;
    move();
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i],
        age = game.t - w.start;
      if (age > 26) {
        waves.splice(i, 1);
        continue;
      }
      for (const a of animals) {
        if (
          a.until > game.t ||
          !game.inRange(a.px - w.x, a.py - w.y, w.reach * Math.min(1, age / 20))
        )
          continue;
        const { px: x, py: y, type, bright } = a,
          depth = w.depth;
        a.until = game.t + (type === 3 ? 90 : 240);
        const points =
          10 *
          Math.min(10, depth) *
          (bright ? 2 : 1) *
          (type === 4 ? 3 : type === 2 ? 2 : 1);
        game.score += points;
        game.depth = Math.max(depth, game.depth);
        if (depth >= bonusDepth && game.t < duration) game.bonus = true;
        hits.push({
          x,
          y,
          fromX: w.x,
          fromY: w.y,
          points,
          depth,
          type,
          t: game.t,
        });
        // Every fourth link bridges wider gaps, without increasing all later waves.
        const surge = depth % 4 === 0;
        wave(
          x,
          y,
          depth + 1,
          [56, 70, 98, 74, 62, 110, 78][type] +
            (bright ? 21 : 0) +
            (surge ? 16 : 0) +
            (type === 6 ? Math.min(depth * 6, 48) : 0),
          type,
        );
      }
    }
    // Bound extremely rare regeneration cycles after the last playable tick.
    if (!game.canDrop && (!waves.length || game.t >= duration + 300))
      game.done = true;
  }
  return game;
}
