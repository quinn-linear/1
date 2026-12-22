import { startTower, moveTower } from "../src/lib/orbit-tower.ts";
import { quiz } from "./flags.js";
import { voiceRoom } from "./voice.js";
import settings from "./lights-out.json";
import * as T from "three";
const colors = [
  "#a69bff",
  "#5ee7d4",
  "#ffad78",
  "#fc84bb",
  "#89caff",
  "#e6ef85",
  "#ff7078",
  "#94e68f",
  "#ffa8ed",
  "#72f5fa",
];
// Pre-render the quiet and active states so no canvas is uploaded per frame.
function voiceBadge(active) {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 112;
  const c = canvas.getContext("2d");
  c.fillStyle = active ? "#07352f" : "#101629";
  c.strokeStyle = active ? "#67ffd0" : "#818ca4";
  c.lineWidth = 4;
  if (active) {
    c.shadowColor = "#21ffc1";
    c.shadowBlur = 16;
  }
  c.beginPath();
  c.roundRect(21, 17, 150, 78, 39);
  c.fill();
  c.stroke();
  c.strokeStyle = active ? "#90ffdc" : "#9ba6bf";
  c.lineWidth = 10;
  c.lineCap = "round";
  for (let i = 0; i < 5; i++) {
    const h = active ? [7, 16, 23, 13, 6][i] : 2;
    c.beginPath();
    c.moveTo(56 + i * 20, 56 - h);
    c.lineTo(56 + i * 20, 56 + h);
    c.stroke();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function avatar(player) {
  const color = colors[player.slot - 1],
    root = new T.Group(),
    body = new T.Group();
  root.add(body);
  const suit = new T.MeshStandardMaterial({
      color,
      roughness: 0.48,
      emissive: color,
      emissiveIntensity: 0.24,
    }),
    white = new T.MeshStandardMaterial({ color: 0xf3f4ff, emissive: 0x303044 }),
    dark = new T.MeshStandardMaterial({ color: 0x171930, emissive: 0x090c1d }),
    light = new T.MeshBasicMaterial({ color });
  const ball = new T.SphereGeometry(1, 20, 14),
    capsule = new T.CapsuleGeometry(1, 1.3, 5, 14);
  function part(parent, mat, x, y, z, w, h, d, shape = ball) {
    const o = new T.Mesh(shape, mat);
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    parent.add(o);
    return o;
  }
  part(body, suit, 0, 1.03, 0, 0.275, 0.238, 0.195, capsule);
  part(body, dark, 0, 0.81, 0, 0.278, 0.095, 0.201);
  part(body, white, 0, 1.05, 0.18, 0.22, 0.188, 0.12, capsule);
  part(body, white, 0, 1.56, 0, 0.329, 0.314, 0.306);
  part(body, dark, 0, 1.555, -0.127, 0.312, 0.223, 0.245);
  part(body, light, 0, 1.37, 0, 0.254, 0.054, 0.252);
  part(body, white, 0, 1.12, -0.187, 0.102, 0.102, 0.022);
  const limbs = [];
  for (const s of [-1, 1]) {
    part(body, light, s * 0.083, 1.565, -0.363, 0.023, 0.041, 0.012);
    part(body, suit, s * 0.315, 1.54, 0, 0.053, 0.117, 0.111);
    const arm = new T.Group(),
      leg = new T.Group();
    arm.position.set(0.314 * s, 1.23, 0);
    leg.position.set(0.14 * s, 0.76, 0);
    body.add(arm, leg);
    limbs.push({ arm, leg, s });
    part(arm, suit, 0, -0.19, 0, 0.102, 0.174, 0.105, capsule);
    part(arm, white, 0, -0.34, 0, 0.106, 0.056, 0.109);
    part(arm, dark, 0, -0.47, 0, 0.095, 0.127, 0.111);
    part(leg, dark, 0, -0.26, 0, 0.116, 0.204, 0.118, capsule);
    part(leg, suit, 0, -0.53, 0, 0.12, 0.125, 0.129, capsule);
    part(leg, white, 0, -0.645, -0.047, 0.127, 0.116, 0.175);
  }
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 96;
  const c = canvas.getContext("2d");
  c.font = "600 40px system-ui";
  c.textAlign = "center";
  c.textBaseline = "middle";
  const width = Math.min(504, c.measureText(player.name).width + 78);
  c.fillStyle = "#0b1024ee";
  c.beginPath();
  c.roundRect(256 - width / 2, 6, width, 84, 42);
  c.fill();
  c.strokeStyle = color;
  c.lineWidth = 4;
  c.stroke();
  c.fillStyle = "white";
  c.fillText(player.name, 256, 48, 430);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const label = new T.Sprite(
    new T.SpriteMaterial({ map: texture, depthWrite: false }),
  );
  label.position.y = 2.16;
  label.scale.set(1.86, 0.349, 1);
  const quiet = voiceBadge(false),
    live = voiceBadge(true);
  const meter = new T.Sprite(
    new T.SpriteMaterial({ map: quiet, depthWrite: false }),
  );
  meter.position.y = 2.53;
  meter.scale.set(0.68, 0.397, 1);
  root.add(label, meter);
  root.position.set(player.x, player.y - 1.66, player.z);
  root.rotation.y = -player.yaw;
  let phase = 0;
  const dest = new T.Vector3();
  return {
    root,
    color,
    name: player.name,
    target: player,
    dispose() {
      root.removeFromParent();
      for (const resource of [
        ball,
        capsule,
        suit,
        white,
        dark,
        light,
        texture,
        label.material,
        quiet,
        live,
        meter.material,
      ])
        resource.dispose();
    },
    frame(dt, cam, speaking, hidden) {
      label.visible = meter.visible = !hidden;
      label.material.color.set(speaking ? 0x66ffbc : 0xffffff);
      meter.material.map = speaking ? live : quiet;
      const p = this.target;
      dest.set(p.x, p.y - 1.66, p.z);
      const delta = root.position.distanceTo(dest),
        snap = delta > 3.6,
        k = snap ? 1 : 1 - Math.exp(-dt * 10);
      const pace = snap
        ? 0
        : Math.min(
            1,
            Math.hypot(dest.x - root.position.x, dest.z - root.position.z) * 3,
          );
      root.position.lerp(dest, k);
      root.rotation.y +=
        T.MathUtils.euclideanModulo(
          -p.yaw - root.rotation.y + Math.PI,
          Math.PI * 2,
        ) *
          k -
        Math.PI * k;
      root.visible =
        Math.hypot(cam.x - root.position.x, cam.z - root.position.z) > 0.53 ||
        Math.abs(cam.y - p.y) > 2;
      phase += dt * (7 + pace * 6);
      body.position.y = p.air ? 0 : Math.abs(Math.sin(phase)) * 0.055 * pace;
      for (const { arm, leg, s } of limbs) {
        const step = Math.sin(phase) * pace * s;
        arm.rotation.x = p.air ? -0.7 : -step * 0.7;
        arm.rotation.z = s * (p.air ? 1.12 : 0.13);
        leg.rotation.x = p.air ? 0.47 * s : step * 0.79;
      }
    },
  };
}
export function crew(scene, pose) {
  const peers = new Map(),
    badge = document.createElement("div");
  badge.id = "crew";
  document.body.append(badge);
  const voice = voiceRoom(),
    flags = quiz();
  let tower = startTower(),
    self = "solo",
    builders = [];
  let session = null,
    music,
    cinema,
    lights;
  function syncMusic(value) {
    music = value;
  }
  function clear() {
    for (const a of peers.values()) a.dispose();
    peers.clear();
  }
  function send(s, leave = false, dj) {
    return fetch("/api/orbit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        leave
          ? { key: s.key, leave: true }
          : {
              key: s.key,
              name: s.name,
              dj,
              lights: s.lights,
              film: s.film,
              presenting: cinema?.presenting === true,
              build: s.build?.move,
              relay: !s.ready,
              guess: flags.packet(),
              ...(s.build?.contact ?? pose()),
              ...voice.packet(),
            },
      ),
      keepalive: leave,
      signal: leave ? undefined : AbortSignal.timeout(5500),
    });
  }
  function stop() {
    const s = session;
    session = null;
    tower = startTower();
    self = "solo";
    builders = [];
    voice.stop();
    flags.reset();
    lights?.reset();
    if (s) {
      music?.sync(0, 0);
      cinema?.reset();
      clearTimeout(s.timer);
      send(s, true).catch(() => {});
    }
    clear();
    badge.textContent = "";
  }
  async function pulse(s) {
    let delay = 160;
    const at = performance.now();
    try {
      const command = s.dj,
        intent = s.lights,
        filmCommand = s.film,
        build = s.build;
      const response = await send(s, false, command);
      if (session !== s) return;
      if (response.status === 409 || response.status === 503) {
        stop();
        const msg =
          response.status === 409
            ? `Room full · ${settings.maxPlayers}/${settings.maxPlayers}`
            : "Multiplayer unavailable";
        if (s.ready) badge.textContent = msg + " · Solo";
        return msg;
      }
      if (!response.ok) throw Error();
      const {
        slot,
        players,
        peer,
        messages,
        iceServers,
        party,
        film,
        lights: round,
        retryLights,
        ms,
        me,
        tower: snapshot,
      } = await response.json();
      if (session !== s) return;
      if (command === s.dj) s.dj = null;
      if (filmCommand === s.film) s.film = null;
      if (s.build === build) s.build = null;
      tower = snapshot;
      self = peer;
      builders = players;
      const now = performance.now();
      if (intent && intent === s.lights) {
        if (retryLights || (intent.revision !== round?.revision &&
            (intent.action === "join" && round?.phase === "lobby" && !round.members.includes(peer) ||
             intent.action === "leave" && round?.members.includes(peer)))) {
          intent.revision = round.revision;
        } else s.lights = null;
      }
      lights?.sync(round, ms + (now - at) / 2);
      flags.sync(ms + (now - at) / 2, players, {
        ...pose(),
        name: s.name,
        slot,
        ...me,
      });
      cinema?.sync(film, ms + (now - at) / 2, filmCommand);
      music?.sync(party, (ms - party + (now - at) / 2) / 1000);
      if (!s.ready) {
        voice.configure(iceServers);
        s.ready = true;
        s.spawn(slot);
        void voice.requestPermission();
      }
      for (const [id, a] of peers)
        if (!players.some((p) => p.slot === id && p.name === a.name)) {
          a.dispose();
          peers.delete(id);
        }
      for (const p of players) {
        let a = peers.get(p.slot);
        if (!a) {
          a = avatar(p);
          peers.set(p.slot, a);
          scene.add(a.root);
        }
        a.target = p;
      }
      badge.style.setProperty("--suit", colors[slot - 1]);
      badge.textContent = `${s.name}  ·  ${players.length + 1}/${settings.maxPlayers} online`;
      s.errors = 0;
      voice.update(peer, players, messages, pose(), film?.owner, lights?.waiting);
      cinema?.updateShare();
    } catch {
      if (session !== s) return;
      if (!s.ready) {
        stop();
        return "Could not join · Try again";
      }
      clear();
      cinema?.reset();
      lights?.reset();
      s.lights = null;
      s.film = null;
      voice.reset();
      badge.textContent = "Reconnecting…";
      delay = Math.min(5000, 500 * 2 ** Math.min(4, s.errors++));
    }
    if (session === s)
      s.timer = setTimeout(
        () => pulse(s),
        Math.max(30, delay - (performance.now() - at)),
      );
  }
  addEventListener("pagehide", stop);
  return {
    flags,
    get tower() {
      return tower;
    },
    get self() {
      return self;
    },
    get builders() {
      return builders;
    },
    build(kind, index = 0) {
      if (session?.build) return false;
      const move = { kind, index, revision: tower.revision };
      const position = pose();
      const next = moveTower(tower, move, self, position, builders);
      if (!next) return false;
      // The next room update may be sent after the player has landed.
      if (session)
        session.build = { move, contact: kind === "switch" ? position : null };
      else tower = next;
      return true;
    },
    syncMusic,
    connectLights(game) { lights = game; },
    lightsAction(action, revision) {
      if (session?.ready) session.lights = { action, revision };
    },
    shareMedia: voice.shareMedia,
    screenFrom: voice.screenFrom,
    connectCinema(screen) {
      cinema = screen;
    },
    screen(command) {
      if (session?.ready) session.film = command;
    },
    dj() {
      music.unlock();
      if (session) session.dj = music.active ? "stop" : "start";
      else music.sync(music.active ? 0 : 1, 0);
    },
    get online() {
      return !!session;
    },
    stop,
    join(name, spawn) {
      stop();
      const key = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
        n.toString(16).padStart(2, "0"),
      ).join("");
      voice.start();
      session = { key, name, spawn, ready: false, errors: 0 };
      return pulse(session);
    },
    draw(c) {
      for (const { root, color } of peers.values()) {
        c.fillStyle = color;
        c.beginPath();
        c.arc(root.position.x, root.position.z, 1.65, 0, 2 * Math.PI);
        c.fill();
      }
    },
    frame(dt, cam) {
      for (const a of peers.values()) {
        a.frame(dt, cam, voice.speaking(a.target.peer), lights?.playing);
        if (lights?.conceal(a.target.peer)) a.root.visible = false;
      }
    },
  };
}
