import * as T from "three";
import cfg from "./lights-out.json";
import { nightView } from "./night-view.js";

function switchPanel(scene) {
  const panel = new T.Group();
  const { x, y, z } = cfg.switch;
  panel.position.set(x, y, z);
  scene.add(panel);
  function part(geometry, color, y, z) {
    const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ color }));
    mesh.position.set(0, y, z);
    panel.add(mesh);
    return mesh;
  }
  part(new T.BoxGeometry(1.72, 2.4, 0.17), 0x302438, 0.19, 0);
  part(new T.BoxGeometry(1.63, 2.3, 0.18), 0x13111e, 0.19, 0.01);
  const face = document.createElement("canvas");
  face.width = 768;
  face.height = 240;
  const c = face.getContext("2d");
  c.fillStyle = "#171522";
  c.fillRect(0, 0, 768, 240);
  c.textAlign = "center";
  c.fillStyle = "#ff877c";
  c.font = "600 36px monospace";
  c.fillText(`HIDE + SEEK   /   ${cfg.minPlayers}–${cfg.maxPlayers} CREW`, 384, 61);
  c.fillStyle = "#fff8ec";
  c.font = "900 105px system-ui";
  c.fillText("LIGHTS OUT", 384, 187);
  const map = new T.CanvasTexture(face);
  map.colorSpace = T.SRGBColorSpace;
  part(new T.PlaneGeometry(1.55, 0.485), 0xffffff, 0.97, 0.11).material.map = map;
  part(new T.TorusGeometry(0.56, 0.065, 10, 48), 0xffbe94, -0.08, 0.17);
  const button = part(new T.CylinderGeometry(0.48, 0.5, 0.22, 48), 0xff273f, -0.08, 0.21);
  button.rotation.x = Math.PI / 2;
  part(new T.TorusGeometry(0.24, 0.019, 8, 36, Math.PI * 1.64), 0xfff1dd, -0.08, 0.325).rotation.z = 2.14;
  part(new T.BoxGeometry(0.045, 0.24, 0.02), 0xfff1dd, 0.125, 0.33);
  return panel;
}

