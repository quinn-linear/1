import * as T from "three";
import { placard } from "./displays.js";
const tau = Math.PI * 2;
function canvas(w, h, paint) {
  let a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  paint(a.getContext("2d"));
  let tex = new T.CanvasTexture(a);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
function space() {
  return canvas(2048, 1024, (c) => {
    c.fillStyle = "#02030c";
    c.fillRect(0, 0, 2048, 1024);
    let seed = 1729;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    function mist(x, y, r, col) {
      let g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col);
      g.addColorStop(1, "transparent");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (let i = 0; i < 250; i++) {
      let x = rand() * 2048;
      mist(
        x,
        870 - x * 0.36 + rand() * 220 - 110,
        rand() * 240 + 65,
        i % 3 ? "#405ccb16" : "#ba5df322",
      );
    }
    for (let i = 0; i < 6700; i++) {
      let x = rand() * 2048,
        y = rand() * 1024,
        r = rand() ** 6 * 2 + 0.45;
      if (r > 2.36) mist(x, y, 11, "#92bcffac");
      c.fillStyle = i % 3 ? "#e0ecff" : "#97acff";
      c.fillRect(x, y, r, r);
    }
    function planet(x, y, r, col, ring) {
      c.save();
      c.translate(x, y);
      c.rotate(-0.31);
      function arc(start) {
        for (let i = 0; i < 62; i++) {
          c.strokeStyle = "rgba(221,215,255," + rand() * 0.48 + ")";
          c.lineWidth = Math.max(1, r * 0.009);
          c.beginPath();
          c.ellipse(
            0,
            0,
            r * (1.29 + i * 0.011),
            r * (0.24 + i * 0.002),
            0,
            start,
            start + Math.PI,
          );
          c.stroke();
        }
      }
      if (ring) arc(Math.PI);
      mist(0, 0, r * 1.22, col);
      c.save();
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.clip();
      let g = c.createRadialGradient(
        -r * 0.7,
        -r * 0.68,
        0,
        -r * 0.57,
        -r * 0.68,
        r * 1.58,
      );
      g.addColorStop(0, "#fff7ec");
      g.addColorStop(0.21, col);
      g.addColorStop(0.56, "#343460");
      g.addColorStop(0.68, "#09091d");
      g.addColorStop(1, "#02030b");
      c.fillStyle = g;
      c.fillRect(-r, -r, r * 2, r * 2);
      for (let i = 0; i < 180; i++) {
        c.fillStyle = "rgba(220,204,255," + rand() * 0.057 + ")";
        c.fillRect(-r, (rand() * 2 - 1) * r, 2 * r, rand() * r * 0.038);
      }
      c.restore();
      if (ring) arc(0);
      c.restore();
    }
    planet(1250, 436, 293, "#af89ff", true);
    planet(345, 298, 90, "#6bccff", false);
    planet(1710, 800, 53, "#ff9560", false);
  });
}
function print(n) {
  return canvas(640, 920, (c) => {
    let tone = ["#b4acff", "#ffc38d", "#a7e3ff"][n];
    c.fillStyle = "#090912";
    c.fillRect(0, 0, 640, 920);
    c.strokeStyle = tone;
    for (let j = 0; j < 34; j++) {
      c.beginPath();
      c.ellipse(324, 440, 265 - j * 3, 77 + j * 2, j * 0.038 + n, 0, tau);
      c.stroke();
    }
    c.fillStyle = tone;
    c.font = "600 105px system-ui";
    c.fillText("Orbit", 38, 126);
    c.font = "26px monospace";
    c.fillText("LINEAR    /    0" + (n + 1), 43, 177);
    c.fillText(
      ["THE SPACE BETWEEN", "SYSTEMS IN MOTION", "THE NEXT HORIZON"][n],
      42,
      850,
    );
    c.fillRect(45, 880, 550, 2);
  });
}
export function observatory(scene, box, panel, walls) {
  let basic = (color) => new T.MeshBasicMaterial({ color });
  function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
    let obj = new T.Mesh(geo, mat);
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  let glow = canvas(256, 256, (c) => {
    let g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "white");
    g.addColorStop(0.5, "#ffffff61");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  function halo(parent, color, size) {
    let s = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    s.scale.setScalar(size);
    parent.add(s);
    return s;
  }
  let clock = { value: 0 },
    morph = { value: 0 };
  let orb = mesh(
    scene,
    new T.SphereGeometry(1.65, 80, 48),
    new T.ShaderMaterial({
      uniforms: { clock, morph },
      vertexShader:
        " uniform float morph; uniform float clock; varying vec3 p; void main(){p=position/1.65;vec3 q=position*(1.+.023*sin(p.y*9.+clock*2.+p.x*3.)*(1.-morph)); q.z*=1.-.96*morph;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}",
      fragmentShader:
        "uniform float clock; uniform float morph; varying vec3 p; void main(){float u=p.x+p.y; float band=fract((u+.10)*3.1); if(u<-.10&&band>1.-.34*morph)discard; float f=sin(12.*p.y+5.*sin(4.*p.x+clock)+clock*2.+p.z*9.);vec3 col=mix(vec3(.72,.79,1.),vec3(1.),.63+.34*f);gl_FragColor=vec4(mix(col,vec3(1.),morph),1.);}",
    }),
    0,
    3.52,
    0,
  );
  let aura = halo(scene, 0x9cafff, 8.2);
  aura.position.copy(orb.position);
  function ring(parent, r, t, col) {
    return mesh(parent, new T.TorusGeometry(r, t, 8, 80), basic(col));
  }
  for (let radius of [1.78, 2.02, 2.14]) {
    let r = ring(scene, radius, 0.025, 0xb2baff);
    r.rotation.x = Math.PI / 2;
    r.position.y = 0.04;
  }
  let sky = panel(20.57, 3.7, 14, 12.6, 6.25, -Math.PI / 2, space());
  sky.material.fog = false;
  for (let z of [7.65, 10.1, 17.9, 20.35])
    box(20.46, 3.7, z, 0.19, 6.6, 0.135, "#545978");
  for (let y of [0.56, 6.87]) box(20.38, y, 14, 0.22, 0.13, 12.8, "#bcc8ff");
  for (let [x, z, a, n] of [
    [-6.68, 5, Math.PI / 2, 0],
    [6.68, 5, -Math.PI / 2, 2],
    [-6.68, -5, Math.PI / 2, 1],
    [6.68, -5, -Math.PI / 2, 0],
    [-5, 6.68, Math.PI, 2],
    [5, 6.68, Math.PI, 1],
  ])
    panel(x, 2.64, z, 2.45, 3.52, a, print(n));
  let stool = new T.Group();
  scene.add(stool);
  stool.position.set(Math.random() < 0.5 ? -4.3 : 4.3, 0, 3.9);
  mesh(
    stool,
    new T.CylinderGeometry(0.39, 0.39, 0.11, 36),
    basic(0xeec997),
    0,
    0.56,
  );
  for (let i = 0; i < 3; i++) {
    let a = (tau * i) / 3;
    let leg = mesh(
      stool,
      new T.BoxGeometry(0.082, 0.56, 0.115),
      basic(0xc49668),
      Math.cos(a) * 0.31,
      0.275,
      Math.sin(a) * 0.31,
    );
    leg.rotation.y = -a;
    leg.rotateZ(0.12);
  }
  // A domed walkable observation deck with concentric inlaid steps.
  for (let j = 0; j < 9; j++) {
    let r = 4.5 - j * 0.35,
      h = (j + 1) * 0.15;
    mesh(
      scene,
      new T.CylinderGeometry(r, r, 0.15, 64),
      basic(j % 2 ? 0x34394b : 0x242939),
      14,
      h - 0.075,
      12,
    );
    let lip = ring(scene, r, 0.022, j % 3 === 0 ? 0x93d9ff : 0x555e77);
    lip.rotation.x = Math.PI / 2;
    lip.position.set(14, h, 12);
  }
  let engine = new T.Group();
  scene.add(engine);
  engine.position.set(18.2, 3.1, 18.1);
  engine.rotation.y = -2.4;
  walls.push([16.25, 20.2, 16.15, 20.1]);
  let core = mesh(engine, new T.IcosahedronGeometry(0.78, 3), basic(0xffd17c)),
    heat = halo(engine, 0xff730e, 6);
  heat.position.z = 0.92;
  let flare = halo(engine, 0xffecb4, 1.94);
  flare.position.z = 0.87;
  let rotors = [];
  for (let j = 0; j < 4; j++) {
    let r = 1.02 + j * 0.33,
      rotor = ring(engine, r, 0.072, j % 2 ? 0x727c9a : 0xd5934e);
    rotor.rotation.y = (j - 1.5) * 0.43;
    rotors.push(rotor);
    ring(rotor, r + 0.1, 0.019, 0xffca77);
    let teeth = new T.InstancedMesh(
        new T.BoxGeometry(0.14, 0.21, 0.23),
        basic(j % 2 ? 0xffaf5d : 0x8994ac),
        32,
      ),
      dummy = new T.Object3D();
    for (let k = 0; k < 32; k++) {
      let a = (tau * k) / 32;
      dummy.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      dummy.rotation.z = a;
      dummy.updateMatrix();
      teeth.setMatrixAt(k, dummy.matrix);
    }
    rotor.add(teeth);
  }
  for (let s of [-1, 1])
    for (let j = 0; j < 4; j++) {
      let x = s * (1.52 + 0.19 * j);
      let pipe = new T.CatmullRomCurve3([
        new T.Vector3(x, -3, 0.5),
        new T.Vector3(x, -1.8, 0.6),
        new T.Vector3(x * 1.16, -0.65, -0.1),
        new T.Vector3(x * 0.82, 0.2, -0.6),
        new T.Vector3(x * 0.9, 1.95, -0.72),
        new T.Vector3(x * 0.45, 2.35, -0.55),
      ]);
      mesh(
        engine,
        new T.TubeGeometry(pipe, 30, 0.077, 7, false),
        basic(j === 1 ? 0xff964a : 0x545d76),
      );
    }
  panel(
    16.55,
    0.83,
    16.45,
    3.3,
    0.62,
    -2.4,
    placard("Sun Engine", "#ffc48f", "ORBIT    /    POWER CORE"),
  );
  return function animate(t, count, cam) {
    clock.value = t;
    morph.value = T.MathUtils.smoothstep(Math.sin(t * 0.68), -0.45, 0.48);
    orb.lookAt(cam);
    engine.visible = cam.x > 3 && cam.z > 3;
    aura.material.opacity = 0.92 - morph.value * 0.77;
    heat.material.opacity = 0.34 + count * 0.075 + 0.05 * Math.sin(t * 3);
    core.scale.setScalar(0.8 + count * 0.04 + 0.035 * Math.sin(t * 4));
    rotors.forEach((r, j) => {
      r.rotation.z = t * (j % 2 ? 1 : -1) * (0.24 + count * 0.04);
      r.rotation.x = Math.sin(t * 0.45 + j) * 0.56;
    });
    if (count === 8) core.material.color.setHex(0xfff6d7);
  };
}
export function height(x, z) {
  return (
    Math.min(
      9,
      Math.max(0, Math.ceil((4.5 - Math.hypot(x - 14, z - 12)) / 0.35)),
    ) * 0.15
  );
}
