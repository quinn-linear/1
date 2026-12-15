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
    "Five voices meet. The whole ocean hums beneath your wings.",
    "A small ray answers from the shallows. This time, you sing back.",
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
function ray(c, project, t, tint) {
  const flap = Math.sin(t * 4) * 0.52;
  const nose = project(0, 0.1, 1.3),
    tail = project(0, 0, -0.65);
  for (const sign of [-1, 1]) {
    const tip = project(sign * 1.65, flap, 0.22),
      shoulder = project(sign * 0.55, 0.04, 0.38),
      back = project(sign * 0.52, 0.08, -0.4);
    path(c, [nose, tip, shoulder], tint);
    path(c, [tip, shoulder, back], "#19708a");
    path(c, [shoulder, tail, back], "#0b314c");
    path(c, [nose, shoulder, tail], sign === 1 ? "#548da9" : "#285b82");
    c.lineWidth = 1.7;
    path(c, [tip, back, tail], tint, true);
    for (let j = 1; j <= 3; j++) {
      const [x, y] = project(sign * (0.15 + j * 0.12), 0.07, 0.3 - j * 0.14);
      c.fillStyle = "#f4ffff";
      c.fillRect(x, y, 2.8, 2.8);
    }
  }
  c.lineWidth = 2;
  path(
    c,
    [
      tail,
      project(0.1 * Math.sin(t * 3), 0, -1.1),
      project(0.23 * Math.sin(t * 3), -0.13, -1.6),
    ],
    tint,
    true,
  );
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
  }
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
  ray(c, (x, y, z) => project(s.x + x, s.y + y - 1.6, 6 + z), t, tint);
  if (s.flash > 0) {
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
