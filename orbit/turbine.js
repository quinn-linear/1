import * as T from "three";
export function turbine(engine) {
  let dummy = new T.Object3D(),
    tau = Math.PI * 2;
  function batch(geometry, n, glow = false) {
    const o = new T.InstancedMesh(
      geometry,
      glow ? new T.MeshBasicMaterial() : new T.MeshLambertMaterial(),
      n,
    );
    engine.add(o);
    o.frustumCulled = false;
    return o;
  }
  function set(o, i, a, r, z, w, h, d, color, tilt = 0) {
    dummy.position.set(r * Math.cos(a), r * Math.sin(a), z);
    dummy.rotation.set(0, 0, a - Math.PI / 2 + tilt);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    o.setMatrixAt(i, dummy.matrix);
    if (color) o.setColorAt(i, new T.Color(color));
  }
  const cube = new T.BoxGeometry(),
    rod = new T.CylinderGeometry(0.5, 0.5, 1, 12);
  let blades = batch(cube, 96),
    bolts = batch(rod, 96),
    guides = batch(rod, 48),
    pistons = batch(rod, 24),
    tips = batch(cube, 24, true),
    flow = batch(new T.SphereGeometry(1, 8, 6), 42, true);
  for (let j = 0; j < 96; j++) {
    let a = (tau * j) / 96;
    set(
      blades,
      j,
      a,
      2.32,
      -0.18,
      0.066,
      0.52,
      0.34,
      j % 4 ? "#7a869e" : "#dca76c",
      0.37,
    );
    set(bolts, j, a, 2.61, 0.1, 0.074, 0.12, 0.074, "#c4ccdf");
    if (j < 24) {
      let q = a * 4;
      set(guides, j, q, 2.61, 0.28, 0.18, 0.42, 0.18, "#495066");
      set(guides, j + 24, q, 2.76, 0.28, 0.207, 0.094, 0.21, "#c18047");
      set(tips, j, q, 2.32, 0.29, 0.077, 0.15, 0.11, "#ffd489");
    }
  }
  for (let i = 0; i < 6; i++) {
    let tube = [];
    for (let j = 0; j < 45; j++) {
      let a = (j * tau) / 44,
        r = 2.87 + 0.075 * Math.sin(a * 12 + i * 1.04);
      tube.push(
        new T.Vector3(
          Math.cos(a) * r,
          Math.sin(a) * r,
          0.08 + 0.095 * Math.cos(a * 12 + i * 1.04),
        ),
      );
    }
    engine.add(
      new T.Mesh(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(tube, true),
          176,
          0.026,
          5,
          true,
        ),
        new T.MeshLambertMaterial({ color: i % 2 ? 0x9d643b : 0x667794 }),
      ),
    );
  }
  return (t, n) => {
    if (!engine.visible) return;
    blades.rotation.z = -t * 0.17;
    for (let i = 0; i < 24; i++) {
      let a = (i * tau) / 24,
        r = 2.28 + 0.14 * Math.sin(3 * t + a * 5);
      set(pistons, i, a, r, 0.28, 0.076, 0.54, 0.076, "#d4e1ff");
      set(
        tips,
        i,
        a,
        r - 0.26,
        0.28,
        0.148,
        0.105,
        0.13,
        i % 3 ? "#ffaa56" : "#95eeff",
      );
    }
    for (let j = 0; j < 42; j++) {
      let a = t * (j % 2 ? 1 : -1) * (0.38 + n * 0.028) + j * 2.4;
      set(
        flow,
        j,
        a,
        1.04 + 0.36 * Math.sin(a * 3 + j),
        0.79 * Math.cos(a + j),
        0.026,
        0.07,
        0.026,
        j % 2 ? "#fff1d3" : "#9feeff",
      );
    }
    for (let o of [pistons, tips, flow]) {
      o.instanceMatrix.needsUpdate = true;
      o.instanceColor.needsUpdate = true;
    }
  };
}
