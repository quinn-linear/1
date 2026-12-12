import { COURSE_LENGTH, STAR_RADIUS, WORLD_W, planetPos, wellRadius, type BodyKind, type Course } from "./course.ts";

export const SPEED = 205;
export const STEP = 1 / 120;
/** A fling that has not found a well after this long is lost in space. */
export const MAX_FLIGHT = 2.4;
const SURFACE_GAP = 4;
/** Seconds spent spiralling into a black hole before you come out in the next sector. */
export const WARP_TIME = 1.25;
const EDGE = 24;

export type Phase = "ready" | "orbit" | "flight" | "warp" | "dead";
export type DeathCause = "crash" | "drift";

export type GameEvent =
  | { type: "launch"; x: number; y: number }
  | { type: "capture"; planet: number; kind: BodyKind; bullseye: boolean; fresh: boolean; streak: number; x: number; y: number }
  | { type: "warp"; planet: number; x: number; y: number }
  | { type: "arrive"; planet: number; sector: number }
  | { type: "star"; index: number; x: number; y: number }
  | { type: "dead"; cause: DeathCause; x: number; y: number };

export interface GameState {
  course: Course;
  t: number;
  phase: Phase;
  /** Planet you orbit, or last launched from. */
  planet: number;
  angle: number;
  radius: number;
  orbitStart: number;
  orbitAge: number;
  spin: 1 | -1;
  x: number;
  y: number;
  vx: number;
  vy: number;
  flightAge: number;
  /** Furthest planet reached: the score. */
  hops: number;
  stars: number;
  bullseyes: number;
  /** Bullseyes in a row on new planets. */
  streak: number;
  /** Deepest sector reached (0 = Home orbit). */
  sector: number;
  /** Sector the run started from: a checkpoint, or 0. */
  from: number;
  warpAge: number;
  collected: boolean[];
  /** One entry per new planet reached, true for a bullseye. */
  record: boolean[];
  cause: DeathCause | null;
  events: GameEvent[];
}

/** A new run, from the start or from the first planet of an unlocked sector. Planets before it count as reached. */
export function newGame(course: Course, fromSector = 0): GameState {
  const sec = course.sectors[Math.min(Math.max(0, Math.floor(fromSector)), course.sectors.length - 1)];
  const start = sec.from;
  const p = course.planets[start];
  const radius = p.capture * 0.82;
  const angle = Math.PI;
  return {
    course,
    t: 0,
    phase: "ready",
    planet: start,
    angle,
    radius,
    orbitStart: radius,
    orbitAge: 0,
    spin: 1,
    x: p.x + Math.cos(angle) * radius,
    y: p.y + Math.sin(angle) * radius,
    vx: 0,
    vy: 0,
    flightAge: 0,
    hops: start,
    stars: 0,
    bullseyes: 0,
    streak: 0,
    sector: sec.index,
    from: sec.index,
    warpAge: 0,
    collected: new Array(course.stars.length).fill(false),
    record: [],
    cause: null,
    events: [],
  };
}

export function cloneGame(s: GameState): GameState {
  return { ...s, collected: s.collected.slice(), record: s.record.slice(), events: [] };
}

/** Direction the satellite would leave in if flung right now. */
export function launchDirection(s: GameState): { x: number; y: number } {
  return { x: -Math.sin(s.angle) * s.spin, y: Math.cos(s.angle) * s.spin };
}

export function launch(s: GameState): boolean {
  if (s.phase !== "ready" && s.phase !== "orbit") return false;
  const dir = launchDirection(s);
  s.vx = dir.x * SPEED;
  s.vy = dir.y * SPEED;
  s.phase = "flight";
  s.flightAge = 0;
  s.events.push({ type: "launch", x: s.x, y: s.y });
  return true;
}

/** Fraction of the current orbit's decay used up (0 fresh, 1 crashed). */
export function decayProgress(s: GameState): number {
  if (s.phase !== "orbit") return 0;
  return Math.min(1, s.orbitAge / s.course.planets[s.planet].decay);
}

function die(s: GameState, cause: DeathCause) {
  s.phase = "dead";
  s.cause = cause;
  s.events.push({ type: "dead", cause, x: s.x, y: s.y });
}

