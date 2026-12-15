import { seabed, tide, drawDolphin } from "./lagoon.js";
import { random } from "./reef.mjs";
export const colors = [
  "#58fce1",
  "#bd9aff",
  "#ffbc69",
  "#a1ff75",
  "#ffe88b",
  "#ff839a",
  "#72bcff",
];
const tau = Math.PI * 2;
function circle(c, x, y, r, fill, stroke) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.stroke();
  }
}
function halo(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color + "66");
  g.addColorStop(0.42, color + "21");
  g.addColorStop(1, color + "00");
  circle(c, x, y, r, g);
}
export function specimen(c, type, phase, bright) {
  const color = colors[type];
  c.save();
  const pulse = Math.sin(phase);
  c.rotate((type === 5 || type === 3 ? 0.08 : 0.24) * pulse);
  if (type === 0) c.scale(1 + 0.15 * pulse, 1 - 0.12 * pulse);
  if (type === 1) c.scale(1 + 0.16 * pulse, 1 - 0.1 * pulse);
  if (type === 6) c.scale(1 + 0.1 * pulse, 1 - 0.14 * pulse);
  halo(c, 0, 0, bright ? 40 : 26, color);
  c.lineWidth = 1.25;
  c.strokeStyle = color;
  const shell = c.createRadialGradient(-4, -6, 1, 0, 0, 15);
  shell.addColorStop(0, "#e5ffff");
  shell.addColorStop(0.37, color + "df");
  shell.addColorStop(1, color + "28");
  c.fillStyle = shell;
  if (type === 0) {
    for (let j = -1; j <= 1; j++) {
      c.beginPath();
      c.moveTo(j * 4, 1);
      c.bezierCurveTo(
        j * 4 + 5,
        6,
        j * 4 - 5,
        10,
        j * 5 + 3 * Math.sin(phase),
        14 - Math.abs(j) * 3,
      );
      c.stroke();
    }
    c.beginPath();
    c.arc(0, 1, 9, Math.PI, tau);
    c.quadraticCurveTo(0, 6, -9, 1);
    c.fill();
    c.stroke();
    circle(c, -3, -3, 1.6, "white");
  }
  if (type === 1) {
    for (const side of [-1, 1]) {
      c.scale(-1, 1);
      c.beginPath();
      c.moveTo(0, -7);
      c.quadraticCurveTo(5, -3, 15, -6 + Math.sin(phase) * 4);
      c.quadraticCurveTo(9, 5, 0, 6);
      c.fill();
      c.stroke();
      circle(c, side * 3, -2, 1, "white");
    }
    c.beginPath();
    c.moveTo(0, 5);
    c.quadraticCurveTo(1, 11, 6 * Math.cos(phase), 16);
    c.stroke();
  }
  if (type === 2) {
    c.rotate(phase * 0.25);
    c.scale(1 + 0.09 * pulse, 1 + 0.09 * pulse);
    for (let i = 0; i < 8; i++) {
      c.rotate(tau / 8);
      c.beginPath();
      c.moveTo(-3, 0);
      c.quadraticCurveTo(-4, -8, 0, -15);
      c.quadraticCurveTo(4, -7, 3, 0);
      c.fill();
      c.stroke();
    }
  }
  if (type === 3) {
    for (let i = -1; i <= 1; i++) {
      c.beginPath();
      c.moveTo(0, 14);
      c.quadraticCurveTo(
        i * 18,
        0,
        i * 9 + 4 * Math.sin(phase),
        -15 + 5 * Math.abs(i),
      );
      c.quadraticCurveTo(i * 4, 0, 0, 14);
      c.fill();
      c.stroke();
    }
  }
  if (type === 4) {
    c.beginPath();
    c.ellipse(0, 0, 12, 7, 0, 0, tau);
    c.moveTo(-10, 0);
    c.lineTo(-17 + 3 * Math.sin(phase * 2), -7 + pulse * 4);
    c.lineTo(-17 + 3 * Math.sin(phase * 2), 7 + pulse * 4);
    c.closePath();
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(6, -5);
    c.quadraticCurveTo(8, -17, 16, -11 + pulse * 3);
    c.stroke();
    circle(c, 16, -11 + pulse * 3, 2.6 + pulse * 0.7, "white");
    circle(c, 7, -1, 1.5, "white");
  }
  if (type === 5) {
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.moveTo(0, 14);
      c.lineTo(i * 4, -2);
      c.lineTo(i * 7, -13 + Math.abs(i) * 3);
      c.moveTo(i * 4, -2);
      c.lineTo(i * 5 + 4, -8);
      c.stroke();
      circle(
        c,
        i * 7,
        -13 + Math.abs(i) * 3,
        2.4 + Math.sin(phase + i) * 1.4,
        color,
      );
    }
  }
  if (type === 6) {
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.ellipse(0, 0, 3 + i * 3, 16, 0.12 * Math.sin(phase), 0, tau);
      c.stroke();
    }
    for (let j = -2; j <= 2; j++)
      circle(c, 6 * Math.sin(phase + j), j * 5, 1.6, "#ffc3ff");
  }
  circle(c, 0, 0, bright ? 4 : 2, bright ? "white" : color);
  if (bright) {
    c.setLineDash([2, 4]);
    circle(c, 0, 0, 19, null, color);
    c.setLineDash([]);
    halo(c, 0, 0, 15, color);
  }
  c.restore();
}
const base = document.createElement("canvas");
base.width = base.height = 1200;
const b = base.getContext("2d");
b.scale(2, 2);
const rand = random("plankton");
let habitat = -1,
  aspect = 0;
