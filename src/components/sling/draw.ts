import { WORLD_W, planetPos, type Planet } from "@/lib/sling/course";
import { mulberry32 } from "@/lib/sling/rng";
import { decayProgress, launchDirection, type GameState } from "@/lib/sling/sim";

/** Three riso inks on cream stock; overlaps darken like overprinted ink. */
export const INK = {
  paper: "#f4ecda",
  blue: "#2c4bb0",
  pink: "#ff4f9a",
  yellow: "#ffc61a",
};
export const PLANET_INKS = [INK.pink, INK.blue, INK.yellow] as const;
const SHADE_INKS = [INK.blue, INK.pink, INK.pink] as const;

export interface View {
  /** CSS pixels. */
  w: number;
  h: number;
  dpr: number;
  /** World y at the top edge of the view. */
  camY: number;
}

export const worldScale = (v: View) => v.w / WORLD_W;
export const worldHeight = (v: View) => v.h / worldScale(v);

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
}
interface Ring {
  x: number;
  y: number;
  r0: number;
  r1: number;
  life: number;
  max: number;
  color: string;
}
interface Floater {
  x: number;
  y: number;
  text: string;
  life: number;
  max: number;
  color: string;
}

export interface Fx {
  particles: Particle[];
  rings: Ring[];
  floaters: Floater[];
  trail: { x: number; y: number }[];
  shake: number;
}

export const newFx = (): Fx => ({ particles: [], rings: [], floaters: [], trail: [], shake: 0 });

export function burst(fx: Fx, x: number, y: number, count: number, colors: readonly string[], speed: number) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.65);
    const max = 0.45 + Math.random() * 0.45;
    fx.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: max, max, color: colors[i % colors.length], size: 1.5 + Math.random() * 2.5 });
  }
}

export function ring(fx: Fx, x: number, y: number, r0: number, r1: number, color: string, max = 0.5) {
  fx.rings.push({ x, y, r0, r1, life: max, max, color });
}

export function floater(fx: Fx, x: number, y: number, text: string, color: string) {
  fx.floaters.push({ x, y, text, life: 0.9, max: 0.9, color });
}

export function updateFx(fx: Fx, dt: number) {
  for (const p of fx.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - dt * 2.2;
    p.vy *= 1 - dt * 2.2;
  }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  for (const r of fx.rings) r.life -= dt;
  fx.rings = fx.rings.filter((r) => r.life > 0);
  for (const f of fx.floaters) {
    f.life -= dt;
    f.y -= dt * 40;
  }
  fx.floaters = fx.floaters.filter((f) => f.life > 0);
  fx.shake = Math.max(0, fx.shake - dt * 30);
}

// Halftone tiles, built once per ink/density/scale and reused every frame.
const tiles = new Map<string, HTMLCanvasElement>();
function tile(color: string, cell: number, dot: number): HTMLCanvasElement {
  const key = `${color}/${cell}/${dot}`;
  let c = tiles.get(key);
  if (!c) {
    c = document.createElement("canvas");
    c.width = c.height = cell * 2;
    const g = c.getContext("2d")!;
    g.fillStyle = color;
    // A staggered grid reads as a real halftone screen rather than graph paper.
    for (const [x, y] of [[0.5, 0.5], [1.5, 1.5], [1.5, 0.5], [0.5, 1.5]] as const) {
      const stagger = y > 1 ? 0.5 : 0;
      g.beginPath();
      g.arc(((x + stagger) % 2) * cell, y * cell, dot, 0, Math.PI * 2);
      g.fill();
    }
    tiles.set(key, c);
  }
  return c;
}

const patterns = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasPattern>>();
export function halftone(ctx: CanvasRenderingContext2D, color: string, density: "light" | "dense"): CanvasPattern {
  let cache = patterns.get(ctx);
  if (!cache) patterns.set(ctx, (cache = new Map()));
  const key = `${color}/${density}`;
  let p = cache.get(key);
  if (!p) {
    p = ctx.createPattern(tile(color, 6, density === "light" ? 1.35 : 2.35), "repeat")!;
    cache.set(key, p);
  }
  return p;
}

