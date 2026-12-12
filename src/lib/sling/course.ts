import { mulberry32 } from "./rng.ts";

/** The playfield is a fixed 360 units wide on every device, so the daily course plays the same everywhere. */
export const WORLD_W = 360;
export const COURSE_LENGTH = 160;
export const STAR_RADIUS = 18;
/** Empty sky between a black hole and the sector it leads to. You cross it in the warp, never in flight. */
export const WARP_GAP = 640;
/** Planets before the first black hole, and between each one after. */
export const FIRST_SECTOR = 12;
export const SECTOR_LENGTH = 16;

const TAU = Math.PI * 2;

/**
 * What a body is, which decides how it plays:
 * globe, hatched and ringed are the classic planets; a giant has a huge well and a slow fuse; a pulsar's well
 * breathes in and out; a shard whips you round faster; a dwarf is a tiny target with a short fuse; a black hole
 * swallows you and drops you into the next sector.
 */
export type BodyKind = "globe" | "hatched" | "ringed" | "giant" | "pulsar" | "shard" | "dwarf" | "hole";

export const BODY_KINDS: readonly BodyKind[] = ["globe", "hatched", "ringed", "giant", "pulsar", "shard", "dwarf", "hole"];

export const BODY_INFO: Record<BodyKind, { name: string; note: string }> = {
  globe: { name: "Globe", note: "steady as they come" },
  hatched: { name: "Hatched moon", note: "steady as they come" },
  ringed: { name: "Ringed world", note: "steady as they come" },
  giant: { name: "Gas giant", note: "huge well, slow fuse" },
  pulsar: { name: "Pulsar", note: "its well breathes in and out" },
  shard: { name: "Shard", note: "whips you round faster" },
  dwarf: { name: "Dwarf star", note: "tiny well, short fuse" },
  hole: { name: "Black hole", note: "falls through to a new sector" },
};

export interface Theme {
  name: string;
  /** Bodies this sector is made of; repeats make a kind more common. */
  kinds: readonly BodyKind[];
}

/** Each sector has its own bodies, backdrop and musical key. After the Deep field it loops back to the Swell. */
export const THEMES: readonly Theme[] = [
  { name: "Home orbit", kinds: ["globe", "hatched", "ringed"] },
  { name: "The Swell", kinds: ["giant", "pulsar", "pulsar", "globe"] },
  { name: "Shard belt", kinds: ["shard", "shard", "dwarf", "ringed"] },
  { name: "Deep field", kinds: ["pulsar", "shard", "dwarf", "giant", "hatched"] },
];

export const themeOf = (sector: number) => (sector <= 0 ? 0 : ((sector - 1) % 3) + 1);

export interface Planet {
  x: number;
  y: number;
  /** Body radius: touching it ends the run. */
  r: number;
  /** Gravity well at its widest: flying inside it snaps you into orbit. */
  capture: number;
  /** Seconds the orbit takes to decay from the well's edge to the surface. */
  decay: number;
  /** Horizontal sway (0 for planets that hold still). */
  swayAmp: number;
  swayPeriod: number;
  swayPhase: number;
  kind: BodyKind;
  /** Which sector (0 = Home orbit) the body sits in. */
  sector: number;
  /** Orbit speed relative to normal. */
  spin: number;
  /** How far the well shrinks at its narrowest, as a fraction (pulsars only). */
  pulse: number;
  pulsePeriod: number;
}

export interface Star {
  x: number;
  y: number;
}

export interface Sector {
  index: number;
  theme: number;
  /** First planet in the sector. */
  from: number;
  /** The black hole at its end (may lie past the end of the course). */
  hole: number;
}

