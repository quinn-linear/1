import { WORLD_W, planetPos, type Planet } from "@/lib/sling/course";
import { mulberry32 } from "@/lib/sling/rng";
import { decayProgress, launchDirection, type GameState } from "@/lib/sling/sim";

/** Graphite on drafting paper: one ink in a few weights, no colour. */
export const INK = {
  paper: "#f2f2f0",
  ink: "#26272b",
  pencil: "#606369",
  faint: "#c3c5c9",
  ghost: "#dddedf",
};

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
  size: number;
}
interface Ring {
  x: number;
  y: number;
  r0: number;
  r1: number;
  life: number;
  max: number;
  dashed: boolean;
}
interface Floater {
  x: number;
  y: number;
  text: string;
  life: number;
  max: number;
}

export interface Fx {
  particles: Particle[];
  rings: Ring[];
  floaters: Floater[];
  trail: { x: number; y: number }[];
  shake: number;
}

export const newFx = (): Fx => ({ particles: [], rings: [], floaters: [], trail: [], shake: 0 });

/** Graphite dust: a few small specks thrown off an impact. */
export function burst(fx: Fx, x: number, y: number, count: number, speed: number) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.65);
    const max = 0.45 + Math.random() * 0.45;
    fx.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: max, max, size: 0.8 + Math.random() * 1.6 });
  }
}

export function ring(fx: Fx, x: number, y: number, r0: number, r1: number, dashed = false, max = 0.5) {
  fx.rings.push({ x, y, r0, r1, life: max, max, dashed });
}

export function floater(fx: Fx, x: number, y: number, text: string) {
  fx.floaters.push({ x, y, text, life: 1.1, max: 1.1 });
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
    f.y -= dt * 22;
  }
  fx.floaters = fx.floaters.filter((f) => f.life > 0);
  fx.shake = Math.max(0, fx.shake - dt * 30);
}

let grainTile: HTMLCanvasElement | null = null;
/** Paper tooth as an image URL: it sits in a static layer over the canvas, so it costs nothing per frame. */
export function grainUrl(): string {
  if (!grainTile) {
    grainTile = document.createElement("canvas");
    grainTile.width = grainTile.height = 180;
    const g = grainTile.getContext("2d")!;
    const img = g.createImageData(180, 180);
    const rand = mulberry32(11);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = rand();
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v > 0.5 ? 40 : 255;
      img.data[i + 3] = v > 0.94 ? 22 : v < 0.04 ? 46 : 0;
    }
    g.putImageData(img, 0, 0);
  }
  return grainTile.toDataURL("image/png");
}

const TAU = Math.PI * 2;

/** Half an ellipse (front solid, back dashed), the way a draughtsman shows hidden lines. */
function ellipseHalves(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot: number, frontIsLower: boolean, weight: number, alpha: number) {
  if (rx < 0.4 || ry < 0.4) {
    ctx.beginPath();
    ctx.moveTo(x - Math.sin(rot) * -ry, y + Math.cos(rot) * -ry);
    ctx.lineTo(x - Math.sin(rot) * ry, y + Math.cos(rot) * ry);
    ctx.stroke();
    return;
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = weight;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, frontIsLower ? 0 : Math.PI, frontIsLower ? Math.PI : TAU);
  ctx.stroke();
  ctx.globalAlpha = alpha * 0.8;
  ctx.lineWidth = weight * 0.8;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, frontIsLower ? Math.PI : 0, frontIsLower ? TAU : Math.PI);
  ctx.stroke();
  ctx.restore();
}

/**
 * A planet drawn as a construction sketch. Three kinds, picked by `kind`:
 * 0 a wireframe globe whose meridians turn, 1 a disc hatched at 45 degrees, 2 a sphere with a tilted ring.
 */
export function drawPlanet(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, kind: 0 | 1 | 2, alpha = 1, t = 0, weight = 1) {
  ctx.save();
  ctx.strokeStyle = INK.ink;
  ctx.lineCap = "round";
  // Paper inside, so lines behind the planet don't show through.
  ctx.globalAlpha = alpha;
  ctx.fillStyle = INK.paper;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  const w = 1.25 * weight;
  if (kind === 0) {
    const tilt = -0.32;
    ellipseHalves(ctx, x, y, r, r * 0.34, tilt, true, w * 0.85, alpha);
    for (let k = 0; k < 3; k++) {
      const phase = t * 0.55 + (k * Math.PI) / 3;
      const rx = r * Math.abs(Math.cos(phase));
      ellipseHalves(ctx, x, y, rx, r, tilt, Math.sin(phase) > 0, w * 0.85, alpha);
    }
  } else if (kind === 1) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r - 0.5, 0, TAU);
    ctx.clip();
    ctx.lineWidth = w * 0.9;
    const gap = Math.max(4, r / 3.2);
    // Hatching fills the lower-left half, like the shaded side of the mark.
    for (let c = gap * 0.6; c < r * 1.42; c += gap) {
      ctx.beginPath();
      ctx.moveTo(x - r * 2, y - r * 2 + c);
      ctx.lineTo(x + r * 2, y + r * 2 + c);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = alpha * 0.7;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x - r * 1.25, y - r * 1.25);
    ctx.lineTo(x + r * 1.25, y + r * 1.25);
    ctx.stroke();
  } else {
    const tilt = 0.38;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.clip();
    ellipseHalves(ctx, x, y, r, r * 0.22, tilt, true, w * 0.7, alpha * 0.7);
    ctx.restore();
    // The ring: back half hidden by the body, front half over it.
    ctx.globalAlpha = alpha;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.7, r * 0.42, tilt, 0, Math.PI);
    ctx.stroke();
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.globalAlpha = alpha * 0.55;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.7, r * 0.42, tilt, Math.PI, TAU);
    ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = alpha;
  ctx.setLineDash([]);
  ctx.lineWidth = w * 1.15;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

