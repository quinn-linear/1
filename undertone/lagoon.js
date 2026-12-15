import { plant } from "./living.js";
import { random } from "./reef.mjs";
import { cetacean } from "./pod.js";
const accents = ["#60ffc9", "#b7fa6b", "#ffc47b", "#ff91ac", "#88afff"];
// Perspective heightfield with a dark channel down the center. Cache each camera view once.
export function seabed(c, level, sx = 1, sy = 1) {
  const rand = random("lagoon" + level),
    tint = accents[level];
  const g = c.createLinearGradient(0, 0, 0, 600);
  g.addColorStop(0, "#23798a");
  g.addColorStop(0.21, "#084462");
  g.addColorStop(0.68, "#041934");
  g.addColorStop(1, "#062337");
  c.fillStyle = g;
  c.fillRect(0, 0, 600, 600);
  function vertex(i, k) {
    const z = 8 + k * 2,
      x = i * 2,
      edge = Math.max(0, Math.abs(x) - z * 0.25),
      elev =
        Math.min(7, edge * 0.79) +
        Math.sin(i * 0.89 + k) * 0.65 +
        Math.cos(i + k * 0.35) * 0.51;
    return [300 + (420 * x) / z, 69 + (420 * (13 - elev)) / z, elev];
  }
  for (let k = 30; k >= 0; k--) {
    const z = 8 + k * 2;
    for (let i = -26; i < 26; i++) {
      const a = vertex(i, k),
        b = vertex(i + 1, k),
        d = vertex(i, k + 1),
        e = vertex(i + 1, k + 1);
      if (a[0] > 680 || b[0] < -80) continue;
      for (const tri of [
        [a, b, d],
        [b, e, d],
      ]) {
        const light = tri[1][2] - tri[0][2] + tri[0][2] * 0.3;
        c.fillStyle = c.strokeStyle =
          "hsl(" +
          (204 - light * 4 + level * 2) +
          " 74% " +
          Math.max(6, 11 + light * 2 + k * 0.29) +
          "%)";
        c.beginPath();
        for (const p of tri) c.lineTo(p[0], p[1]);
        c.closePath();
        c.fill();
        c.stroke();
      }
      if (rand() < 0.52) {
        const size =
          ((Math.abs(a[0] - 300) > 185 ? 46 : 16) * (1 + rand() * 2.3) * 12) /
          z;
        const kind = Math.floor(rand() * 3);
        c.globalAlpha = 0.32 + rand() * 0.46;
        c.drawImage(
          plant(kind, kind === 0 ? tint : kind === 1 ? "#fc8da1" : "#ffa659"),
          a[0] - size * 0.45 * sx,
          a[1] - size * sy,
          size * 0.9 * sx,
          size * sy,
        );
        c.globalAlpha = 1;
      }
    }
  }
  for (let j = 0; j < 26; j++) {
    let x = rand() * 880;
    c.fillStyle = "#8ffff70a";
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + rand() * 63, 0);
    c.lineTo(x - 170, 340 + rand() * 260);
    c.fill();
  }
  const shade = c.createRadialGradient(300, 310, 25, 300, 310, 348);
  shade.addColorStop(0, "#00102e88");
  shade.addColorStop(1, "#021c3616");
  c.fillStyle = shade;
  c.fillRect(0, 0, 600, 600);
  for (let i = 0; i < 640; i++) {
    c.fillStyle = "#c3ffff44";
    c.fillRect(rand() * 600, rand() * 600, 1, 1);
  }
}
export function tide(c, r, t, sx = 1, sy = 1) {
  c.save();
  c.lineWidth = 1.5;
  c.strokeStyle = "#81ffff17";
  for (let j = 0; j < 15; j++) {
    const y = 15 + j * 5,
      x = ((j * 67 + t * 8) % 740) - 100;
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(
      x + 45,
      y + 12 * Math.sin(t + j),
      x + 75,
      y - 7,
      x + 122,
      y,
    );
    c.stroke();
  }
  // Decorative wildlife is isolated from the daily simulation and hit testing.
  const start = 2 + r.animals[0].phase * 0.61,
    period = 12 + r.animals[1].phase * 0.75;
  for (let j = 0; j < 2; j++) {
    const p = ((t + period - start - j * 0.8) % period) / 6.4;
    if (p < 0 || p > 1) continue;
    const heading = Math.PI + 0.38 * Math.cos(p * 6.28),
      x = -125 + 850 * p,
      y = 135 + 110 * Math.sin(p * 4.4 + r.animals[2].phase) + j * 57;
    if (x < -110 || x > 710) continue;
    c.save();
    c.translate(x, y);
    c.scale(sx, sy);
    cetacean(
      c,
      0,
      0,
      (j ? 47 : 79) * (1 + 0.22 * Math.sin(p * 6)),
      t + j,
      heading,
      true,
    );
    c.restore();
  }
  c.restore();
}
