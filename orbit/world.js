import * as T from "three";
const tau = Math.PI * 2,
  cos = Math.cos,
  sin = Math.sin;
export function arena(names) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(66, 1, 0.05, 160),
    renderer = new T.WebGLRenderer({ antialias: true });
  document.body.append(renderer.domElement);
  scene.background = new T.Color(0x101630);
  scene.fog = new T.FogExp2(0x222949, 0.023);
  scene.add(new T.HemisphereLight(0xe3ecff, 0x5557ac, 1.65));
  const sun = new T.DirectionalLight(0xaecaff, 2);
  sun.position.set(8, 13, -7);
  scene.add(sun);
  function resize() {
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        1.5,
        Math.sqrt(1500000 / (innerWidth * innerHeight)),
      ),
    );
    renderer.setSize(innerWidth, innerHeight);
  }
  resize();
  addEventListener("resize", resize);
  function mesh(parent, geo, mat, x, y, z) {
    let o = new T.Mesh(geo, mat);
    parent.add(o);
    o.position.set(x, y, z);
    return o;
  }
  const steel = new T.MeshStandardMaterial({
      color: 0x252b42,
      metalness: 0.53,
      roughness: 0.34,
    }),
    black = new T.MeshStandardMaterial({ color: 0x0c1020 }),
    lit = (color) => new T.MeshBasicMaterial({ color }),
    ice = lit(0xb2cbff),
    cube = new T.BoxGeometry();
  function box(p, m, x, y, z, w, h, d) {
    let o = mesh(p, cube, m, x, y, z);
    o.scale.set(w, h, d);
    return o;
  }
  function ring(p, r, y, m, t = 0.03) {
    let o = mesh(p, new T.TorusGeometry(r, t, 6, 96), m, 0, y, 0);
    o.rotation.x = Math.PI / 2;
    return o;
  }
  function group(a, r) {
    let g = new T.Group();
    scene.add(g);
    g.position.set(sin(a) * r, 0, -cos(a) * r);
    g.rotation.y = -a;
    return g;
  }
  const surface = document.createElement("canvas");
  surface.width = surface.height = 128;
  let ctx = surface.getContext("2d"),
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "#fff");
  grad.addColorStop(0.25, "#ffffff64");
  grad.addColorStop(1, "#ffffff00");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  let glow = new T.CanvasTexture(surface);
  function flare(p, color, x, y, z, size) {
    let o = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    o.position.set(x, y, z);
    o.scale.setScalar(size);
    p.add(o);
    return o;
  }
  mesh(scene, new T.CylinderGeometry(23, 23, 1, 96), black, 0, -0.5, 0);
  const grid = new T.GridHelper(40, 40, 0x465173, 0x232b45);
  grid.position.y = 0.009;
  scene.add(grid);
  for (let r of [2, 2.2, 10, 10.1, 16, 18, 19.9, 20.2])
    ring(scene, r, 0.015, r === 20.2 ? ice : steel, 0.045);
  for (let j = 0; j < 64; j++) {
    let g = group((j * tau) / 64, 21);
    box(g, steel, 0, 0.45, 0, 2, 1, 1.5);
    box(g, ice, 0, 0.95, 0, 1.94, 0.034, 0.12);
    if (j % 4 === 2) {
      box(g, steel, 0, 7, 0, 1.4, 14, 2);
      box(g, ice, 0, 7, 1.02, 0.07, 11, 0.04);
      box(g, steel, 0, 14, 3, 1.4, 0.8, 8).rotation.x = 0.16;
    }
    let tower = group(j * 2.4, 34 + (j % 9) * 2),
      h = 6 + 19 * (0.5 + 0.5 * cos(j * 43));
    box(tower, black, 0, h / 2, 0, 4, h, 5);
    box(tower, steel, 0, h, 0, 3, 0.6, 4);
    box(tower, ice, -1.7, h * 0.65, 2.52, 0.06, h * 0.65, 0.06);
  }
  for (let r of [12, 12.3, 18, 20])
    ring(scene, r, 13, r === 12.3 ? ice : steel, r === 12.3 ? 0.06 : 0.35);
  let stars = [];
  for (let i = 0; i < 1900; i++)
    stars.push(
      Math.random() * 130 - 65,
      Math.random() * 50,
      Math.random() * 130 - 65,
    );
  scene.add(
    new T.Points(
      new T.BufferGeometry().setAttribute(
        "position",
        new T.Float32BufferAttribute(stars, 3),
      ),
      new T.PointsMaterial({ color: 0xc0d4ff, size: 0.057 }),
    ),
  );
  const gates = names.map((name, i) => {
    let a = (i * tau) / names.length,
      g = group(a, 14),
      color = [
        0x9d91ff, 0x62eaff, 0xffab81, 0xf587d9, 0x7aaaff, 0xffd683, 0x79f4df,
        0xb895ff,
      ][i],
      neon = lit(color);
    mesh(g, new T.CylinderGeometry(2.85, 3, 0.32, 64), steel, 0, 0.14, 0);
    ring(g, 2.78, 0.32, neon, 0.045);
    mesh(g, new T.TorusGeometry(2.3, 0.29, 10, 80), steel, 0, 2.48, 0);
    mesh(g, new T.TorusGeometry(2.3, 0.065, 8, 80), neon, 0, 2.48, 0.29);
    let core = mesh(
      g,
      new T.OctahedronGeometry(0.69),
      new T.MeshBasicMaterial({ color, wireframe: true }),
      0,
      2,
      0,
    );
    flare(g, color, 0, 2, 0, 5);
    for (let s of [-1, 1]) {
      box(g, steel, s * 2.7, 1.25, 0, 0.5, 2.5, 0.8);
      box(g, neon, s * 2.7, 1.25, 0.41, 0.08, 2, 0.05);
      box(g, neon, s * 0.74, 0.025, 7.5, 0.045, 0.026, 9);
      flare(g, color, s * 2.2, 1, 0.4, 1.9);
    }
    let label = document.createElement("canvas");
    label.width = 768;
    label.height = 144;
    let c = label.getContext("2d");
    c.fillStyle = "#101326";
    c.fillRect(0, 0, 768, 144);
    c.textAlign = "center";
    c.font = "bold 64px sans-serif";
    c.fillStyle = "white";
    c.fillText("0" + (i + 1) + "   " + name, 384, 95);
    let map = new T.CanvasTexture(label);
    map.colorSpace = T.SRGBColorSpace;
    let sign = new T.Sprite(new T.SpriteMaterial({ map }));
    sign.position.set(0, 5.55, 0);
    sign.scale.set(6.6, 1.24, 1);
    g.add(sign);
    let path = box(g, neon, 0, 0.022, 7.5, 0.18, 0.03, 9);
    path.visible = false;
    return { g, core, neon, path, name };
  });
  let bot = new T.Group();
  cam.add(bot);
  scene.add(cam);
  bot.position.set(0.58, -0.24, -1.45);
  mesh(
    bot,
    new T.IcosahedronGeometry(0.103, 1),
    new T.MeshStandardMaterial({ color: 0x999eff, flatShading: true }),
    0,
    0,
    0,
  );
  box(bot, black, 0, 0, 0.092, 0.159, 0.061, 0.044);
  for (let x of [-0.035, 0.035])
    box(bot, ice, x, 0, 0.117, 0.017, 0.031, 0.006);
  ring(bot, 0.129, -0.06, ice, 0.004);
  flare(bot, 0x635aff, 0, 0, -0.1, 0.55);
  let yaw = 0,
    pitch = 0,
    keys = {},
    drag = null,
    cv = renderer.domElement;
  cam.position.set(0, 1.68, 1);
  cam.rotation.order = "YXZ";
  cv.onpointerdown = (e) => {
    cv.setPointerCapture(e.pointerId);
    drag = e.pointerId;
  };
  cv.onpointermove = (e) => {
    if (drag === e.pointerId) {
      yaw += e.movementX * 0.005;
      pitch = T.MathUtils.clamp(pitch - e.movementY * 0.004, -0.68, 0.75);
    }
  };
  cv.onlostpointercapture = () => (drag = null);
  addEventListener("keydown", (e) => {
    if (!document.querySelector("dialog").open) keys[e.key.toLowerCase()] = 1;
  });
  addEventListener("keyup", (e) => (keys[e.key.toLowerCase()] = 0));
  onblurReset();
  function onblurReset() {
    addEventListener("blur", () => (keys = {}));
  }
  for (let b of document.querySelectorAll("[data-k]")) {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      keys[b.dataset.k] = 1;
    };
    b.onlostpointercapture = () => (keys[b.dataset.k] = 0);
  }
  let radar = document.querySelector("#map").getContext("2d"),
    pos = cam.position;
  function face(i) {
    let p = gates[i].g.position;
    yaw = Math.atan2(p.x - pos.x, pos.z - p.z);
    pitch = 0;
  }
  function tick(t, dt, paused, target, done) {
    if (paused) keys = {};
    yaw += ((keys.arrowright || 0) - (keys.arrowleft || 0)) * dt * 2;
    let f = (keys.w || keys.arrowup || 0) - (keys.s || keys.arrowdown || 0),
      s = (keys.d || 0) - (keys.a || 0),
      v = (dt * (keys.shift ? 10 : 5.6)) / Math.max(1, Math.hypot(s, f));
    pos.x += (sin(yaw) * f + cos(yaw) * s) * v;
    pos.z += (-cos(yaw) * f + sin(yaw) * s) * v;
    let r = Math.hypot(pos.x, pos.z);
    if (r > 19) {
      pos.x *= 19 / r;
      pos.z *= 19 / r;
    }
    cam.rotation.set(pitch, -yaw, 0, "YXZ");
    bot.position.y = -0.24 + 0.025 * sin(2 * t);
    bot.rotation.y = 0.23 * sin(t);
    radar.clearRect(0, 0, 156, 156);
    radar.save();
    radar.translate(78, 78);
    radar.rotate(-yaw);
    let near = -1,
      dist = 4.6;
    gates.forEach(({ g, core, path, neon }, i) => {
      let p = g.position,
        d = Math.hypot(pos.x - p.x, pos.z - p.z);
      if (d < dist) {
        dist = d;
        near = i;
      }
      core.rotation.y = t;
      core.position.y = 2 + 0.2 * sin(t * 2 + i);
      path.visible = done.has(i);
      if (path.visible) neon.color.setHex(0x52fed2);
      radar.fillStyle = path.visible
        ? "#54ffd0"
        : i === target
          ? "white"
          : "#878bbc";
      radar.beginPath();
      radar.arc(p.x * 3.6, p.z * 3.6, i === target ? 7 : 4, 0, tau);
      radar.fill();
    });
    radar.translate(pos.x * 3.6, pos.z * 3.6);
    radar.rotate(yaw);
    radar.fillStyle = "#8acfff";
    radar.beginPath();
    radar.moveTo(0, -8);
    radar.lineTo(-5, 5);
    radar.lineTo(5, 5);
    radar.fill();
    radar.restore();
    renderer.render(scene, cam);
    return near;
  }
  return { tick, face, gates, pos };
}
