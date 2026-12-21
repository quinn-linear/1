import * as T from "three";

// The original stars fill the view out of the east window. This shell fills
// the other directions as the rider turns back toward the station.
export function flightSky(scene) {
  const sky = new T.Group();
  sky.visible = false;
  scene.add(sky);
  let seed = 2689;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const stars = [], colors = [];
  const point = new T.Vector3();
  for (let i = 0; i < 14500; i++) {
    point.setFromSphericalCoords(175, Math.acos(random() * 2 - 1), random() * Math.PI * 2);
    stars.push(point.x, point.y, point.z);
    const k = 0.2 + random() ** 3;
    colors.push(k * (0.5 + random()), k * 0.83, k);
  }
  const dots = new T.BufferGeometry();
  dots.setAttribute("position", new T.Float32BufferAttribute(stars, 3));
  dots.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  sky.add(new T.Points(dots, new T.PointsMaterial({
    vertexColors: true, fog: false, size: 0.58,
  })));

  // Paint the dust band once, not as per-pixel noise on every frame.
  const dust = document.createElement("canvas");
  dust.width = 2048;
  dust.height = 1024;
  const c = dust.getContext("2d");
  c.fillStyle = "#04061a";
  c.fillRect(0, 0, dust.width, dust.height);
  c.globalCompositeOperation = "lighter";
  for (let i = 0; i < 1500; i++) {
    const x = random() * dust.width;
    const y = 490 + 117 * Math.sin(x * Math.PI / 512) + 39 * Math.sin(x * Math.PI / 128)
      + (random() + random() - 1) * 195;
    const r = 5 + random() ** 3 * 112;
    const hue = 221 + 58 * Math.sin(x * Math.PI / 256) + random() * 40;
    for (const dx of [0, -dust.width, dust.width]) {
      if (x + dx + r < 0 || x + dx - r > dust.width) continue;
      const g = c.createRadialGradient(x + dx, y, 0, x + dx, y, r);
      g.addColorStop(0, 'hsla(' + hue + ', 88%, 62%, .094)');
      g.addColorStop(1, 'hsla(' + hue + ', 88%, 42%, 0)');
      c.fillStyle = g;
      c.fillRect(x + dx - r, y - r, 2 * r, 2 * r);
    }
  }
  const map = new T.CanvasTexture(dust);
  map.colorSpace = T.SRGBColorSpace;
  sky.add(new T.Mesh(new T.SphereGeometry(205, 48, 32),
    new T.MeshBasicMaterial({ map, side: T.BackSide, fog: false, depthWrite: false })));

  // A single draw call for the comet tails and the radial speed lines.
  // Work in view space so the vanishing point follows the banked camera.
  const count = 510;
  const data = new T.BufferGeometry();
  const seeds = [], corners = [];
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2, speed = random(), phase = random();
    for (const [s, t] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]) {
      seeds.push(angle, speed, phase, i < 5 ? i + 1 : 0);
      corners.push(s, t, 0);
    }
  }
  data.setAttribute("position", new T.Float32BufferAttribute(corners, 3));
  data.setAttribute("seed", new T.Float32BufferAttribute(seeds, 4));
  const uniforms = { time: { value: 0 }, warp: { value: 0 }, aspect: { value: 1 } };
  const trails = new T.Mesh(data, new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec4 seed;
      uniform float time, warp, aspect;
      varying vec3 tint;
      varying vec2 tail;
      void main() {
        tail = position.xy;
        vec2 dir = vec2(cos(seed.x), sin(seed.x));
        float phase = fract(seed.z + time * (.86 + seed.y));
        vec2 head = dir * (.085 + phase * phase * 2.3);
        float len = (.06 + .56 * phase) * warp;
        float width = (.003 + .008 * seed.y) * phase;
        tint = mix(vec3(.18,.72,1.), vec3(.88,.48,1.), seed.y)
             * 1.65 * warp * smoothstep(.0, .38, phase);
        if (seed.w > 0.) {
          float f = fract((time + seed.w * .72) / 3.6);
          dir = normalize(vec2(-1., -.22 - .37 * seed.y));
          head = vec2((.75 - 3. * f) * aspect, .9 - .22 * seed.w - f * 1.25);
          len = .76;
          width = .019;
          tint = vec3(1.,.85,.62) * 2.7 * smoothstep(0., .08, f) * (1. - smoothstep(.42, .6, f));
        }
        vec2 p = head - dir * len * tail.x + vec2(dir.y, -dir.x) * width * tail.y;
        gl_Position = vec4(p.x / aspect, p.y, .98, 1.);
      }`,
    fragmentShader: `
      varying vec3 tint;
      varying vec2 tail;
      void main() {
        float glow = pow(max(0., 1. - abs(tail.y)), 2.) * pow(max(0., 1. - tail.x), 2.);
        glow += .75 * exp(-45. * tail.x - 3. * tail.y * tail.y);
        gl_FragColor = vec4(tint * glow, 1.);
      }`,
  }));
  trails.frustumCulled = false;
  sky.add(trails);
  return (camera, seconds, warp) => {
    sky.visible = seconds > 0 && seconds < 10;
    sky.position.copy(camera.position);
    trails.visible = seconds > 0.55 && seconds < 8.35;
    uniforms.time.value = seconds;
    uniforms.warp.value = warp;
    uniforms.aspect.value = camera.aspect;
  };
}