export function lightsOut(scene, camera, crew, place) {
  const panel = switchPanel(scene);
  const night = nightView(scene, camera);
  const hud = document.createElement("div");
  hud.id = "nightHud";
  hud.hidden = true;
  hud.innerHTML = '<small>LIGHTS OUT</small><strong></strong><span></span><button>Leave game</button>';
  const ring = document.createElement("div");
  ring.id = "catchRing";
  ring.hidden = true;
  document.body.append(hud, ring);
  const title = hud.querySelector("strong"), note = hud.querySelector("span");
  const quit = hud.querySelector("button");
  const pos = camera.position;
  let state, skew = 0, lamp = false, entered, replay = false, lastSync = 0;
  const phase = () => state?.phase ?? "idle";
  const member = () => !!state?.members.includes(crew.self);
  const seeker = () => state?.seeker === crew.self;
  const playing = () => member() && ["hide", "seek"].includes(phase());
  const waiting = () => playing() && phase() === "hide" && seeker();
  const caught = () => !!state?.caught.includes(crew.self);
  const distance = () => Math.hypot(pos.x - cfg.switch.x, pos.z - cfg.switch.z);
  const atSwitch = () => distance() <= cfg.switchReach && pos.z > cfg.switch.z && pos.x < 7;
  const nearby = () => distance() <= cfg.joinRadius && Math.abs(pos.x) < 7 && Math.abs(pos.z) < 7;
  const act = (action) => crew.lightsAction(action, state?.revision ?? 0);
  function dismiss() { replay = false; tick(); }
  const again = document.createElement("button");
  again.textContent = "Play again · R";
  again.onclick = () => { if (replay) act("again"); };
  hud.insertBefore(again, quit);
  quit.onclick = () => replay ? dismiss() : act("leave");
  addEventListener("keydown", (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || document.querySelector("dialog").open) return;
    if (e.code === "KeyL" && member()) act("leave");
    if (replay && e.code === "KeyR") act("again");
    if (replay && e.code === "Escape") dismiss();
  });
  function reset() {
    state = entered = null;
    replay = lamp = false;
    hud.hidden = ring.hidden = true;
    document.body.classList.remove("nightGame", "airlock", "canLight");
    night.release();
  }
  function sync(next, ms) {
    if (!next) return reset();
    lastSync = performance.now();
    skew = ms - lastSync;
    if (phase() !== "idle" && next.phase === "idle") replay = !!next.replay?.includes(crew.self);
    state = next;
    if (phase() !== "idle") replay = false;
    if (!playing()) {
      entered = null;
      lamp = false;
    } else if (entered !== state.round) {
      entered = state.round;
      lamp = seeker();
      if (seeker()) place(cfg.airlock);
    }
    tick();
  }
  function prompt() {
    if (!crew.online) return atSwitch() ? "Lights Out · Join multiplayer" : "";
    if (phase() === "idle") {
      if (atSwitch()) return "E · Start Lights Out";
    }
    if (phase() === "lobby" && nearby() && !member()) return "E · Join Lights Out";
    if (phase() === "lobby" && member()) return "E · Leave lobby";
    if (playing() && seeker() && !waiting()) return lamp ? "Flashlight off · F" : "Flashlight on · F";
    return "";
  }
  function interact() {
    if (playing()) {
      if (seeker() && !waiting()) lamp = !lamp;
      return true;
    }
    if (!prompt()) return false;
    if (!crew.online) return false;
    if (phase() === "lobby") act(member() ? "leave" : "join");
    else if (phase() === "idle") act(replay ? "again" : "start");
    return true;
  }
  function tick() {
    if (state && performance.now() - lastSync > cfg.disconnectMs) return reset();
    const active = playing();
    document.body.classList.toggle("nightGame", active);
    document.body.classList.toggle("airlock", waiting());
    document.body.classList.toggle("canLight", active && seeker() && !waiting());
    const now = performance.now() + skew;
    const secs = Math.max(0, Math.ceil(((state?.ends ?? 0) - now) / 1000));
    const lobby = phase() === "lobby";
    const results = phase() === "results";
    const watching = !member() && atSwitch() && ["hide", "seek"].includes(phase());
    hud.hidden = !(replay || watching || member() && phase() !== "idle" || lobby && nearby());
    again.hidden = !replay;
    quit.hidden = !replay && (!member() || results);
    const quitLabel = replay ? "Dismiss" : "Leave game · L";
    if (quit.textContent !== quitLabel) quit.textContent = quitLabel;
    if (!hud.hidden) {
      const count = state.members.length;
      const role = caught() ? "Caught · Watching" : seeker() ? "Seeker" : "Hider";
      const heading = lobby ? `Lobby · ${count}/${cfg.maxPlayers}` : results ? state.outcome :
        waiting() ? "Airlock · Seeker" : phase() === "hide" ? "Hider · Time to hide" : role;
      const label = replay ? "Another round?" : watching ? `Round in progress · ${secs}s` : `${heading}  ·  ${secs}s`;
      if (title.textContent !== label) title.textContent = label;
      const detail = replay ? "Invite the crew back to the main room" : watching ? "Watch from the station · Join the next lobby" : lobby ? (member() ? (count >= cfg.minPlayers ? "You’re in · Get ready" : `You’re in · ${cfg.minPlayers - count} more needed`) : "Press E or tap Join") :
        results && !state.round ? `Gather ${cfg.minPlayers} crew at the switch` : results ? `${state.caught.length} caught · ${Math.max(0, count - 1 - state.caught.length)} escaped` :
        waiting() ? "Doors open when the countdown ends" : caught() ? "Wait for the next round" :
        seeker() ? `Keep the beam on a hider for ${cfg.catchMs / 1000}s` : "Find cover · Stay out of the beam";
      if (note.textContent !== detail) note.textContent = detail;
    }
    const lock = state?.lock;
    ring.hidden = !active || !lock || !(seeker() || lock.target === crew.self);
    if (!ring.hidden) {
      const progress = Math.min(1, Math.max(0, (lock.sampled - lock.since) / cfg.catchMs));
      ring.style.setProperty("--fill", `${progress * 360}deg`);
    }
  }
  return {
    sync, reset, tick, interact,
    get atSwitch() { return atSwitch(); },
    get committed() { return playing() || member() && phase() === "lobby"; },
    get playing() { return playing(); },
    get waiting() { return waiting(); },
    get prompt() { return prompt(); },
    get lamp() { return playing() && seeker() && phase() === "seek" && lamp; },
    get speed() { return playing() ? seeker() ? cfg.seekerSpeed : cfg.hiderSpeed : 0; },
    conceal(id) { return playing() && state.caught.includes(id); },
    hit(e, locked) {
      if (!atSwitch()) return false;
      const ray = new T.Raycaster();
      ray.setFromCamera(new T.Vector2(locked ? 0 : 2 * e.clientX / innerWidth - 1,
        locked ? 0 : 1 - 2 * e.clientY / innerHeight), camera);
      return ray.intersectObject(panel, true).length > 0;
    },
    render(renderer) {
      if (playing() && phase() === "seek" && !caught()) {
        try { return night.draw(renderer, this.lamp); }
        catch { reset(); }
      }
      night.release();
      renderer.render(scene, camera);
    },
  };
}
