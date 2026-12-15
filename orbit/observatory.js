import { exterior } from "./exterior.js";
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
  const moveSky = exterior(scene);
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
  engine.position.set(-30.5, 3.35, 14);
  engine.rotation.y = Math.PI / 2;
  walls.push([-33.45, -27.65, 11.1, 16.9]);
  // Anchored machine bed and overhead return manifold.
  for (let h of [0.18, 0.46, 6.53, 6.85]) {
    box(-30.5, h, 14, 5.8, 0.3, 6.4, "#303548");
    box(-27.56, h, 14, 0.1, 0.055, 6.12, "#ffb679");
  }
  const indicators = [];
  for (let s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      let x = -26.7 - j * 1.86,
        z = 14 + s * 5.65;
      box(x, 3.5, z, 1.66, 7, 1.58, "#242735", true);
      box(x, 3.45, z - s * 0.82, 1.48, 5.86, 0.14, "#0e1019");
      for (let k = 0; k < 12; k++)
        box(
          x,
          1.15 + k * 0.39,
          z - s * 0.93,
          1.21,
          0.18,
          0.12,
          k % 4 ? "#393f56" : "#6d799e",
        );
      let led = mesh(
        scene,
        new T.BoxGeometry(1.28, 0.13, 0.14),
        basic(0x687492),
        x,
        5.98,
        z - s * 0.96,
      );
      indicators.push(led);
      box(x, 6.66, 14, 0.19, 0.25, 10.2, "#444c65");
    }
    for (let j = 0; j < 3; j++) {
      let z = 14 + s * (1.32 + j * 0.25);
      box(-23, 0.037, z, 9, 0.065, 0.15, "#343c5c");
      box(-23, 0.077, z, 9, 0.025, 0.043, j === 1 ? "#ffc27a" : "#91baff");
      box(-30.5, 3.5, 14 + s * (2.65 + j * 0.23), 0.43, 6.85, 0.16, "#636c89");
    }
    for (let k = 0; k < 15; k++)
      box(-21.4 - k * 0.43, 0.025, 14 + s * 2.2, 0.25, 0.035, 0.26, "#868fac");
    for (let j = 0; j < 3; j++) {
      let curve = new T.CatmullRomCurve3([
        new T.Vector3(-24 - j * 0.4, 0.1, 14 + s * (1.32 + j * 0.25)),
        new T.Vector3(-27.4, 0.22, 14 + s * (1.32 + j * 0.25)),
        new T.Vector3(-28, 1.2, 14 + s * 2.38),
        new T.Vector3(-30.5, 3.4, 14 + s * 2.56),
        new T.Vector3(-31.5, 5.9, 14 + s * 2.64),
        new T.Vector3(-31 - j, 6.45, 14 + s * 5.6),
      ]);
      mesh(
        scene,
        new T.TubeGeometry(curve, 36, 0.083, 8, false),
        basic([0x687694, 0xffad62, 0xa6ceff][j]),
      );
    }
  }
  for (let j = 0; j < 3; j++) {
    let race = ring(
      engine,
      2.52 + j * 0.12,
      0.047,
      j === 1 ? 0xc2ccff : 0x566380,
    );
    race.position.z = -0.6 - j * 0.15;
  }
  let pulses = new T.InstancedMesh(
      new T.BoxGeometry(0.38, 0.08, 0.12),
      basic(0xffe7b5),
      16,
    ),
    cursor = new T.Object3D();
  pulses.frustumCulled = false;
  scene.add(pulses);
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
    -27.44,
    6.32,
    14,
    4.6,
    0.86,
    Math.PI / 2,
    placard("Sync Engine", "#ffd19d", "WEB    /    CHANGE STREAM"),
  );
  return function animate(t, count, cam) {
    clock.value = t;
    morph.value = T.MathUtils.smoothstep(Math.sin(t * 0.68), -0.45, 0.48);
    orb.lookAt(cam);
    moveSky(t, cam);
    engine.visible = cam.x < -7 && cam.z > 3;
    for (let [j, led] of indicators.entries())
      led.material.color.setHex(j < count ? 0x64ffca : 0x65739a);
    for (let j = 0; j < 16; j++) {
      let d = (t * (1.5 + count * 0.16) + j * 1.14) % 9;
      cursor.position.set(
        -18.5 - (j < 8 ? d : 9 - d),
        0.12,
        14 + (j < 8 ? -1 : 1) * 1.57,
      );
      cursor.updateMatrix();
      pulses.setMatrixAt(j, cursor.matrix);
    }
    pulses.instanceMatrix.needsUpdate = true;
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
