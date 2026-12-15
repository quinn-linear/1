import * as T from "three";
import { placard } from "./displays.js";
import { inCinema } from "./distance.js";
export { inCinema };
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
export function cinema(box, panel, walls, craft) {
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
        craft.chair(x, h, z, s);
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
  ["Tuomas · Workbench demo", "jz7MzmzaiFQ"],
  ["Maciek · Review Agent demo", "diph20FFHxo"],
];
export function programme(show, panel, music, world, leave) {
  function play([name, id], file) {
    if (!file && location.protocol === "file:") {
      show(
        "Orbit Cinema",
        "Start the local cinema",
        "YouTube needs a web address. Extract the cinema package and run <b>python3 launch.py</b> (Windows: <b>py launch.py</b>). Choose Cinema in the browser it opens.",
        [["Back to films", menu]],
      );
      return;
    }
    const restoreMusic = document
      .getElementById("music")
      .textContent.includes("On");
    if (restoreMusic) music();
    panel.className = "screening";
    panel.innerHTML =
      '<div class="projection"><iframe allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><nav><button id=films>‹ Films</button><button id=stop>Leave seat</button></nav>';
    let player = panel.querySelector("iframe");
    if (file) {
      const video = document.createElement("video");
      video.controls = true;
      video.playsInline = true;
      video.autoplay = true;
      player.replaceWith(video);
      player = video;
    }
    player.title = name;
    player.src = file
      ? URL.createObjectURL(file)
      : "https://www.youtube-nocookie.com/embed/" +
        id +
        "?playsinline=1&autoplay=1&origin=" +
        encodeURIComponent(location.origin);
    let stop = world.project(panel.querySelector(".projection"));
    function end() {
      if (file) {
        player.pause();
        URL.revokeObjectURL(player.src);
      }
      player.remove();
      stop();
      panel.oncancel = cancel;
      if (restoreMusic) music();
    }
    let cancel = panel.oncancel;
    panel.oncancel = (e) => {
      e.preventDefault();
      end();
      leave();
    };
    panel.querySelector("#stop").onclick = () => {
      end();
      leave();
    };
    panel.querySelector("#films").onclick = () => {
      end();
      menu();
    };
    panel.querySelector("#stop").focus();
  }
  function menu() {
    show(
      "Screen 01  /  Orbit Cinema",
      "Now showing",
      "Streaming requires internet. Local videos stay on your device.",
      [
        ...films.map((f) => ["▶  " + f[0], () => play(f)]),
        [
          "Play a local video…",
          () => {
            let input = document.createElement("input");
            input.type = "file";
            input.accept = "video/*";
            input.onchange = () => {
              let f = input.files[0];
              if (f) play([f.name], f);
            };
            input.click();
          },
        ],
      ],
    );
    panel.className = "films";
    panel.querySelectorAll("section button").forEach(
      (b) =>
        (b.onpointerenter = (e) => {
          if (e.pointerType === "mouse") b.focus({ preventScroll: true });
        }),
    );
  }
  menu();
}