let grainTile: HTMLCanvasElement | null = null;
/** Paper grain as an image URL: it sits in a static layer over the canvas, so it costs nothing per frame. */
export function grainUrl(): string {
  if (!grainTile) {
    grainTile = document.createElement("canvas");
    grainTile.width = grainTile.height = 160;
    const g = grainTile.getContext("2d")!;
    const img = g.createImageData(160, 160);
    const rand = mulberry32(7);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = rand();
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v > 0.5 ? 60 : 255;
      img.data[i + 3] = v > 0.93 ? 34 : v < 0.05 ? 40 : 0;
    }
    g.putImageData(img, 0, 0);
  }
  return grainTile.toDataURL("image/png");
}

export function drawPlanet(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, ink: 0 | 1 | 2, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = "multiply";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.save();
  ctx.clip();
  // Flat tint of the planet's ink, a fine screen of the same ink for texture.
  ctx.globalAlpha = alpha * 0.42;
  ctx.fillStyle = PLANET_INKS[ink];
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = halftone(ctx, PLANET_INKS[ink], "light");
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  // Shadow crescent in the second ink, off-register like a two-pass print.
  ctx.beginPath();
  ctx.rect(x - r - 2, y - r - 2, r * 2 + 4, r * 2 + 4);
  ctx.arc(x - r * 0.32, y - r * 0.38, r * 1.02, 0, Math.PI * 2);
  ctx.fillStyle = halftone(ctx, SHADE_INKS[ink], "dense");
  ctx.fill("evenodd");
  ctx.restore();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = INK.blue;
  ctx.beginPath();
  ctx.arc(x + 1.1, y + 0.8, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? size : size * 0.34;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = INK.yellow;
  ctx.fill();
  ctx.translate(0.9, 0.7);
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = INK.blue;
  ctx.stroke();
  ctx.restore();
}

function drawBackdrop(ctx: CanvasRenderingContext2D, v: View, s: number) {
  const wh = worldHeight(v);
  // A huge, slow halftone sun for depth.
  const sunY = (((-v.camY * 0.12) % 1400) + 1400) % 1400 - 300;
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.arc(WORLD_W * 0.86 * s, sunY * s, 150 * s, 0, Math.PI * 2);
  ctx.fillStyle = halftone(ctx, INK.yellow, "light");
  ctx.fill();
  ctx.restore();
  // Speckle stars at half parallax, generated per band so they never pop.
  const par = v.camY * 0.5;
  const band = 220;
  const first = Math.floor(par / band) - 1;
  const last = Math.floor((par + wh) / band) + 1;
  ctx.fillStyle = INK.blue;
  ctx.globalAlpha = 0.45;
  for (let b = first; b <= last; b++) {
    const rand = mulberry32((b * 2654435761) >>> 0);
    for (let i = 0; i < 9; i++) {
      const x = rand() * WORLD_W;
      const y = b * band + rand() * band - par;
      const r = rand() < 0.15 ? 1.6 : 0.9;
      ctx.beginPath();
      ctx.arc(x * s, y * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // A printer's ruler down the left margin.
  ctx.strokeStyle = INK.blue;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1;
  const step = 40;
  const from = Math.floor(v.camY / step) * step;
  for (let y = from; y < v.camY + wh + step; y += step) {
    const sy = (y - v.camY) * s;
    const long = Math.round(y / step) % 5 === 0;
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(long ? 12 : 6, sy);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export interface DrawOptions {
  game: GameState;
  view: View;
  fx: Fx;
  now: number;
  font: string;
  guide: boolean;
  reduced: boolean;
}

export function drawScene(ctx: CanvasRenderingContext2D, o: DrawOptions) {
  const { game: g, view: v, fx, now } = o;
  const s = worldScale(v);
  const wh = worldHeight(v);
  ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.fillStyle = INK.paper;
  ctx.fillRect(0, 0, v.w, v.h);
  drawBackdrop(ctx, v, s);

  ctx.save();
  if (fx.shake > 0 && !o.reduced) ctx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake);
  ctx.scale(s, s);
  ctx.translate(0, -v.camY);

  const planets = g.course.planets;
  const top = v.camY - 120;
  const bottom = v.camY + wh + 120;
  const lo = Math.max(0, g.planet - 8);
  const hi = Math.min(planets.length - 1, g.planet + 10);
  const pos: { x: number; y: number; p: Planet; i: number }[] = [];
  for (let i = lo; i <= hi; i++) {
    const p = planets[i];
    if (p.y < top || p.y > bottom) continue;
    const c = planetPos(p, g.t);
    pos.push({ ...c, p, i });
  }

  // Wells of planets still ahead.
  ctx.lineWidth = 1.4;
  for (const { x, y, p, i } of pos) {
    if (i <= g.hops || i === g.planet) continue;
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.strokeStyle = PLANET_INKS[p.ink] === INK.yellow ? INK.blue : PLANET_INKS[p.ink];
    ctx.setLineDash([3, 6]);
    ctx.lineDashOffset = ((now / 60) % 9) * (i % 2 ? 1 : -1);
    ctx.beginPath();
    ctx.arc(x, y, p.capture, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Stars.
  for (let i = 0; i < g.course.stars.length; i++) {
    if (g.collected[i]) continue;
    const st = g.course.stars[i];
    if (st.y < top || st.y > bottom) continue;
    const pulse = o.reduced ? 0 : Math.sin(now / 260 + i) * 1.2;
    drawSparkle(ctx, st.x, st.y, 9 + pulse, o.reduced ? 0 : now / 1400 + i);
  }

  // Current orbit, tightening as it decays.
  if (g.phase === "orbit" || g.phase === "ready") {
    const p = planets[g.planet];
    const c = planetPos(p, g.t);
    const k = decayProgress(g);
    const danger = k > 0.62;
    const blink = danger && Math.floor(now / (k > 0.82 ? 70 : 130)) % 2 === 0;
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.strokeStyle = blink ? INK.pink : INK.blue;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = danger ? 2.4 : 1.6;
    ctx.beginPath();
    ctx.arc(c.x, c.y, g.radius, 0, Math.PI * 2);
    ctx.stroke();
    if (g.phase === "orbit") {
      // Remaining time as a thick arc just outside the ring.
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK.pink;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(c.x, c.y, g.radius + 5, -Math.PI / 2, -Math.PI / 2 + (1 - k) * Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const { x, y, p, i } of pos) {
    const visited = i < g.planet || (i <= g.hops && i !== g.planet);
    const danger = i === g.planet && g.phase === "orbit" && decayProgress(g) > 0.82;
    const wob = danger && !o.reduced ? Math.sin(now / 30) * 0.8 : 0;
    drawPlanet(ctx, x + wob, y, p.r, p.ink, visited ? 0.45 : 1);
  }

  // Aim guide for the opening hops.
  if (o.guide && (g.phase === "ready" || g.phase === "orbit")) {
    const d = launchDirection(g);
    ctx.save();
    ctx.strokeStyle = INK.blue;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.setLineDash([0.1, 8]);
    ctx.beginPath();
    ctx.moveTo(g.x + d.x * 12, g.y + d.y * 12);
    ctx.lineTo(g.x + d.x * 230, g.y + d.y * 230);
    ctx.stroke();
    ctx.restore();
  }

  // Trail.
  const t = fx.trail;
  if (t.length > 1) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.strokeStyle = INK.pink;
    ctx.lineCap = "round";
    for (let i = 1; i < t.length; i++) {
      const k = i / t.length;
      ctx.globalAlpha = k * 0.9;
      ctx.lineWidth = 1 + k * 4;
      ctx.beginPath();
      ctx.moveTo(t[i - 1].x, t[i - 1].y);
      ctx.lineTo(t[i].x, t[i].y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Satellite.
  if (g.phase !== "dead") {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = INK.yellow;
    ctx.beginPath();
    ctx.arc(g.x, g.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK.blue;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(g.x + 1, g.y + 0.8, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Effects.
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  for (const r of fx.rings) {
    const k = 1 - r.life / r.max;
    ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 3 * (1 - k) + 0.5;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * (1 - (1 - k) * (1 - k)), 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const p of fx.particles) {
    ctx.globalAlpha = Math.min(1, (p.life / p.max) * 1.4);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  for (const f of fx.floaters) {
    const k = f.life / f.max;
    ctx.save();
    ctx.globalAlpha = Math.min(1, k * 2);
    ctx.font = `800 17px ${o.font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = INK.pink;
    ctx.fillText(f.text, f.x + 1.2, f.y + 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
  ctx.restore();
}

/** Camera top for the current state: the planet sits in the lower third, flights stay in view. */
export function cameraTarget(g: GameState, v: View): number {
  const wh = worldHeight(v);
  const p = planetPos(g.course.planets[g.planet], g.t);
  let top = p.y - wh * 0.66;
  if (g.phase === "flight" || g.phase === "dead") top = Math.min(top, g.y - wh * 0.42);
  return top;
}