/** A small four-point mark, sketched in outline. */
export function drawSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const r = i % 2 === 0 ? size : size * 0.3;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = INK.paper;
  ctx.fill();
  ctx.lineWidth = 1.1;
  ctx.lineJoin = "round";
  ctx.strokeStyle = INK.ink;
  ctx.stroke();
  ctx.restore();
}

/** An arrowhead at (x, y) pointing along angle a. */
export function arrowHead(ctx: CanvasRenderingContext2D, x: number, y: number, a: number, size = 6) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - Math.cos(a - 0.42) * size, y - Math.sin(a - 0.42) * size);
  ctx.moveTo(x, y);
  ctx.lineTo(x - Math.cos(a + 0.42) * size, y - Math.sin(a + 0.42) * size);
  ctx.stroke();
}

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";
export const planetLabel = (i: number) => (i < LETTERS.length ? LETTERS[i] : `${LETTERS[i % LETTERS.length]}${Math.floor(i / LETTERS.length)}`);

function drawBackdrop(ctx: CanvasRenderingContext2D, v: View, s: number, hand: string) {
  const wh = worldHeight(v);
  // Margin ruler with pencilled altitudes.
  ctx.save();
  ctx.strokeStyle = INK.faint;
  ctx.fillStyle = INK.pencil;
  ctx.lineWidth = 1;
  ctx.font = `15px ${hand}`;
  ctx.textBaseline = "middle";
  const step = 40;
  const from = Math.floor(v.camY / step) * step;
  for (let y = from; y < v.camY + wh + step; y += step) {
    const sy = (y - v.camY) * s;
    const n = Math.round(-y / step);
    const long = n % 5 === 0;
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(long ? 14 : 6, sy);
    ctx.stroke();
    if (long && n > 0) {
      ctx.globalAlpha = 0.75;
      ctx.fillText(String(n * 4), 18, sy);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

export interface DrawOptions {
  game: GameState;
  view: View;
  fx: Fx;
  now: number;
  font: string;
  hand: string;
  guide: boolean;
  reduced: boolean;
}

export function drawScene(ctx: CanvasRenderingContext2D, o: DrawOptions) {
  const { game: g, view: v, fx, now, hand } = o;
  const s = worldScale(v);
  const wh = worldHeight(v);
  const spin = o.reduced ? 0 : now / 1000;
  ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
  ctx.globalAlpha = 1;
  ctx.setLineDash([]);
  ctx.fillStyle = INK.paper;
  ctx.fillRect(0, 0, v.w, v.h);
  drawBackdrop(ctx, v, s, hand);

  ctx.save();
  if (fx.shake > 0 && !o.reduced) ctx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake);
  ctx.scale(s, s);
  ctx.translate(0, -v.camY);

  const planets = g.course.planets;
  const top = v.camY - 140;
  const bottom = v.camY + wh + 140;
  const lo = Math.max(0, g.planet - 8);
  const hi = Math.min(planets.length - 1, g.planet + 10);
  const pos: { x: number; y: number; p: Planet; i: number }[] = [];
  for (let i = lo; i <= hi; i++) {
    const p = planets[i];
    if (p.y < top || p.y > bottom) continue;
    pos.push({ ...planetPos(p, g.t), p, i });
  }

  // Construction lines: an axis through every planet, and the 45 degree guide.
  ctx.save();
  ctx.strokeStyle = INK.ghost;
  ctx.lineWidth = 0.8;
  for (const { x, y, p, i } of pos) {
    ctx.beginPath();
    ctx.moveTo(-20, y);
    ctx.lineTo(WORLD_W + 20, y);
    ctx.moveTo(x, y - p.capture - 26);
    ctx.lineTo(x, y + p.capture + 26);
    if (i % 3 === 1) {
      const d = p.capture + 40;
      ctx.moveTo(x - d * 0.707, y - d * 0.707);
      ctx.lineTo(x + d * 0.707, y + d * 0.707);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Wells still ahead, dashed, with a pencilled letter.
  for (const { x, y, p, i } of pos) {
    if (i <= g.hops || i === g.planet) continue;
    ctx.save();
    ctx.strokeStyle = INK.pencil;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 5]);
    ctx.lineDashOffset = o.reduced ? 0 : ((now / 70) % 9) * (i % 2 ? 1 : -1);
    ctx.beginPath();
    ctx.arc(x, y, p.capture, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    // Ticks where the axes cross the well.
    ctx.lineWidth = 1;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * (p.capture - 4), y + Math.sin(a) * (p.capture - 4));
      ctx.lineTo(x + Math.cos(a) * (p.capture + 4), y + Math.sin(a) * (p.capture + 4));
      ctx.stroke();
    }
    ctx.fillStyle = INK.pencil;
    ctx.font = `19px ${hand}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(planetLabel(i), x - p.capture * 0.78, y - p.capture * 0.78);
    ctx.restore();
  }

  // Stars.
  for (let i = 0; i < g.course.stars.length; i++) {
    if (g.collected[i]) continue;
    const st = g.course.stars[i];
    if (st.y < top || st.y > bottom) continue;
    drawSparkle(ctx, st.x, st.y, 8, spin * 0.6 + i);
  }

  // Current orbit, and the time left as an arrowed arc around it.
  if (g.phase === "orbit" || g.phase === "ready") {
    const p = planets[g.planet];
    const c = planetPos(p, g.t);
    const k = decayProgress(g);
    const danger = k > 0.62;
    const blink = danger && Math.floor(now / (k > 0.82 ? 70 : 130)) % 2 === 0;
    ctx.save();
    ctx.strokeStyle = INK.ink;
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = danger ? 1.8 : 1.2;
    if (blink) ctx.setLineDash([2, 4]);
    ctx.beginPath();
    ctx.arc(c.x, c.y, g.radius, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    if (g.phase === "orbit" && k < 1) {
      const R = g.radius + 9;
      const a0 = -Math.PI / 2;
      const a1 = a0 + (1 - k) * TAU * 0.96;
      ctx.lineWidth = 1.1;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.arc(c.x, c.y, R, a0, a1);
      ctx.stroke();
      arrowHead(ctx, c.x + Math.cos(a1) * R, c.y + Math.sin(a1) * R, a1 + Math.PI / 2, 5);
    }
    ctx.restore();
  }

  for (const { x, y, p, i } of pos) {
    const visited = i < g.planet || (i <= g.hops && i !== g.planet);
    const danger = i === g.planet && g.phase === "orbit" && decayProgress(g) > 0.82;
    const wob = danger && !o.reduced ? Math.sin(now / 30) * 0.7 : 0;
    drawPlanet(ctx, x + wob, y, p.r, p.ink, visited ? 0.35 : 1, spin + i, 1);
  }

  // Aim guide for the opening hops: a dashed line with an arrow.
  if (o.guide && (g.phase === "ready" || g.phase === "orbit")) {
    const d = launchDirection(g);
    const a = Math.atan2(d.y, d.x);
    ctx.save();
    ctx.strokeStyle = INK.pencil;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(g.x + d.x * 12, g.y + d.y * 12);
    ctx.lineTo(g.x + d.x * 210, g.y + d.y * 210);
    ctx.stroke();
    ctx.setLineDash([]);
    arrowHead(ctx, g.x + d.x * 210, g.y + d.y * 210, a, 7);
    ctx.restore();
  }

  // Trail: a fading pencil line.
  const t = fx.trail;
  if (t.length > 1) {
    ctx.save();
    ctx.strokeStyle = INK.ink;
    ctx.lineCap = "round";
    for (let i = 1; i < t.length; i++) {
      const k = i / t.length;
      ctx.globalAlpha = k * 0.7;
      ctx.lineWidth = 0.6 + k * 1.4;
      ctx.beginPath();
      ctx.moveTo(t[i - 1].x, t[i - 1].y);
      ctx.lineTo(t[i].x, t[i].y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Satellite: a solid point with a hairline ring.
  if (g.phase !== "dead") {
    ctx.save();
    ctx.fillStyle = INK.ink;
    ctx.beginPath();
    ctx.arc(g.x, g.y, 4.2, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = INK.ink;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(g.x, g.y, 8.5, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  // Effects.
  ctx.save();
  ctx.strokeStyle = INK.ink;
  ctx.fillStyle = INK.ink;
  for (const r of fx.rings) {
    const k = 1 - r.life / r.max;
    ctx.globalAlpha = (1 - k) * 0.85;
    ctx.lineWidth = 1.2 * (1 - k) + 0.4;
    ctx.setLineDash(r.dashed ? [3, 4] : []);
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * (1 - (1 - k) * (1 - k)), 0, TAU);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const p of fx.particles) {
    ctx.globalAlpha = Math.min(1, (p.life / p.max) * 1.2) * 0.8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  for (const f of fx.floaters) {
    const k = f.life / f.max;
    ctx.save();
    ctx.globalAlpha = Math.min(1, k * 2);
    ctx.font = `24px ${hand}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = INK.ink;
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
