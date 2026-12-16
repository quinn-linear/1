import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const { sin, cos, PI, exp, pow, abs } = Math,
  tau = 2 * PI,
  V = T.Vector3;
// Closed swept surfaces keep the carving dimensional from the side and behind.
export function angel() {
  const parts = [];
  let head = false;
  function add(g, tone = 1) {
    if (head) {
      g.translate(0, -1.96, 0)
        .rotateX(0.19)
        .rotateY(0.095)
        .translate(0, 1.96, 0.014);
    }
    if (!g.index) throw Error("Expected indexed sculpture");
    g.deleteAttribute("uv");
    let p = g.attributes.position,
      col = new Float32Array(p.count * 3);
    for (let j = 0; j < p.count; j++) {
      let x = p.getX(j),
        y = p.getY(j),
        z = p.getZ(j),
        k = tone * (1 + 0.032 * sin(25 * x + 9 * z) * cos(21 * y - 11 * x));
      col.set([k, k, k], 3 * j);
    }
    g.setAttribute("color", new T.BufferAttribute(col, 3));
    parts.push(g);
  }
  function patch(m, n, fn, tone = 1, reverse = false) {
    let p = [],
      idx = [];
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= m; i++) {
        p.push(...fn(i / m, j / n));
        if (i < m && j < n) {
          let a = i + (m + 1) * j,
            b = a + 1,
            c = a + m + 1,
            d = c + 1;
          idx.push(...(reverse ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
        }
      }
    let g = new T.BufferGeometry();
    g.setIndex(idx);
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    add(g, tone);
  }
  function oval(x, y, z, w, h, d, tilt = 0, tone = 1) {
    add(
      new T.SphereGeometry(1, 12, 8)
        .scale(w, h, d)
        .rotateZ(tilt)
        .translate(x, y, z),
      tone,
    );
  }
  function cord(points, r, tone = 1, steps = 10) {
    let curve = new T.CatmullRomCurve3(points.map((p) => new V(...p)));
    add(new T.TubeGeometry(curve, steps, r, 6), tone);
  }
  function profile(rows, y) {
    let k = 1;
    while (k < rows.length - 1 && rows[k][0] < y) k++;
    let a = rows[k - 1],
      b = rows[k],
      t = (y - a[0]) / (b[0] - a[0]);
    return a.slice(1).map((v, j) => v + (b[j + 1] - v) * t);
  }
  const dress = [
    [0, 0.4, 0.32],
    [0.044, 0.445, 0.38],
    [0.12, 0.416, 0.348],
    [0.4, 0.346, 0.28],
    [0.92, 0.305, 0.236],
    [1.14, 0.295, 0.222],
    [1.33, 0.235, 0.184],
    [1.42, 0.247, 0.187],
    [1.62, 0.322, 0.23],
    [1.77, 0.333, 0.178],
    [1.82, 0.268, 0.15],
    [1.88, 0.114, 0.106],
  ];
  patch(100, 62, (u, v) => {
    let a = u * tau,
      y = v * 1.88,
      [w, d] = profile(dress, y),
      fold = 16 * a + 2.4 * sin(1.93 * y + a) + 0.9 * cos(3 * a - y),
      k =
        1 +
        0.078 * sin(fold) +
        0.028 * sin(2 * fold + 0.7) +
        0.039 * cos(7 * a + 3 * y),
      front = Math.max(0, cos(a));
    let sag =
      0.022 *
      sin(56 * y + 9 * front + sin(a) * 4) *
      front *
      exp(-((y - 1.58) ** 2) / 0.024);
    return [
      w * sin(a) * k + 0.036 * sin(y * 3.1),
      y,
      d * cos(a) * k + sag + 0.035 * sin(y * 4) * front,
    ];
  });
  for (let j = 0; j < 4; j++) {
    let path = [];
    for (let n = 0; n <= 12; n++) {
      let t = n / 12,
        a = (t - 0.5) * 2.38;
      path.push([
        0.31 * sin(a) - 0.02,
        1.808 - 0.135 * cos(a) - j * 0.042 + 0.047 * sin(a),
        0.198 * cos(a) + 0.058 + j * 0.009,
      ]);
    }
    cord(path, 0.019 - j * 0.001, 0.91 + j * 0.023, 18);
  }
  for (let j = 0; j < 3; j++) {
    let line = [];
    for (let n = 0; n <= 24; n++) {
      let a = (n * tau) / 24;
      line.push([
        0.249 * sin(a) - 0.028,
        1.31 + j * 0.023 + 0.029 * sin(a + 0.5),
        0.205 * cos(a),
      ]);
    }
    cord(line, 0.016, 0.91, 28);
  }
  for (let j = 0; j < 5; j++)
    cord(
      [
        [-0.23, 1.36 - j * 0.022, 0.102],
        [-0.21 + j * 0.035, 1.15 - j * 0.039, 0.197],
        [0.03 + j * 0.032, 0.89 - j * 0.054, 0.24],
        [0.23, 0.79 - j * 0.073, 0.17],
        [0.297, 0.98 - j * 0.093, 0.072],
      ],
      0.022,
      0.88 + 0.025 * j,
      15,
    );
  oval(0, 1.904, 0, 0.109, 0.18, 0.116);
  head = true;
  const skull = [
    [1.939, 0.01, 0.012, 0.141],
    [1.951, 0.063, 0.07, 0.111],
    [1.989, 0.105, 0.121, 0.075],
    [2.04, 0.138, 0.157, 0.046],
    [2.115, 0.157, 0.183, 0.023],
    [2.19, 0.163, 0.187, 0.019],
    [2.26, 0.149, 0.169, 0.015],
    [2.31, 0.107, 0.13, 0.007],
    [2.342, 0.003, 0.003, 0],
  ];
  function relief(x, y) {
    let a = abs(x),
      bulge = (dx, dy, w, h) =>
        exp(-(((a - dx) / w) ** 2 + ((y - dy) / h) ** 2));
    return (
      0.026 * bulge(0.085, 2.083, 0.044, 0.035) -
      0.021 * bulge(0.065, 2.138, 0.045, 0.024) +
      0.016 * bulge(0.064, 2.17, 0.051, 0.015) +
      0.042 * bulge(0, 2.115, 0.019, 0.056) +
      0.05 * bulge(0, 2.077, 0.024, 0.019) +
      0.018 * bulge(0.021, 2.074, 0.014, 0.011) +
      0.014 * bulge(0, 2.026, 0.047, 0.022) +
      0.019 * bulge(0, 1.977, 0.051, 0.022)
    );
  }
  function face(x, y) {
    let [w, d, o] = profile(skull, y);
    return o + d * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) + relief(x, y);
  }
  patch(84, 64, (u, v) => {
    let a = u * tau,
      y = 1.939 + 0.403 * v,
      [w, d, o] = profile(skull, y),
      x = w * sin(a);
    return [x, y, o + d * cos(a) + relief(x, y) * Math.max(0, cos(a))];
  });
  for (let s of [-1, 1]) {
    for (let [y0, dy, r, tone] of [
      [2.132, -0.007, 0.0038, 0.48],
      [2.138, -0.006, 0.005, 1.06],
      [2.161, 0.009, 0.005, 0.86],
    ]) {
      let pts = [];
      for (let j = 0; j <= 8; j++) {
        let t = j / 8,
          x = s * (0.03 + 0.076 * t),
          y = y0 + dy * sin(t * PI) + 0.005 * t;
        pts.push([x, y, face(x, y) + 0.002]);
      }
      cord(pts, r, tone);
    }
    oval(s * 0.018, 2.066, face(0.018, 2.066), 0.006, 0.003, 0.003, 0, 0.46);
    oval(0.15 * s, 2.092, 0, 0.028, 0.047, 0.025);
    for (let j = 0; j < 7; j++) {
      let q = j / 6;
      cord(
        [
          [s * 0.008, 2.309, 0.105],
          [s * 0.056, 2.332, 0.104 - q * 0.106],
          [s * (0.121 + 0.036 * q), 2.278, 0.14 - q * 0.19],
          [s * 0.162, 2.213, 0.084 - q * 0.14],
          [s * 0.169, 2.168, 0.04 - q * 0.09],
        ],
        0.014 + 0.004 * sin(j),
        0.79 + 0.025 * j,
        15,
      );
    }
    for (let j = 0; j < 6; j++) {
      let line = [];
      for (let k = 0; k <= 17; k++) {
        let t = k / 17;
        line.push([
          s * (0.158 + 0.034 * sin(10 * t + j * 0.9) + t * 0.049),
          2.22 - t * (0.4 + j * 0.017),
          0.086 - 0.042 * j + 0.032 * cos(10 * t + j) - 0.03 * t,
        ]);
      }
      cord(line, 0.026, 0.8 + 0.036 * (j % 3), 18);
    }
  }
  for (let [y0, r, tone] of [
    [2.028, 0.005, 0.95],
    [2.022, 0.0026, 0.49],
    [2.016, 0.0054, 1],
  ]) {
    let path = [];
    for (let k = -8; k <= 8; k++) {
      let x = k * 0.005,
        y = y0 + 0.003 * cos(x * 117 + PI) + 0.002 * (x / 0.04) ** 2;
      path.push([x, y, face(x, y) + 0.001]);
    }
    cord(path, r, tone, 16);
  }
  oval(0, 2.197, -0.046, 0.184, 0.174, 0.172, 0, 0.79);
  head = false;
  for (let s of [-1, 1]) {
    // Pooled sleeves, inset cuffs, palms and individually carved fingers.
    cord(
      [
        [s * 0.276, 1.72, 0],
        [s * 0.358, 1.58, 0.032],
        [s * 0.373, 1.365, 0.12],
        [s * 0.278, 1.334, 0.212],
        [s * 0.135, 1.481, 0.319],
      ],
      0.098,
      0.98,
      18,
    );
    for (let j = 0; j < 4; j++)
      cord(
        [
          [s * (0.265 + j * 0.021), 1.775 - j * 0.014, 0.051],
          [s * (0.36 + j * 0.023), 1.635 - j * 0.05, 0.122],
          [s * (0.382 + j * 0.017), 1.425 - j * 0.044, 0.19],
          [s * 0.318, 1.319 - j * 0.037, 0.23],
          [s * 0.211, 1.393 - j * 0.012, 0.283],
        ],
        0.035,
        0.94 - j * 0.035,
        14,
      );
    for (let j = 0; j < 2; j++) {
      let g = new T.TorusGeometry(0.101, 0.012, 6, 24);
      g.rotateX(-1.1)
        .rotateZ(s * 0.77)
        .translate(
          s * (0.146 + j * 0.022),
          1.477 - j * 0.019,
          0.315 - j * 0.015,
        );
      add(g, 0.89);
    }
    oval(s * 0.081, 1.549, 0.355, 0.058, 0.119, 0.056, -s * 0.56);
    for (let k = 0; k < 4; k++) {
      let z = 0.324 + 0.022 * k;
      cord(
        [
          [s * 0.061, 1.593, z],
          [s * 0.029, 1.66, z + 0.014],
          [s * 0.01, 1.737 - 0.009 * abs(k - 1), z + 0.021],
        ],
        0.012,
        0.96 - 0.027 * k,
        7,
      );
    }
    cord(
      [
        [s * 0.109, 1.513, 0.389],
        [s * 0.076, 1.576, 0.417],
        [s * 0.034, 1.627, 0.407],
      ],
      0.019,
    );
    // Three offset ranks: long primary blades, shorter secondaries and coverts.
    for (let row = 0; row < 3; row++)
      for (let j = 0; j < 13 - row; j++) {
        let f = j / (12 - row),
          rise = 1 - f,
          root = 0.2 + 0.22 * f,
          span = 0.43 + 0.61 * sin(f * 1.79 + 0.18) - row * 0.149,
          tip = 2.985 - 1.92 * pow(f, 1.25) - 0.17 * row,
          base = 1.49 - 0.42 * f + 0.062 * row;
        let width = (0.124 - row * 0.013) * (1 + 0.13 * sin(j));
        patch(
          10,
          15,
          (u, v) => {
            let a = u * tau,
              sh = pow(Math.max(0.00001, sin(PI * v)), 0.58),
              sweep = sin(v * PI),
              X = root + span * v + 0.19 * rise * sweep,
              Y = base + (tip - base) * v + 0.22 * sweep,
              dx = span + 0.19 * rise * PI * cos(v * PI),
              dy = tip - base + 0.22 * PI * cos(v * PI),
              l = Math.hypot(dx, dy),
              r = width * sh * cos(a);
            return [
              s * (X - (r * dy) / l),
              Y + (r * dx) / l,
              -0.233 +
                row * 0.067 -
                0.081 * sweep +
                0.041 * f +
                0.048 * sh * sin(a) +
                0.032 * sh * pow(abs(sin(a)), 12),
            ];
          },
          0.82 + row * 0.069 + 0.021 * sin(j * 7),
          s === -1,
        );
      }
  }
  const geo = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return geo;
}

