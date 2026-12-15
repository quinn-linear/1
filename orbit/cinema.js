import * as T from "three";
import { placard } from "./displays.js";
export const inCinema = (x, z) => x < -21 && z < -7;
export function terrace(x, z) {
  if (!inCinema(x, z)) return 0;
  return (
    Math.max(
      0,
      Math.min(
        6,
        Math.floor((-x - 21) / 0.55) + 1,
        Math.floor((x + 35) / 1.72) + 1,
      ),
    ) * 0.23
  );
}
export function cinema(box, panel, walls) {
  box(-30.5, 0, -14, 19, 0.04, 14, "#101018");
  box(-30.5, 9.7, -14, 19, 0.4, 14, "#090a13");
  box(-40, 4.8, -14, 0.4, 9.6, 14, "#16151e", true);
  box(-21, 7.45, -14, 0.35, 4.3, 14, "#1c1d29");
  for (let s of [-1, 1]) {
    box(-30.5, 4.8, -14 + 7 * s, 19, 9.6, 0.42, "#14141c", true);
    box(-21, 2.75, -14 + 4.75 * s, 0.4, 5.5, 4.5, "#171723", true);
    for (let n = 0; n < 12; n++) {
      let x = -22 - n * 1.48;
      box(x, 4.8, -14 + 6.6 * s, 1.27, 9, 0.22, "#282331");
      box(x, 4.8, -14 + 6.44 * s, 0.05, 7.4, 0.05, "#846399");
      box(x, 9.27, -14 + s * 4, 0.085, 0.055, 4, "#625276");
    }
  }
  panel(
    -20.74,
    5.8,
    -14,
    4.9,
    0.92,
    Math.PI / 2,
    placard("Cinema", "#d3bcff", "01    /    SCREENING ROOM"),
  );
  for (let j = 0; j < 6; j++) {
    let x = -21 - (j + 0.5) * 0.55,
      h = (j + 1) * 0.23;
    box(x, h / 2, -14, 0.55, h, 13.5, "#242031");
    box(x + 0.25, h, -14, 0.048, 0.025, 4.5, "#e9bf82");
  }
  for (let j = 0; j < 6; j++) {
    let x = -35 + (j + 0.5) * 1.72,
      h = (j + 1) * 0.23;
    box(x, h / 2, -14, 1.72, h, 13.45, "#211f2c");
    for (let s of [-1, 1]) {
      box(x - 0.84, h, -14 + s * 0.86, 0.04, 0.025, 1.55, "#ffd297");
      for (let n = 0; n < 4; n++) {
        let z = -14 + s * (2 + n * 1.12) + s * 0.14 * Math.sin(j);
        box(x, h + 0.34, z, 0.92, 0.43, 0.97, "#372d4d");
        box(x + 0.4, h + 0.79, z, 0.22, 1.22, 0.98, "#423555");
        box(x + 0.52, h + 1.18, z, 0.05, 0.24, 0.76, "#5a466b");
        box(x, h + 0.52, z + 0.49, 0.9, 0.14, 0.1, "#1a1725");
        walls.push([x - 0.68, x + 0.68, z - 0.65, z + 0.65]);
      }
    }
  }
  const card = document.createElement("canvas");
  card.width = 1920;
  card.height = 1080;
  const c = card.getContext("2d");
  let g = c.createRadialGradient(960, 1180, 35, 960, 1180, 1300);
  g.addColorStop(0, "#f2e9ff");
  g.addColorStop(0.34, "#725ce5");
  g.addColorStop(0.65, "#272052");
  g.addColorStop(1, "#080912");
  c.fillStyle = g;
  c.fillRect(0, 0, 1920, 1080);
  c.strokeStyle = "#b7a9ff55";
  for (let j = 0; j < 40; j++) {
    c.beginPath();
    c.ellipse(960, 1120, 1380 - j * 8, 460 - j * 6, -0.1, 0, Math.PI * 2);
    c.stroke();
  }
  c.fillStyle = "white";
  c.textAlign = "center";
  c.font = "36px monospace";
  c.fillText("L I N E A R     /     S C R E E N   0 1", 960, 240);
  c.font = "550 158px system-ui";
  c.fillText("Orbit Cinema", 960, 465);
  c.font = "48px system-ui";
  c.fillText(
    "01   Intro to Linear       /       02   Karri’s keynote",
    960,
    610,
  );
  let map = new T.CanvasTexture(card);
  map.colorSpace = T.SRGBColorSpace;
  panel(-38.9, 4.82, -14, 12.95, 7.28, Math.PI / 2, map);
  box(-39.1, 4.82, -14, 0.3, 7.55, 13.23, "#aea3dc");
  walls.push([-40, -38.6, -21, -7]);
}
const films = [
  ["Intro to Linear", "9Q5BoiIFBiY"],
  ["Karri’s keynote", "OrNyBV2QYpE"],
];
export function programme(show, panel, music) {
  let online = /^https?:$/.test(location.protocol);
  function play([name, id]) {
    if (document.getElementById("music").textContent.includes("On")) music();
    let url = "https://www.youtube.com/watch?v=" + id;
    if (!online) {
      window.open(url, "_blank", "noopener");
      return;
    }
    show("Orbit Cinema", name, "", [["Back to programme", menu]]);
    panel.className = "screening";
    let player = document.createElement("iframe");
    player.title = name;
    player.src =
      "https://www.youtube-nocookie.com/embed/" + id + "?playsinline=1";
    player.referrerPolicy = "strict-origin-when-cross-origin";
    player.allow = "encrypted-media; picture-in-picture; fullscreen";
    player.allowFullscreen = true;
    let section = panel.querySelector("section");
    section.prepend(player);
    let link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "Watch on YouTube ↗";
    section.append(link);
  }
  function menu() {
    show(
      "Screen 01  /  Orbit Cinema",
      "Now showing",
      online
        ? "Choose a film. Internet required."
        : "Opens YouTube in a new tab. Internet required.",
      films.map((f) => ["▶  " + f[0] + (online ? "" : " ↗"), () => play(f)]),
    );
  }
  menu();
}