export interface Course {
  seed: number;
  planets: Planet[];
  stars: Star[];
  sectors: Sector[];
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function planetPos(p: Planet, t: number): { x: number; y: number } {
  if (!p.swayAmp) return { x: p.x, y: p.y };
  return { x: p.x + p.swayAmp * Math.sin((t / p.swayPeriod) * TAU + p.swayPhase), y: p.y };
}

/** The well's radius right now: pulsars breathe between the full well and a narrower one. */
export function wellRadius(p: Planet, t: number): number {
  if (!p.pulse) return p.capture;
  const k = 0.5 + 0.5 * Math.sin((t / p.pulsePeriod) * TAU + p.swayPhase);
  return p.capture * (1 - p.pulse * k);
}

/** Difficulty ramps from 0 (planet 1) to 1 (planet 40 onwards). */
export function difficulty(index: number): number {
  return clamp(index / 40, 0, 1);
}

/** The sector a planet index falls in. */
export function sectorAt(course: Course, index: number): Sector {
  let s = course.sectors[0];
  for (const sec of course.sectors) if (sec.from <= index) s = sec;
  return s;
}

/**
 * Builds a course that climbs upward (negative y), sector by sector. Wells never overlap and every
 * planet sits further from the last one than both wells, so each hop is a real jump, and each orbit
 * lasts longer than a lap so every aim comes around. Each sector ends in a black hole.
 */
export function makeCourse(seed: number, length = COURSE_LENGTH): Course {
  const rand = mulberry32(seed);
  const range = (a: number, b: number) => a + (b - a) * rand();
  const base = { swayAmp: 0, swayPeriod: 1, swayPhase: 0, sector: 0, spin: 1, pulse: 0, pulsePeriod: 1 };
  const planets: Planet[] = [{ ...base, x: WORLD_W / 2, y: 0, r: 28, capture: 70, decay: 4, kind: "hatched" }];
  const stars: Star[] = [];
  const sectors: Sector[] = [{ index: 0, theme: 0, from: 0, hole: FIRST_SECTOR }];
  for (let i = 1; i < length; i++) {
    const prev = planets[i - 1];
    const d = difficulty(i);
    let sec = sectors[sectors.length - 1];

    if (i === sec.hole) {
      const capture = 76;
      const lo = capture + 12;
      const x = clamp(prev.x + range(-1, 1) * 110, lo, WORLD_W - lo);
      const y = prev.y - Math.max(range(180, 206) + d * 20, capture + prev.capture + 30);
      planets.push({ ...base, x, y, r: 13, capture, decay: 99, kind: "hole", sector: sec.index, swayPhase: range(0, TAU) });
      continue;
    }

    const arriving = prev.kind === "hole";
    if (arriving) {
      sec = { index: sec.index + 1, theme: themeOf(sec.index + 1), from: i, hole: i + SECTOR_LENGTH };
      sectors.push(sec);
    }
    const theme = THEMES[sec.theme];
    let kind = theme.kinds[Math.floor(rand() * theme.kinds.length)];
    // You land from the warp on something friendly.
    if (arriving && (kind === "dwarf" || kind === "shard")) kind = "ringed";
    const sinceStart = i - sec.from;
    // The first few wells of each sector are wider, so the new bodies can be learned.
    const warmup = Math.max(0, (sec.index === 0 ? 5 : 3) - sinceStart) * 3;

    let r: number;
    let capture: number;
    let decay: number;
    let spin = 1;
    let pulse = 0;
    let pulsePeriod = 1;
    if (kind === "giant") {
      r = range(30, 36) - d * 3;
      capture = r + warmup + range(46, 54) - d * 6;
      decay = range(4.6, 5.2) - d * 0.8;
    } else if (kind === "pulsar") {
      r = range(11, 15);
      capture = r + warmup + range(42, 50) - d * 5;
      decay = range(3.4, 3.9) - d * 1;
      pulse = range(0.3, 0.4);
      pulsePeriod = range(1.5, 2.1) - d * 0.3;
    } else if (kind === "shard") {
      r = range(15, 22) - d * 2;
      capture = r + warmup + range(36, 44) - d * 6;
      decay = range(2.8, 3.3) - d * 0.9;
      spin = 1.45;
    } else if (kind === "dwarf") {
      r = range(9, 11);
      capture = r + warmup + range(25, 29) - d * 2;
      decay = range(2.3, 2.7) - d * 0.5;
    } else {
      r = range(17, 30) - d * 4;
      capture = r + warmup + range(36, 46) - d * 6;
      decay = range(3.2, 3.8) - d * 1.2;
    }

    let swayAmp = 0;
    if (kind !== "giant" && !arriving && i >= 8 && rand() < 0.2 + d * 0.4) swayAmp = range(22, 34 + d * 26);
    // Keep the whole well (and so every orbit) on the board, even at full sway.
    const lo = Math.max(56, capture + 8) + swayAmp;
    const hi = WORLD_W - lo;
    const x = arriving ? clamp(WORLD_W / 2 + range(-40, 40), lo, hi) : clamp(prev.x + range(-1, 1) * 150, lo, hi);
    const dy = arriving ? WARP_GAP : Math.max(range(172, 206) + d * 26 + warmup, capture + prev.capture + 24);
    const y = prev.y - dy;
    planets.push({
      x,
      y,
      r,
      capture,
      decay,
      swayAmp,
      swayPeriod: range(2.6, 4.2) - d * 0.6,
      swayPhase: range(0, TAU),
      kind,
      sector: sec.index,
      spin,
      pulse,
      pulsePeriod,
    });
    if (!arriving && rand() < 0.6) {
      const f = range(0.4, 0.6);
      const off = range(-34, 34);
      const sx = prev.x + (x - prev.x) * f;
      const sy = prev.y + (y - prev.y) * f;
      const len = Math.hypot(x - prev.x, y - prev.y) || 1;
      stars.push({ x: clamp(sx + (-(y - prev.y) / len) * off, 24, WORLD_W - 24), y: sy + ((x - prev.x) / len) * off });
    }
  }
  return { seed, planets, stars, sectors };
}
