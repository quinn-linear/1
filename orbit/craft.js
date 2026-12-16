import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
// Shared low-poly profiles; instance by room so the browser can reject distant rooms.
export function workshop(scene) {
  const profiles = {
    round: new RoundedBoxGeometry(1, 1, 1, 1, 0.16),
    disk: new T.CylinderGeometry(0.5, 0.5, 1, 16),
    rod: new T.CylinderGeometry(0.5, 0.5, 1, 8),
    bell: new T.CylinderGeometry(0.27, 0.5, 1, 24),
    ball: new T.SphereGeometry(0.5, 10, 7),
    hoop: new T.TorusGeometry(0.5, 0.012, 6, 40),
    arch: new T.TorusGeometry(0.5, 0.018, 6, 32, Math.PI),
    rib: new T.TorusGeometry(0.5, 0.034, 6, 32, Math.PI),
    slat: new T.BoxGeometry(),
  };
  const groups = new Map(),
    dummy = new T.Object3D(),
    root = new T.Object3D();
  const gold = "#cf995f",
    light = "#ffe3aa",
    steel = "#596176",
    edge = "#8996ba",
    ink = "#171b28",
    wood = "#71402c";
  function place(x = 0, z = 0, angle = 0) {
    root.position.set(x, 0, z);
    root.rotation.y = angle;
    root.updateMatrix();
  }
  function part(
    key,
    x,
    y,
    z,
    w,
    h,
    d,
    color,
    rx = 0,
    ry = 0,
    rz = 0,
    lit = false,
  ) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    let matrix = new T.Matrix4().multiplyMatrices(root.matrix, dummy.matrix);
    let group = [
      key,
      Math.round(matrix.elements[12] / 14),
      Math.round(matrix.elements[14] / 14),
      lit,
    ].join(":");
    if (!groups.has(group)) groups.set(group, { key, lit, list: [] });
    groups.get(group).list.push([matrix, color]);
  }
  function finish() {
    const matte = new T.MeshBasicMaterial({ vertexColors: true }),
      shine = new T.MeshBasicMaterial();
    const baked = {};
    for (let [key, geo] of Object.entries(profiles)) {
      let g = geo.clone(),
        norm = g.attributes.normal,
        colors = [];
      for (let i = 0; i < norm.count; i++) {
        let l = 0.54 + 0.46 * Math.max(0, norm.getY(i)) + 0.1 * norm.getZ(i);
        colors.push(l * 0.97, l, l * 1.1);
      }
      g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      baked[key] = g;
    }
    const warm = new T.MeshLambertMaterial();
    const levels = [];
    for (let { list, key, lit } of groups.values()) {
      const library =
        list[0][0].elements[12] > 21 && list[0][0].elements[14] < -7;
      let batch = new T.InstancedMesh(
        lit || library ? profiles[key] : baked[key],
        lit ? shine : library ? warm : matte,
        list.length,
      );
      list.forEach(([m, c], i) => {
        batch.setMatrixAt(i, m);
        batch.setColorAt(i, new T.Color(c));
      });
      batch.computeBoundingSphere();
      scene.add(batch);
      if (!lit && ["round", "ball", "rod", "disk", "bell"].includes(key)) {
        const simple = key === "round" || key === "rod" ? "slat" : "rod";
        const low = library ? profiles[simple] : baked[simple];
        const high = batch.geometry;
        batch.computeBoundingBox();
        levels.push({
          batch,
          high,
          low,
          box: batch.boundingBox.clone().expandByScalar(0.3),
        });
      }
    }
    return (pos) => {
      for (let { batch, high, low, box } of levels) {
        let d = box.distanceToPoint(pos);
        if (d > 13) batch.geometry = low;
        else if (d < 11) batch.geometry = high;
      }
    };
  }
  function portal(x, z, angle) {
    place(x, z, angle);
    for (let s of [-1, 1]) {
      part("disk", s * 3, 1.72, 0, 0.59, 3.44, 0.59, steel);
      for (let y of [0.2, 0.39, 3.19, 3.41])
        part("disk", s * 3, y, 0, 0.71, 0.095, 0.71, y === 0.39 ? edge : ink);
      part("rod", s * 2.74, 1.82, 0, 0.07, 2.8, 0.07, "#b0bfff", 0, 0, 0, true);
    }
    for (let q of [-0.29, 0.29]) {
      part("rib", 0, 3.37, q, 6, 5.75, 4, steel);
      part("arch", 0, 3.37, q * 1.6, 5.86, 5.6, 1, "#b9c9ff", 0, 0, 0, true);
    }
    part("arch", 0, 3.37, 0, 6.45, 6.24, 7, ink);
  }
  function chair(x, h, z, s) {
    place();
    part("round", x, h + 0.42, z, 0.94, 0.29, 0.97, "#513665");
    part(
      "round",
      x + 0.36,
      h + 0.92,
      z,
      0.28,
      1.22,
      0.98,
      "#553b6a",
      0,
      0,
      -0.14,
    );
    part(
      "round",
      x + 0.47,
      h + 1.31,
      z,
      0.28,
      0.35,
      0.82,
      "#79558b",
      0,
      0,
      -0.14,
    );
    part("disk", x, h + 0.17, z, 0.49, 0.35, 0.49, ink);
    part("round", x, h + 0.62, z + 0.49, 0.92, 0.15, 0.13, ink);
    part("disk", x - 0.31, h + 0.705, z + 0.49, 0.12, 0.025, 0.12, gold);
    part(
      "round",
      x + 0.56,
      h + 0.78,
      z,
      0.055,
      0.76,
      0.78,
      "#392c51",
      0,
      0,
      -0.14,
    );
    part("slat", x + 0.6, h + 0.85, z, 0.04, 0.022, 0.58, "#886c9c");
  }
  function bay(i, x, z, angle, color) {
    place(x, z, angle);
    for (let s of [-1, 1]) {
      for (let n = 0; n < 4; n++)
        part(
          "rod",
          s * (5.26 + n * 0.145),
          3.23,
          -5.58,
          0.11,
          5.84,
          0.11,
          n === 1 ? color : steel,
        );
      part("round", s * 4.88, 0.2, -5.44, 1.86, 0.28, 1.09, steel);
    }
    if (i === 0 || i === 2 || i === 6) return;
    if (i === 1) {
      for (let k = -1; k <= 1; k++) {
        let u = k * 3.45;
        part("round", u, 0.14, -2.75, 3.18, 0.28, 2.04, ink);
        for (let j = 0; j < 2 - k; j++) {
          let y = 0.42 + j * 0.34;
          part("round", u, y, -2.75, 2.97, 0.315, 1.68, "#414a65");
          part("round", u, y, -1.912, 2.78, 0.3, 0.065, ink);
          for (let s of [-1, 1])
            part(
              "rod",
              u + s * 1.37,
              y,
              -2.68,
              0.073,
              1.49,
              0.073,
              color,
              Math.PI / 2,
            );
          for (let t = 0; t < 6; t++)
            part(
              "slat",
              u - 0.98 + t * 0.37,
              y + 0.16,
              -2.73,
              0.18,
              0.014,
              1,
              "#272d3c",
            );
        }
      }
    } else if (i === 4 || i === 5) {
      for (let j = 0; j < 5; j++) {
        let u = (j - 2) * 1.94,
          h = 0.7 + j * 0.36;
        part("disk", u, h / 2, -3, 1.68, h, 1.68, ink);
        for (let n = 0; n < 16; n++) {
          let a = (n * Math.PI) / 8;
          part(
            "rod",
            u + 0.83 * Math.sin(a),
            h / 2,
            -3 + 0.83 * Math.cos(a),
            0.09,
            h,
            0.09,
            steel,
          );
        }
        for (let y of [0.09, h - 0.1, h])
          part("disk", u, y, -3, 1.8, 0.065, 1.8, y === h ? color : edge);
        part("round", u, h * 0.5, -2.09, 1.76, 0.4, 0.12, ink);
        if (i === 4)
          part(
            "hoop",
            u,
            h + 0.36,
            -3,
            1.1,
            1.1,
            1.1,
            color,
            Math.PI / 2,
            0,
            0.42,
          );
        else {
          part("ball", u, h + 0.2, -3, 0.32, 0.32, 0.32, color);
          if (j < 4)
            part(
              "rod",
              u + 0.97,
              h + 0.38,
              -3,
              0.054,
              1.97,
              0.054,
              color,
              0,
              0,
              -1.387,
            );
        }
      }
    } else
      for (let s of [-1, 1])
        for (let j = 0; j < 3; j++) {
          if (i === 3 && s === 1 && j === 1) continue;
          let u = s * 4.2,
            v = -2 + j * 2;
          part("disk", u, 0.09, v, 1.47, 0.16, 1.04, ink);
          part("bell", u, 0.53, v, 1.1, 0.86, 0.82, steel);
          for (let y of [0.21, 0.79, 0.95])
            part("disk", u, y, v, y === 0.21 ? 1.04 : 0.77, 0.05, 0.7, color);
          part("round", u, 1, v, 2.32, 0.17, 1.36, ink);
          part("round", u, 1.095, v, 2.19, 0.035, 1.28, color);
          part("round", u, 1.45, v, 2.15, 0.68, 0.146, "#222b40");
          for (let n = 0; n < 7; n++)
            part(
              "round",
              u - 0.76 + n * 0.188,
              1.132,
              v + 0.39,
              0.148,
              0.047,
              0.23,
              n === j ? color : ink,
            );
          part("disk", u + 0.8, 1.15, v + 0.39, 0.27, 0.092, 0.27, steel);
          if (i === 3) {
            part("ball", u, 2.36, v, 0.43, 0.43, 0.43, color);
            part("bell", u, 1.98, v, 0.81, 0.34, 0.49, color);
          }
          if (i === 7)
            for (let n = 0; n < 8; n++) {
              let h = 0.22 + 0.67 * Math.abs(Math.sin(j + n * 0.81));
              part(
                "rod",
                u - 0.7 + n * 0.2,
                1.84 + h / 2,
                v,
                0.1,
                h,
                0.1,
                n % 2 ? color : edge,
              );
            }
        }
  }
  return { place, part, finish, bay, portal, chair };
}
