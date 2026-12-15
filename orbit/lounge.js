import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const tau = Math.PI * 2;
// Sweep a rounded upholstery profile along a circular arc, including capped ends.
function cushion(radius, y, start, length, w, h) {
  const shape = new T.Shape(),
    r = Math.min(w, h) * 0.84;
  shape.moveTo(-w + r, -h);
  shape.lineTo(w - r, -h);
  shape.quadraticCurveTo(w, -h, w, -h + r);
  shape.lineTo(w, h - r);
  shape.quadraticCurveTo(w, h, w - r, h);
  shape.lineTo(-w + r, h);
  shape.quadraticCurveTo(-w, h, -w, h - r);
  shape.lineTo(-w, -h + r);
  shape.quadraticCurveTo(-w, -h, -w + r, -h);
  const geo = new T.ExtrudeGeometry(shape, {
    depth: length,
    steps: 22,
    curveSegments: 5,
    bevelEnabled: false,
  });
  let p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = start + p.getZ(i),
      d = radius + p.getX(i);
    p.setXYZ(i, d * Math.cos(a), y + p.getY(i), d * Math.sin(a));
  }
  geo.computeVertexNormals();
  return geo;
}
function angel() {
  const parts = [];
  function add(g, x, y, z, rx = 0, ry = 0, rz = 0) {
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    parts.push(g.index ? g.toNonIndexed() : g);
  }
  function oval(x, y, z, a, b, c, tilt = 0) {
    add(new T.SphereGeometry(1, 12, 9).scale(a, b, c), x, y, z, 0, 0, tilt);
  }
  function curve(points, r) {
    let path = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
    add(new T.TubeGeometry(path, 14, r, 6), 0, 0, 0);
  }
  // Fluted drapery with a narrower waist and a gathered hem.
  let robe = new T.LatheGeometry(
    [
      [0.42, 0.03],
      [0.45, 0.08],
      [0.42, 0.17],
      [0.35, 0.65],
      [0.29, 1.1],
      [0.26, 1.33],
      [0.36, 1.62],
      [0.34, 1.74],
      [0.18, 1.84],
      [0.1, 1.87],
    ].map((v) => new T.Vector2(...v)),
    84,
  );
  let p = robe.attributes.position;
  for (let j = 0; j < p.count; j++) {
    let x = p.getX(j),
      y = p.getY(j),
      z = p.getZ(j),
      a = Math.atan2(z, x),
      k =
        1 +
        0.095 * Math.sin(17 * a + y * 1.9) +
        0.031 * Math.sin(9 * a - 3 * y);
    p.setXYZ(j, x * k + 0.04 * Math.sin(y * 3), y, z * k * 0.82);
  }
  robe.computeVertexNormals();
  add(robe, 0, 0, 0);
  oval(0, 1.89, 0, 0.128, 0.21, 0.132);
  oval(0, 2.115, 0.056, 0.204, 0.257, 0.199);
  oval(0, 2.179, -0.024, 0.232, 0.239, 0.218);
  oval(0, 2.103, 0.246, 0.027, 0.059, 0.034);
  oval(0, 2.025, 0.234, 0.047, 0.013, 0.015);
  for (let s of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      let a = j * 0.41;
      oval(
        s * (0.18 + 0.021 * Math.cos(a)),
        2.19 - j * 0.062,
        0.088 + 0.048 * Math.sin(a),
        0.058,
        0.085,
        0.072,
        s * 0.17,
      );
    }
    oval(0.079 * s, 2.155, 0.227, 0.06, 0.016, 0.023, -0.13 * s);
    oval(0.076 * s, 2.125, 0.23, 0.032, 0.01, 0.013);
    oval(s * 0.325, 1.6, 0, 0.135, 0.244, 0.157, 0.18 * s);
    curve(
      [
        [s * 0.355, 1.68, 0],
        [s * 0.41, 1.35, 0.105],
        [s * 0.275, 1.24, 0.283],
        [s * 0.06, 1.44, 0.33],
      ],
      0.083,
    );
    oval(s * 0.053, 1.484, 0.345, 0.051, 0.115, 0.052, 0.31 * s);
    for (let j = 0; j < 14; j++) {
      let f = j / 13;
      let tip = s * (0.53 + 0.64 * Math.sin(f * 1.89)),
        top = 2.77 - 1.64 * f;
      curve(
        [
          [s * 0.21, 1.59 - 0.43 * f, -0.15],
          [s * 0.48, 1.92 - 0.73 * f, -0.27],
          [tip * 0.94, top - 0.24, -0.29 - 0.08 * f],
          [tip, top, -0.23],
        ],
        0.087 - 0.028 * f,
      );
      oval(tip, top - 0.075, -0.23, 0.064, 0.155, 0.058, -s * 0.29);
    }
    for (let j = 0; j < 6; j++)
      curve(
        [
          [s * 0.29, 1.63 - j * 0.048, -0.17],
          [s * 0.57, 2.07 - j * 0.105, -0.133],
          [s * (0.55 + 0.064 * j), 2.57 - j * 0.13, -0.145],
        ],
        0.056,
      );
  }
  let geo = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return geo;
}
function banner(scene) {
  const el = document.createElement("canvas");
  el.width = 768;
  el.height = 1280;
  const c = el.getContext("2d");
  c.fillStyle = "#c8d2e5";
  c.fillRect(0, 0, 768, 1280);
  for (let x = 0; x < 768; x++) {
    c.fillStyle =
      "rgba(32,47,79," +
      (0.072 + 0.04 * Math.cos(x * 0.065) + 0.026 * Math.sin(x * 0.12)) +
      ")";
    c.fillRect(x, 0, 1, 1280);
  }
  c.fillStyle = "#1b263b";
  c.font = "bold 284px Arial,sans-serif";
  c.fillText("Orbit", 54, 326, 657);
  c.font = "bold 275px Arial,sans-serif";
  c.fillText("(26)", 57, 563, 620);
  c.strokeStyle = "#eff8ff52";
  c.lineWidth = 7;
  for (let x of [120, 518])
    for (let y = 392; y < 974; y += 140) {
      c.strokeRect(x, y, 129, 129);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 129, y + 129);
      c.moveTo(x + 129, y);
      c.lineTo(x, y + 129);
      c.stroke();
    }
  c.fillStyle = "#233248";
  c.font = "500 32px monospace";
  c.fillText("L I N E A R", 60, 1215);
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const geo = new T.PlaneGeometry(2.65, 4.05, 64, 20);
  let p = geo.attributes.position;
  for (let j = 0; j < p.count; j++) {
    let x = p.getX(j),
      y = p.getY(j);
    p.setZ(
      j,
      0.015 * Math.sin(x * 17 + y * 0.28) +
        0.003 * Math.cos(x * 31) +
        0.04 * Math.cos(y),
    );
    p.setY(j, y - 0.012 * Math.cos(x * 2.2));
  }
  geo.computeVertexNormals();
  const fabric = new T.Mesh(
    geo,
    new T.MeshLambertMaterial({
      map,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.97,
      emissive: 0x272c36,
    }),
  );
  fabric.position.set(0, 4.59, 5.95);
  fabric.rotation.y = Math.PI;
  scene.add(fabric);
}
export function lounge(scene, box, walls) {
  let linen = new T.MeshLambertMaterial({ color: 0xeee8dc }),
    base = new T.MeshLambertMaterial({ color: 0x373741 }),
    stone = new T.MeshLambertMaterial({ color: 0xc8bba6 });
  let cushions = [],
    plinths = [];
  for (let k = 0; k < 4; k++) {
    let mid = Math.PI / 4 + (k * Math.PI) / 2,
      start = mid - 0.48;
    for (let j = 0; j < 3; j++) {
      let a = start + j * 0.32;
      cushions.push(cushion(2.72, 0.35, a, 0.314, 0.53, 0.217));
      plinths.push(cushion(2.72, 0.122, a, 0.314, 0.423, 0.109));
    }
    cushions.push(cushion(3.095, 0.727, start, 0.954, 0.185, 0.205));
    for (let j = 0; j < 9; j++) {
      let a = start + 0.053 + j * 0.106,
        x = 2.72 * Math.cos(a),
        z = 2.72 * Math.sin(a);
      walls.push([x - 0.49, x + 0.49, z - 0.49, z + 0.49]);
    }
  }
  for (let [pieces, mat] of [
    [cushions, linen],
    [plinths, base],
  ]) {
    scene.add(new T.Mesh(mergeGeometries(pieces), mat));
    pieces.forEach((g) => g.dispose());
  }
  const figure = angel();
  for (let s of [-1, 1]) {
    const x = s * 2.3,
      z = 5.56;
    box(x, 0.42, z, 1.03, 0.84, 1.04, "#777578", true);
    box(x, 0.86, z, 1.16, 0.09, 1.15, "#e1d0b5");
    box(x, 0.08, z, 1.18, 0.14, 1.18, "#373746");
    let statue = new T.Mesh(figure, stone);
    statue.position.set(x, 0.91, z);
    statue.rotation.y = Math.PI + 0.26 * s;
    scene.add(statue);
    box(1.27 * s, 6.95, 5.95, 0.017, 0.87, 0.017, "#cdd4e3");
    let table = new T.Mesh(
      new T.CylinderGeometry(0.325, 0.325, 0.048, 32),
      base,
    );
    table.position.set(s * 1.13, 0.515, 3.12);
    scene.add(table);
    for (let j = 0; j < 3; j++) {
      let a = (tau * j) / 3;
      box(
        s * 1.13 + 0.21 * Math.cos(a),
        0.25,
        3.12 + 0.21 * Math.sin(a),
        0.024,
        0.51,
        0.024,
        "#292633",
      );
    }
    box(s * 1.13, 0.65, 3.12, 0.139, 0.226, 0.139, "#fff1c9");
    walls.push([s * 1.13 - 0.36, s * 1.13 + 0.36, 2.76, 3.48]);
  }
  box(0, 6.65, 5.95, 2.91, 0.046, 0.058, "#d7deeb");
  banner(scene);
}
