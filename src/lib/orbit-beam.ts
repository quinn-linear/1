import settings from "../../orbit/lights-out.json" with { type: "json" };
import type { Pilot } from "./orbit-lights.ts";
import { corner, type Tower } from "./orbit-tower.ts";

// Server-side proxies for the solid collision shapes in level, lounge, library,
// cinema and deck. Use the actual footprint, not the walking collision padding.
type Box = [number, number, number, number, number, number];
const solids: Box[] = [];
function box(x: number, z: number, w: number, d: number, top: number, bottom = 0) {
  solids.push([x - w / 2, bottom, z - d / 2, x + w / 2, top, z + d / 2]);
}
for (const k of [-14, 0, 14]) {
  for (const n of [-7, 7]) for (const s of [-1, 1]) {
    box(n, k + s * 5, 0.48, 4, 7.5);
    box(k + s * 5, n, 4, 0.48, 7.5);
  }
}
for (const side of [-1, 1]) {
  box(side * 21, 0, 0.48, 14, 7.5);
  for (const s of [-1, 1]) {
    box(side * 21, -14 + s * (side > 0 ? 4.9 : 4.75), 0.4, side > 0 ? 4.2 : 4.5, 5);
  }
  box(-21, 14 + side * 5, 0.48, 4, 7.5);
  box(-30.5, -14 + 7 * side, 19, 0.42, 9.6);
  box(28, -14 + 7 * side, 14, 0.4, 7.5);
  box(-28, 14 + 7 * side, 14, 0.48, 7.5);
  box(28, -14 + side * 6.1, 13, 1.55, 6.1);
  box(27.5, -14 + side * 3.88, 1.45, 1.45, 1.05);
  for (const x of [24.8, 30.2]) {
    if (side === 1 && x === 24.8) continue;
    box(x, -14 + 4.25 * side, 2.44, 1.38, 1.54);
  }
  box(side * 4.8, -3, 0.28, 0.45, 5.1);
  box(side * 4.8, -3, 3.2, 1, 1.6);
  box(side * 2.3, 5.56, 1.03, 1.04, 2.75);
  box(side * 1.13, 3.12, 0.72, 0.72, 0.8);
  for (let i = 0; i < 4; i++) box(-26.7 - 1.86 * i, 14 + 5.65 * side, 1.66, 1.58, 7);
  for (let j = 0; j < 6; j++) {
    const x = -35 + (j + 0.5) * 1.72;
    for (let n = 0; n < 4; n++)
      box(x, -14 + side * (2 + n * 1.12) + side * 0.14 * Math.sin(j), 1.36, 1.3, (j + 1) * 0.23 + 1.25);
  }
}
box(34.1, -14, 1.1, 12.8, 4.4);
box(-30.5, 14, 5.8, 6.4, 6.5);
box(0, -1.55, 1.46, 0.5, 1.32);
box(0, 0, 2.8, 2.8, 5.1, 1.87);
for (let k = 0; k < 4; k++) for (let j = 0; j < 9; j++) {
  const a = Math.PI / 4 + k * Math.PI / 2 - 0.48 + 0.053 + j * 0.106;
  box(2.72 * Math.cos(a), 2.72 * Math.sin(a), 0.78, 0.78, 0.95);
}
// Mission station local axes match level.js's local() transform.
const bays = [[0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1], [1, 1], [1, 0], [1, -1]];
for (const [i, [a, b]] of bays.entries()) {
  const dx = b ? 0 : -a, dz = -b;
  const local = (u: number, v: number, w: number, d: number, h: number) =>
    box(14 * a + dz * u + dx * v, 14 * b - dx * u + dz * v, dx ? d : w, dx ? w : d, h);
  local(0, -6.27, 10.7, 0.55, 6.21);
  if (i === 0) for (const s of [-1, 1]) local(s * 2.95, -1.8, 3.87, 2.48, 1.2);
  else if (i === 1) for (let n = -1; n <= 1; n++) local(n * 3.45, -2.75, 3.1, 2, 0.32 + (2 - n) * 0.34);
  else if (i === 2) {
    local(0, -2, 10.8, 1, 1);
    local(2.85, -2, 4.6, 4.16, 1.02);
  } else if (i === 6) {
    for (let j = 0; j < 3; j++) local((j - 1) * 3.04, -2.55, 2.78, 1.72, 0.8);
  } else if (i === 4 || i === 5) {
    for (let j = 0; j < 5; j++) local((j - 2) * 1.94, -3, 1.78, 2, 0.7 + j * 0.36);
  } else for (const s of [-1, 1]) for (let j = 0; j < 3; j++) {
    if (i === 3 && s === 1 && j === 1) continue;
    local(s * 4.2, -2 + j * 2, 2.2, 1.26, 1.02);
  }
}

export function illuminated(a: Pilot, b: Pilot, tower?: Tower) {
  if (!a.lamp) return false;
  const delta = [b.x - a.x, b.y - settings.targetBelowEyes - a.y, b.z - a.z];
  const distance = Math.hypot(...delta);
  if (!distance || distance > settings.catchRange) return false;
  const forward = Math.cos(a.pitch) * (Math.sin(a.yaw) * delta[0] - Math.cos(a.yaw) * delta[2]) + Math.sin(a.pitch) * delta[1];
  if (forward < distance * Math.cos(settings.beamHalfAngle * Math.PI / 180)) return false;
  const origin = [a.x, a.y, a.z];
  function intersects(bounds: Box) {
    let lo = 0, hi = 1;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(delta[i]) < 1e-8) {
        if (origin[i] < bounds[i] || origin[i] > bounds[i + 3]) return false;
        continue;
      }
      const x = (bounds[i] - origin[i]) / delta[i];
      const y = (bounds[i + 3] - origin[i]) / delta[i];
      lo = Math.max(lo, Math.min(x, y));
      hi = Math.min(hi, Math.max(x, y));
      if (lo > hi) return false;
    }
    return true;
  }
  if (solids.some(intersects)) return false;
  return !tower?.blocks.some((block) => {
    if (block.holder) return false;
    const { x, z } = corner(block.cell);
    return intersects([x, block.level - 1, z, x + 1, block.level, z + 1]);
  });
}
