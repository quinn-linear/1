import { mulberry32 } from "./rng.ts";

/** The playfield is a fixed 360 units wide on every device, so the daily course plays the same everywhere. */
export const WORLD_W = 360;
export const COURSE_LENGTH = 160;
export const STAR_RADIUS = 18;

export interface Planet {
  x: number;
  y: number;
  /** Body radius: touching it ends the run. */
  r: number;
  /** Gravity well: flying inside it snaps you into orbit. */
  capture: number;
  /** Seconds the orbit takes to decay from the well's edge to the surface. */
  decay: number;
  /** Horizontal sway (0 for planets that hold still). */
  swayAmp: number;
  swayPeriod: number;
  swayPhase: number;
  /** Which ink the planet is printed in. */
  ink: 0 | 1 | 2;
}

export interface Star {
  x: number;
  y: number;
}

export interface Course {
  seed: number;
  planets: Planet[];
  stars: Star[];
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function planetPos(p: Planet, t: number): { x: number; y: number } {
  if (!p.swayAmp) return { x: p.x, y: p.y };
  return { x: p.x + p.swayAmp * Math.sin((t / p.swayPeriod) * Math.PI * 2 + p.swayPhase), y: p.y };
}

/** Difficulty ramps from 0 (planet 1) to 1 (planet 40 onwards). */
export function difficulty(index: number): number {
  return clamp(index / 40, 0, 1);
}

/**
 * Builds a course that climbs upward (negative y). Wells never overlap and every
 * planet sits further from the last one than that planet's well, so each hop is
 * a real jump, and each orbit lasts longer than a lap so every aim comes around.
 */
export function makeCourse(seed: number, length = COURSE_LENGTH): Course {
  const rand = mulberry32(seed);
  const range = (a: number, b: number) => a + (b - a) * rand();
  const planets: Planet[] = [
    { x: WORLD_W / 2, y: 0, r: 28, capture: 70, decay: 4, swayAmp: 0, swayPeriod: 1, swayPhase: 0, ink: 1 },
  ];
  const stars: Star[] = [];
  for (let i = 1; i < length; i++) {
    const prev = planets[i - 1];
    const d = difficulty(i);
    const tiny = i >= 15 && rand() < 0.12 + d * 0.1;
    const r = tiny ? range(11, 14) : range(17, 30) - d * 4;
    // The first few wells are wider so the opening hops teach the timing.
    const warmup = Math.max(0, 5 - i) * 3;
    const capture = r + warmup + (tiny ? range(26, 30) : range(36, 46) - d * 6);
    const decay = range(3.2, 3.8) - d * 1.2;
    let swayAmp = 0;
    if (i >= 8 && rand() < 0.2 + d * 0.4) swayAmp = range(22, 34 + d * 26);
    // Keep the whole well (and so every orbit) on the board, even at full sway.
    const lo = Math.max(56, capture + 8) + swayAmp;
    const hi = WORLD_W - lo;
    const x = clamp(prev.x + range(-1, 1) * 150, lo, hi);
    const dy = range(172, 206) + d * 26 + warmup;
    const y = prev.y - dy;
    planets.push({
      x,
      y,
      r,
      capture,
      decay,
      swayAmp,
      swayPeriod: range(2.6, 4.2) - d * 0.6,
      swayPhase: range(0, Math.PI * 2),
      ink: (Math.floor(rand() * 3) % 3) as 0 | 1 | 2,
    });
    if (rand() < 0.6) {
      const f = range(0.4, 0.6);
      const off = range(-34, 34);
      const sx = prev.x + (x - prev.x) * f;
      const sy = prev.y + (y - prev.y) * f;
      const len = Math.hypot(x - prev.x, y - prev.y) || 1;
      stars.push({ x: clamp(sx + (-(y - prev.y) / len) * off, 24, WORLD_W - 24), y: sy + ((x - prev.x) / len) * off });
    }
  }
  return { seed, planets, stars };
}
