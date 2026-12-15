import { angel, limestone } from "./angel.js";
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
    base = new T.MeshLambertMaterial({ color: 0x373741 });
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
  const figure = angel(),
    stone = limestone(figure);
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
