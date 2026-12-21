import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  corner,
  heightAt,
  floorAt,
  atSwitch,
  onCell,
  inZone,
  target,
  moveTower,
} from "../src/lib/orbit-tower.ts";
const palette = [
  "#fc686e",
  "#ffa34e",
  "#f9d951",
  "#3dd6af",
  "#65c5ff",
  "#7777ff",
  "#d58aff",
  "#f57abe",
  "#6be276",
  "#43e5ee",
  "#ff713d",
  "#c2f54c",
  "#357bff",
];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function snowfall(scene) {
  const count = reduced.matches ? 300 : 1800,
    coords = new Float32Array(count * 3),
    seeds = Float32Array.from({ length: count * 4 }, () => Math.random());
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(coords, 3));
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 32;
  const c = sprite.getContext("2d");
  const g = c.createRadialGradient(16, 16, 1, 16, 16, 16);
  g.addColorStop(0, "white");
  g.addColorStop(0.5, "#defaffeb");
  g.addColorStop(1, "#cceaff00");
  c.fillStyle = g;
  c.fillRect(0, 0, 32, 32);
  const flakes = new T.Points(
    geo,
    new T.PointsMaterial({
      map: new T.CanvasTexture(sprite),
      size: 0.079,
      opacity: 0.9,
      transparent: true,
      depthWrite: false,
    }),
  );
  flakes.frustumCulled = false;
  scene.add(flakes);
  return (on, t, pos) => {
    flakes.visible = on;
    if (!on) return;

    for (let j = 0; j < count; j++) {
      const k = j * 4,
        phase = seeds[k + 3],
        speed = (0.65 + phase) * (reduced.matches ? 0.22 : 1);
      coords[j * 3] =
        pos.x +
        ((seeds[k] * 22 - pos.x + 110) % 22) -
        11 +
        Math.sin(phase * 30 + t * speed) * 0.34;
      coords[j * 3 + 1] = 7.4 - ((seeds[k + 1] * 7.4 + t * speed) % 7.4);
      coords[j * 3 + 2] =
        pos.z +
        ((seeds[k + 2] * 22 - pos.z + 110) % 22) -
        11 +
        Math.cos(phase * 24 + t * speed) * 0.27;
    }
    geo.attributes.position.needsUpdate = true;
  };
}
export function towerGame(scene, cam, players) {
  const pos = cam.position,
    group = new T.Group(),
    ray = new T.Raycaster(),
    snow = snowfall(scene);
  scene.add(group);
  const make = (geometry, material, x, y, z, parent = group) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const flat = (color) => new T.MeshBasicMaterial({ color });
  const geometry = new RoundedBoxGeometry(0.982, 0.982, 0.982, 2, 0.07),
    edge = new T.BoxGeometry(0.76, 0.76, 0.76);
  const cubes = palette.map((color, i) => {
    const m = make(
      geometry,
      new T.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.32,
        roughness: 0.45,
      }),
      0,
      0,
      0,
    );
    m.userData.index = i;
    const rim = new T.LineSegments(
      new T.EdgesGeometry(edge),
      new T.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.53,
      }),
    );
    rim.scale.set(1.294, 1.294, 1.294);
    m.add(rim);
    const top = make(
      new T.RingGeometry(0.18, 0.21, 32),
      flat(0xffffff),
      0,
      0.494,
      0,
      m,
    );
    top.rotation.x = -Math.PI / 2;
    return m;
  });
  const pads = Array.from({ length: 16 }, (_, cell) => {
    const { x, z } = corner(cell);
    const pad = make(
      new T.BoxGeometry(0.965, 0.035, 0.965),
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
      x,
      0.029,
      z,
    );
    pad.userData.cell = cell;
    const outline = new T.LineSegments(
      new T.EdgesGeometry(new T.BoxGeometry(0.955, 0.003, 0.955)),
      new T.LineBasicMaterial({
        color: cell === target ? 0x8dfbff : 0xffdc98,
        transparent: true,
        opacity: 0.65,
      }),
    );
    outline.position.set(x, 0.048, z);
    group.add(outline);
    return pad;
  });
  const goal = corner(target),
    cyan = flat(0x8cf6ff);
  make(
    new T.CylinderGeometry(0.81, 0.81, 0.22, 40),
    flat(0x33385b),
    goal.x,
    7.26,
    goal.z,
  );
  make(
    new T.CylinderGeometry(0.59, 0.59, 0.25, 40),
    cyan,
    goal.x,
    7.05,
    goal.z,
  );
  const ring = make(
    new T.TorusGeometry(0.73, 0.035, 8, 48),
    cyan,
    goal.x,
    7.13,
    goal.z,
  );
  ring.rotation.x = Math.PI / 2;
  // The wall sign is visible from the library and shows the staircase in profile.
  const board = document.createElement("canvas");
  board.width = 1280;
  board.height = 448;
  const pen = board.getContext("2d");
  const grad = pen.createLinearGradient(0, 0, 1280, 448);
  grad.addColorStop(0, "#122441");
  grad.addColorStop(1, "#252256");
  pen.fillStyle = grad;
  pen.fillRect(0, 0, 1280, 448);
  pen.strokeStyle = "#77dffc";
  pen.lineWidth = 6;
  pen.strokeRect(5, 5, 1270, 438);
  pen.fillStyle = "#96eaff";
  pen.font = "bold 30px monospace";
  pen.fillText("ORBIT   /   CO-OP     02", 66, 88);
  pen.fillStyle = "white";
  pen.font = "bold 88px system-ui";
  pen.fillText("Snow Tower", 60, 198);
  pen.font = "38px system-ui";
  pen.fillStyle = "#cddeff";
  pen.fillText("Stack three cubes under ❄.", 66, 292);
  pen.fillText("Jump into the snowflake.", 66, 354);
  const steps = [9, 10, target];
  for (const [j, cell] of steps.entries()) {
    pen.fillStyle = palette[[0, 1, 3][j]];
    for (let k = 0; k <= j; k++) {
      pen.beginPath();
      pen.roundRect(813 + j * 94, 322 - k * 89, 83, 81, 10);
      pen.fill();
    }
    pen.fillStyle = "#111529";
    pen.font = "bold 38px system-ui";
    pen.fillText(String(j + 1), 841 + j * 94, 375);
    const number = document.createElement("canvas");
    number.width = number.height = 128;
    const nc = number.getContext("2d");
    nc.font = "bold 88px system-ui";
    nc.fillStyle = "#a4eaff";
    nc.textAlign = "center";
    nc.fillText(String(j + 1), 64, 96);
    const step = corner(cell);
    const tag = make(
      new T.PlaneGeometry(0.58, 0.58),
      new T.MeshBasicMaterial({
        map: new T.CanvasTexture(number),
        transparent: true,
      }),
      step.x,
      0.06,
      step.z,
    );
    tag.rotation.x = -Math.PI / 2;
    tag.rotation.z = -Math.PI / 2;
    tag.userData.step = cell;
  }
  const boardMap = new T.CanvasTexture(board);
  boardMap.colorSpace = T.SRGBColorSpace;
  make(
    new T.PlaneGeometry(3.45, 1.21),
    new T.MeshBasicMaterial({ map: boardMap, fog: false }),
    21.31,
    3.65,
    -16.9,
  ).rotation.y = Math.PI / 2;
  const icon = document.createElement("canvas");
  icon.width = icon.height = 256;
  const c = icon.getContext("2d");
  c.translate(128, 128);
  c.strokeStyle = "#132036";
  c.lineWidth = 11;
  c.lineCap = "round";
  for (let j = 0; j < 6; j++) {
    c.rotate(Math.PI / 3);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -104);
    c.moveTo(-29, -84);
    c.lineTo(0, -58);
    c.lineTo(29, -84);
    c.stroke();
  }
  const symbol = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(icon),
    transparent: true,
    side: T.DoubleSide,
  });
  for (const y of [0.048, 6.92]) {
    const disc = make(
      new T.CircleGeometry(0.44, 40),
      y < 1 ? cyan : symbol,
      goal.x,
      y,
      goal.z,
    );
    disc.rotation.x = y < 1 ? -Math.PI / 2 : Math.PI / 2;
    if (y < 1) {
      const mark = make(
        new T.PlaneGeometry(0.79, 0.79),
        symbol,
        goal.x,
        0.052,
        goal.z,
      );
      mark.rotation.x = -Math.PI / 2;
    }
  }
  const marker = make(
    new T.RingGeometry(0.29, 0.32, 32),
    cyan,
    goal.x,
    1,
    goal.z,
  );
  marker.rotation.x = -Math.PI / 2;
  const ghost = new T.LineSegments(
    new T.EdgesGeometry(new T.BoxGeometry(1.01, 1.01, 1.01)),
    new T.LineBasicMaterial({
      color: 0xffffff,
      depthTest: false,
      transparent: true,
      opacity: 0.88,
    }),
  );
  ghost.renderOrder = 99;
  group.add(ghost);
  const held = () =>
    players.tower.blocks.findIndex((b) => b.holder === players.self);
  let jumpArmed = false;
  let bumped = false;
  let readyToJump = false;
  const active = () => inZone(pos);
  const toMove = (x = 0, y = 0) => {
    if (!active()) return null;
    const state = players.tower;
    if (atSwitch(pos)) return { kind: "switch", index: 0 };
    ray.setFromCamera(new T.Vector2(x, y), cam);
    const carrying = held() >= 0;
    const hits = ray.intersectObjects(
      [...cubes.filter((m, i) => !state.blocks[i].holder), ...pads],
      false,
    );
    const obj = hits[0]?.object;
    if (!obj) return null;
    const id = obj.userData.index,
      cell = id === undefined ? obj.userData.cell : state.blocks[id].cell;
    if (!carrying && id === undefined) return null;
    const index = carrying ? cell : id,
      kind = carrying ? "place" : "take";
    return moveTower(
      state,
      { kind, index, revision: state.revision },
      players.self,
      pos,
      players.builders,
    )
      ? { kind, index }
      : null;
  };
  function handleHit(x = 0, y = 0) {
    const m = toMove(x, y);
    if (!m) return false;
    if (m.kind !== "switch" || !bumped) players.build(m.kind, m.index);
    return true;
  }
  function frame(t, hidden, grounded) {
    readyToJump =
      grounded && onCell(pos, target, 0.07) && heightAt(players.tower, target) === 3;
    if (grounded) {
      jumpArmed = false;
      bumped = false;
    } else if (jumpArmed && !bumped && atSwitch(pos)) {
      bumped = players.build("switch");
    }
    const state = players.tower;
    snow(state.snow && !hidden, t, pos);
    group.visible = pos.x > 15 && pos.z < -6 && !hidden;
    if (!group.visible) {
      if (!players.online && held() >= 0) players.build("return");
      return;
    }
    if (!active() && !players.online && held() >= 0) players.build("return");
    const top = heightAt(state, target);
    marker.position.y =
      top + 0.11 + (reduced.matches ? 0 : 0.035 * Math.sin(t * 3));
    marker.visible = top < steps.length;
    for (const tag of group.children)
      if (tag.userData.step !== undefined) {
        const h = heightAt(state, tag.userData.step);
        tag.position.y = h + 0.06;
        tag.visible = h > 0 || tag.userData.step !== target;
      }
    cyan.color.set(state.snow ? 0x7dffb9 : 0x7deaff);
    for (const [i, b] of state.blocks.entries()) {
      const m = cubes[i],
        q = corner(b.cell);
      m.visible = true;
      m.scale.setScalar(1);
      m.quaternion.identity();
      if (!b.holder) m.position.set(q.x, b.level - 0.5, q.z);
      else if (b.holder === players.self) {
        m.scale.setScalar(0.165);
        m.position
          .set(0.24, -0.2, -0.54)
          .applyQuaternion(cam.quaternion)
          .add(pos);
        m.quaternion.copy(cam.quaternion);
        m.rotateY(0.4);
      } else {
        const p = players.builders.find((a) => a.peer === b.holder);
        if (!p) {
          m.visible = false;
          continue;
        }
        m.scale.setScalar(0.55);
        m.position.set(
          p.x + 0.48 * Math.sin(p.yaw),
          p.y - 0.55,
          p.z - 0.48 * Math.cos(p.yaw),
        );
      }
    }
    cam.updateMatrixWorld();
    const m = toMove();
    ghost.visible = !!m && m.kind !== "switch";
    if (ghost.visible) {
      if (m.kind === "take") ghost.position.copy(cubes[m.index].position);
      else {
        const q = corner(m.index);
        ghost.position.set(q.x, heightAt(state, m.index) + 0.5, q.z);
      }
      ghost.material.color.set(m.kind === "place" ? 0x7bffcc : 0xffffff);
    }
  }
  function action() {
    const m = toMove();
    if (m?.kind === "switch")
      return players.tower.snow ? "Stop snow" : "Make it snow";
    if (m?.kind === "take") return "Pick up cube";
    if (m?.kind === "place") return "Place cube";
    return held() >= 0 ? "Return cube" : "Aim at a cube";
  }
  return {
    active,
    frame,
    startJump() {
      jumpArmed = true;
    },
    use: handleHit,
    aimed: () => !!toMove(),
    action,
    held,
    interact() {
      if (!handleHit() && held() >= 0) players.build("return");
    },
    floor(x, z) {
      return floorAt(players.tower, { x, z, y: 0 });
    },
    get jumpHint() {
      if (bumped) return "❄ Switch pressed";
      if (readyToJump && held() < 0 && !toMove())
        return players.tower.snow ? "Jump to stop snow" : "Jump to make it snow";
      return null;
    },
    get snowing() {
      return players.tower.snow;
    },
  };
}
