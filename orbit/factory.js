import * as T from "three";
const steel = "#77849d",
  dark = "#232c3b",
  white = "#d9e0ea",
  cyan = "#73e4e2",
  orange = "#fdad60",
  tau = Math.PI * 2;
const ease = (x) => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};
export function factory(base, i, assembly, motion) {
  if (i === 0) for (let side of [-1, 1]) robot(base, side, assembly, motion);
  if (i === 2) sorter(base, assembly, motion);
  if (i === 6) views(base, assembly, motion);
}
function robot(base, side, make, motion) {
  let bay = new T.Group();
  base.add(bay);
  bay.position.set(side * 2.95, 1.12, -1.8);
  bay.rotation.y = -side * 0.27;
  const bench = make(bay, 0, 0, 0);
  bench.bar(0, -0.12, 0, 3.76, 0.22, 2.24, steel);
  bench.bar(0, 0.004, 0, 3.66, 0.045, 2.18, dark);
  for (let sign of [-1, 1]) {
    bench.bar(sign * 1.35, -0.68, 0, 0.34, 1.11, 1.83, dark);
    bench.bar(sign * 1.35, -1.04, 0, 0.68, 0.12, 2, steel);
    bench.bar(sign * 1.35, -0.57, 0.93, 0.09, 0.6, 0.04, cyan);
    for (let j = 0; j < 12; j++)
      bench.bar(sign * 1.35, -0.33 - j * 0.04, 0.95, 0.24, 0.012, 0.018, steel);
    bench.bar(0, -0.11, sign * 1.13, 3.5, 0.037, 0.04, cyan);
  }
  for (let k = 0; k < 22; k++)
    bench.bar(-1.61 + k * 0.15, 0.045, 0.47, 0.085, 0.045, 0.92, steel);
  for (let x of [-0.91, 0.91]) {
    bench.bar(x, 0.12, 0.47, 0.95, 0.1, 0.94, dark);
    for (let s of [-1, 1])
      bench.bar(x + s * 0.45, 0.175, 0.47, 0.04, 0.04, 0.85, orange);
  }
  bench.add(
    new T.CylinderGeometry(0.32, 0.47, 0.38, 24),
    steel,
    0,
    0.22,
    -0.45,
  );
  bench.add(
    new T.CylinderGeometry(0.36, 0.36, 0.08, 24),
    orange,
    0,
    0.42,
    -0.45,
  );
  bench.bar(0, 0.72, -0.45, 0.43, 0.61, 0.53, dark);
  bench.tube(
    [
      [0, 0.33, -0.8],
      [0.6, 0.43, -0.79],
      [1.12, 0.16, -0.8],
      [1.72, 0.06, -0.84],
    ],
    0.06,
    orange,
  );
  bench.finish();
  // Solve a planar two-link arm for the actual jaw position; maintain a vertical wrist.
  const L = 1.12;
  function link(length, width) {
    let a = make(bay, 0, 0, 0);
    a.bar(length * 0.5, 0, 0, length, width, width, white);
    a.bar(
      length * 0.5,
      0,
      width * 0.52,
      length * 0.64,
      width * 0.51,
      0.036,
      dark,
    );
    a.bar(length * 0.5, 0, width * 0.63, length * 0.41, 0.03, 0.016, cyan);
    a.tube(
      [
        [0, 0, -0.13],
        [0.18, 0.24, -0.13],
        [length * 0.75, 0.2, -0.12],
        [length, 0, -0.1],
      ],
      0.032,
      orange,
    );
    for (let x of [0, length]) {
      a.add(
        new T.CylinderGeometry(width * 0.81, width * 0.81, width * 1.41, 20),
        dark,
        x,
        0,
        0,
        Math.PI / 2,
      );
      a.add(
        new T.CylinderGeometry(width * 0.59, width * 0.59, 0.06, 20),
        steel,
        x,
        0,
        width * 0.77,
        Math.PI / 2,
      );
      a.ball(x, 0, width * 0.9, width * 0.24, orange);
    }
    return a.finish();
  }
  let upper = link(L, 0.32),
    lower = link(L, 0.24);
  let wrist = make(bay, 0, 0, 0);
  wrist.bar(0, 0, 0.92, 0.33, 0.22, 0.37, steel);
  wrist.bar(0, -0.095, 0.92, 0.68, 0.2, 0.35, white);
  wrist.bar(0, -0.085, 1.108, 0.35, 0.04, 0.015, cyan);
  let hand = wrist.finish();
  let jaws = [-1, 1].map((s) => {
    let g = make(hand, 0, 0, 0);
    g.bar(0, -0.25, 0.92, 0.059, 0.29, 0.21, dark);
    g.bar(-s * 0.025, -0.373, 0.92, 0.089, 0.055, 0.22, orange);
    return g.finish();
  });
  const parts = [0, 1, 2].map((j) => {
    let g = make(bay, 0, 0, 0.47);
    g.bar(0, 0, 0, 0.6, 0.135, 0.57, [steel, cyan, white][j]);
    g.bar(0, 0.074, 0, 0.43, 0.029, 0.41, dark);
    for (let n = 0; n < 4; n++)
      g.bar(
        -0.15 + n * 0.1,
        0.096,
        0,
        0.046,
        0.025,
        0.32,
        [cyan, orange, steel][j],
      );
    return g.finish();
  });
  motion.push((t) => {
    let cycle = (t * 0.285 + (side > 0 ? 1.5 : 0)) % 3.45,
      j = Math.min(2, Math.floor(cycle)),
      f = Math.min(1, cycle - j),
      pick = 0.244,
      place = pick + 0.166 * j,
      lift = ease((f - 0.17) / 0.18),
      traverse = ease((f - 0.32) / 0.27),
      drop = ease((f - 0.57) / 0.16),
      back = ease((f - 0.79) / 0.21),
      px = -0.91 + 1.82 * (traverse - back),
      py =
        pick +
        (0.94 - pick) * lift -
        (0.94 - place) * drop +
        (0.94 - place) * ease((f - 0.77) / 0.09) -
        (0.94 - pick) * ease((f - 0.91) / 0.09);
    let wx = px,
      wy = py + 0.39,
      dy = wy - 1.04;
    const reach = Math.hypot(wx, 0.92),
      swivel = -Math.atan2(0.92, wx);
    const elbow = Math.acos(
        THREEClamp((reach * reach + dy * dy - 2 * L * L) / (2 * L * L)),
      ),
      theta = Math.atan2(dy, reach) + elbow * 0.5;
    upper.position.set(0, 1.04, -0.45);
    upper.rotation.set(0, swivel, theta, "YXZ");
    lower.position.set(
      (L * Math.cos(theta) * wx) / reach,
      1.04 + L * Math.sin(theta),
      -0.45 + (L * Math.cos(theta) * 0.92) / reach,
    );
    lower.rotation.set(0, swivel, theta - elbow, "YXZ");
    hand.position.set(wx, wy, -0.45);
    jaws.forEach(
      (g, n) =>
        (g.position.x =
          (n ? 1 : -1) *
          (0.42 - 0.073 * (ease((f - 0.07) / 0.1) - ease((f - 0.73) / 0.05)))),
    );
    parts.forEach((piece, k) => {
      let carried = k === j && f > 0.17 && f < 0.73;
      piece.visible = k <= j;
      piece.position.x = carried
        ? px
        : k < j || f >= 0.73
          ? 0.91 + ease((cycle - 3) / 0.45) * 0.64
          : -0.91;
      piece.position.y = carried
        ? py
        : k < j || f >= 0.73
          ? pick + 0.166 * k
          : pick;
      piece.scale.setScalar(1 - ease((cycle - 3.26) / 0.18));
    });
  });
}
function THREEClamp(n) {
  return Math.min(1, Math.max(-1, n));
}