/** Comes out of the black hole parked on the first planet of the next sector, waiting for a fling. */
function arrive(s: GameState) {
  const planets = s.course.planets;
  const next = s.planet + 1;
  if (next >= planets.length) {
    die(s, "drift");
    return;
  }
  const q = planets[next];
  const c = planetPos(q, s.t);
  s.planet = next;
  s.sector = Math.max(s.sector, q.sector);
  s.phase = "ready";
  s.radius = q.capture * 0.82;
  s.orbitStart = s.radius;
  s.orbitAge = 0;
  s.angle = Math.PI;
  s.spin = 1;
  s.x = c.x + Math.cos(s.angle) * s.radius;
  s.y = c.y + Math.sin(s.angle) * s.radius;
  if (next > s.hops) {
    for (let k = s.hops + 1; k <= next; k++) s.record.push(false);
    s.hops = next;
  }
  s.events.push({ type: "arrive", planet: next, sector: q.sector });
}

export function step(s: GameState, dt = STEP): void {
  if (s.phase === "dead") return;
  s.t += dt;
  const planets = s.course.planets;
  if (s.phase === "warp") {
    s.warpAge += dt;
    const p = planets[s.planet];
    const c = planetPos(p, s.t);
    const k = Math.min(1, s.warpAge / WARP_TIME);
    // Spirals in, faster and faster, then gone.
    s.radius = s.orbitStart * (1 - k) * (1 - k) + 0.5;
    s.angle += (s.spin * SPEED * (1 + 3 * k) * dt) / Math.max(s.radius, 14);
    s.x = c.x + Math.cos(s.angle) * s.radius;
    s.y = c.y + Math.sin(s.angle) * s.radius;
    if (k >= 1) arrive(s);
    return;
  }
  if (s.phase === "ready" || s.phase === "orbit") {
    const p = planets[s.planet];
    const c = planetPos(p, s.t);
    if (s.phase === "orbit") {
      s.orbitAge += dt;
      const k = Math.min(1, s.orbitAge / p.decay);
      s.radius = s.orbitStart + (p.r + SURFACE_GAP - s.orbitStart) * k;
    }
    s.angle += (s.spin * SPEED * p.spin * dt) / s.radius;
    s.x = c.x + Math.cos(s.angle) * s.radius;
    s.y = c.y + Math.sin(s.angle) * s.radius;
    if (s.phase === "orbit" && s.orbitAge >= p.decay) die(s, "crash");
    return;
  }
  // In flight: straight line until a well catches you.
  s.flightAge += dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  const stars = s.course.stars;
  for (let i = 0; i < stars.length; i++) {
    if (s.collected[i]) continue;
    const st = stars[i];
    if (Math.abs(st.y - s.y) > STAR_RADIUS) continue;
    if (Math.hypot(st.x - s.x, st.y - s.y) <= STAR_RADIUS) {
      s.collected[i] = true;
      s.stars++;
      s.events.push({ type: "star", index: i, x: st.x, y: st.y });
    }
  }
  const from = Math.max(0, s.planet - 3);
  const to = Math.min(planets.length - 1, s.planet + 4);
  for (let i = from; i <= to; i++) {
    if (i === s.planet) continue;
    const p = planets[i];
    const c = planetPos(p, s.t);
    const rx = s.x - c.x;
    const ry = s.y - c.y;
    const dist = Math.hypot(rx, ry);
    if (dist > wellRadius(p, s.t)) continue;
    const cross = rx * s.vy - ry * s.vx;
    const impact = Math.abs(cross) / SPEED;
    const bullseye = impact <= Math.max(8, p.r * 0.6);
    const fresh = i > s.hops;
    s.phase = p.kind === "hole" ? "warp" : "orbit";
    s.warpAge = 0;
    s.planet = i;
    s.radius = dist;
    s.orbitStart = dist;
    s.orbitAge = 0;
    s.angle = Math.atan2(ry, rx);
    s.spin = cross >= 0 ? 1 : -1;
    if (fresh) {
      for (let k = s.hops + 1; k <= i; k++) s.record.push(k === i && bullseye);
      s.hops = i;
      if (bullseye) s.bullseyes++;
      s.streak = bullseye ? s.streak + 1 : 0;
    }
    s.events.push({ type: "capture", planet: i, kind: p.kind, bullseye, fresh, streak: s.streak, x: s.x, y: s.y });
    if (s.phase === "warp") s.events.push({ type: "warp", planet: i, x: c.x, y: c.y });
    return;
  }
  const home = planets[s.planet];
  if (s.flightAge > MAX_FLIGHT || s.x < -EDGE || s.x > WORLD_W + EDGE || s.y > home.y + 280) die(s, "drift");
}

export const MAX_HOPS = COURSE_LENGTH - 1;
