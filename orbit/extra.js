import * as T from "three";
import portrait from "./portrait.webp";
import { drawFlag } from "./flags.js";
const tau = Math.PI * 2;
function surface(parent, w, h, x, y, z, rotation = 0, width = 1024) {
  const el = document.createElement("canvas");
  el.width = width;
  el.height = Math.round((width * h) / w);
  const c = el.getContext("2d"),
    map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, fog: false }),
  );
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotation;
  parent.add(mesh);
  return { mesh, c, map };
}
function block(parent, w, h, d, x, y, z, color) {
  const mesh = new T.Mesh(
    new T.BoxGeometry(w, h, d),
    new T.MeshBasicMaterial({ color, fog: false }),
  );
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
function text(c, str, x, y, size, color = "white", width = 1000) {
  c.font = `600 ${size}px system-ui`;
  c.textAlign = "center";
  c.fillStyle = color;
  c.fillText(str, x, y, width);
}
function sculpture(parent) {
  const image = new Image();
  image.onload = () => {
    const el = document.createElement("canvas");
    el.width = image.width;
    el.height = image.height;
    const c = el.getContext("2d");
    c.drawImage(image, 0, 0);
    const pixels = c.getImageData(0, 0, el.width, el.height).data;
    const rows = [];
    for (let y = 0; y < el.height; y++) {
      let l = el.width,
        r = 0;
      for (let x = 0; x < el.width; x++) {
        const j = (y * el.width + x) * 4;
        if (pixels[j + 1] < 222 && pixels[j + 2] < 220) {
          l = Math.min(x, l);
          r = x;
        }
      }
      if (r - l > 12) rows.push([l + 2, r - 2, y]);
    }
    const pos = [],
      uv = [],
      idx = [],
      n = 112;
    const relief = (x, y, a, b, w, h) =>
      Math.exp(-(((x - a) / w) ** 2 + ((y - b) / h) ** 2));
    // Trace the cutout at each height, wrap its profile around a skull and
    // project the original portrait onto the front with sculpted facial relief.
    rows.forEach(([l, r, y], j) => {
      let radius = (r - l) / 2,
        mid = (r + l) / 2;
      for (let i = 0; i <= n; i++) {
        const a = (tau * i) / n - Math.PI,
          front = Math.cos(a),
          x = mid + radius * Math.sin(a),
          depth = radius * (front > 0 ? 0.8 : 1.1) * front;
        const detail =
          55 * relief(x, y, 100, 347, 29, 34) +
          22 * relief(x, y, 110, 311, 20, 60) +
          19 * relief(x, y, 140, 417, 62, 25) +
          24 * relief(x, y, 143, 489, 62, 38) -
          13 * relief(x, y, 66, 278, 24, 17) -
          16 * relief(x, y, 178, 271, 32, 17) +
          16 * relief(x, y, 199, 319, 36, 35);
        pos.push(
          (x - 170) * 0.013,
          (265 - y) * 0.013,
          (depth + detail * Math.max(0, front) + Math.max(0, y - 365) * 0.36) *
            0.013,
        );
        uv.push(
          (front >= 0
            ? x
            : Math.max(l, Math.min(r, mid + radius * Math.sin(a)))) / el.width,
          1 - y / el.height,
        );
        if (i < n && j < rows.length - 1) {
          const k = j * (n + 1) + i;
          const list = front >= 0 ? idx : back;
          list.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
        }
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex([...idx, ...back]);
    g.addGroup(0, idx.length, 0);
    g.addGroup(idx.length, back.length, 1);
    g.computeVertexNormals();
    const map = new T.CanvasTexture(el);
    map.colorSpace = T.SRGBColorSpace;
    const face = new T.Mesh(g, [
      new T.MeshBasicMaterial({ map, fog: false, side: T.DoubleSide }),
      new T.MeshStandardMaterial({
        color: 0x51413b,
        roughness: 1,
        side: T.DoubleSide,
      }),
    ]);
    parent.add(face);
  };
  const back = [];
  image.src = portrait;
}
export function extraRooms(scene, pos, cam, flags) {
  const arcade = new T.Group(),
    white = new T.Group(),
    door = new T.Group(),
    head = new T.Group();
  scene.add(arcade, white, door);
  arcade.position.set(0, 0, -32);
  white.position.set(-56, 0, -14);
  white.add(head);
  block(arcade, 14, 0.1, 14, 0, -0.05, 0, 0x121528);
  block(arcade, 14, 0.15, 14, 0, 7, 0, 0x111125);
  for (const s of [-1, 1]) {
    block(arcade, 0.1, 7, 14, s * 7, 3.5, 0, 0x151730);
    block(arcade, 14, 7, 0.1, 0, 3.5, s * 7, 0x10132a);
    for (let j = 0; j < 7; j++) {
      block(arcade, 0.05, 6, 0.06, s * 6.9, 3.5, j * 2 - 6, 0x7263cc);
      block(arcade, 0.04, 0.02, 14, s * (1 + j * 0.9), 0.01, 0, 0x292c51);
    }
  }
  block(arcade, 11.1, 5.75, 0.25, 0, 3.98, -5.4, 0x6964d2);
  const screen = surface(arcade, 11, 5.5, 0, 3.98, -5.25, 0, 1400),
    pads = [];
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 2.65;
    block(arcade, 2.49, 1.32, 0.65, x, 0.66, -2, 0x30355b);
    const pad = surface(arcade, 2.42, 1.09, x, 0.75, -1.66, 0, 512);
    pad.mesh.userData.choice = j;
    pads.push(pad);
    block(
      arcade,
      2.45,
      0.08,
      0.63,
      x,
      1.35,
      -2,
      [0x8272ff, 0x50d7cb, 0xffaa62][j],
    );
  }
  let previous = "";
  function draw() {
    const s = flags.state(),
      reveal = s.seconds >= 12,
      remaining = Math.ceil((reveal ? 16 : 12) - s.seconds),
      leaders = s.players.map((p) => [p.name, p.points || 0]);
    const key = JSON.stringify([s.round, remaining, reveal, s.choice, leaders]);
    if (key === previous) return;
    previous = key;
    const { c, map } = screen;
    c.fillStyle = "#0b0e22";
    c.fillRect(0, 0, 1400, 700);
    c.fillStyle = "#1b2040";
    c.fillRect(957, 0, 443, 700);
    text(c, "ORBIT   /   FLAG RUSH", 308, 84, 41, "#abafff");
    text(c, remaining + " s", 830, 84, 46, "#69f6cf");
    c.fillStyle = "#383c65";
    c.fillRect(63, 119, 830, 8);
    c.fillStyle = "#72efd7";
    c.fillRect(63, 119, (830 * remaining) / (reveal ? 4 : 12), 8);
    drawFlag(c, s.flag, 222, 170, 510, 340);
    text(
      c,
      reveal
        ? s.flag[0]
        : s.choice === null
          ? "Which country?"
          : "Locked · " + s.options[s.choice],
      478,
      586,
      53,
      "white",
      870,
    );
    text(
      c,
      reveal
        ? s.choice === s.answer
          ? "Correct!   +1 point"
          : "Next flag in " + remaining + " s"
        : "Tap a button or press 1, 2 or 3",
      478,
      652,
      31,
      "#aab4e2",
    );
    text(c, "LEADERBOARD", 1178, 89, 37, "#94f4db");
    leaders.slice(0, 8).forEach(([name, points], i) => {
      text(c, name, 1127, 161 + i * 67, 30, "white", 250);
      text(c, points, 1315, 161 + i * 67, 32, "#94f4db");
    });
    map.needsUpdate = true;
    pads.forEach(({ c, map }, j) => {
      c.fillStyle =
        reveal && s.answer === j
          ? "#08745c"
          : s.choice === j
            ? "#5442ac"
            : "#181c36";
      c.fillRect(0, 0, 512, 240);
      const col = ["#b4a6ff", "#71f5db", "#ffbb7a"][j];
      text(c, "0" + (j + 1), 256, 78, 39, col);
      text(c, s.options[j], 256, 164, 57, "white", 475);
      map.needsUpdate = true;
    });
  }
  // Looking west at the cinema screen, the left-hand wall is south (+Z).
  door.position.set(-37.15, 0, -7.72);
  door.rotation.y = Math.PI;
  block(door, 2.12, 3.4, 0.15, 0, 1.7, 0, 0x383544);
  block(door, 1.84, 3.16, 0.15, 0, 1.58, 0.1, 0xffffff);
  const hinge = new T.Group();
  door.add(hinge);
  hinge.position.set(-0.92, 0, 0.21);
  block(hinge, 1.84, 3.17, 0.1, 0.92, 1.585, 0, 0x171821);
  block(hinge, 1.36, 0.1, 0.12, 0.92, 1.17, 0.09, 0xbabdc8);
  const sign = surface(door, 1.4, 0.48, 0, 3.74, 0.13, 0, 384);
  sign.c.fillStyle = "#152826";
  sign.c.fillRect(0, 0, 384, 140);
  text(sign.c, "EXIT", 192, 99, 88, "#91ffd4");
  sign.map.needsUpdate = true;
  block(white, 24, 0.1, 24, 0, -0.05, 0, 0xf4f4f4);
  block(white, 24, 0.1, 24, 0, 13, 0, 0xffffff);
  for (const s of [-1, 1]) {
    block(white, 0.1, 13, 24, 12 * s, 6.5, 0, 0xffffff);
    block(white, 24, 13, 0.1, 0, 6.5, 12 * s, 0xffffff);
  }
  sculpture(head);
  const shade = surface(white, 9, 6, 0, 0.02, -2);
  shade.mesh.rotation.x = -Math.PI / 2;
  const g = shade.c.createRadialGradient(512, 341, 0, 512, 341, 340);
  g.addColorStop(0, "#bbbcc1");
  g.addColorStop(1, "#f4f4f4");
  shade.c.fillStyle = g;
  shade.c.fillRect(0, 0, 1024, 683);
  shade.map.needsUpdate = true;
  let opening = 0,
    ctx,
    gain;
  function drone(on) {
    if (!on && !ctx) return;
    if (on && !ctx && window.AudioContext) {
      ctx = new AudioContext();
      gain = ctx.createGain();
      gain.gain.value = 0;
      gain.connect(ctx.destination);
      for (const freq of [48, 49.3, 72, 97.2, 146.4]) {
        const o = ctx.createOscillator();
        o.frequency.value = freq;
        o.connect(gain);
        o.start();
      }
    }
    if (!ctx) return;
    if (on) ctx.resume().catch(() => {});
    gain.gain.setTargetAtTime(on ? 0.035 : 0, ctx.currentTime, on ? 0.7 : 0.12);
  }
  const inside = () => pos.x < -43,
    playing = () => pos.z < -25,
    byDoor = () => Math.hypot(pos.x + 37.15, pos.z + 7.72) < 4.25;
  return {
    inside,
    playing,
    byDoor,
    leave() {
      opening = 0;
      hinge.rotation.y = 0;
      drone(false);
    },
    open() {
      if (!opening) {
        opening = performance.now();
        drone(true);
      }
    },
    hit(x, y) {
      const ray = new T.Raycaster();
      ray.setFromCamera(new T.Vector2(x, y), cam);
      if (byDoor() && ray.intersectObject(door, true).length) return "door";
      if (playing())
        return ray.intersectObjects(pads.map((p) => p.mesh))[0]?.object.userData
          .choice;
    },
    frame(t, enter) {
      arcade.visible = playing();
      white.visible = inside();
      if (arcade.visible) draw();
      if (opening) {
        const f = Math.min(1, (performance.now() - opening) / 850);
        hinge.rotation.y = -f * 1.53;
        if (f === 1) {
          opening = 0;
          enter();
          white.visible = true;
        }
      }
      if (white.visible) {
        head.position.set(0, 4.65 + 0.17 * Math.sin(t * 0.81), -2);
        head.rotation.y = Math.sin(t * 0.34) * 0.16;
        head.rotation.z = 0.025 * Math.cos(t * 0.52);
      }
    },
    blocked(x, z) {
      if (playing()) return Math.abs(x) > 6.6 || z < -33.15 || z > -25.5;
      if (inside()) return Math.abs(x + 56) > 11.4 || Math.abs(z + 14) > 11.4;
      return false;
    },
  };
}