base.className = "seabed";
base.setAttribute("aria-hidden", "true");
document.getElementById("sea").before(base);
// Cache a short breathing cycle so dense blooms don't require 64 rotated gradients.
const poses = 24;
const sprites = [];
function sprite(i) {
  return (sprites[i] ??= Array.from({ length: poses }, (_, pose) => {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 128;
    const g = tile.getContext("2d");
    g.translate(64, 64);
    g.scale(1.5, 1.5);
    specimen(g, i % colors.length, (pose * tau) / poses, i >= colors.length);
    return tile;
  }));
}
const motes = Array.from({ length: 46 }, () => [
  rand() * 600,
  rand() * 600,
  rand() * 2 + 0.5,
]);
const rays = Array.from({ length: 14 }, (_, i) => [
  Math.cos(i * 2.4),
  Math.sin(i * 2.4),
]);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
export function paint(c, r, aim, frame) {
  c.clearRect(0, 0, 600, 600);
  // Positions fill the viewport; local shapes compensate for its aspect ratio.
  const ratio = c.canvas.width / c.canvas.height,
    scale = Math.min(1.35, Math.sqrt(Math.max(ratio, 1 / ratio)));
  const sx = scale / Math.max(1, ratio),
    sy = scale / Math.max(1, 1 / ratio);
  const viewAspect = Math.round(ratio * 100) / 100;
  if (habitat !== r.level || aspect !== viewAspect) {
    habitat = r.level;
    aspect = viewAspect;
    seabed(b, habitat, sx, sy);
  }
  if (!reduced.matches) tide(c, performance.now() / 1000);
  else frame = 0;
  if (r.level) {
    c.fillStyle = ["", "#28620e42", "#61205342", "#8c234944", "#0a004683"][
      r.level
    ];
    c.fillRect(0, 0, 600, 600);
  }
  c.fillStyle = "#84fff955";
  for (const [x, y, s] of motes)
    c.fillRect(
      x + 6 * Math.sin(frame * 0.017 + y),
      (y + 600 - ((frame * s * 0.13) % 600)) % 600,
      s,
      s,
    );
  function ringSpace(x, y) {
    c.save();
    c.translate(x, y);
    c.scale(r.ringScale, 1 / r.ringScale);
  }
  const targeting = aim && r.canDrop && !r.dolphinAt(aim.x, aim.y),
    radius = r.dropReach;
  if (targeting) {
    c.lineWidth = 1;
    c.beginPath();
    for (const a of r.animals) {
      if (a.until > r.t || !r.inRange(aim.x - a.px, aim.y - a.py, radius))
        continue;
      c.moveTo(aim.x, aim.y);
      c.lineTo(a.px, a.py);
      c.moveTo(a.px + 16 * sx, a.py);
      c.ellipse(a.px, a.py, 16 * sx, 16 * sy, 0, 0, tau);
    }
    c.strokeStyle = "#aafef459";
    c.stroke();
  }
  for (const a of r.animals) {
    const pose =
      Math.floor(
        ((a.phase +
          frame * [0.047, 0.062, 0.029, 0.036, 0.075, 0.051, 0.067][a.type]) *
          poses) /
          tau,
      ) % poses;
    const size = 74 + (17 * a.py) / 600 + 5 * Math.sin(a.phase + frame * 0.018);
    c.globalAlpha =
      a.until > r.t ? 0.13 + 0.6 * Math.max(0, 1 - (a.until - r.t) / 75) : 1;
    c.drawImage(
      sprite(a.type + (a.bright ? colors.length : 0))[pose],
      a.px - (size * sx) / 2,
      a.py - (size * sy) / 2,
      size * sx,
      size * sy,
    );
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = "lighter";
  for (const w of r.waves) {
    const u = (r.t - w.start) / 26,
      surge = w.depth > 1 && (w.depth - 1) % 4 === 0;
    const col =
      w.type === -2
        ? "#64eaff"
        : w.type === -3 || surge
          ? "#ffcf78"
          : colors[w.type] || "#ddffff";
    const reach = w.reach * Math.min(1, u * 1.3);
    ringSpace(w.x, w.y);
    c.globalAlpha = 1 - u;
    c.lineWidth = surge ? 3 : 1.7;
    circle(c, 0, 0, reach, col + "11", col);
    c.globalAlpha = (1 - u) * 0.5;
    c.lineWidth = 1;
    circle(c, 0, 0, reach * 0.78, null, col);
    if (w.type === -2) {
      c.globalAlpha = 1 - u;
      c.lineWidth = 3;
      for (const ratio of [0.27, 0.48, 0.64, 0.93])
        circle(c, 0, 0, reach * ratio, null, col);
    }
    if (surge) {
      c.beginPath();
      for (const [x, y] of rays) {
        c.moveTo(x * reach * 0.85, y * reach * 0.85);
        c.lineTo(x * reach * 1.15, y * reach * 1.15);
      }
      c.stroke();
    }
    c.restore();
  }
  c.font = "bold 14px system-ui";
  c.textAlign = "center";
  for (let i = r.hits.length - 1; i >= 0; i--) {
    const h = r.hits[i],
      u = (r.t - h.t) / 52;
    if (u > 1) break;
    const surge = h.depth % 4 === 0,
      col = surge ? "#ffd36d" : colors[h.type];
    c.globalAlpha = 1 - u;
    if (u < 0.6) {
      c.strokeStyle = col;
      c.lineWidth = 2 * (1 - u);
      c.beginPath();
      c.moveTo(h.fromX, h.fromY);
      c.quadraticCurveTo(
        (h.fromX + h.x) * 0.5,
        (h.fromY + h.y) * 0.5 - 14,
        h.x,
        h.y,
      );
      c.stroke();
    }
    c.fillStyle = surge ? "#ffdf91" : "#f1ffff";
    c.save();
    c.translate(h.x, h.y);
    c.scale(sx, sy);
    c.fillText("+" + h.points, 0, -14 - u * 28);
    c.restore();
    c.fillStyle = col;
    for (let j = 0; j < (surge ? 14 : 6); j++) {
      const [dx, dy] = rays[j],
        dist = (1 - (1 - u) ** 3) * (22 + j * 2);
      c.fillRect(
        h.x + dx * dist,
        h.y + dy * dist + u * 9,
        3 - 2 * u,
        3 - 2 * u,
      );
    }
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-over";
  if (targeting) {
    c.lineWidth = 1.5;
    ringSpace(aim.x, aim.y);
    circle(
      c,
      0,
      0,
      radius,
      r.echo ? "#ffd47b14" : "#dcfffa0a",
      r.echo ? "#ffd47b" : "#c2fff5ad",
    );
    c.restore();
    c.save();
    c.translate(aim.x, aim.y);
    c.scale(sx, sy);
    circle(c, 0, 0, 5, "white", "#0f4149");
    c.restore();
  }
  drawDolphin(c, r, reduced.matches);
}
export function card(c, r) {
  c.clearRect(0, 0, 640, 240);
  const slots = r.drops.length + r.remaining,
    spacing = 640 / slots;
  for (let i = 0; i < slots; i++) {
    const d = r.drops[i];
    const x = spacing * (i + 0.5);
    circle(
      c,
      x,
      120,
      spacing * 0.41,
      null,
      r.bonus && i === slots - 1 ? "#ffcf78" : "#ffffff20",
    );
    if (!d) continue;
    c.save();
    c.translate(x, 120);
    c.scale(spacing / 128, spacing / 128);
    c.rotate(d.t * 0.017);
    const n = 5 + Math.floor(d.x / 60),
      length = 29 + d.y / 28;
    const color = colors[(d.t + i) % 3];
    halo(c, 0, 0, 64, color);
    c.strokeStyle = color;
    c.lineWidth = 2;
    for (let j = 0; j < n; j++) {
      c.rotate(tau / n);
      c.beginPath();
      c.ellipse(0, -length / 2, 6 + (d.t % 9), length / 2, 0, 0, tau);
      c.stroke();
    }
    circle(c, 0, 0, 5, "white");
    c.restore();
  }
}
