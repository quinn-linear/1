import * as T from "three";
export function bentwood(scene, mesh) {
  const stool = new T.Group();
  scene.add(stool);
  stool.position.set(Math.random() < 0.5 ? -4.3 : 4.3, 0, 3.9);
  stool.name = "Birch stool";
  const wood = new T.MeshStandardMaterial({ color: 0xe7c699, roughness: 0.59 }),
    black = new T.MeshStandardMaterial({ color: 0x19171a, roughness: 0.71 });
  const seat = new T.LatheGeometry(
    [
      [0, 0.53],
      [0.203, 0.53],
      [0.21, 0.532],
      [0.214, 0.537],
      [0.214, 0.568],
      [0.209, 0.573],
      [0, 0.573],
    ].map(([x, y]) => new T.Vector2(x, y)),
    72,
  );
  mesh(stool, seat, wood);
  mesh(
    stool,
    new T.CylinderGeometry(0.209, 0.209, 0.006, 72),
    black,
    0,
    0.575,
    0,
  );
  function bend(r, t) {
    const s = new T.Shape();
    s.moveTo(r, 0.006);
    s.lineTo(r - 0.004, 0.455);
    s.quadraticCurveTo(r - 0.006, 0.526 - t, 0.13, 0.53 - t);
    s.lineTo(0.06, 0.53 - t);
    s.lineTo(0.06, 0.493 + t);
    s.lineTo(0.125, 0.493 + t);
    s.quadraticCurveTo(r - 0.044, 0.492 + t, r - 0.043, 0.45);
    s.lineTo(r - 0.039, 0.006);
    s.closePath();
    return s;
  }
  let leg = new T.ExtrudeGeometry(bend(0.239, 0), {
    depth: 0.046,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    curveSegments: 20,
  });
  leg.translate(0, 0, -0.023);
  for (let j = 0; j < 3; j++) {
    let pivot = new T.Group();
    stool.add(pivot);
    pivot.rotation.y = (Math.PI * 2 * j) / 3 + Math.PI / 6;
    mesh(pivot, leg, wood);
    for (let s of [-1, 1])
      for (let k = 1; k < 6; k++) {
        let r = 0.239 - k * 0.0066;
        let path = new T.CurvePath();
        path.add(
          new T.LineCurve3(
            new T.Vector3(r, 0.012, s * 0.0262),
            new T.Vector3(r - 0.004, 0.45, s * 0.0262),
          ),
        );
        path.add(
          new T.QuadraticBezierCurve3(
            new T.Vector3(r - 0.004, 0.45, s * 0.0262),
            new T.Vector3(r - 0.005, 0.528 - k * 0.006, s * 0.0262),
            new T.Vector3(0.123, 0.529 - k * 0.006, s * 0.0262),
          ),
        );
        mesh(
          pivot,
          new T.TubeGeometry(path, 22, 0.00043, 3, false),
          new T.MeshBasicMaterial({ color: 0xbf9a71 }),
        );
      }
  }
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.255, 48),
    new T.MeshBasicMaterial({
      color: 0x0a0710,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.006;
  stool.add(shadow);
}
