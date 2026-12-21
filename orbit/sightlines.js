import * as T from "three";
// Reject an entire bounds only if no line of sight can pass a doorway.
// Use projected intervals, not center points: a sliver of visible geometry counts.
const inner = [
    [-17.2, -10.8],
    [-3.2, 3.2],
    [10.8, 17.2],
  ],
  west = [
    [-16.5, -11.5],
    [10.8, 17.2],
  ],
  east = [
    [-16.5, -11.5],
    [7, 21],
  ];
function hidden(eye, across, lo, hi, left, right, wall, openings) {
  if (!(
    (eye < wall - 0.1 && lo > wall + 0.1) ||
    (eye > wall + 0.1 && hi < wall - 0.1)
  ))
    return false;
  const f = (wall - eye) / (lo - eye),
    g = (wall - eye) / (hi - eye),
    a = across + Math.min(f * (left - across), g * (left - across)),
    b = across + Math.max(f * (right - across), g * (right - across));
  for (let [start, end] of openings) if (b >= start && a <= end) return false;
  return true;
}
export function sightlines(scene) {
  let bounds = [];
  for (let obj of scene.children) {
    if (obj.isLight || obj.isSprite || obj.isPoints || obj.isCamera) continue;
    let b = new T.Box3().setFromObject(obj);
    if (b.isEmpty()) continue;
    if (obj.userData.window) {
      b.set(new T.Vector3(20, 0, 6.6), new T.Vector3(21.4, 7.6, 21));
    } else if (obj.isGroup) {
      if (!obj.userData.exhibit) continue;
      b.expandByScalar(1.6);
    } else if (!obj.isInstancedMesh && !obj.isMesh) continue;
    else if (
      !obj.isInstancedMesh &&
      obj.geometry.type !== "PlaneGeometry" &&
      obj.geometry.type !== "BoxGeometry"
    )
      continue;
    if (obj.frustumCulled === false) continue;
    bounds.push([obj, b]);
  }
  const projection = new T.Matrix4(),
    frustum = new T.Frustum();
  return (camera, riding = false) => {
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(
      projection.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ),
    );
    let { x, z } = camera.position;
    for (let [obj, b] of bounds) {
      // Outside the station, the sky is no longer confined to the window.
      if (riding && obj.userData.window) {
        obj.visible = true;
        continue;
      }
      let a = b.min.x,
        d = b.max.x,
        l = b.min.z,
        r = b.max.z;
      obj.visible =
        frustum.intersectsBox(b) &&
        !hidden(x, z, a, d, l, r, -7, inner) &&
        !hidden(x, z, a, d, l, r, 7, inner) &&
        !hidden(z, x, l, r, a, d, -7, inner) &&
        !hidden(z, x, l, r, a, d, 7, inner) &&
        !hidden(x, z, a, d, l, r, -21, west) &&
        !hidden(x, z, a, d, l, r, 21, east);
    }
  };
}
