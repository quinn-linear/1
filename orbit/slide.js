import * as T from "three";
import { flightSky } from "./flight-sky.js";

// Half-second waypoints. Ease out, skim the rings, accelerate around the far
// side, then brake over the hatch. The last segment is an open-air landing.
const route = [
  [19.4, 1.72, 12], [21.8, 2.25, 12], [25, 4.4, 11.7],
  [29, 6.7, 10.5], [34, 7.8, 7], [39, 7.4, 2],
  [45, 6.6, -4], [54, 8, -8], [65, 13, -6],
  [76, 20, 3], [80, 26, 22], [69, 27, 42],
  [48, 20, 49], [29, 15, 44], [17, 16, 35],
  [10, 18, 25], [9, 16.5, 16], [11, 12.5, 12.4],
  [12, 7.7, 12], [12.55, 4.55, 12], [14, 3.01, 12],
];
const duration = 10;
const smooth = T.MathUtils.smoothstep;

function glassTube(parent, path) {
  // Sample by distance for even trim, independently of the camera speed.
  const tube = new T.TubeGeometry(path, 540, 1.24, 32, false);
  const glass = new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      varying float glint;
      void main() {
        vUv = uv;
        vec4 p = modelViewMatrix * vec4(position, 1.);
        glint = pow(max(0., 1. - abs(dot(normalize(p.xyz), normalMatrix * normal))), 3.);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec2 vUv;
      varying float glint;
      void main() {
        float rail = abs(fract(vUv.y * 4. + .5) - .5);
        float edge = 1. - smoothstep(.003, .012 + fwidth(rail), rail);
        float shine = exp(-rail * 28.);
        vec3 tint = mix(vec3(.22,.81,1.), vec3(.65,.52,1.),
                        .5 + .5 * sin(23. * vUv.x));
        gl_FragColor = vec4(tint + edge * .32, .038 + .10 * glint + .15 * shine + .53 * edge);
      }`,
  });
  parent.add(new T.Mesh(tube, glass));
  const count = Math.ceil(path.getLength() / 5);
  const hoops = new T.InstancedMesh(
    new T.TorusGeometry(1.25, 0.029, 6, 48),
    new T.MeshBasicMaterial({ fog: false }), count + 1,
  );
  const mount = new T.Object3D();
  for (let i = 0; i <= count; i++) {
    const u = i / count;
    path.getPointAt(u, mount.position);
    mount.lookAt(path.getTangentAt(u).add(mount.position));
    mount.updateMatrix();
    hoops.setMatrixAt(i, mount.matrix);
    hoops.setColorAt(i, new T.Color(i % 4 ? 0x75dfff : 0xffbe87));
  }
  parent.add(hoops);
}

export function spaceSlide(scene, camera) {
  const path = new T.CatmullRomCurve3(route.map((p) => new T.Vector3(...p)));
  const tube = new T.Group();
  scene.add(tube);
  // End the glass above head height, before the landing flare.
  const rail = new T.Curve();
  rail.getPoint = (u, out) => path.getPoint(u * 0.945, out);
  rail.arcLengthDivisions = 1000;
  glassTube(tube, rail);
  const hatch = new T.Mesh(
    new T.TorusGeometry(1.5, 0.075, 8, 64),
    new T.MeshBasicMaterial({ color: 0xffca89, fog: false }),
  );
  hatch.rotation.x = Math.PI / 2;
  hatch.position.set(12, 7.88, 12);
  tube.add(hatch);
  const sky = flightSky(scene);
  const start = new T.Vector3(), facing = new T.Quaternion();
  const ahead = new T.Vector3(), direction = new T.Vector3();
  let began = null;
  const near = (p) => p.x > 12 && p.x < 20.3 && Math.abs(p.z - 12) < 1.6;
  return {
    near,
    get active() { return began !== null; },
    enter(t) {
      const p = camera.position;
      if (!near(p) || p.x < 19.35 || Math.abs(p.z - 12) > 0.94 || p.y > 2.58)
        return false;
      start.copy(p);
      facing.copy(camera.quaternion);
      began = t;
      document.body.classList.add("sliding");
      return true;
    },
    frame(t, normalFov) {
      const seconds = Math.min(duration, t - began);
      const u = seconds / duration;
      const launch = smooth(seconds, 0, 0.48);
      const land = smooth(seconds, 9.45, duration);
      const warp = smooth(seconds, 3.5, 4.45) * (1 - smooth(seconds, 5.65, 6.65));
      path.getPoint(u, camera.position);
      camera.position.lerp(start, 1 - launch);
      path.getPoint(Math.min(1, u + 0.019), ahead);
      direction.subVectors(ahead, camera.position).normalize();
      // Keep a stable horizon even during the steep dive through the roof.
      const yaw = Math.atan2(direction.x, -direction.z);
      camera.rotation.set(
        Math.asin(T.MathUtils.clamp(direction.y, -1, 1)) * (1 - land) + 0.055 * land,
        -T.MathUtils.lerp(yaw, Math.PI / 2, land),
        (0.12 * Math.sin(1.7 * seconds) - 0.17 * warp) * launch * (1 - land),
        "YXZ",
      );
      camera.quaternion.slerp(facing, 1 - launch);
      const fov = normalFov + 8 * launch * (1 - land) + 23 * warp;
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      sky(camera, seconds, warp);
      if (seconds >= duration) {
        began = null;
        document.body.classList.remove("sliding");
      }
    },
  };
}
