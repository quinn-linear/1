import { random } from "./reef.mjs";
const tau = 2 * Math.PI;
const gardens = ["#64f7b7", "#72c9ff", "#ff7599", "#bb93ff"];
const tiles = new Map();
function dot(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fill();
}
// Paint high-detail fronds and polyps once, then sway whole clusters in perspective.
function plant(kind, hue) {
  const key = kind + hue;
  if (tiles.has(key)) return tiles.get(key);
  const image = document.createElement("canvas");
  image.width = 320;
  image.height = 360;
  const c = image.getContext("2d"),
    rand = random(key);
  c.translate(160, 350);
  c.lineCap = "round";
  const dye = c.createLinearGradient(0, 0, 0, -320);
  dye.addColorStop(0, "#04142c");
  dye.addColorStop(0.48, kind === 1 ? "#ac4775" : "#116678");
  dye.addColorStop(1, hue);
  if (kind === 1) {
    function branch(x, y, angle, len, depth) {
      const X = x + Math.sin(angle) * len,
        Y = y - Math.cos(angle) * len;
      c.lineWidth = depth * 2.6 + 2;
      c.strokeStyle = dye;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + (X - x) * 0.33, Y + len * 0.25, X, Y);
      c.stroke();
      if (!depth) {
        dot(c, X, Y, 5, hue);
        dot(c, X, Y - 1, 2, "#fff6c9");
        return;
      }
      for (const dir of [-1, 1])
        branch(
          X,
          Y,
          angle * 0.74 + dir * (0.19 + rand() * 0.48),
          len * (0.67 + rand() * 0.14),
          depth - 1,
        );
    }
    for (let i = -1; i <= 1; i++) branch(i * 12, 0, i * 0.46, 85, 4);
  } else {
    for (let i = 0; i < 15; i++) {
      const x = (rand() - 0.5) * 112,
        lean = (rand() - 0.5) * 165,
        top = -(120 + rand() * 210) + Math.abs(lean) * 0.5,
        swirl = (rand() - 0.5) * 108;
      c.fillStyle = dye;
      c.globalAlpha = 0.58 + rand() * 0.42;
      c.beginPath();
      c.moveTo(x, 0);
      c.bezierCurveTo(
        x + swirl,
        top * 0.44,
        x + lean - swirl - 33,
        top * 0.66,
        x + lean,
        top,
      );
      c.bezierCurveTo(
        x + lean - swirl + 18,
        top * 0.68,
        x + swirl + 16,
        top * 0.38,
        x,
        0,
      );
      c.fill();
      c.strokeStyle = hue + "77";
      c.lineWidth = 1.2;
      c.stroke();
      if (kind === 2) {
        dot(c, x + lean, top, 8, hue);
        dot(c, x + lean, top, 4, "#fff5a6");
      }
    }
  }
  tiles.set(key, image);
  return image;
}
const plants = Array.from({ length: 72 }, (_, k) => {
  const r = random("garden" + k);
  return Array.from({ length: 6 }, (_, j) => ({
    x: (j % 2 ? 1 : -1) * ([11, 19, 28][Math.floor(j / 2)] + r() * 5 - 2),
    z: r() * 9,
    scale: 4 + r() * 9,
    phase: r() * tau,
    kind: Math.floor(r() * 3),
  }));
});
export function garden(c, k, z, project, focus, w, h, t, index) {
  if (z > 96) return;
  for (const item of plants[k % plants.length]) {
    const depth = z + item.z;
    if (depth < 5 || depth > 104) continue;
    const [x, y] = project(
        item.x,
        -16 + Math.max(0, Math.abs(item.x) - 16) * 0.48,
        depth,
      ),
      height = (focus * item.scale) / depth;
    if (
      x + height * 0.64 < 0 ||
      x - height * 0.64 > w ||
      y - height > h ||
      y < 0
    )
      continue;
    const kind = (item.kind + index) % 3,
      color = kind === 1 ? "#ff978c" : kind === 2 ? "#f9bf61" : gardens[index];
    c.save();
    c.globalAlpha = Math.min(0.96, (112 - depth) / 60);
    c.translate(x, y);
    if (height > 95)
      c.transform(1, 0, 0.085 * Math.sin(t * 1.5 + item.phase), 1, 0, 0);
    c.drawImage(
      plant(kind, color),
      -height * 0.445,
      -height,
      height * 0.89,
      height,
    );
    c.restore();
  }
}
const shoals = Array.from({ length: 16 }, (_, i) => {
  const r = random("fish" + i);
  return Array.from({ length: 7 }, () => [
    r() * 6 - 3,
    r() * 4 - 2,
    r() * 5,
    r() * tau,
  ]);
});
export function wildlife(c, s, project, focus, w, h, t, tint, index) {
  // A distant pod crosses the lit surface, well above the sight.
  for (let j = 0; j < 3; j++) {
    const size = Math.min(w, h) * (j === 0 ? 0.135 : 0.065),
      x =
        w * (0.82 - ((t * 0.033 + index * 0.15) % 1.55)) +
        (j === 0 ? 0 : j * size * 2.7);
    c.save();
    c.translate(x, h * (0.16 + j * 0.046) + Math.sin(t + j) * size * 0.13);
    c.scale(size, size);
    c.rotate(-0.09);
    c.fillStyle = "#031b33";
    c.globalAlpha = 0.55;
    const bend = 0.18 * Math.sin(t * 1.6 + j);
    c.beginPath();
    c.moveTo(-1, 0);
    c.bezierCurveTo(-0.94, -0.34, -0.21, -0.32, 0.88, bend);
    c.lineTo(1.16, bend - 0.22);
    c.lineTo(1.08, bend);
    c.lineTo(1.16, bend + 0.18);
    c.lineTo(0.88, bend + 0.06);
    c.bezierCurveTo(0.18, 0.14, -0.87, 0.43, -1, 0);
    c.fill();
    c.beginPath();
    c.moveTo(-0.52, 0.12);
    c.quadraticCurveTo(-0.23, 0.5, 0.05, 0.46);
    c.lineTo(-0.27, 0.08);
    c.fill();
    c.restore();
  }
  // The same schools pass at the same course positions on each run.
  for (let i = 8; i >= 1; i--) {
    const k = Math.floor(s.z / 15) + i,
      z = i * 15 - (s.z % 15),
      dir = k % 2 ? 1 : -1;
    const jelly = (k + index) % 4 === 0,
      baseX = dir * (12 + 4 * Math.sin(k * 19 + t * 0.37)),
      baseY = Math.sin(k * 7.5) * 7 + 3;
    const school = shoals[k % shoals.length];
    for (let j = 0; j < (jelly ? 3 : school.length); j++) {
      const [a, b, d, phase] = school[j],
        depth = z + d;
      if (depth < 4) continue;
      const [x, y] = project(
          baseX + a + Math.sin(t + phase) * 0.8,
          baseY + b + Math.sin(t * 1.4 + phase) * 0.55,
          depth,
        ),
        scale = focus / depth;
      if (x < -scale * 2 || x > w + scale * 2 || y < 0 || y > h) continue;
      c.save();
      c.translate(x, y);
      c.globalAlpha = Math.min(0.93, (130 - depth) / 96);
      c.scale(scale * dir, scale);
      if (jelly) {
        const pulse = Math.sin(t * 2 + phase);
        c.scale(1 + 0.1 * pulse, 1 - 0.1 * pulse);
        c.fillStyle = "#e199ff88";
        c.strokeStyle = "#ffc5fc";
        c.lineWidth = 0.05;
        c.beginPath();
        c.arc(0, 0, 0.7, Math.PI, tau);
        c.quadraticCurveTo(0, 0.38, -0.7, 0);
        c.fill();
        c.stroke();
        for (let j = -2; j <= 2; j++) {
          c.beginPath();
          c.moveTo(j * 0.21, 0);
          c.bezierCurveTo(
            j * 0.22 + 0.25,
            0.7,
            j * 0.2 - 0.35,
            1,
            j * 0.28 + pulse * 0.3,
            1.7 - Math.abs(j) * 0.25,
          );
          c.stroke();
        }
        dot(c, 0, -0.21, 0.15, "#ffeaff");
      } else {
        c.rotate(Math.sin(phase + t * 2) * 0.15);
        c.scale(0.65 + (j % 3) * 0.13, 1);
        const tail = 1.15 + Math.sin(phase + t * 9) * 0.17;
        c.fillStyle = j % 3 === 0 ? "#ffcb78" : tint;
        c.beginPath();
        c.moveTo(-0.75, 0);
        c.quadraticCurveTo(0, -0.58, 0.7, 0);
        c.quadraticCurveTo(0, 0.49, -0.75, 0);
        c.moveTo(0.46, 0);
        c.lineTo(tail, -0.32);
        c.lineTo(tail, 0.32);
        c.fill();
        dot(c, -0.39, -0.04, 0.073, "#042037");
      }
      c.restore();
    }
  }
}
