import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const tau = Math.PI * 2,
  ink = "#222637",
  alloy = "#8793b4",
  porcelain = "#d7dfef",
  brass = "#bc8e53";
// Merge fixed pieces per assembly, leaving only moving joints as separate draws.
function assembly(parent, x, y, z) {
  const group = new T.Group();
  group.position.set(x, y, z);
  parent.add(group);
  const parts = [];
  function add(geo, color, X = 0, Y = 0, Z = 0, rx = 0, ry = 0, rz = 0) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    g.rotateX(rx);
    g.rotateY(ry);
    g.rotateZ(rz);
    g.translate(X, Y, Z);
    const c = new T.Color(color),
      data = new Float32Array(g.attributes.position.count * 3);
    for (let j = 0; j < data.length; j += 3) c.toArray(data, j);
    g.setAttribute("color", new T.BufferAttribute(data, 3));
    parts.push(g);
  }
  const bar = (x, y, z, w, h, d, c, rz = 0) =>
    add(
      new RoundedBoxGeometry(w, h, d, 1, Math.min(w, h, d) * 0.21),
      c,
      x,
      y,
      z,
      0,
      0,
      rz,
    );
  const ball = (x, y, z, r, c) =>
    add(new T.SphereGeometry(r, 14, 10), c, x, y, z);
  const ring = (r, t, c, z = 0, rx = 0, ry = 0) =>
    add(new T.TorusGeometry(r, t, 7, 48), c, 0, 0, z, rx, ry);
  function tube(points, r, c) {
    let path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    add(
      new T.TubeGeometry(path, Math.max(8, points.length * 4), r, 6, false),
      c,
    );
  }
  function finish() {
    const shape = mergeGeometries(parts);
    group.add(
      new T.Mesh(shape, new T.MeshLambertMaterial({ vertexColors: true })),
    );
    parts.forEach((g) => g.dispose());
    return group;
  }
  return { add, bar, ball, ring, tube, finish, group };
}
export function exhibit(scene, i, x, z, angle, accent) {
  let base = new T.Group();
  scene.add(base);
  base.position.set(x, 0, z);
  base.rotation.y = angle;
  const motion = [];
  for (let side of [-1, 1]) {
    let unit = new T.Group();
    base.add(unit);
    unit.position.set(
      side * (i === 1 || i === 6 ? 3.46 : i === 4 || i === 5 ? 3.87 : 4.2),
      [2.12, 1.9, 2.1, 2.2, 2.95, 2.95, 2.16, 2.14][i],
      i === 1 || i === 6 ? -2.6 : i === 4 || i === 5 ? -3 : -1.87,
    );
    unit.rotation.y = -side * 0.32;
    let a = assembly(unit, 0, 0, 0);
    let { bar, ball, ring, tube } = a;
    if (i === 0) {
      // three articulated links, tendon and two-finger gripper
      bar(0, 0.34, 0, 0.54, 0.32, 0.44, ink);
      ball(0, 0.52, 0, 0.21, alloy);
      bar(-0.29, 0.89, 0, 0.29, 1.07, 0.26, porcelain, 0.65);
      tube(
        [
          [0.18, 0.42, -0.1],
          [0.04, 0.96, -0.23],
          [-0.5, 1.44, -0.17],
          [-0.84, 1.2, 0.03],
        ],
        0.043,
        accent,
      );
      ball(-0.59, 1.27, 0, 0.223, ink);
      bar(-0.6, 1.27, 0.205, 0.19, 0.19, 0.056, accent);
      const fore = assembly(unit, -0.59, 1.27, 0);
      fore.bar(0.49, 0.14, 0, 1.05, 0.21, 0.27, alloy, 0.25);
      fore.bar(0.52, 0.18, 0.14, 0.66, 0.045, 0.03, accent, 0.25);
      fore.ball(1, 0.28, 0, 0.17, ink);
      for (let s of [-1, 1])
        fore.tube(
          [
            [1, 0.26, 0],
            [1 + s * 0.19, 0.13, 0],
            [1 + s * 0.135, -0.1, 0],
          ],
          0.041,
          porcelain,
        );
      fore.ball(1, 0.025, 0, 0.09, accent);
      let link = fore.finish();
      motion.push(
        (t) => (link.rotation.z = 0.25 * Math.sin(1.3 * t + side) - 0.15),
      );
    }
    if (i === 1) {
      // articulated filing carousel with index dividers
      bar(0, -0.36, 0, 1.93, 0.12, 0.84, alloy);
      for (let s of [-1, 1]) bar(s * 0.89, 0.16, 0, 0.085, 1.11, 0.19, alloy);
      for (let j = 0; j < 5; j++) {
        let f = assembly(unit, 0, -0.25, -0.27 + j * 0.134);
        f.bar(0, 0.39, 0, 1.48, 0.8, 0.055, j === 4 ? ink : alloy);
        f.bar(-0.51 + j * 0.245, 0.81, 0, 0.25, 0.115, 0.049, accent);
        f.ball(-0.56, 0.54, 0.044, 0.062, accent);
        for (let k = 0; k < 3; k++)
          f.bar(
            -0.04,
            0.54 - k * 0.13,
            0.037,
            0.82 - k * 0.14,
            0.033,
            0.022,
            porcelain,
          );
        let leaf = f.finish();
        motion.push(
          (t) => (leaf.rotation.x = -0.58 + j * 0.22 + 0.12 * Math.sin(t + j)),
        );
      }
    }
    if (i === 2) {
      // slotted intake with a moving scanning head
      for (let s of [-1, 1])
        tube(
          [
            [s * 0.82, -0.32, 0],
            [s * 0.82, 0.64, 0],
            [s * 0.68, 1.2, 0],
            [s * 0.27, 1.32, 0],
            [0, 1.32, 0],
          ],
          0.072,
          alloy,
        );
      bar(0, 0.62, 0, 1.09, 0.8, 0.095, porcelain);
      for (let n = 0; n < 4; n++)
        bar(-0.1, 0.84 - n * 0.135, 0.056, 0.68 - n * 0.08, 0.055, 0.02, ink);
      let scanner = assembly(unit, 0, 0.5, 0.15);
      scanner.bar(0, 0, 0, 1.7, 0.056, 0.08, "#ff9751");
      for (let s of [-1, 1]) scanner.bar(0.8 * s, 0, 0, 0.18, 0.24, 0.38, ink);
      let head = scanner.finish();
      motion.push((t) => (head.position.y = 0.61 + 0.47 * Math.sin(t * 2)));
    }
    if (i === 3) {
      // a mobile of people linked by curved brass arms
      a.group.position.y = 0.87;
      ring(1, 0.029, brass, 0, 0.55);
      for (let n = 0; n < 5; n++) {
        let q = (n * tau) / 5,
          u = 0.84 * Math.cos(q),
          v = 0.74 * Math.sin(q);
        tube(
          [
            [0, 0, 0],
            [u * 0.6, v * 0.6, 0.16],
            [u, v, 0],
          ],
          0.023,
          alloy,
        );
        ball(u, v, 0, 0.16, [accent, brass, porcelain][n % 3]);
        ring(0.19, 0.026, alloy, 0, Math.PI / 2, q);
      }
      ball(0, 0, 0, 0.27, accent);
      motion.push((t) => (a.group.rotation.z = t * 0.24 * side));
    }
    if (i === 4) {
      // enamel chronometer, ticks and independently moving hands
      let y = side === 1 ? 0.56 : -0.38;
      a.group.position.y = y;
      ring(0.81, 0.095, alloy);
      ring(0.68, 0.025, accent);
      a.add(
        new T.CylinderGeometry(0.78, 0.78, 0.14, 48),
        ink,
        0,
        0,
        -0.1,
        Math.PI / 2,
      );
      for (let n = 0; n < 48; n++) {
        let q = (tau * n) / 48;
        bar(
          0.58 * Math.sin(q),
          0.58 * Math.cos(q),
          0.04,
          0.028,
          n % 4 ? 0.055 : 0.15,
          0.026,
          n % 4 ? alloy : porcelain,
          -q,
        );
      }
      for (let j = 0; j < 2; j++) {
        let hand = assembly(unit, 0, y, 0.1 + 0.055 * j);
        hand.bar(
          0,
          j ? 0.16 : 0.245,
          0,
          j ? 0.06 : 0.031,
          j ? 0.32 : 0.49,
          0.042,
          j ? porcelain : accent,
        );
        hand.ball(0, 0, 0, 0.065, accent);
        let arm = hand.finish();
        motion.push((t) => (arm.rotation.z = -(t * (j ? 0.11 : 0.85) + j * 2)));
      }
    }
    if (i === 5) {
      // sculpted mountain contours and pennant
      let y = side === 1 ? 0.72 : -0.58;
      a.group.position.y = y;
      for (let j = 0; j < 8; j++) {
        let r = 1 - j * 0.105;
        let pts = [];
        for (let n = 0; n <= 28; n++) {
          let q = (tau * n) / 28,
            h = r * (1 + 0.16 * Math.cos(q * 3 + j * 0.26));
          pts.push([
            h * Math.cos(q) + j * 0.035,
            j * 0.145 - 0.4,
            h * Math.sin(q),
          ]);
        }
        tube(pts, 0.034, j === 7 ? accent : alloy);
      }
      bar(0.25, 1, 0, 0.04, 0.92, 0.04, brass);
      bar(0.51, 1.31, 0, 0.48, 0.27, 0.04, accent);
      motion.push((t) => (a.group.rotation.y = 0.28 * Math.sin(t)));
    }
    if (i === 6) {
      // gimballed optical assembly, focusing rings and iris
      a.group.position.y = 0.28;
      for (let j = 0; j < 3; j++)
        ring(0.86 - j * 0.06, 0.053, j === 1 ? accent : alloy, -0.24 * j);
      for (let j = 0; j < 14; j++) {
        let q = (j * tau) / 14;
        bar(
          0.54 * Math.cos(q),
          0.54 * Math.sin(q),
          0.01,
          0.21,
          0.46,
          0.079,
          j % 2 ? alloy : ink,
          q + 0.91,
        );
      }
      ring(0.31, 0.026, accent);
      ball(0, 0, -0.16, 0.29, "#778dec");
      motion.push((t) => (a.group.rotation.z = t * 0.32 * side));
    }
    if (i === 7) {
      // branch and merge rails with moving commits
      for (let s of [-1, 1]) {
        let rail = [
          [0, 0.72, 0],
          [s * 0.62, 1.03, 0],
          [s * 0.62, 1.72, 0],
          [0, 2.07, 0],
        ];
        tube(rail, 0.049, s === 1 ? accent : alloy);
        let curve = new T.CatmullRomCurve3(
            rail.map((p) => new T.Vector3(...p)),
          ),
          dot = assembly(unit, 0, 0, 0);
        dot.ball(0, 0, 0, 0.127, s > 0 ? "#b2ffdb" : porcelain);
        let node = dot.finish();
        motion.push((t) =>
          node.position.copy(curve.getPoint((t * 0.27 + (s + 1) * 0.24) % 1)),
        );
      }
      for (let y of [0.72, 2.07]) ball(0, y, 0, 0.18, brass);
    }
    a.finish();
  }
  return (t, pos) => {
    base.visible = Math.abs(pos.x - x) < 15 && Math.abs(pos.z - z) < 15;
    if (base.visible) motion.forEach((fn) => fn(t));
  };
}

