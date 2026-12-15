import { caveAt } from "./current.mjs";
import { cetacean } from "./pod.js";
import { plant } from "./living.js";
import { garden, wildlife } from "./living.js";
import { random } from "./reef.mjs";
import { specimen } from "./art.js";
const tau = Math.PI * 2,
  rand = random("seamount"),
  palettes = ["#69fcd0", "#8bcaff", "#ffa6b4", "#c1a2ff"];
const dust = Array.from({ length: 210 }, () => [
  rand() * 64 - 32,
  rand() * 44 - 22,
  rand() * 140,
]);
const stories = [
  [
    "The last note",
    "Once, five reefs sang across the dark. Then the current fell silent.",
    "You are Luma, a young ray carrying the last note. Wake the shoal with five drops.",
  ],
  [
    "A thread of green",
    "The shoal answers. A ribbon of light unwinds from the sand.",
    "Ride its current to the kelp. Each glowing ring gives you speed.",
  ],
  [
    "Lights in the fog",
    "Beyond the kelp, tiny lanterns blink in time with your song.",
    "Follow the lanternfish. They remember a shortcut through the mist.",
  ],
  [
    "The coral choir",
    "A low harmony rises from the stone. Even the coral is listening.",
    "Carry the new chord across the rose passage before the tide turns.",
  ],
  [
    "Below the last star",
    "The song is missing one voice. It comes from beneath you.",
    "Dive into the trench. Find the comb jellies and bring the bass note home.",
  ],
  [
    "The sea remembers",
    "Five voices meet. Across the ridge, the calf hears her mother sing back.",
    "Two tails slip beneath the waves together. Luma carries their song home.",
  ],
];
export { stories };
function path(c, pts, color, stroke = false) {
  c.beginPath();
  for (const [x, y] of pts) c.lineTo(x, y);
  if (stroke) {
    c.strokeStyle = color;
    c.stroke();
  } else {
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
}
function sky(c, w, h, tint) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#134f69");
  g.addColorStop(0.46, "#062c47");
  g.addColorStop(1, "#03091e");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++)
    path(
      c,
      [
        [(w * i) / 7, 0],
        [(w * i) / 7 + w * 0.075, 0],
        [w * (i / 7 - 0.27), h * 0.75],
      ],
      tint + "08",
    );
}
function glow(c, x, y, r, color) {
  let g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color + "99");
  g.addColorStop(1, color + "00");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function wingPose(phase, bank, lift, sign) {
  return [
    sign * (1.82 - 0.12 * Math.cos(phase)),
    0.51 * Math.sin(phase - 0.65) - sign * bank * 0.45 + lift * 0.12,
    0.22 + 0.16 * Math.cos(phase),
  ];
}
function wake(c, project, s, sign, tint) {
  const boost = s.streak ? Math.max(0, s.flash / 0.65) : 0;
  const points = [];
  for (let j = 0; j < s.wake.length; j++) {
    const p = s.wake[s.wake.length - 1 - j],
      u = j / 38,
      [x, y, z] = wingPose(p.phase, p.bank, p.lift, sign);
    points.push(
      project(
        x + sign * u * 0.44 + (p.x - s.x) * 0.24,
        y + (p.y - s.y) * 0.2 - u * 0.64,
        z - u * (2.3 + s.speed * 0.027),
      ),
    );
  }
  if (points.length < 2) return;
  c.save();
  c.globalCompositeOperation = "lighter";
  c.lineCap = "round";
  c.lineJoin = "round";
  const [x, y] = points[0],
    end = points.at(-1),
    ramp = c.createLinearGradient(x, y, ...end);
  ramp.addColorStop(0, "#eaffff");
  ramp.addColorStop(0.28, boost > 0.3 ? "#ffd285" : tint);
  ramp.addColorStop(0.66, "#755fff88");
  ramp.addColorStop(1, "#429bff00");
  for (const [width, alpha] of [
    [17 + 15 * boost, 0.12],
    [7 + 6 * boost, 0.32],
    [2.2 + boost, 0.94],
  ]) {
    c.lineWidth = width;
    c.globalAlpha = alpha;
    path(c, points, ramp, true);
  }
  for (let j = 1; j < points.length; j++) {
    const u = j / 38,
      [px, py] = points[j];
    c.globalAlpha = (1 - u) * 0.8;
    c.fillStyle = j % 3 ? tint : "#ffffff";
    const spread = (6 + boost * 18) * u;
    const size = 1 + boost * 2 + Math.sin(j * 7) * 0.8;
    c.beginPath();
    c.arc(
      px + Math.cos(s.phase * 4 - j * 5) * spread,
      py + Math.sin(j * 7 + s.phase) * spread,
      size,
      0,
      tau,
    );
    c.fill();
  }
  c.globalAlpha = 1;
  glow(c, x, y, 16 + boost * 17, tint);
  c.restore();
}
function ray(c, project, t, tint, state = null) {
  const phase = state?.phase ?? t * 3.5,
    bank = state?.vx ?? 0,
    lift = state?.vy ?? 0;
  const nose = project(0, 0.12 + lift * 0.2, 1.3),
    tail = project(0, -0.02, -0.67);
  c.save();
  c.lineCap = "round";
  for (const sign of [-1, 1]) {
    const tip = project(...wingPose(phase, bank, lift, sign)),
      wave = 0.25 * Math.sin(phase + 0.27) - bank * sign * 0.22;
    if (state) wake(c, project, state, sign, tint);
    const root = project(0.57 * sign, 0.03, 0),
      edge = project(1.19 * sign, wave, 0.17);
    const skin = c.createLinearGradient(...root, ...tip);
    skin.addColorStop(0, "#123c68");
    skin.addColorStop(0.46, "#147893");
    skin.addColorStop(0.86, tint);
    skin.addColorStop(1, "#f4ffff");
    c.fillStyle = skin;
    c.beginPath();
    c.moveTo(...nose);
    c.bezierCurveTo(
      ...project(0.62 * sign, 0.16, 1.15),
      ...project(sign, wave, 0.42),
      ...tip,
    );
    c.bezierCurveTo(...edge, ...project(0.39 * sign, -0.1, -0.65), ...tail);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(...nose);
    c.bezierCurveTo(
      ...project(0.62 * sign, 0.16, 1.15),
      ...project(sign, wave, 0.42),
      ...tip,
    );
    c.strokeStyle = tint;
    c.lineWidth = 2;
    c.stroke();
    for (let j = 0; j < 3; j++) {
      c.globalAlpha = 0.4 - j * 0.1;
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(...project(0.05 * sign, 0, -0.47 + j * 0.19));
      c.quadraticCurveTo(...project(0.61 * sign, wave * 0.8, 0), ...tip);
      c.stroke();
    }
    c.globalAlpha = 1;
    for (let j = 0; j < 9; j++) {
      const u = j / 10,
        [x, y] = project(
          sign * (0.17 + 0.83 * u),
          wave * u + 0.06,
          0.77 - 0.54 * u - 0.13 * (j % 2),
        );
      c.fillStyle = j % 2 ? tint : "#eaffff";
      c.beginPath();
      c.arc(x, y, 1.35 + (j % 3) * 0.41, 0, tau);
      c.fill();
    }
  }
  c.beginPath();
  c.moveTo(...tail);
  c.bezierCurveTo(
    ...project(0.2 * Math.sin(phase), 0, -1),
    ...project(0.18 * Math.cos(phase), -0.11, -1.44),
    ...project(0.25 * Math.sin(phase - 1) - bank * 0.5, -0.1, -1.88),
  );
  c.strokeStyle = tint;
  c.lineWidth = 2;
  c.stroke();
  c.restore();
}
export const prologue = [
  [
    "The singing sea",
    "Each winter, five reefs sang a path home for the whales.",
  ],
  [
    "The night of the quake",
    "A ridge split the sea floor. One by one, the reefs fell silent.",
  ],
  [
    "A voice in the dark",
    "On the wrong side of the ridge, a calf called for her mother. No answering song came.",
  ],
  [
    "The last note",
    "Luma felt a single note humming in the sand. The little ray tucked it beneath her wings.",
  ],
  [
    "Five drops",
    "Send ripples through each reef. Ride the bright currents between them, and lead the calf home.",
  ],
];
export function opening(c, w, h, shot, p) {
  const u = Math.min(w, h),
    cx = w * 0.5,
    cy = h * 0.36,
    time = shot * 4.6 + p * 4.6;
  const colour = shot === 1 ? "#8f95ff" : "#72ffde";
  sky(c, w, h, colour);
  glow(c, cx, cy, u * 0.67, colour);
  for (const [x, y, z] of dust) {
    c.fillStyle = "#bcfffc77";
    c.fillRect(
      (x / 64 + 0.5) * w,
      ((y / 44 + 0.5 - time * 0.011 + 1) % 1) * h,
      1 + z * 0.012,
      1 + z * 0.012,
    );
  }
  if (shot === 0 || shot === 1 || shot === 4) {
    let end;
    for (let j = 0; j < 5; j++) {
      const x = w * (0.1 + j * 0.2),
        y =
          h * (0.43 + 0.073 * Math.sin(j * 3.9)) +
          (shot === 1 ? Math.max(0, p - 0.15 * j) * u * 0.16 : 0);
      const radius = u * (0.046 + 0.013 * Math.cos(j * 3.9));
      const lit =
        shot === 0 ||
        (shot === 1 && p < 0.14 + j * 0.15) ||
        (shot === 4 && j * 0.19 < p);
      if (end && lit) {
        c.lineWidth = 2;
        c.strokeStyle = "#bafff7";
        c.beginPath();
        c.moveTo(...end);
        c.quadraticCurveTo(x - w * 0.1, y - u * 0.18, x, y);
        c.stroke();
      }
      path(
        c,
        [
          [x - radius * 2, h],
          [x - radius, y + 15],
          [x, y],
          [x + radius, y + 15],
          [x + radius * 2, h],
        ],
        "#072338",
      );
      c.save();
      c.globalAlpha = lit ? 1 : 0.3;
      c.drawImage(
        plant(
          j % 3,
          ["#63ffcc", "#96ff69", "#ffce81", "#ff7ba6", "#96a1ff"][j],
        ),
        x - radius,
        y - radius * 1.4,
        radius * 2,
        radius * 2,
      );
      c.restore();
      if (lit) {
        glow(c, x, y - radius * 0.6, radius * 2, colour);
        c.beginPath();
        c.arc(
          x,
          y - radius * 0.6,
          radius * (0.6 + ((p * 2 + j * 0.2) % 1)),
          0,
          tau,
        );
        c.strokeStyle = "#ddfff59a";
        c.stroke();
      }
      end = [x, y];
    }
    if (shot === 0) {
      cetacean(c, w * (0.89 - p * 0.57), h * 0.21, u * 0.2, time, 0.27);
      cetacean(
        c,
        w * (1.16 - p * 0.61),
        h * 0.27,
        u * 0.105,
        time + 0.8,
        0.34,
        false,
      );
    }
    if (shot === 1) {
      for (let j = 0; j < 9; j++) {
        const x = w * (0.46 + j * 0.026),
          y = h * (0.9 - p * (0.35 + 0.26 * Math.sin(j * 2) ** 2));
        path(
          c,
          [
            [x - u * 0.08, h],
            [x, y],
            [x + u * 0.12, h],
          ],
          j % 2 ? "#0b3147" : "#02182a",
        );
      }
      c.fillStyle = "rgba(0,5,23," + p * 0.58 + ")";
      c.fillRect(0, 0, w, h);
    }
  } else {
    for (let i = 0; i < 11; i++) {
      const size = u * (0.22 + 0.1 * Math.sin(i * 21));
      c.drawImage(
        plant(i % 3, i % 2 ? "#73abff" : "#55e9d0"),
        (i * w) / 10 - size / 2,
        h * 0.61 - size,
        size,
        size,
      );
    }
    if (shot === 2) {
      const x = w * (0.72 - 0.33 * p),
        y = cy + Math.sin(p * 5) * u * 0.04;
      cetacean(c, x, y, u * (0.24 + 0.09 * p), time, 0.32 - 0.52 * p);
      for (let j = 0; j < 3; j++) {
        const f = (p * 2 + j / 3) % 1;
        c.globalAlpha = 1 - f;
        c.beginPath();
        c.arc(x - u * 0.22, y, u * 0.35 * f, 2.2, 4.12);
        c.strokeStyle = colour;
        c.lineWidth = 2;
        c.stroke();
      }
      c.globalAlpha = 1;
    }
  }
  if (shot >= 3) {
    const scale = u * (shot === 3 ? 0.18 - 0.05 * p : 0.062),
      x = shot === 3 ? cx : w * (0.05 + 0.9 * p),
      y = shot === 3 ? cy - u * 0.08 : cy - u * 0.12;
    const noteY = shot === 3 ? cy + u * (0.16 - 0.24 * p) : y;
    glow(c, x, noteY, u * 0.12, "#ffce73");
    ray(
      c,
      (a, b, z) => [x + a * scale, y - (z * 0.5 + b) * scale],
      time,
      colour,
    );
    glow(c, x, noteY, u * 0.045, "#fff6af");
    if (shot === 4)
      for (let j = 0; j < 5; j++) {
        const f = p - j * 0.19;
        if (f < 0 || f > 0.3) continue;
        c.beginPath();
        c.ellipse(
          w * (0.1 + j * 0.2),
          h * 0.42,
          f * u * 0.51,
          f * u * 0.21,
          0,
          0,
          tau,
        );
        c.strokeStyle = "#ffdf93";
        c.stroke();
      }
  }
  c.fillStyle = "rgba(0,8,24," + Math.max(0, 1 - Math.min(p, 1 - p) * 12) + ")";
  c.fillRect(0, 0, w, h);
}
export function film(c, w, h, index, f) {
  const t = f * 7,
    col = palettes[Math.max(0, index - 1) % 4];
  sky(c, w, h, col);
  const u = Math.min(w, h),
    cx = w * 0.5,
    cy = h * 0.38;
  for (const [x, y, z] of dust) {
    c.fillStyle = col + "88";
    c.fillRect(
      ((x / 64 + 0.5 + t * 0.02) % 1) * w,
      (y / 44 + 0.5) * h,
      1 + z / 80,
      1 + z / 80,
    );
  }
  // Each chapter brings its next species into the foreground. The last
  // encounter pairs the returning ray with a smaller answering silhouette.
  if (index > 0 && index < 5) {
    for (let j = 0; j < 12; j++) {
      const anchored = index === 1 || index === 3;
      const x = anchored
        ? (j % 2 ? w : 0) + (j % 2 ? -1 : 1) * u * (0.03 + 0.046 * (j % 6))
        : (w + u * 0.2) * ((j * 0.37 + f * 0.65) % 1) - u * 0.1;
      const y = anchored
        ? h * (0.68 - 0.28 * f) + Math.sin(j * 17 + t) * u * 0.07
        : h * (0.12 + 0.08 * (j % 3)) +
          (index === 4 ? (1 - f) * h * 0.54 : Math.sin(t + j) * u * 0.05);
      c.save();
      c.translate(x, y);
      c.globalAlpha = 0.25 + 0.55 * f;
      const scale = u * (0.001 + (j % 4) * 0.00085);
      c.scale(scale, scale);
      specimen(c, index + 2, t + j, j % 3 === 0);
      c.restore();
    }
  }
  if (index === 5) {
    cetacean(c, w * (0.95 - 0.68 * f), h * 0.19, u * 0.18, t, 0.22);
    cetacean(c, w * (1.2 - 0.67 * f), h * 0.245, u * 0.095, t + 0.7, 0.27);
    ray(
      c,
      (x, y, z) => [
        cx + u * (0.42 - f * 0.29 + x * 0.043),
        cy + u * (0.2 - (y + z * 0.5) * 0.043),
      ],
      t + 1,
      "#ffdb8e",
    );
  }
  for (let j = 0; j < 5; j++) {
    const a = (j * tau) / 5 - 0.5 + t * 0.07,
      x = cx + Math.cos(a) * u * 0.31,
      y = cy + Math.sin(a) * u * 0.19;
    c.save();
    c.translate(x, y);
    c.globalAlpha =
      index === 0
        ? Math.max(j === 0 ? 0.95 : 0.12, 1 - f * 2)
        : index === 5 || j < index
          ? 1
          : j === index
            ? 0.22 + f * 0.78
            : 0.15;
    c.scale(u / 370, u / 370);
    specimen(c, [0, 3, 4, 5, 6][j], t + j, true);
    c.restore();
  }
  for (let i = 0; i < 3; i++) {
    const k = (f * 2 + i / 3) % 1;
    c.beginPath();
    c.ellipse(cx, cy, u * 0.52 * k, u * 0.32 * k, 0, 0, tau);
    c.globalAlpha = 1 - k;
    c.strokeStyle = col;
    c.stroke();
  }
  c.globalAlpha = 1;
  const s = u * (0.058 + f * 0.047);
  glow(c, cx, cy, u * 0.22, col);
  ray(
    c,
    (x, y, z) => [cx + x * s, cy - (z * 0.5 + y) * s + Math.sin(t) * 7],
    t,
    col,
  );
}
function tunnel(c, s, cave, project, focus) {
  const near = cave.a.z - s.z,
    far = cave.b.z - s.z;
  if (near > 115 || far < -4) return;
  const segments = 24,
    colour = cave.scraped ? "#ff826e" : "#ffaf99";
  const point = (ring, i, scale = 1) => {
    const a = (tau * i) / segments;
    return [
      ring.x + Math.cos(a) * ring.r * scale,
      ring.y + Math.sin(a) * ring.r * scale,
    ];
  };
  c.save();
  c.globalAlpha = Math.min(0.93, (115 - near) / 45, Math.max(0, (far + 4) / 6));
  let prev;
  for (let n = 8; n >= 0; n--) {
    const world = cave.a.z + ((cave.b.z - cave.a.z) * n) / 8,
      z = world - s.z + 6;
    if (z <= 1) break;
    const a = caveAt(cave, world),
      [x, y] = project(a.x, a.y, z),
      ring = { x, y, r: (focus * a.radius) / z };
    if (prev) {
      for (let i = 0; i < segments; i++) {
        const p = point(ring, i),
          q = point(ring, i + 1),
          v = point(prev, i + 1),
          u = point(prev, i);
        path(c, [p, q, u], i % 3 ? "#122840" : "#352642");
        path(c, [q, v, u], (i + n) % 3 ? "#273451" : "#513752");
        if (i % 3 === 0) {
          c.lineWidth = 1.6;
          path(c, [p, u], "#f79da96b", true);
        }
      }
    }
    if (n === 0 || n === 8 || n === 4) {
      c.lineWidth = 2;
      c.strokeStyle = colour;
      c.beginPath();
      c.arc(x, y, ring.r, 0, tau);
      c.stroke();
      for (let i = 0; i < segments; i++) {
        const h = 1.21 + 0.19 * Math.sin(i * 7.4 + n),
          p = point(ring, i),
          q = point(ring, i + 1),
          tip = point(ring, i + 0.5, h);
        path(c, [p, q, tip], i % 2 ? "#d56783" : "#984769");
        c.lineWidth = Math.max(1, Math.min(5, ring.r / 40));
        path(
          c,
          [tip, point(ring, i + 0.46, 1.11), point(ring, i + 0.1, h + 0.08)],
          colour,
          true,
        );
        if (i % 2 === 0) glow(c, ...tip, Math.min(13, ring.r * 0.1), colour);
      }
    }
    prev = ring;
  }
  c.restore();
}
function tideCue(c, s, w, h, t) {
  const tide = s.tide;
  if (!tide || s.z < tide.start - 46 || s.z >= tide.end) return;
  const dir = Math.sign(tide.force);
  c.save();
  c.strokeStyle = "#afeaff99";
  c.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    const x = w * ((i * 0.618 + t * 0.41) % 1),
      y = h * (0.22 + (i % 9) * 0.079);
    c.beginPath();
    const px = dir > 0 ? x : w - x;
    c.moveTo(px - dir * 16, y);
    c.lineTo(px, y);
    c.lineTo(px - dir * 6, y - 4);
    c.moveTo(px, y);
    c.lineTo(px - dir * 6, y + 4);
    c.stroke();
  }
  c.fillStyle = "#031b33dd";
  const y = Math.max(65, h * 0.18);
  c.fillRect(w / 2 - 109, y - 17, 218, 25);
  c.fillStyle = "#bffcff";
  c.textAlign = "center";
  c.font = "bold 14px system-ui";
  c.fillText(
    (s.drift ? "Tide " : "Incoming tide ") +
      (dir > 0 ? "→  Steer left" : "←  Steer right"),
    w / 2,
    y,
  );
  c.restore();
}
export function swim(c, w, h, s, index, calm) {
  const tint = palettes[index],
    cx = w / 2,
    cy = h * 0.47,
    focus = Math.min(w, h) * 0.94,
    t = calm ? 0 : s.time;
  sky(c, w, h, tint);
  glow(c, cx, cy, focus * 0.43, tint);
  // World-space geometry, drawn from the far plane towards a chase camera.
  const project = (x, y, z) => [
    cx + ((x - s.x) * focus) / z,
    cy - ((y - s.y) * focus) / z,
  ];
  const floor = (x, z) =>
    project(
      x * 9,
      -15 +
        Math.sin(x * 14 + Math.floor((s.z + z + 0.01) / 10) * 0.9) * 2 +
        Math.max(0, Math.abs(x) - 2) * 4,
      z,
    );
  for (let i = 16; i >= 1; i--) {
    let z = i * 10 - (s.z % 10);
    if (z < 0.4) continue;
    for (let j = -6; j < 6; j++) {
      const a = floor(j, z),
        b = floor(j + 1, z),
        d = floor(j, z + 10),
        e = floor(j + 1, z + 10);
      path(c, [a, b, d], j % 2 ? "#09304a" : "#0b3954");
      path(c, [b, e, d], "#09253e");
      c.lineWidth = 0.6;
      path(c, [a, b, d], tint + "36", true);
    }
    for (const sign of [-1, 1]) {
      const k = Math.floor((s.z + z + 0.1) / 10),
        x = sign * (19 + 4 * Math.sin(k * 7)),
        top = 3 + 14 * Math.sin(k * 5 + sign);
      const v = project(x, top, z + 1);
      path(c, [project(x - 5, -18, z), v, project(x + 5, -18, z)], "#061b35");
      path(c, [project(x, -18, z), v, project(x + 4, -18, z)], "#10425b");
      if (k % 2 === 0) glow(c, ...v, (focus * 1.3) / z, tint);
    }
    garden(
      c,
      Math.floor((s.z + z + 0.1) / 10),
      z,
      project,
      focus,
      w,
      h,
      t,
      index,
    );
  }
  wildlife(c, s, project, focus, w, h, t, tint, index);
  for (const [x, y, start] of dust) {
    const z = ((start + 700 - s.z) % 140) + 1,
      p = project(x, y, z);
    c.lineWidth = 1.3;
    path(
      c,
      [p, project(x, y, z + (calm ? 0.15 : s.speed * 0.06))],
      tint + "99",
      true,
    );
  }
  for (let j = s.caves.length - 1; j >= 0; j--)
    tunnel(c, s, s.caves[j], project, focus);
  for (const a of s.hazards) {
    if (a.passed || a.z - s.z > 93) continue;
    const z = a.z - s.z + 6,
      [x, y] = project(a.x, a.y, z),
      r = (focus * a.radius) / z;
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.arc(0, 0, r, 0, tau);
    c.fillStyle = "#ff4f663d";
    c.fill();
    c.strokeStyle = "#ffafa0";
    c.lineWidth = 1.5;
    c.stroke();
    c.rotate(t * 0.34);
    c.beginPath();
    for (let j = 0; j < 36; j++) {
      const angle = (j * tau) / 36,
        reach = (j % 2 ? 0.52 : 1) * r;
      c.lineTo(Math.cos(angle) * reach, Math.sin(angle) * reach);
    }
    c.closePath();
    c.fillStyle = "#721b48";
    c.strokeStyle = "#ff8875";
    c.lineWidth = 2;
    c.fill();
    c.stroke();
    glow(c, 0, 0, r * 0.65, "#ff354f");
    c.restore();
  }
  for (let i = s.gates.length - 1; i >= s.passed; i--) {
    const g = s.gates[i],
      z = g.z - s.z + 6;
    if (z > 165) continue;
    const [x, y] = project(g.x, g.y, z),
      r = (focus * g.radius) / z;
    const color = i === s.passed ? tint : "#9cc5ee";
    c.globalAlpha = Math.min(1, 48 / z);
    c.strokeStyle = color;
    c.lineWidth = Math.max(1, r * 0.055);
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.stroke();
    c.lineWidth = 1.5;
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8 + t * 0.6;
      c.beginPath();
      c.arc(x, y, r * 1.14, a, a + 0.48);
      c.stroke();
    }
    c.fillStyle = color;
    c.fillRect(x - 3, y - 3, 6, 6);
    c.globalAlpha = 1;
  }
  const goal = s.gates[s.passed];
  if (goal) {
    const dx = goal.x - s.x,
      dy = goal.y - s.y,
      dist = Math.hypot(dx, dy);
    c.beginPath();
    c.arc(cx, cy, 7, 0, tau);
    c.strokeStyle = "white";
    c.lineWidth = 2;
    c.stroke();
    if (dist > goal.radius) {
      c.save();
      c.translate(cx, cy);
      c.rotate(Math.atan2(-dy, dx));
      const n = Math.min(62, focus * 0.16);
      path(
        c,
        [
          [n, 0],
          [n - 14, -8],
          [n - 10, 0],
          [n - 14, 8],
        ],
        "#ffe794",
      );
      c.restore();
    } else {
      c.lineWidth = 1.6;
      c.strokeStyle = "#eafffb";
      c.beginPath();
      c.arc(cx, cy, 10, 0, tau);
      c.stroke();
    }
  }
  ray(
    c,
    (x, y, z) => project(s.x + x, s.y + y - 1.6, 6 + z),
    t,
    tint,
    calm ? null : s,
  );
  const danger = s.hazards.find((a) => !a.passed && a.z - s.z < 74);
  if (danger) {
    c.save();
    const y = Math.max(68, h * 0.19);
    c.fillStyle = "#2d1025dd";
    c.fillRect(cx - 88, y - 17, 176, 25);
    c.fillStyle = "#ffdebe";
    c.font = "bold 14px system-ui";
    c.textAlign = "center";
    c.fillText("Dodge the red urchin", cx, y);
    if (Math.hypot(danger.x - s.x, danger.y - s.y) <= danger.radius) {
      c.strokeStyle = "#ff6a64";
      c.lineWidth = 4;
      c.beginPath();
      c.arc(cx, cy, 18, 0, tau);
      c.stroke();
    }
    c.restore();
  }
  if (!danger) tideCue(c, s, w, h, t);
  if (s.slow > 0) {
    c.fillStyle = "#ffb097";
    c.font = "bold 19px system-ui";
    c.textAlign = "center";
    c.fillText(s.slowReason + " · slowed", cx, h * 0.28);
  } else if (s.flash > 0) {
    c.globalAlpha = Math.min(1, s.flash * 4);
    c.font = "bold 19px system-ui";
    c.textAlign = "center";
    c.fillStyle = s.streak ? tint : "#ffba9a";
    c.fillText(
      s.streak ? "BOOST ×" + s.streak : "Miss · follow the arrow",
      cx,
      h * 0.28,
    );
    c.globalAlpha = 1;
  }
}
