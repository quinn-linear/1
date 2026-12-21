import { lounge } from "./lounge.js";
import { exhibit, interiors } from "./exhibits.js";
import { workshop } from "./craft.js";
import { library } from "./library.js";
import { cinema } from "./cinema.js";
import { architecture, glass } from "./materials.js";
import { observatory } from "./observatory.js";
import * as T from "three";
import { rooms, colors, screen, placard } from "./displays.js";
export function level(scene, names) {
  const craft = workshop(scene);
  const { slab, walls } = architecture(scene);
  const parts = [],
    geo = new T.BoxGeometry(),
    transform = new T.Object3D();
  function box(x, y, z, w, h, d, color, solid = false) {
    if (color !== null) parts.push([x, y, z, w, h, d, color]);
    if (solid)
      walls.push([
        x - w / 2 - 0.32,
        x + w / 2 + 0.32,
        z - d / 2 - 0.32,
        z + d / 2 + 0.32,
      ]);
  }
  function panel(x, y, z, w, h, angle, map) {
    let o = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map }),
    );
    o.position.set(x, y, z);
    o.rotation.y = angle;
    scene.add(o);
    return o;
  }
  // Each fourteen-metre bay has a six-metre opening into its neighbours.
  function wall(x, z, side, length, outer) {
    let beam = (y, w, h, d, col, solid = false) =>
      box(x, y, z, side ? d : w, h, side ? w : d, col, solid);
    slab(x, z, side, length);
    beam(0.29, length, 0.55, 0.66, "#11131a");
    beam(0.56, length, 0.038, 0.68, "#808cbb");
    beam(6.75, length, 0.12, 0.65, "#545971");
    for (let n = -length / 2 + 0.4; n < length / 2; n += 1.4)
      box(
        x + (side ? 0 : n),
        3.7,
        z + (side ? n : 0),
        side ? 0.52 : 0.032,
        6,
        side ? 0.032 : 0.52,
        "#10111b",
      );
    if (outer) beam(6.4, length, 0.08, 0.69, "#acbcff");
  }
  for (let k of [-14, 0, 14])
    for (let n of [-21, 21]) {
      if (k === -14 && n === -21) cinema(box, panel, walls, craft);
      else if (k === -14 && n === 21) library(box, panel, craft);
      else if (k !== 14) wall(n, k, true, 14, true);
      else if (n > 0) {
        walls.push([20.28, 21.5, 6.5, 21.5]);
        for (let z of [7.3, 20.7]) box(21, 3.75, z, 0.65, 7.5, 0.67, "#222632");
        for (let y of [0.25, 7.25])
          box(21, y, 14, 0.7, y < 1 ? 0.64 : 0.85, 14, "#232532");
      } else {
        for (let z of [9, 19]) wall(-21, z, true, 4);
        wall(-35, 14, true, 14, true);
        for (let z of [7, 21]) wall(-28, z, false, 14, true);
        box(-28, -0.16, 14, 14, 0.32, 14, "#191c29");
        box(-28, 7.7, 14, 14, 0.3, 14, "#111421");
        box(-21, 6.45, 14, 0.65, 2.2, 6, "#202431");
        panel(
          -20.62,
          5.98,
          14,
          5.5,
          1.03,
          Math.PI / 2,
          placard("Sync Engine", "#a8baff", "WEST   /   REPLICATION HALL"),
        );
      }
      wall(k, n, false, 14, true);
    }
  for (let k of [-14, 0, 14])
    for (let n of [-7, 7])
      for (let s of [-1, 1]) {
        wall(n, k + s * 5, true, 4);
        wall(k + s * 5, n, false, 4);
        if (s === 1) {
          craft.portal(n, k, Math.PI / 2);
          craft.portal(k, n, 0);
        }
      }
  const floor = document.createElement("canvas");
  floor.width = floor.height = 512;
  let c = floor.getContext("2d");
  c.fillStyle = "#191b25";
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 7; j++) {
      c.fillStyle = (i + j) % 2 ? "#272936" : "#242632";
      c.fillRect((i * 512) / 7 + 1, (j * 512) / 7 + 1, 71, 71);
    }
  let gr = c.createRadialGradient(256, 256, 0, 256, 256, 300);
  gr.addColorStop(0, "#949adb45");
  gr.addColorStop(1, "#07081290");
  c.fillStyle = gr;
  c.fillRect(0, 0, 512, 512);
  let tex = new T.CanvasTexture(floor);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = 2;
  let ground = panel(0, 0, 0, 42, 42, 0, tex);
  ground.rotation.x = -Math.PI / 2;
  // Leave a 3.2 m hatch over the observation deck, centred on (12, 12).
  function roof(left, right, back, front) {
    box((left + right) / 2, 7.7, (back + front) / 2,
      right - left, 0.3, front - back, "#10121e");
  }
  roof(-21, 10.4, -21, 21);
  roof(13.6, 21, -21, 21);
  roof(10.4, 13.6, -21, 10.4);
  roof(10.4, 13.6, 13.6, 21);
  for (let a of [-14, 0, 14])
    for (let b of [-14, 0, 14]) {
      for (let s of [-1, 1])
        for (let j = -5; j <= 5; j++) {
          box(a + s * 2.75, 0.009, b + j, 0.042, 0.015, 0.78, "#69718d");
          box(a + j, 0.009, b + s * 2.75, 0.78, 0.015, 0.042, "#69718d");
        }
    }
  lounge(scene, box, walls);
  const animate = observatory(scene, box, panel, walls);
  const gates = rooms.map(([a, b], i) => {
    let x = a * 14,
      z = b * 14,
      dx = b ? 0 : -a,
      dz = -b,
      angle = Math.atan2(dx, dz),
      color = colors[i],
      name = names[i];
    function local(u, y, v, w, h, d, col, solid = false) {
      box(
        x + dz * u + dx * v,
        y,
        z - dx * u + dz * v,
        dx ? d : w,
        h,
        dx ? w : d,
        col,
        solid,
      );
    }
    function display(u, y, v, w, h, map) {
      return panel(
        x + dz * u + dx * v,
        y,
        z - dx * u + dz * v,
        w,
        h,
        angle,
        map,
      );
    }
    local(0, 3.21, -6.27, 10.7, 6, 0.55, "#0c0d16", true);
    local(0, 3.18, -5.97, 10.28, 5.82, 0.09, color);
    let ui = display(0, 3.18, -5.9, 10.18, 5.72, screen(name, i));
    for (let s of [-1, 1]) {
      local(s * 5.7, 3, -5.9, 0.15, 5.8, 0.25, color);
      local(s * 2, 0.017, 0, 0.044, 0.02, 13, color);
      for (let j = 0; j < 6; j++)
        local(s * 2.28, 0.018, j - 3, 0.31, 0.02, 0.075, color);
    }
    craft.bay(i, x, z, angle, color);
    if (i === 0) {
      for (let s of [-1, 1]) {
        local(s * 2.95, 0.6, -1.8, 3.87, 1.2, 2.48, null, true);
        display(
          s * 2.95,
          0.62,
          -0.49,
          2.32,
          0.435,
          placard(
            s < 0 ? "01   Assembly" : "02   Assembly",
            color,
            "WORKBENCH   /   LIVE",
          ),
        );
      }
    } else if (i === 2) {
      local(0, 0.51, -2, 10.8, 1, 1, null, true);
      local(2.85, 0.51, -2, 4.6, 1, 4.16, null, true);
      for (let j = 0; j < 3; j++)
        display(
          3.37 + 0.62 * j,
          2.28,
          -2 + (j - 1) * 1.65 + 0.47,
          1.51,
          0.283,
          placard(
            ["Accept", "Duplicate", "Snooze"][j],
            ["#65dabe", "#ffb861", "#9f9aff"][j],
            "TRIAGE   /   0" + (j + 1),
          ),
        );
    } else if (i === 6) {
      for (let j = 0; j < 3; j++) {
        local((j - 1) * 3.04, 0.4, -2.55, 2.78, 0.8, 1.72, null, true);
        display(
          (j - 1) * 3.04,
          2.96,
          -2.55,
          2.56,
          0.48,
          placard(
            ["All issues", "My issues", "Active"][j],
            color,
            "FILTERED VIEW",
          ),
        );
      }
    } else if (i === 1) {
      for (let n = -1; n <= 1; n++) {
        local(n * 3.45, 0.16, -2.75, 3.1, 0.32, 2, null, true);
        for (let j = 0; j < 2 - n; j++) {
          display(
            n * 3.45,
            0.42 + j * 0.34,
            -1.87,
            2.8,
            0.3,
            placard(
              "WEB-" + (45 + n * 3 + j),
              colors[n + 2],
              ["TODO", "IN PROGRESS", "DONE"][n + 1],
            ),
          );
        }
      }
    } else if (i === 4 || i === 5) {
      for (let j = 0; j < 5; j++) {
        let u = (j - 2) * 1.94;
        local(u, 0.35 + j * 0.18, -3, 1.78, 0.7 + j * 0.36, 2, null, true);
        display(
          u,
          0.41 + j * 0.36,
          -1.98,
          1.74,
          0.326,
          placard(["Plan", "Build", "Beta", "Review", "Ship"][j], color),
        );
      }
    } else {
      for (let s of [-1, 1])
        for (let j = 0; j < 3; j++) {
          if (i === 3 && s === 1 && j === 1) continue;
          let u = s * 4.2,
            v = -2 + j * 2;
          local(u, 0.51, v, 2.2, 1, 1.26, null, true);
          display(
            u,
            1.45,
            v + 0.08,
            2.1,
            0.39,
            placard(
              [
                "✧  Chat",
                "WEB-42",
                "Incoming",
                "Mina",
                "Cycle",
                "Beta",
                "View",
                "+24   −6",
              ][i],
              color,
              "0" + (j + 1) + "    /    AURORA",
            ),
          );
        }
    }
    let badge = display(
      0,
      4.36,
      5.8,
      5.7,
      1.07,
      placard("0" + (i + 1) + "   " + name, color, "AURORA    /    WEB"),
    );
    let g = new T.Group();
    g.position.set(x, 0, z);
    return {
      g,
      name,
      ui,
      badge,
      angle,
      complete: false,
      run: exhibit(scene, i, x, z, angle, color),
    };
  });
  // Suspended directory at the entrance; backlit mullions frame the main sightline.
  for (let sign of [-1, 1]) {
    box(sign * 4.8, 2.55, -3, 0.28, 5.1, 0.45, "#787fa1", true);
    box(sign * 4.8, 2.55, -2.75, 0.08, 4.9, 0.02, "#d6daff");
    panel(
      sign * 4.75,
      2.5,
      -2.38,
      3.46,
      1.95,
      -sign * 0.42,
      screen(sign < 0 ? "Issues" : "Views", sign < 0 ? 1 : 6),
    );
    box(sign * 4.8, 1, -3, 3.2, 0.14, 1, "#525973", true);
    box(sign * 4.8, 0.92, -3, 3.2, 0.04, 1, "#afaaff");
    panel(
      sign * 4.55,
      4,
      -2.44,
      3.16,
      0.59,
      -sign * 0.42,
      placard(
        sign < 0 ? "←  Triage" : "Views  →",
        "#d5dbff",
        sign < 0 ? "ISSUES    /    MY ISSUES" : "PROJECTS    /    CODE",
      ),
    );
  }
  const warm = interiors(scene, craft);
  const detail = craft.finish();
  let shades = [];
  for (let j = 0; j < geo.attributes.normal.count; j++) {
    let n = new T.Vector3().fromBufferAttribute(geo.attributes.normal, j),
      l = 0.52 + 0.54 * Math.max(0, n.dot(new T.Vector3(-0.36, 0.8, 0.48)));
    shades.push(l * 0.93, l * 0.96, l * 1.18);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
  let material = new T.MeshBasicMaterial({ vertexColors: true }),
    batches = new Map();
  for (let piece of parts) {
    let id = Math.round(piece[0] / 10) * 10 + Math.round(piece[2] / 10);
    if (!batches.has(id)) batches.set(id, []);
    batches.get(id).push(piece);
  }
  for (let batch of batches.values()) {
    let blocks = new T.InstancedMesh(geo, material, batch.length);
    batch.forEach(([x, y, z, w, h, d, color], i) => {
      transform.position.set(x, y, z);
      transform.scale.set(w, h, d);
      transform.updateMatrix();
      blocks.setMatrixAt(i, transform.matrix);
      blocks.setColorAt(i, new T.Color(color));
    });
    scene.add(blocks);
  }
  // Bake contact shadows and soft, elongated screen reflections once.
  const atlas = document.createElement("canvas");
  atlas.width = atlas.height = 2048;
  const paint = atlas.getContext("2d");
  for (let a = 0; a < 3; a++)
    for (let b = 0; b < 3; b++)
      paint.drawImage(floor, (a * 2048) / 3, (b * 2048) / 3, 684, 684);
  paint.translate(1024, 1024);
  paint.scale(2048 / 42, 2048 / 42);
  function pool(x, z, w, h, color) {
    paint.save();
    paint.translate(x, z);
    paint.scale(w, h);
    let g = paint.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(1, "transparent");
    paint.fillStyle = g;
    paint.fillRect(-1, -1, 2, 2);
    paint.restore();
  }
  for (let [l, r, t, b] of walls)
    pool(
      (l + r) / 2,
      (t + b) / 2,
      (r - l) * 0.78 + 0.5,
      (b - t) * 0.78 + 0.5,
      "#00000aec",
    );
  paint.globalCompositeOperation = "lighter";
  for (let [i, { g, angle }] of gates.entries()) {
    let { x, z } = g.position;
    paint.save();
    paint.translate(x, z);
    paint.rotate(angle);
    pool(0, -5, 6.6, 7, colors[i] + "55");
    for (let s of [-1, 1]) {
      pool(s * 2, 0, 0.69, 8, colors[i] + "44");
      pool(s * 2, 0, 0.12, 7, colors[i] + "77");
    }
    paint.restore();
  }
  for (let s of [-1, 1]) {
    pool(s * 4.8, -2.7, 2.7, 5, "#8185fe5a");
    pool(s * 2.75, -6.5, 0.65, 4, "#acaaff88");
    pool(s * 2.75, -6.5, 0.135, 4, "#acaaff77");
  }
  tex.image = atlas;
  tex.repeat.set(1, 1);
  tex.needsUpdate = true;
  glass(ground, tex);
  const marker = new T.Group();
  function piece(geometry, color, x, y, z) {
    let mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ color }));
    mesh.position.set(x, y, z);
    marker.add(mesh);
    return mesh;
  }
  // The shell is a stack of beveled circular segments, separated by real gaps.
  const eyes = [];
  const shell = new T.Group();
  marker.add(shell);
  shell.rotation.z = -Math.PI / 4;
  for (let [lo, hi] of [
    [-0.419, -0.351],
    [-0.324, -0.251],
    [-0.223, -0.151],
    [-0.123, -0.051],
    [-0.023, 0.419],
  ]) {
    let outline = new T.Shape();
    for (let side of [1, -1])
      for (let j = 0; j <= 42; j++) {
        let y = lo + ((hi - lo) * (side === 1 ? j : 42 - j)) / 42,
          x = side * Math.sqrt(0.42 * 0.42 - y * y);
        if (side === 1 && j === 0) outline.moveTo(x, y);
        else outline.lineTo(x, y);
      }
    outline.closePath();
    let skin = new T.ExtrudeGeometry(outline, {
      depth: 0.114,
      bevelThickness: 0.009,
      bevelSize: 0.005,
      bevelSegments: 2,
    });
    let band = new T.Mesh(skin, [
      new T.MeshBasicMaterial({ color: 0xf1f3ff }),
      new T.MeshLambertMaterial({ color: 0x818bd4 }),
    ]);
    band.position.z = -0.053;
    shell.add(band);
  }
  for (let x of [0.035, 0.177])
    eyes.push(
      piece(
        new T.CapsuleGeometry(0.022, 0.059, 4, 10),
        "#15162a",
        x,
        0.147,
        0.081,
      ),
    );
  const halo = piece(
    new T.TorusGeometry(0.33, 0.008, 6, 48),
    "#a69eff",
    0,
    -0.504,
    0,
  );
  halo.rotation.x = 1.44;
  scene.add(marker);
  function update(t, target, done, pos, pulse) {
    animate(t, done.size, pos, pulse);
    warm(pos);
    detail(pos);

    for (let gate of gates) gate.run(t, pos);
    marker.position.copy(gates[target].g.position);
    marker.position.y =
      (target === 2 || target === 6 ? 3.62 : 1.78) + 0.09 * Math.sin(t * 2);
    marker.position.x += 0.74 * Math.cos(gates[target].angle);
    marker.position.z -= 0.74 * Math.sin(gates[target].angle);
    marker.lookAt(pos);
    marker.rotateY(0.085 * Math.sin(t * 1.5));
    halo.scale.setScalar(1 + 0.09 * Math.sin(t * 3));
    for (let eye of eyes)
      eye.scale.y = Math.max(
        0.09,
        Math.min(1, Math.abs(Math.sin(t * 0.88)) * 18),
      );
    marker.visible = done.size < 8;
    for (let i of done) {
      let g = gates[i];
      if (!g || g.complete) continue;
      g.complete = true;
      g.ui.material.map.dispose();
      g.ui.material.map = screen(g.name, i, true);
      g.badge.material.map.dispose();
      g.badge.material.map = placard(
        "✓   " + g.name,
        "#75efbd",
        "WORKFLOW COMPLETE",
      );
    }
  }
  return { gates, walls, update };
}
