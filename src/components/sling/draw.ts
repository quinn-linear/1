import { THEMES, WORLD_W, planetPos, themeOf, wellRadius, type BodyKind, type Planet } from "@/lib/sling/course";
import { mulberry32 } from "@/lib/sling/rng";
import { WARP_TIME, decayProgress, launchDirection, type GameState } from "@/lib/sling/sim";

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
  /** 1 just after coming out of a black hole, fading to 0. */
  warp: number;
}

export const newFx = (): Fx => ({ particles: [], rings: [], floaters: [], trail: [], shake: 0, warp: 0 });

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
  fx.warp = Math.max(0, fx.warp - dt * 1.1);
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


const hash = (a: number, b: number) => {
  const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
};

function paperDisc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = INK.paper;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** Banded like a gas giant, with a storm drifting across it. */
function drawGiant(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number, t: number, w: number) {
  paperDisc(ctx, x, y, r, alpha);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r - 0.5, 0, TAU);
  ctx.clip();
  ctx.lineWidth = w * 0.8;
  const bands = 6;
  for (let b = 1; b < bands; b++) {
    const by = y - r + (2 * r * b) / bands;
    ctx.globalAlpha = alpha * (b % 2 ? 0.9 : 0.45);
    ctx.beginPath();
    for (let k = 0; k <= 24; k++) {
      const px = x - r + (2 * r * k) / 24;
      const py = by + Math.sin(k * 0.7 + t * 0.9 + b) * r * 0.035;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  const sx = x + Math.cos(t * 0.25) * r * 0.35;
  const sy = y + r * 0.27;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = INK.paper;
  ctx.beginPath();
  ctx.ellipse(sx, sy, r * 0.27, r * 0.12, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(sx, sy, r * 0.12, r * 0.05, 0, 0, TAU);
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = w * 1.4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
}

/** A small dense core sweeping two beams around, like a lighthouse. */
function drawPulsar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number, t: number, w: number) {
  ctx.save();
  ctx.globalAlpha = alpha * 0.75;
  ctx.lineWidth = w * 0.8;
  for (const dir of [0, Math.PI]) {
    const a = t * 1.8 + dir;
    const L = r * 3.4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a - 0.14) * r, y + Math.sin(a - 0.14) * r);
    ctx.lineTo(x + Math.cos(a - 0.2) * L, y + Math.sin(a - 0.2) * L);
    ctx.moveTo(x + Math.cos(a + 0.14) * r, y + Math.sin(a + 0.14) * r);
    ctx.lineTo(x + Math.cos(a + 0.2) * L, y + Math.sin(a + 0.2) * L);
    ctx.stroke();
  }
  ctx.restore();
  paperDisc(ctx, x, y, r, alpha);
  ctx.lineWidth = w * 0.8;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.66, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = INK.ink;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.36, 0, TAU);
  ctx.fill();
  ctx.lineWidth = w * 1.15;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
}