function sorter(base, make, motion) {
  let stand = make(base, 0, 0, 0);
  const colors = ["#65dabe", "#ffb861", "#9f9aff"];
  let paths = [];
  function conveyor(ax, az, bx, bz) {
    let length = Math.hypot(bx - ax, bz - az),
      angle = -Math.atan2(bz - az, bx - ax);
    const section = make(base, (ax + bx) / 2, 0, (az + bz) / 2);
    section.group.rotation.y = angle;
    section.bar(0, 0.86, 0, length, 0.26, 0.89, dark);
    for (let s of [-1, 1]) {
      section.bar(0, 0.96, s * 0.446, length, 0.13, 0.067, steel);
      section.bar(0, 1.028, s * 0.446, length, 0.023, 0.041, cyan);
      for (let j = 0; j < length; j += 1.45) {
        section.bar(
          j - length / 2 + 0.24,
          0.42,
          s * 0.34,
          0.126,
          0.84,
          0.14,
          steel,
        );
        section.bar(
          j - length / 2 + 0.24,
          0.06,
          s * 0.34,
          0.36,
          0.11,
          0.28,
          dark,
        );
      }
    }
    section.finish();
    let n = Math.ceil(length / 0.18),
      rollers = new T.InstancedMesh(
        new T.BoxGeometry((length / n) * 0.79, 0.055, 0.8),
        new T.MeshLambertMaterial({ color: 0x536378 }),
        n,
      ),
      dummy = new T.Object3D();
    section.group.add(rollers);
    rollers.frustumCulled = false;
    motion.push((t) => {
      for (let j = 0; j < n; j++) {
        dummy.position.set((((j + t * 8) % n) / n - 0.5) * length, 1, 0);
        dummy.updateMatrix();
        rollers.setMatrixAt(j, dummy.matrix);
      }
      rollers.instanceMatrix.needsUpdate = true;
    });
  }
  conveyor(-5.25, -2, -1.55, -2);
  for (let s of [-1, 1]) {
    stand.bar(-2.6, 1.52, -2 + s * 0.55, 0.26, 1.36, 0.19, steel);
    stand.bar(-2.45, 1.61, -2 + s * 0.55, 0.035, 0.76, 0.12, orange);
  }
  stand.bar(-2.6, 2.14, -2, 0.42, 0.28, 1.34, dark);
  stand.bar(-2.6, 1.993, -2, 0.12, 0.033, 0.95, cyan);
  for (let j = 0; j < 3; j++) {
    let s = j - 1,
      z = -2 + s * 1.65,
      x = 3.37 + 0.62 * j,
      color = colors[j];
    conveyor(-1.55, -2, 0.45, z);
    conveyor(0.45, z, x, z);
    let points = [
      [x, 1.28, z],
      [x, 2.65, z],
      [x - 0.26, 3.58, z],
      [x - 1.02, 4.53, z + s * 0.34],
      [x - 1.06, 6.02, z + s * 0.36],
      [x - 1.06, 7.52, z + s * 0.36],
    ];
    let pipe = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    let tube = new T.Mesh(
      new T.TubeGeometry(pipe, 38, 0.399, 16, false),
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    base.add(tube);
    for (let k = 0; k < 9; k++) {
      let q = k / 8,
        p = pipe.getPointAt(q),
        v = pipe.getTangentAt(q),
        band = new T.TorusGeometry(0.417, k % 4 === 0 ? 0.078 : 0.031, 6, 24);
      band.applyQuaternion(
        new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), v),
      );
      stand.add(band, k % 2 === 0 ? steel : color, p.x, p.y, p.z);
    }
    for (let offset of [-0.35, 0.35])
      stand.tube(
        points.map(([u, y, v]) => [u + offset, y, v + 0.19]),
        0.018,
        color,
      );
    stand.add(new T.CylinderGeometry(0.51, 0.66, 0.25, 20), steel, x, 1.73, z);
    stand.add(new T.CylinderGeometry(0.64, 0.64, 0.15, 20), color, x, 1.6, z);
    stand.add(
      new T.CylinderGeometry(0.77, 0.61, 0.52, 24),
      dark,
      x - 1.06,
      7.18,
      z + s * 0.36,
    );
    paths.push({ pipe, x, z });
  }
  stand.finish();
  let paddle = make(base, -1.55, 1.11, -2);
  paddle.bar(0.53, 0, 0, 1.06, 0.066, 0.102, orange);
  paddle.ball(0, 0, 0, 0.105, white);
  let diverter = paddle.finish();
  for (let j = 0; j < 9; j++) {
    let lane = j % 3,
      { pipe, x, z } = paths[lane],
      parcel = make(base, 0, 0, 0);
    let col = colors[lane];
    if (lane === 0) {
      parcel.bar(0, 0, 0, 0.47, 0.37, 0.42, col);
      parcel.bar(0, 0, 0, 0.09, 0.39, 0.43, white);
    } else if (lane === 1) {
      parcel.add(new T.CylinderGeometry(0.23, 0.23, 0.39, 14), col);
      parcel.add(new T.CylinderGeometry(0.24, 0.24, 0.064, 14), dark);
    } else {
      parcel.add(new T.OctahedronGeometry(0.3), col);
      parcel.ring(0.236, 0.022, white, 0, Math.PI / 2);
    }
    let item = parcel.finish();
    motion.push((t) => {
      let u = (t * 0.117 + j / 9) % 1;
      if (u < 0.3) item.position.set(-5.25 + (3.7 * u) / 0.3, 1.26, -2);
      else if (u < 0.48) {
        let q = (u - 0.3) / 0.18;
        item.position.set(-1.55 + q * 2, 1.26, -2 + (z + 2) * q);
        if (q < 0.6) diverter.rotation.y = -Math.atan2(z + 2, 2);
      } else if (u < 0.76)
        item.position.set(0.45 + ((x - 0.45) * (u - 0.48)) / 0.28, 1.26, z);
      else {
        let q = (u - 0.76) / 0.24;
        pipe.getPointAt(q * q, item.position);
        item.rotation.y = q * tau;
      }
      item.scale.setScalar(Math.min(1, u * 55, (1 - u) * 55));
    });
  }
}
function views(base, make, motion) {
  const tones = [cyan, orange, "#b09fff"];
  for (let j = 0; j < 3; j++) {
    let pod = make(base, (j - 1) * 3.04, 0, -2.55);
    pod.group.rotation.y = (1 - j) * 0.26;
    pod.bar(0, 0.11, 0, 2.78, 0.23, 1.72, dark);
    pod.bar(0, 0.26, 0, 2.56, 0.068, 1.45, tones[j]);
    pod.bar(0, 1.47, -0.38, 2.65, 2.43, 0.16, steel);
    pod.bar(0, 1.47, -0.28, 2.54, 2.31, 0.08, dark);
    for (let k = 0; k < 3; k++)
      pod.ball(-1.01 + k * 0.154, 2.43, -0.21, 0.041, tones[k]);
    pod.bar(0.45, 2.43, -0.21, 1.26, 0.04, 0.044, tones[j]);
    pod.finish();
    for (let n = 0; n < 5; n++) {
      let card = make(pod.group, 0, 0, 0);
      card.bar(0, 0, 0, 2.21, 0.303, 0.092, "#394358");
      card.bar(-0.99, 0, 0.059, 0.043, 0.218, 0.023, tones[n % 3]);
      card.ball(-0.79, 0, 0.074, 0.068, tones[n % 3]);
      card.bar(-0.12, 0.04, 0.056, 0.97, 0.038, 0.025, white);
      card.bar(-0.29, -0.053, 0.056, 0.63, 0.022, 0.025, steel);
      card.bar(0.79, 0, 0.067, 0.27, 0.095, 0.03, tones[n % 3]);
      let row = card.finish();
      motion.push((t) => {
        let f = ease((Math.sin(t * 0.79 - j * 0.38) + 0.15) * 1.55),
          match = j === 0 || n % 3 === j - 1;
        row.position.set(
          0,
          2.11 - 0.374 * (match ? n * (1 - f) + Math.floor(n / 3) * f : n),
          -0.109 + (match ? 0.38 : -0.16) * f,
        );
        row.scale.setScalar(match ? 1 : 1 - f * 0.999);
      });
    }
  }
}