// Approximate ambient occlusion once, using the carved surface as a depth field.
function shadeRecesses(geo) {
  const p = geo.attributes.position,
    c = geo.attributes.color,
    n = geo.attributes.normal,
    N = 176,
    depth = new Float32Array(N * N),
    ao = new Float32Array(p.count),
    addr = new Int32Array(p.count),
    z = new Float32Array(p.count);
  let dirs = [
    [0, 0.3, 1],
    [0, 0.95, 0.31],
    [0.82, 0.42, 0.46],
    [-0.82, 0.42, 0.46],
    [0.48, 0.8, -0.5],
    [-0.48, 0.8, -0.5],
    [0, 0, -1],
  ];
  for (let dir of dirs) {
    let forward = new V(...dir).normalize(),
      right = new V().crossVectors(forward, new V(0, 1, 0)).normalize(),
      up = new V().crossVectors(right, forward),
      q = new V();
    depth.fill(-10);
    for (let j = 0; j < p.count; j++) {
      q.fromBufferAttribute(p, j);
      q.y -= 1.5;
      let x = Math.floor(N * 0.5 + q.dot(right) * 40),
        y = Math.floor(N * 0.5 + q.dot(up) * 40),
        k = x + y * N;
      z[j] = q.dot(forward);
      addr[j] = k;
      depth[k] = Math.max(depth[k], z[j]);
    }
    for (let j = 0; j < p.count; j++) {
      if (q.fromBufferAttribute(n, j).dot(forward) < -0.05) continue;
      let k = addr[j],
        d =
          Math.max(
            depth[k],
            depth[k - 1],
            depth[k + 1],
            depth[k - N],
            depth[k + N],
          ) - z[j];
      if (d > 0.037) ao[j] += Math.min(1, (d - 0.037) * 18);
    }
  }
  for (let j = 0; j < p.count; j++) {
    let k = Math.max(0.55, 1 - 0.111 * ao[j]);
    c.setXYZ(j, k * c.getX(j), k * c.getY(j), k * c.getZ(j));
  }
}
export function limestone(geometry) {
  shadeRecesses(geometry);
  let seed = 3941;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pixels = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = 255 * rand();
    pixels[i + 1] = 255 * rand();
    pixels[i + 2] = 255 * rand();
    pixels[i + 3] = 255;
  }
  let map = new T.DataTexture(pixels, 256, 256);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return new T.ShaderMaterial({
    uniforms: { grain: { value: map } },
    vertexShader: `varying vec3 P,N,C;attribute vec3 color;varying float side;
void main(){P=position;N=normal;C=color;side=sign(modelMatrix[3].x);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D grain;varying vec3 P,N,C;varying float side;
void main(){vec3 n=normalize(N);vec2 uv=P.xy+P.z*vec2(.51,.23)+side*.311;vec3 grainy=texture2D(grain,uv*1.63).rgb;float stone=texture2D(grain,uv*.017).g*.62+texture2D(grain,uv*.062).b*.26+texture2D(grain,uv*.24).r*.12;float weather=smoothstep(.46,.8,stone);float sediment=1.-smoothstep(.02,.6,P.y);float streak=smoothstep(.6,.92,texture2D(grain,uv*vec2(.151,.009)).b);float wear=clamp(.50*weather+.16*streak+.3*sediment+.16*max(0.,-n.y),0.,1.);vec3 rock=mix(vec3(.73,.63,.49),vec3(.25,.185,.118),wear);rock=mix(rock,vec3(.145,.157,.101),smoothstep(.64,.89,stone)*(.19+.55*sediment));float pits=smoothstep(.83,.97,grainy.r);rock*=1.+.21*(grainy.g-.5)-.31*pits;n=normalize(n+(grainy-.5)*.10);float light=max(0.,dot(n,normalize(vec3(-side*.65,.91,.66))));float rim=max(0.,dot(n,normalize(vec3(side*.68,.34,-.74))));float bounced=max(0.,dot(n,normalize(vec3(side*.49,-.82,.51))));vec3 lighting=vec3(.22,.235,.27)+light*vec3(.91,.84,.75)+rim*vec3(.55,.58,.72)+bounced*vec3(.19,.125,.07);gl_FragColor=vec4(rock*lighting*C,1.);
#include <colorspace_fragment>
}`,
  });
}