/** A turning crystal: an uneven polygon with its facets drawn in. */
function drawShard(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number, t: number, w: number, seed: number) {
  const n = 6;
  const rot = t * 0.5;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * TAU + Math.sin(seed + i * 1.7) * 0.25;
    const rr = r * (0.88 + 0.2 * Math.sin(seed * 2.3 + i * 2.1));
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
  }
  const poly = () => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
  };
  ctx.globalAlpha = alpha;
  ctx.fillStyle = INK.paper;
  poly();
  ctx.fill();
  const cx = x + Math.cos(rot + 2) * r * 0.18;
  const cy = y + Math.sin(rot + 2) * r * 0.18;
  // Hatch one facet, the shaded one.
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(pts[3][0], pts[3][1]);
  ctx.lineTo(pts[4][0], pts[4][1]);
  ctx.closePath();
  ctx.clip();
  ctx.lineWidth = w * 0.6;
  for (let c = -r * 2; c < r * 2; c += Math.max(3, r / 4)) {
    ctx.beginPath();
    ctx.moveTo(x - r * 2, y + c - r * 2);
    ctx.lineTo(x + r * 2, y + c + r * 2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.lineWidth = w * 0.6;
  ctx.globalAlpha = alpha * 0.75;
  ctx.beginPath();
  for (const [px, py] of pts) {
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = w * 1.2;
  ctx.lineJoin = "round";
  poly();
  ctx.stroke();
}

/** A tiny solid star with rays. */
function drawDwarf(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number, t: number, w: number) {
  ctx.globalAlpha = alpha;
  ctx.lineWidth = w;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = t * 0.4 + (i / 8) * TAU;
    const out = i % 2 ? 1.75 : 2.1;
    ctx.moveTo(x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 1.4);
    ctx.lineTo(x + Math.cos(a) * r * out, y + Math.sin(a) * r * out);
  }
  ctx.stroke();
  ctx.fillStyle = INK.ink;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** The one solid black thing in the sky: a hole with a tilted disc and arms spiralling into it. */
function drawHole(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number, t: number, w: number, well: number) {
  ctx.save();
  ctx.strokeStyle = INK.pencil;
  ctx.globalAlpha = alpha * 0.5;
  ctx.lineWidth = 0.9;
  for (let arm = 0; arm < 3; arm++) {
    ctx.beginPath();
    for (let k = 0; k <= 40; k++) {
      const f = k / 40;
      const rr = well * 0.92 - (well * 0.92 - r * 1.6) * f;
      const a = -t * 0.9 + (arm * TAU) / 3 + f * 3.4;
      if (k === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.stroke();
  }
  ctx.restore();
  const tilt = -0.22;
  ellipseHalves(ctx, x, y, r * 3.2, r * 0.9, tilt, true, w * 0.8, alpha * 0.6);
  ellipseHalves(ctx, x, y, r * 2.5, r * 0.7, tilt, true, w * 0.9, alpha * 0.9);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = INK.ink;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  // The near side of the disc passes in front of the hole.
  ctx.lineWidth = w;
  ctx.strokeStyle = INK.paper;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 2.5, r * 0.7, tilt, 0.25, Math.PI - 0.25);
  ctx.stroke();
  ctx.strokeStyle = INK.ink;
  ctx.globalAlpha = alpha * 0.6;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.35, 0, TAU);
  ctx.stroke();
}

/** Any body in the sky, drawn the way its kind looks. */
export function drawBody(ctx: CanvasRenderingContext2D, kind: BodyKind, x: number, y: number, r: number, alpha = 1, t = 0, weight = 1, extra: { well?: number; seed?: number } = {}) {
  if (kind === "globe" || kind === "hatched" || kind === "ringed") {
    drawPlanet(ctx, x, y, r, kind === "globe" ? 0 : kind === "hatched" ? 1 : 2, alpha, t, weight);
    return;
  }
  ctx.save();
  ctx.strokeStyle = INK.ink;
  ctx.lineCap = "round";
  const w = 1.25 * weight;
  if (kind === "giant") drawGiant(ctx, x, y, r, alpha, t, w);
  else if (kind === "pulsar") drawPulsar(ctx, x, y, r, alpha, t, w);
  else if (kind === "shard") drawShard(ctx, x, y, r, alpha, t, w, extra.seed ?? 0);
  else if (kind === "dwarf") drawDwarf(ctx, x, y, r, alpha, t, w);
  else drawHole(ctx, x, y, r, alpha, t, w, extra.well ?? r * 5);
  ctx.restore();
}

/** Faint pattern behind each sector, in world space so it scrolls with the sky. The ruler stays on top in every sector. */
function drawPattern(ctx: CanvasRenderingContext2D, v: View, s: number, theme: number, now: number) {
  if (theme === 0) return;
  const wh = worldHeight(v);
  const sy = (y: number) => (y - v.camY) * s;
  ctx.save();
  ctx.strokeStyle = INK.ghost;
  ctx.lineWidth = 1;
  if (theme === 1) {
    // The Swell: contour lines, like a weather map.
    const step = 46;
    const from = Math.floor(v.camY / step) * step - step;
    for (let y = from; y < v.camY + wh + step; y += step) {
      ctx.beginPath();
      for (let k = 0; k <= 24; k++) {
        const wx = (WORLD_W * k) / 24;
        const wy = y + Math.sin(wx / 60 + y * 0.013 + now / 4000) * 9;
        if (k === 0) ctx.moveTo(wx * s, sy(wy));
        else ctx.lineTo(wx * s, sy(wy));
      }
      ctx.stroke();
    }
  } else if (theme === 2) {
    // Shard belt: an isometric grid.
    const step = 44;
    const rise = WORLD_W * Math.tan(Math.PI / 6);
    const from = Math.floor((v.camY - rise) / step) * step;
    ctx.beginPath();
    for (let c = from; c < v.camY + wh + rise; c += step) {
      ctx.moveTo(0, sy(c));
      ctx.lineTo(WORLD_W * s, sy(c + rise));
      ctx.moveTo(0, sy(c + rise));
      ctx.lineTo(WORLD_W * s, sy(c));
    }
    ctx.stroke();
  } else {
    // Deep field: a polar chart and scattered crosses for far-off stars.
    const span = 900;
    const base = Math.floor(v.camY / span) * span;
    for (const cy of [base + span / 2, base + span * 1.5]) {
      ctx.beginPath();
      for (let rr = 80; rr <= 480; rr += 80) {
        ctx.moveTo((WORLD_W / 2 + rr) * s, sy(cy));
        ctx.arc((WORLD_W / 2) * s, sy(cy), rr * s, 0, TAU);
      }
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * TAU;
        ctx.moveTo((WORLD_W / 2 + Math.cos(a) * 80) * s, sy(cy + Math.sin(a) * 80));
        ctx.lineTo((WORLD_W / 2 + Math.cos(a) * 480) * s, sy(cy + Math.sin(a) * 480));
      }
      ctx.stroke();
    }
    ctx.strokeStyle = INK.faint;
    ctx.beginPath();
    const cell = 60;
    const c0 = Math.floor(v.camY / cell);
    for (let cyi = c0; cyi < c0 + wh / cell + 2; cyi++) {
      for (let cxi = 0; cxi < WORLD_W / cell; cxi++) {
        if (hash(cxi, cyi) > 0.3) continue;
        const px = (cxi + hash(cyi, cxi)) * cell * s;
        const py = sy((cyi + hash(cxi + 7, cyi)) * cell);
        ctx.moveTo(px - 3, py);
        ctx.lineTo(px + 3, py);
        ctx.moveTo(px, py - 3);
        ctx.lineTo(px, py + 3);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Streaks rushing past while the camera swoops up after a warp, in screen space. */
function drawWarpStreaks(ctx: CanvasRenderingContext2D, v: View, k: number, now: number) {
  ctx.save();
  ctx.strokeStyle = INK.ink;
  ctx.lineCap = "round";
  for (let i = 0; i < 30; i++) {
    const x = hash(i, 3) * v.w;
    const len = (30 + hash(i, 9) * 90) * k;
    const y = ((hash(i, 5) * (v.h + 200) + now * (1.2 + hash(i, 1))) % (v.h + 200)) - 100;
    ctx.globalAlpha = k * (0.25 + hash(i, 2) * 0.45);
    ctx.lineWidth = 0.6 + hash(i, 4) * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + len);
    ctx.stroke();
  }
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
  /** 0 to 1 while time is slowed. */
  slow?: number;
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
  const theme = themeOf(g.course.planets[g.planet].sector);
  drawPattern(ctx, v, s, theme, o.reduced ? 0 : now);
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
    const well = wellRadius(p, g.t);
    ctx.save();
    ctx.strokeStyle = INK.pencil;
    if (p.pulse) {
      // The widest the well gets, as a faint dotted guide.
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 0.8;
      ctx.setLineDash([1, 5]);
      ctx.beginPath();
      ctx.arc(x, y, p.capture, 0, TAU);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = p.kind === "hole" ? 1.3 : 1;
    ctx.setLineDash(p.kind === "hole" ? [2, 4] : [4, 5]);
    ctx.lineDashOffset = o.reduced ? 0 : ((now / 70) % 9) * (i % 2 ? 1 : -1);
    ctx.beginPath();
    ctx.arc(x, y, well, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    // Ticks where the axes cross the well.
    ctx.lineWidth = 1;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * (well - 4), y + Math.sin(a) * (well - 4));
      ctx.lineTo(x + Math.cos(a) * (well + 4), y + Math.sin(a) * (well + 4));
      ctx.stroke();
    }
    ctx.fillStyle = INK.pencil;
    ctx.font = `19px ${hand}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (p.kind === "hole") {
      ctx.fillStyle = INK.ink;
      ctx.fillText(`black hole \u2192 ${THEMES[themeOf(p.sector + 1)].name.toLowerCase()}`, x, y - p.capture - 16);
    } else ctx.fillText(planetLabel(i), x - p.capture * 0.78, y - p.capture * 0.78);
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
    drawBody(ctx, p.kind, x + wob, y, p.r, visited ? 0.35 : 1, spin + i, 1, { well: p.capture, seed: i });
  }

  // Falling in: the sky streams into the hole.
  if (g.phase === "warp" && !o.reduced) {
    const p = planets[g.planet];
    const c = planetPos(p, g.t);
    const k = Math.min(1, g.warpAge / WARP_TIME);
    ctx.save();
    ctx.strokeStyle = INK.ink;
    ctx.lineCap = "round";
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU + i * 0.37;
      const span = 260;
      const rr = p.r * 1.5 + ((((i * 53 - now * 0.22 * (1 + 3 * k)) % span) + span) % span);
      const len = 10 + 26 * k;
      ctx.globalAlpha = Math.min(1, k * 1.6) * 0.55 * (1 - rr / (span + p.r * 2));
      ctx.lineWidth = 0.7 + k;
      ctx.beginPath();
      ctx.moveTo(c.x + Math.cos(a) * rr, c.y + Math.sin(a) * rr);
      ctx.lineTo(c.x + Math.cos(a) * (rr + len), c.y + Math.sin(a) * (rr + len));
      ctx.stroke();
    }
    ctx.restore();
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
  if (fx.warp > 0 && !o.reduced) drawWarpStreaks(ctx, v, fx.warp, now);
  // Slowed time: the edges of the page darken, like looking down a lens.
  const slow = o.slow ?? 0;
  if (slow > 0.01) {
    const vg = ctx.createRadialGradient(v.w / 2, v.h / 2, Math.min(v.w, v.h) * 0.3, v.w / 2, v.h / 2, Math.max(v.w, v.h) * 0.75);
    vg.addColorStop(0, "rgba(38,39,43,0)");
    vg.addColorStop(1, `rgba(38,39,43,${0.18 * slow})`);
    ctx.globalAlpha = 1;
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, v.w, v.h);
  }
}

/** Camera top for the current state: the planet sits in the lower third, flights stay in view. */
export function cameraTarget(g: GameState, v: View): number {
  const wh = worldHeight(v);
  const p = planetPos(g.course.planets[g.planet], g.t);
  let top = p.y - wh * (g.phase === "warp" ? 0.5 : 0.66);
  if (g.phase === "flight" || g.phase === "dead") top = Math.min(top, g.y - wh * 0.42);
  return top;
}
