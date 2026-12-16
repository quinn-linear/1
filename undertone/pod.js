// Longitudinal cross sections, in body lengths. X runs from snout to tail.
const whale = [
  [-1, 0.025],
  [-0.96, 0.146],
  [-0.78, 0.214],
  [-0.5, 0.237],
  [-0.18, 0.223],
  [0.14, 0.175],
  [0.4, 0.119],
  [0.63, 0.076],
  [0.84, 0.042],
  [0.98, 0.035],
];
const dolphin = [
  [-1, 0.018],
  [-0.94, 0.036],
  [-0.79, 0.048],
  [-0.72, 0.122],
  [-0.57, 0.165],
  [-0.31, 0.174],
  [0.02, 0.145],
  [0.32, 0.109],
  [0.72, 0.038],
  [0.96, 0.028],
];
const tau = 2 * Math.PI;
// Pose and light the mesh in camera space. The projected size controls tessellation.
export function cetacean(c, cx, cy, size, t, heading, dolphinMode = false) {
  const sections = dolphinMode ? dolphin : whale,
    N = size > 80 ? 12 : 8;
  const faces = [],
    bank = 0.32 * Math.sin(t * 0.63) + 0.15,
    tilt = 0.11 * Math.sin(t * 0.84),
    stroke = t * (dolphinMode ? 3 : 1.47);
  const C = Math.cos(heading),
    S = Math.sin(heading),
    B = Math.cos(bank),
    D = Math.sin(bank);
  function vertex(x, y, z) {
    const bend = Math.max(0, x + 0.1);
    y += 0.22 * bend * bend * Math.sin(stroke - 1.6 * x) + tilt * x;
    const up = y * B - z * D,
      side = y * D + z * B,
      depth = 4 + S * x + C * side;
    return [
      cx + ((C * x - S * side) * size * 4) / depth,
      cy - (up * size * 4) / depth,
      depth,
    ];
  }
  function face(points, color) {
    faces.push({
      points,
      color,
      z: points.reduce((a, p) => a + p[2], 0) / points.length,
    });
  }
  let prev;
  for (const [x, r] of sections) {
    const row = [];
    for (let j = 0; j < N; j++) {
      const a = (tau * j) / N;
      row.push(vertex(x, r * Math.cos(a), r * 0.94 * Math.sin(a)));
    }
    if (prev)
      for (let j = 0; j < N; j++) {
        const a = (tau * (j + 0.5)) / N,
          n = (j + 1) % N;
        const light = Math.cos(a + bank) * 0.76 - Math.sin(a + bank) * 0.32;
        const value = Math.round(
          29 + light * 18 + (dolphinMode ? 9 : 0) - Math.max(0, x) * 6,
        );
        const color =
          Math.cos(a) < -0.42
            ? "hsl(184 35% " + Math.round(64 + light * 16) + "%)"
            : "hsl(" + (dolphinMode ? 199 : 205) + " 45% " + value + "%)";
        face([prev[j], prev[n], row[n], row[j]], color);
      }
    prev = row;
  }
  const v = vertex;
  for (const sign of [-1, 1]) {
    const end = v(1.17, 0.02, sign * 0.38),
      root = v(0.82, 0, 0),
      mid = v(1.09, 0, 0);
    face([root, v(0.98, 0.02, sign * 0.27), end, mid], "#387e99");
    face([root, end, v(1.02, -0.025, 0)], "#215575");
    const fin = v(
      dolphinMode ? 0.06 : 0.23,
      -0.36 + 0.1 * Math.sin(stroke),
      sign * (dolphinMode ? 0.32 : 0.56),
    );
    face(
      [
        v(-0.52, -0.015, sign * 0.15),
        v(-0.23, -0.06, sign * 0.16),
        fin,
        v(-0.24, -0.24, sign * 0.37),
      ],
      "#27526d",
    );
    face(
      [v(-0.52, -0.015, sign * 0.15), fin, v(-0.24, -0.24, sign * 0.37)],
      "#5997a9",
    );
  }
  face(
    [
      v(-0.14, 0.13, 0),
      v(0.17, dolphinMode ? 0.39 : 0.275, 0),
      v(0.13, 0.15, 0),
      v(0.27, 0.09, 0),
    ],
    "#366d87",
  );
  faces.sort((a, b) => b.z - a.z);
  c.save();
  c.globalAlpha = 1;
  c.lineJoin = "round";
  c.lineWidth = 0.6;
  for (const { points, color } of faces) {
    c.fillStyle = c.strokeStyle = color;
    c.beginPath();
    for (const p of points) c.lineTo(p[0], p[1]);
    c.closePath();
    c.fill();
    c.stroke();
  }
  const eye = v(
    dolphinMode ? -0.65 : -0.71,
    0.016,
    C > 0 ? (dolphinMode ? -0.145 : -0.21) : dolphinMode ? 0.145 : 0.21,
  );
  c.beginPath();
  c.arc(eye[0], eye[1], Math.max(0.9, size * 0.016), 0, tau);
  c.fillStyle = "#01192c";
  c.fill();
  c.fillStyle = "#c6ffff";
  c.fillRect(eye[0], eye[1] - size * 0.008, size * 0.009, size * 0.009);
  c.restore();
}
