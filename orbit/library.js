import { wallOfNames, credits } from "./credits.js";
import * as T from "three";
import { placard } from "./displays.js";
const books = [
  [
    "A calmer interface for a product in motion",
    "Charlie Aufmann & Maxime Heckel",
    "now/behind-the-latest-design-refresh",
    "#a3affe",
    "Look at the sidebar after opening an issue. Its quieter color helps the title and discussion stand out. Linear also softened borders and put recurring actions in predictable places.",
    "Compare the navigation rail and the active pane in Workbench. Which gets your attention first?",
  ],
  [
    "How we built Linear Agent",
    "Matthijs Wolting",
    "now/how-we-built-linear-agent",
    "#80dfc0",
    "An agent needs room to improvise, but people need to understand what it will do. The team defined boundaries for actions instead of scripting a fixed sequence for every possible task.",
    "Try attaching a project in Workbench and asking about a specific decision.",
  ],
  [
    "Rebuilding Linear’s delta sync read path",
    "Peter Travers",
    "now/rebuilding-delta-sync-read-path",
    "#ffb278",
    "When a device reconnects, it needs the changes it missed. Linear redesigned the way it finds those changes so that catching up stays responsive as the history grows.",
    "Visit the Sync Engine. Imagine one stream carrying updates to a returning device.",
  ],
  [
    "Code review at Linear",
    "Tim Qi",
    "data/code-review",
    "#a3d2ff",
    "This analysis uses a year of engineering activity to examine how coding agents changed the work of reviewing changes. Producing a diff and deciding whether to ship it are different jobs.",
    "At the Code station, check the test result before annotating the diff.",
  ],
  [
    "Output isn’t design",
    "Karri Saarinen",
    "now/output-isn-t-design",
    "#f1a5bb",
    "Generating more versions of an interface does not settle what it should do. The designer still needs to judge the alternatives and choose which details matter.",
    "What would you remove from the board without losing context?",
  ],
  [
    "Linear Documents",
    "Karri Saarinen",
    "now/documents",
    "#e2d795",
    "Writing alongside project work keeps decisions and plans close to the issues they explain. The same context can help teammates and agents understand why a change matters.",
    "Think of one decision you’d document before planning the next cycle.",
  ],
];
export const inLibrary = (x, z) => x > 21 && z < -7;
export function library(box, panel, craft) {
  wallOfNames(panel, box);
  box(28, -0.16, -14, 14, 0.32, 14, "#28242a");
  box(28, 7.55, -14, 14, 0.32, 14, "#19171d");
  box(35, 3.75, -14, 0.4, 7.5, 14, "#171718", true);
  box(21, 6, -14, 0.4, 3, 14, "#18191c");
  panel(
    20.75,
    5.5,
    -14,
    5,
    0.94,
    -Math.PI / 2,
    placard("Library", "#d8c09a", "LINEAR   /   NOW"),
  );
  for (let s of [-1, 1]) {
    box(21, 2.5, -14 + 4.9 * s, 0.4, 5, 4.2, "#28232a", true);
    box(28, 3.75, -14 + 7 * s, 14, 7.5, 0.4, "#241f24", true);
  }
  const { place, part } = craft;
  place();
  const brass = "#c69451",
    walnut = "#693e2a",
    honey = "#ffde91",
    dark = "#2c2426";
  for (let s of [-1, 1]) {
    box(28, 1, -14 + s * 6.1, 13, 1, 1.55, null, true);
    for (let r = 0; r < 5; r++) {
      let y = 0.67 + r * 1.1;
      for (let j = 0; j < 35; j++) {
        let x = 21.94 + j * 0.356,
          delta = (x - 28) / 6.1,
          z = -14 + s * (5.8 + 0.72 * delta * delta),
          a = -s * delta * 0.22;
        part("slat", x, y, z, 0.377, 0.095, 1.02, walnut, 0, a);
        part(
          "slat",
          x,
          y + 0.034,
          z - s * 0.506,
          0.39,
          0.038,
          0.044,
          brass,
          0,
          a,
        );
        part(
          "slat",
          x,
          y - 0.055,
          z - s * 0.454,
          0.39,
          0.026,
          0.048,
          honey,
          0,
          a,
          0,
          true,
        );
        for (let k = 0; k < 2; k++) {
          let h =
              0.48 + 0.45 * Math.abs(Math.sin(j * 17.34 + k * 6.85 + r * 2.4)),
            u = x + (k - 0.5) * 0.173,
            shade = [
              "#83554a",
              "#2b4b4d",
              "#866b4d",
              "#694458",
              "#435270",
              "#906338",
            ][(r * 2 + j * 5 + k) % 6];
          part("slat", u, y + 0.055 + h / 2, z, 0.156, h, 0.59, shade, 0, a);
          part(
            "rod",
            u,
            y + 0.055 + h / 2,
            z - s * 0.29,
            0.157,
            h,
            0.14,
            shade,
          );
          for (let q of [0.13, h - 0.065])
            part(
              "slat",
              u,
              y + q,
              z - s * 0.362,
              0.127,
              0.024,
              0.02,
              brass,
              0,
              a,
            );
        }
      }
    }
    for (let x of [22, 25, 28, 31, 34]) {
      let z = -14 + s * (5.26 + 0.72 * ((x - 28) / 6.1) ** 2);
      part("disk", x, 3.1, z, 0.167, 6.2, 0.167, brass);
      for (let y of [0.4, 5.92])
        part("disk", x, y, z, 0.31, 0.18, 0.31, walnut);
      if (s === 1)
        part(
          "rib",
          x,
          5.34,
          -14,
          2 * Math.abs(z + 14),
          3.94,
          3.1,
          brass,
          0,
          Math.PI / 2,
        );
    }
    for (let x of [24.8, 30.2]) {
      if (s === 1 && x === 24.8) continue;
      let z = -14 + 4.25 * s;
      box(x, 0.35, z, 2.36, 0.7, 1.38, null, true);
      part("round", x, 0.3, z, 2.44, 0.53, 1.36, walnut);
      part("round", x, 0.6, z, 2.42, 0.31, 1.32, "#52645d");
      part("round", x, 1, z + s * 0.55, 2.44, 1.08, 0.26, "#3a514a", s * 0.12);
      for (let u of [-1.13, 1.13])
        part("round", x + u, 0.69, z, 0.19, 0.58, 1.27, walnut);
      for (let k = -3; k <= 3; k++)
        part(
          "ball",
          x + k * 0.28,
          1.1,
          z + s * 0.39,
          0.048,
          0.048,
          0.049,
          brass,
        );
    }
    let z = -14 + 3.88 * s;
    box(27.5, 0.4, z, 1.16, 0.72, 1.16, null, true);
    part("disk", 27.5, 0.075, z, 0.87, 0.15, 0.87, brass);
    part("disk", 27.5, 0.49, z, 0.12, 0.9, 0.12, brass);
    part("disk", 27.5, 0.95, z, 1.45, 0.12, 1.45, walnut);
    part("disk", 27.5, 1.04, z, 0.48, 0.08, 0.48, brass);
    part("rod", 27.5, 1.41, z, 0.047, 0.78, 0.047, brass);
    part("bell", 27.5, 1.82, z, 0.8, 0.39, 0.8, honey, 0, 0, 0, true);
    part("ball", 27.5, 1.63, z, 0.32, 0.21, 0.32, "#fff2cb", 0, 0, 0, true);
  }
  for (let x of [23.5, 27.5, 31.5]) {
    part("rod", x, 6.65, -14, 0.044, 1.68, 0.044, brass);
    for (let j = 0; j < 3; j++) {
      part(
        "hoop",
        x,
        5.8 - j * 0.105,
        -14,
        2.46 - j * 0.3,
        2.46 - j * 0.3,
        2.4,
        j === 1 ? honey : brass,
        Math.PI / 2,
        0,
        0,
        j === 1,
      );
    }
    part("ball", x, 5.71, -14, 0.42, 0.39, 0.42, "#fff2db", 0, 0, 0, true);
  }
  for (let j = 0; j < 3; j++)
    part(
      "disk",
      28,
      0.014 + j * 0.008,
      -14,
      6 - j * 0.23,
      0.016,
      5.4 - j * 0.23,
      ["#664032", brass, "#65373d"][j],
    );
  panel(
    34.45,
    5.64,
    -14,
    8.6,
    1.61,
    -Math.PI / 2,
    placard(
      "Linear   /   Now",
      "#ffe6c5",
      "SELECTED WRITING     •     06 VOLUMES",
    ),
  );
  box(34.1, 1, -14, 1.1, 2, 12.8, null, true);
  part("round", 34.14, 0.99, -14, 1.36, 1.98, 12.78, dark);
  for (let k = 0; k < 78; k++)
    part(
      "rod",
      33.43,
      1,
      -20.17 + k * 0.16,
      0.093,
      1.86,
      0.093,
      k % 6 ? walnut : brass,
    );
  for (let y of [0.11, 1.91, 2.01])
    part(
      "round",
      33.99,
      y,
      -14,
      1.66,
      0.09,
      12.8,
      y === 1.91 ? honey : brass,
      0,
      0,
      0,
      y === 1.91,
    );
  books.forEach(([title, author, path, color], i) => {
    let z = -19 + i * 2;
    part("round", 33.89, 3.19, z, 0.4, 2.31, 1.7, "#f1dfbf");
    for (let side of [-1, 1])
      part("round", 33.89 + side * 0.211, 3.19, z, 0.046, 2.36, 1.74, color);
    part("disk", 33.85, 3.19, z - 0.83, 0.46, 2.36, 0.19, color);
    for (let j of [-1, -0.85, 0.85, 1])
      part("disk", 33.85, 3.19 + j, z - 0.83, 0.468, 0.04, 0.21, brass);
    let el = document.createElement("canvas");
    el.width = 500;
    el.height = 678;
    let c = el.getContext("2d");
    c.fillStyle = color;
    c.fillRect(0, 0, 500, 678);
    c.fillStyle = "#161619";
    c.font = "24px monospace";
    c.fillText("LINEAR   /   0" + (i + 1), 37, 57);
    c.font = "bold 43px system-ui";
    let line = "",
      y = 140;
    for (let word of title.split(" ")) {
      if (c.measureText(line + word).width > 435) {
        c.fillText(line, 37, y);
        y += 51;
        line = "";
      }
      line += word + " ";
    }
    c.fillText(line, 37, y);
    for (let k = 0; k < 18; k++) {
      c.beginPath();
      c.ellipse(
        250,
        476,
        166 - k * 3,
        55 + k * 2,
        k * 0.077 + i,
        0,
        Math.PI * 2,
      );
      c.stroke();
    }
    let map = new T.CanvasTexture(el);
    map.colorSpace = T.SRGBColorSpace;
    let book = panel(33.64, 3.19, z, 1.69, 2.29, -Math.PI / 2, map);
    book.userData.volume = i;
  });
}
export function readBook(show, panel, i) {
  if (i === -1) return credits(show, panel);
  function shelf() {
    show(
      "Linear   /   Now",
      "Library",
      "Choose a volume to read its notes.",
      books.map(([title], j) => ["0" + (j + 1) + "   " + title, () => open(j)]),
    );
    panel
      .querySelectorAll("section button")
      .forEach((b, j) => (b.style.borderLeft = "5px solid " + books[j][3]));
  }
  function open(j) {
    let [title, author, path, color, note, prompt] = books[j];
    show(
      "Volume 0" + (j + 1) + "   /   " + author,
      title,
      note + "<br><br><b>Try it in Orbit</b><br>" + prompt,
      [
        ["All books", shelf],
        ["Next volume →", () => open((j + 1) % books.length)],
      ],
    );
    let a = document.createElement("a");
    a.href = "https://linear.app/" + path;
    a.target = "_blank";
    a.rel = "noopener";
    a.style.color = color;
    a.textContent = "Read the full post on Linear ↗";
    panel.querySelector("section").prepend(a);
  }
  if (Number.isInteger(i)) open(i);
  else shelf();
}