export function interiors(scene, craft) {
  const { part, place } = craft;
  place();
  let canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const c = canvas.getContext("2d"),
    g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.28, "#ffffff75");
  g.addColorStop(1, "#ffffff00");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  const tex = new T.CanvasTexture(canvas);
  const soft = new T.Group();
  scene.add(soft);
  function bloom(x, y, z, w, h, alpha, floor = false) {
    let settings = {
      map: tex,
      color: 0xffab50,
      transparent: true,
      opacity: alpha,
      blending: T.AdditiveBlending,
      depthWrite: false,
    };
    let o = floor
      ? new T.Mesh(new T.PlaneGeometry(), new T.MeshBasicMaterial(settings))
      : new T.Sprite(new T.SpriteMaterial(settings));
    if (floor) o.rotation.x = -Math.PI / 2;
    o.position.set(x, y, z);
    o.scale.set(w, h, 1);
    soft.add(o);
  }
  for (let s of [-1, 1]) {
    let z = -14 + s * 3.88;
    const lamp = new T.PointLight(0xffa052, 7, 5.7, 1.7);
    lamp.position.set(27.5, 1.52, z);
    scene.add(lamp);
    bloom(27.5, 1.74, z, 2.9, 2.9, 0.63);
    bloom(27.5, 0.052, z, 5.7, 5.4, 0.38, true);
    bloom(27.5, 1.015, z, 1.4, 1.35, 0.54, true);
    // Brass pleats, reading material and a ceramic cup on the side table.
    for (let j = 0; j < 22; j++) {
      let a = (tau * j) / 22;
      part(
        "rod",
        27.5 + 0.31 * Math.cos(a),
        1.82,
        z + 0.31 * Math.sin(a),
        0.012,
        0.435,
        0.012,
        "#bc7d3c",
        -0.44 * Math.sin(a),
        0,
        0.44 * Math.cos(a),
      );
    }
    for (let k = 0; k < 3; k++)
      part(
        "round",
        27.16,
        1.045 + k * 0.057,
        z + 0.15,
        0.36,
        0.052,
        0.45,
        ["#995449", "#d6bd8a", "#39595a"][k],
        0,
        k * 0.21,
      );
    part("disk", 27.91, 1.135, z - 0.16, 0.23, 0.235, 0.23, "#f6e0bf");
    part("disk", 27.91, 1.254, z - 0.16, 0.19, 0.012, 0.19, "#492917");
    part("hoop", 28.035, 1.14, z - 0.16, 0.164, 0.153, 0.32, "#f9edd0");
    for (let x of [24, 27.5, 31]) {
      bloom(x, 3.3, -14 + s * 5.24, 3.3, 5, 0.15);
      for (let j = 0; j < 5; j++) {
        let y = 0.61 + j * 1.13;
        part(
          "rod",
          x,
          y,
          -14 + s * 5.65,
          0.026,
          2.95,
          0.026,
          "#ffbf71",
          0,
          0,
          Math.PI / 2,
          true,
        );
      }
    }
    // Cinema acoustic fins, side speakers and step lights.
    for (let x of [-24, -28, -32, -36]) {
      let v = -14 + s * 6.17;
      part("round", x, 4.85, v, 1.07, 2.46, 0.49, ink);
      for (let j = 0; j < 2; j++) {
        let y = 4.37 + j * 0.97;
        part("hoop", x, y, v - s * 0.26, 0.74, 0.74, 0.86, alloy);
        part(
          "disk",
          x,
          y,
          v - s * 0.27,
          0.69,
          0.09,
          0.69,
          "#14151c",
          Math.PI / 2,
        );
        part("ball", x, y, v - s * 0.32, 0.29, 0.29, 0.14, "#484751");
      }
    }
    for (let j = 0; j < 6; j++) {
      let h = (j + 1) * 0.23;
      part(
        "slat",
        -34.8 + j * 1.72,
        h + 0.012,
        -14 + 1.16 * s,
        0.49,
        0.024,
        0.032,
        "#ffbe6c",
        0,
        0,
        0,
        true,
      );
    }
    // Flexible observatory braces and survey telescopes on each side of the bay.
    let az = 14 + s * 4.39;
    for (let n = 0; n < 3; n++) {
      let q = (n * tau) / 3;
      part(
        "rod",
        18.48 + 0.34 * Math.cos(q),
        0.67,
        az + 0.34 * Math.sin(q),
        0.075,
        1.51,
        0.075,
        alloy,
        -0.44 * Math.sin(q),
        0,
        0.44 * Math.cos(q),
      );
    }
    part("ball", 18.48, 1.36, az, 0.32, 0.32, 0.32, brass);
    for (let k = 0; k < 5; k++)
      part(
        "disk",
        18.05 + k * 0.23,
        1.52 + 0.062 * k,
        az,
        0.22 + k * 0.045,
        0.245,
        0.22 + k * 0.045,
        k % 2 ? ink : porcelain,
        0,
        0,
        -1.31,
      );
    part("disk", 17.83, 1.45, az, 0.12, 0.23, 0.12, ink, 0, 0, -1.31);
    // Coolant tanks and instrument bands alongside the engine intake.
    for (let j = 0; j < 2; j++) {
      let x = -25.52 - j * 1.54,
        v = 14 + s * 3.69;
      part("disk", x, 2.08, v, 0.83, 3.54, 0.83, "#344557");
      for (let y of [0.36, 3.83])
        part("ball", x, y, v, 0.84, 0.54, 0.84, alloy);
      for (let k = 0; k < 10; k++)
        part(
          "disk",
          x,
          0.55 + 0.34 * k,
          v,
          0.91,
          0.058,
          0.91,
          k % 3 === 0 ? "#7cf6f7" : brass,
          0,
          0,
          0,
          k % 3 === 0,
        );
      part(
        "rod",
        x,
        2.15,
        v - s * 0.45,
        0.07,
        3.07,
        0.07,
        "#92dcff",
        0,
        0,
        0,
        true,
      );
    }
    // Floating atrium instrument rail.
    for (let j = 0; j < 40; j++) {
      let a = (tau * j) / 40;
      part(
        "rod",
        2.54 * Math.cos(a),
        5.64 + s * 0.18,
        2.54 * Math.sin(a),
        0.022,
        j % 5 ? 0.11 : 0.29,
        0.022,
        j % 5 ? alloy : "#b4ccff",
        0,
        0,
        0,
        true,
      );
    }
    part(
      "hoop",
      0,
      5.64 + s * 0.24,
      0,
      5.09,
      5.09,
      1.37,
      "#9bacee",
      Math.PI / 2,
      0,
      0,
      true,
    );
  }
  for (let x of [23.5, 27.5, 31.5]) {
    bloom(x, 5.7, -14, 4, 3.8, 0.47);
    bloom(x, 0.056, -14, 5, 6, 0.18, true);
  }
  // Wall-wash light gets warmer toward the stacks.
  const fill = new T.PointLight(0xffbf7b, 16, 8.8, 1.65);
  fill.position.set(30, 4.7, -14);
  scene.add(fill);
  return (pos) => {
    soft.visible = pos.x > 10 && pos.z < 0;
  };
}
