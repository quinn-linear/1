import { random, radius } from "./reef.mjs";
export const colors = ["#58fce1", "#bd9aff", "#ffbc69"];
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
  c.rotate(0.35 * Math.sin(phase));
  halo(c, 0, 0, bright ? 40 : 26, color);
  c.lineWidth = 1.25;
  c.strokeStyle = color;
  c.fillStyle = color + "66";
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
const ocean = b.createLinearGradient(0, 0, 320, 600);
ocean.addColorStop(0, "#105160");
ocean.addColorStop(0.48, "#082c42");
ocean.addColorStop(1, "#08162f");
b.fillStyle = ocean;
b.fillRect(0, 0, 600, 600);
for (let i = 0; i < 22; i++) {
  const x = rand() * 850;
  b.fillStyle = "#6efbeb06";
  b.beginPath();
  b.moveTo(x, 0);
  b.lineTo(x + rand() * 90, 0);
  b.lineTo(x - 260, rand() * 450 + 120);
  b.fill();
}
for (let i = 0; i < 48; i++) {
  b.beginPath();
  for (let x = -10; x < 620; x += 6)
    b.lineTo(
      x,
      510 +
        i * 4 +
        35 * Math.sin(x / 87 + i * 0.09) +
        16 * Math.cos(x / 34 + i * 0.05) -
        0.001 * (x - 300) ** 2,
    );
  b.strokeStyle = "#91e1ee13";
  b.stroke();
}
for (let i = 0; i < 720; i++)
  circle(b, rand() * 600, rand() * 600, rand() * 1.2, "#affeef40");
export function paint(c, r, aim, frame) {
  c.drawImage(base, 0, 0, 600, 600);
  c.globalCompositeOperation = "lighter";
  for (const a of r.animals) {
    c.save();
    c.translate(a.px, a.py);
    if (a.until > r.t)
      c.globalAlpha = 0.08 + 0.35 * Math.max(0, 1 - (a.until - r.t) / 60);
    specimen(c, a.type, a.phase + frame * 0.04, a.bright);
    c.restore();
  }
  for (const w of r.waves) {
    const u = (r.t - w.start) / 26,
      col = w.depth === 1 ? "#ffffff" : "#68ffdb";
    c.globalAlpha = 1 - u;
    c.lineWidth = 2;
    circle(c, w.x, w.y, w.reach * Math.min(1, u * 1.3), col + "18", col);
    halo(c, w.x, w.y, 36, col);
  }
  c.globalAlpha = 1;
  c.font = "bold 14px system-ui";
  c.textAlign = "center";
  for (let i = r.hits.length - 1; i >= 0; i--) {
    const h = r.hits[i],
      u = (r.t - h.t) / 52;
    if (u > 1) break;
    c.globalAlpha = 1 - u;
    c.fillStyle = "white";
    c.fillText("+" + h.points, h.x, h.y - 14 - u * 28);
    for (let j = 0; j < 7; j++)
      circle(
        c,
        h.x + u * 45 * Math.sin(j * 7),
        h.y + u * 45 * Math.cos(j * 7),
        2 - u,
        colors[h.type],
      );
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-over";
  if (aim && r.drops.length < 5) {
    c.lineWidth = 1.5;
    circle(c, aim.x, aim.y, radius, "#dcfffa0a", "#c2fff5ad");
    circle(c, aim.x, aim.y, 5, "white", "#0f4149");
  }
}
export function card(c, r) {
  c.clearRect(0, 0, 640, 240);
  for (let i = 0; i < 5; i++) {
    const d = r.drops[i];
    const x = 64 + 128 * i;
    circle(c, x, 120, 53, null, "#ffffff20");
    if (!d) continue;
    c.save();
    c.translate(x, 120);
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
