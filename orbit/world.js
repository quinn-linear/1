import { spaceSlide } from "./slide.js";
import { towerGame } from "./tower.js";
import { extraRooms } from "./extra.js";
import { deck } from "./deck.js";
import { crew } from "./crew.js";
import { sightlines } from "./sightlines.js";
import { terrace } from "./cinema.js";
import { height } from "./observatory.js";
import * as T from "three";
import { level } from "./level.js";
export function arena(names) {
  let renderer = new T.WebGLRenderer({
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    }),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(70, 1, 0.06, 320),
    cv = renderer.domElement;
  cv.id = "view";
  document.body.append(cv);
  scene.background = new T.Color("#03040d");
  scene.fog = new T.FogExp2("#242942", 0.024);
  let { gates, walls, update } = level(scene, names),
    pos = cam.position;
  const partyLights = deck(scene, walls);
  const visibility = sightlines(scene);
  const slide = spaceSlide(scene, cam);
  pos.set(0, 1.66, 4.4);
  cam.rotation.order = "YXZ";
  const $ = (id) => document.getElementById(id),
    pad = $("touch"),
    thumb = $("thumb"),
    radar = $("map").getContext("2d"),
    coarse = matchMedia("(pointer:coarse)").matches;
  let scale = 1,
    frames = 0,
    elapsed = 0,
    keys = {},
    sx = 0,
    sy = 0,
    yaw = 0,
    pitch = 0,
    walk = null,
    look = null,
    lx = 0,
    ly = 0,
    vx = 0,
    vz = 0;
  function resize() {
    cam.aspect = innerWidth / innerHeight;
    cam.fov = cam.aspect < 1 ? 82 : 68;
    cam.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        coarse ? 1.45 : 1.65,
        Math.sqrt(1950000 / (innerWidth * innerHeight)),
      ) * scale,
    );
    renderer.setSize(innerWidth, innerHeight);
  }
  resize();
  addEventListener("resize", resize);
  function reset() {
    keys = {};
    walk = look = null;
    sx = sy = vx = vz = 0;
    thumb.style.transform = "none";
  }
  addEventListener("blur", reset);
  document.addEventListener("visibilitychange", reset);
  addEventListener("keydown", (e) => {
    if (!slide.active && !$("panel").open) keys[e.key.toLowerCase()] = 1;
  });
  addEventListener("keyup", (e) => (keys[e.key.toLowerCase()] = 0));
  function move(e) {
    if (e.pointerId !== walk) return;
    let r = pad.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2,
      d = Math.hypot(x, y),
      max = r.width * 0.32,
      f = Math.min(1, d / max);
    sx = d > 4 ? (x / d) * f : 0;
    sy = d > 4 ? (-y / d) * f : 0;
    thumb.style.transform = "translate(" + sx * max + "px," + -sy * max + "px)";
  }
  pad.onpointerdown = (e) => {
    if (slide.active || walk !== null) return;
    walk = e.pointerId;
    pad.setPointerCapture(walk);
    move(e);
  };
  pad.onpointermove = move;
  pad.onlostpointercapture =
    pad.onpointercancel =
    pad.onpointerup =
      (e) => {
        if (e.pointerId === walk) {
          walk = null;
          sx = sy = 0;
          thumb.style.transform = "none";
        }
      };
  cv.onpointerdown = (e) => {
    if (slide.active || e.pointerType === "mouse" || look !== null) return;
    look = e.pointerId;
    lx = e.clientX;
    ly = e.clientY;
    cv.setPointerCapture(look);
  };
  // Relative movement is unbounded while the browser owns the pointer.
  document.addEventListener("mousemove", (e) => {
    if (slide.active || document.pointerLockElement !== cv || $("panel").open) return;
    yaw += e.movementX * 0.00245;
    pitch = T.MathUtils.clamp(pitch - e.movementY * 0.00215, -1.05, 1.05);
  });
  cv.onpointermove = (e) => {
    if ($("panel").open) return;
    if (e.pointerType === "mouse") return;
    if (look !== e.pointerId) return;
    let k =
      e.pointerType === "touch"
        ? 2.9 / Math.min(innerWidth, innerHeight)
        : 0.004;
    yaw += (e.clientX - lx) * k;
    pitch = T.MathUtils.clamp(pitch - (e.clientY - ly) * k * 0.72, -1.05, 1.05);
    lx = e.clientX;
    ly = e.clientY;
  };
  cv.onlostpointercapture =
    cv.onpointercancel =
    cv.onpointerup =
      (e) => {
        if (e.pointerId === look) look = null;
      };
  function blocked(x, z) {
    if (extras.playing() || extras.inside()) return extras.blocked(x, z);
    if (tower.floor(x, z) > pos.y - 1.66 + 0.015) return true;
    return walls.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
  }
  // Find a walkable route through the doors, not a straight line through a wall.
  let route = [],
    prev = "";
  function path(i) {
    if (extras.playing() || extras.inside()) {
      prev = "";
      route = [];
      return;
    }
    let x = Math.round(pos.x),
      z = Math.round(pos.z),
      key = x + ":" + z + ":" + i;
    if (prev === key) return;
    prev = key;
    let p = gates[i].g.position,
      queue = [[x, z, null]],
      seen = new Set([x * 100 + z]);
    route = [];
    for (let j = 0; j < queue.length; j++) {
      let node = queue[j],
        [a, b] = node;
      if (a === p.x && b === p.z) {
        while (node) {
          route.unshift(node);
          node = node[2];
        }
        break;
      }
      for (let [u, v] of [
        [a + 1, b],
        [a - 1, b],
        [a, b + 1],
        [a, b - 1],
      ]) {
        let id = u * 100 + v;
        if (
          u < -38 ||
          u > 34 ||
          Math.abs(v) > 20 ||
          seen.has(id) ||
          blocked(u, v) ||
          blocked((a + u) / 2, (b + v) / 2)
        )
          continue;
        seen.add(id);
        queue.push([u, v, node]);
      }
    }
  }
  function face(i) {
    path(i);
    let p = gates[i].g.position,
      [x, z] = route[Math.min(4, route.length - 1)] || [p.x, p.z];
    yaw = Math.atan2(x - pos.x, pos.z - z);
    pitch = 0;
  }
  function travel(i) {
    extras.leave();
    let gate = gates[i];
    pos.copy(gate.g.position);
    pos.x += Math.sin(gate.angle) * 4;
    pos.z += Math.cos(gate.angle) * 4;
    pos.y = 1.66 + height(pos.x, pos.z);
    vertical = 0;
    grounded = true;
    yaw = -gate.angle;
    pitch = 0;
    reset();
  }
  function drawMap(target, done) {
    let c = radar;
    c.clearRect(0, 0, 156, 156);
    c.save();
    c.translate(82, 78);
    c.scale(1.92, 1.92);
    c.fillStyle = "#555a74";
    for (let [l, r, t, b] of walls) c.fillRect(l, t, r - l, b - t);
    c.strokeStyle = "#aca8ff";
    c.lineWidth = 0.47;
    c.beginPath();
    c.moveTo(pos.x, pos.z);
    for (let [x, z] of route) c.lineTo(x, z);
    c.stroke();
    gates.forEach(({ g }, i) => {
      c.fillStyle = done.has(i)
        ? "#60edbc"
        : i === target
          ? "white"
          : "#878bb3";
      c.beginPath();
      c.arc(
        g.position.x,
        g.position.z,
        i === target ? 1.42 : 0.82,
        0,
        Math.PI * 2,
      );
      c.fill();
    });
    players.draw(c);
    c.translate(pos.x, pos.z);
    c.rotate(yaw);
    c.fillStyle = "#79eaff";
    c.beginPath();
    c.moveTo(0, -2.2);
    c.lineTo(-1.45, 1.4);
    c.lineTo(1.45, 1.4);
    c.fill();
    c.restore();
  }
  let lastMap = -1;
  function tick(t, dt, paused, target, done, pulse, partyTime) {
    if (paused) {
      reset();
      elapsed = frames = 0;
    } else {
      frames++;
      elapsed += dt;
      dt = Math.min(0.16, dt);
      if (elapsed > 1.25) {
        let fps = Math.round(frames / elapsed),
          old = scale;
        scale = T.MathUtils.clamp(
          fps < 53
            ? scale * Math.max(0.66, Math.sqrt(fps / 60))
            : scale + (fps >= 60 ? 0.025 : 0),
          0.46,
          1,
        );
        if (scale !== old) resize();
        $("fps").textContent = fps + " fps";
        frames = elapsed = 0;
      }
    }
    const normalFov = cam.aspect < 1 ? 82 : 68;
    if (!slide.active) {
      movePlayer(dt, paused, normalFov);
      if (!paused && slide.enter(t)) {
        reset();
        vertical = 0;
        grounded = false;
      }
    }
    if (slide.active) {
      // Use the animation timestamp, not the capped physics delta.
      slide.frame(t, normalFov);
      yaw = -cam.rotation.y;
      pitch = cam.rotation.x;
      if (!slide.active) {
        grounded = true;
        reset();
        prev = "";
      }
    }
    return render(t, dt, paused, target, done, pulse, partyTime);
  }
  function movePlayer(dt, paused, normalFov) {
    yaw += ((keys.arrowright || 0) - (keys.arrowleft || 0)) * dt * 2.25;
    let f =
        sy + (keys.w || keys.arrowup || 0) - (keys.s || keys.arrowdown || 0),
      s = sx + (keys.d || 0) - (keys.a || 0),
      v =
        (keys.shift ? 8.4 : tower.active() ? 2.05 : 5.4) /
        Math.max(1, Math.hypot(s, f)),
      k = 1 - Math.exp(-17 * dt);
    vx += ((Math.sin(yaw) * f + Math.cos(yaw) * s) * v - vx) * k;
    vz += ((-Math.cos(yaw) * f + Math.sin(yaw) * s) * v - vz) * k;
    let n = Math.max(1, Math.ceil((dt * 9) / 0.18));
    for (let j = 0; j < n; j++) {
      let x = pos.x + (vx * dt) / n,
        z = pos.z + (vz * dt) / n;
      if (!blocked(x, pos.z)) pos.x = x;
      if (!blocked(pos.x, z)) pos.z = z;
    }
    if (!paused) {
      let ground =
        height(pos.x, pos.z) +
        terrace(pos.x, pos.z) +
        tower.floor(pos.x, pos.z) +
        1.66;
      // Analytical gravity preserves a full single-cube jump even on slow devices.
      pos.y += vertical * dt - 8 * dt * dt;
      vertical -= 16 * dt;
      if (tower.active() && pos.y > 6.25) {
        pos.y = 6.25;
        vertical = Math.min(vertical, 0);
      }
      grounded = false;
      if (pos.y <= ground) {
        pos.y = ground;
        vertical = 0;
        grounded = true;
      } else grounded = false;
    }
    const fov =
      extras.playing() || tower.active()
        ? Math.max(
            normalFov,
            (2 * Math.atan(0.62 / cam.aspect) * 180) / Math.PI,
          )
        : normalFov;
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    cam.rotation.set(pitch, -yaw, 0, "YXZ");
  }
  function render(t, dt, paused, target, done, pulse, partyTime) {
    let near = -1;
    gates.forEach(({ g }, i) => {
      if (Math.hypot(pos.x - g.position.x, pos.z - g.position.z) < 4.45)
        near = i;
    });
    if (!slide.active && (t - lastMap > 0.066 || paused)) {
      path(target);
      drawMap(target, done);
      lastMap = t;
    }
    players.frame(dt, pos);
    visibility(cam, slide.active);
    update(t, target, done, pos, pulse);
    extras.frame(t, () => {
      reset();
      pos.set(-56, 1.66, -5);
      yaw = 0;
      pitch = 0.28;
      vertical = 0;
      grounded = true;
    });
    tower.frame(t, extras.inside(), grounded);
    partyLights(extras.inside() ? -1 : partyTime, pulse);
    renderer.render(scene, cam);
    return near;
  }
  let vertical = 0,
    grounded = true;
  function jump() {
    if (!slide.active && grounded && !$("panel").open) {
      tower.startJump();
      vertical = 6.2;
      grounded = false;
    }
  }
  $("jump").onpointerdown = jump;
  addEventListener("keydown", (e) => {
    if (e.code === "Space" && !e.repeat && !$("panel").open) {
      e.preventDefault();
      jump();
    }
  });
  function vista(place) {
    extras.leave();
    reset();
    vertical = 0;
    grounded = true;
    if (place === 14) {
      pos.set(24.45, 1.66, -13.5);
      yaw = Math.PI / 2;
      pitch = -0.27;
    } else if (place === 12) {
      pos.set(0, 1.66, -26.65);
      yaw = 0;
      pitch = 0.106;
    } else if (place === 13) {
      pos.set(-36.8, 1.66, -11.65);
      yaw = Math.PI;
      pitch = 0.065;
    } else if (place === 11) {
      pos.set(0, 1.66, -3.65);
      yaw = Math.PI;
      pitch = -0.16;
    } else if (place === 10) {
      pos.set(1.83, 1.66, 4.28);
      yaw = Math.PI - 0.35;
      pitch = 0.71;
    } else if (place === 9) {
      pos.set(0, 1.66, 1.72);
      yaw = Math.PI;
      pitch = 0.37;
    } else if (place === 8) {
      pos.set(23.75, 1.66, -15.35);
      yaw = 2.49;
      pitch = -0.12;
    } else if (place === 6) {
      pos.set(25.6, 1.66, -10.5);
      yaw = -Math.PI / 2;
      pitch = 0.23;
      yaw = -1.75;
    } else if (place === 7) {
      let seat = scene.getObjectByName("Birch stool");
      pos.set(seat.position.x, 1.66, seat.position.z - 1.19);
      yaw = Math.PI;
      pitch = -0.81;
    } else if (place === 5) {
      pos.set(-4.7, 1.66, 1.9);
      yaw = Math.PI;
      pitch = 0.19;
    } else if (place === 4) {
      pos.set(23.6, 1.66, -14);
      yaw = Math.PI / 2;
      pitch = 0.18;
    } else if (place === 3) {
      pos.set(-26, 1.66 + terrace(-26, -14), -14);
      yaw = -Math.PI / 2;
      pitch = 0.15;
    } else if (place === 0) {
      pos.set(0, 1.66, -5.85);
      yaw = Math.PI;
      pitch = 0.155;
    } else {
      pos.set(14, 3.01, 12);
      if (place === 2) pos.set(-21.6, 1.66, 14);
      yaw = place === 1 ? Math.PI / 2 : -Math.PI / 2;
      pitch = place === 1 ? 0.055 : 0.22;
    }
  }
  function project(surface) {
    reset();
    const seat = new T.PerspectiveCamera(50, 1, 0.06, 320);
    seat.position.set(-26, 4.82, -14);
    seat.lookAt(-38.9, 4.82, -14);
    function fit() {
      const w = innerWidth,
        h = innerHeight;
      const width = Math.min(
        w * 0.96,
        (Math.min(h - 84, h * 0.75) * 12.95) / 7.28,
      );
      seat.aspect = w / h;
      seat.fov = T.MathUtils.radToDeg(
        2 * Math.atan((12.95 * h) / (2 * 12.9 * width)),
      );
      seat.updateProjectionMatrix();
      seat.updateMatrixWorld();
      const tl = new T.Vector3(-38.9, 8.46, -7.525).project(seat),
        br = new T.Vector3(-38.9, 1.18, -20.475).project(seat);
      Object.assign(surface.style, {
        left: ((tl.x + 1) * w) / 2 + "px",
        top: ((1 - tl.y) * h) / 2 + "px",
        width: ((br.x - tl.x) * w) / 2 + "px",
        height: ((tl.y - br.y) * h) / 2 + "px",
      });
      visibility(seat);
      renderer.render(scene, seat);
    }
    fit();
    addEventListener("resize", fit);
    return () => {
      removeEventListener("resize", fit);
      renderer.render(scene, cam);
    };
  }
  const covers = scene.children.filter((item) =>
    Number.isInteger(item.userData.volume),
  );
  const bookRay = new T.Raycaster();
  function volume(x = 0, y = 0) {
    bookRay.setFromCamera(new T.Vector2(x, y), cam);
    return bookRay.intersectObjects(covers, false)[0]?.object.userData.volume;
  }
  const players = crew(scene, () => ({
    x: pos.x,
    y: pos.y,
    z: pos.z,
    yaw: yaw % (2 * Math.PI),
    air: !grounded,
  }));
  const extras = extraRooms(scene, pos, cam, players.flags);
  const tower = towerGame(scene, cam, players);
  vista(0);
  return {
    slide,
    extras,
    tower,
    crew: players,
    hitDeck(x, y) {
      const ray = new T.Raycaster();
      ray.setFromCamera(new T.Vector2(x, y), cam);
      return (
        ray.intersectObject(scene.getObjectByName("Orbit DJ"), true).length > 0
      );
    },
    atDeck: () => Math.hypot(pos.x, pos.z + 1.55) < 3.3,
    tick,
    face,
    gates,
    pos,
    travel,
    vista,
    project,
    volume,
  };
}
