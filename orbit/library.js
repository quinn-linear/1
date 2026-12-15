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
export function library(box, panel) {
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
    box(28, 7.16, -14 + 3.6 * s, 13, 0.12, 0.18, "#ffe2a8");
    for (let r = 0; r < 5; r++) {
      box(28, 1 + r * 1.13, -14 + 6.35 * s, 13, 0.11, 0.92, "#704f3b", true);
      box(28, 1.07 + r * 1.13, -14 + 5.87 * s, 13, 0.025, 0.04, "#ffe4b1");
      for (let j = 0; j < 33; j++) {
        let h = 0.5 + 0.42 * Math.abs(Math.sin(j * 7 + r));
        box(
          22 + j * 0.375,
          1.07 + r * 1.13 + h / 2,
          -14 + s * 6.33,
          0.32,
          h,
          0.55,
          ["#785f50", "#3e4c54", "#8a6948", "#564354", "#5a655e"][
            (j * 3 + r) % 5
          ],
        );
      }
    }
  }
  panel(
    34.45,
    5.3,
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
  box(34.1, 1, -14, 1.1, 2, 12.8, "#594231", true);
  box(33.53, 2, -14, 0.13, 0.06, 12.8, "#ffe9c4");
  books.forEach(([title, author, path, color], i) => {
    let z = -19 + i * 2;
    box(33.88, 3.19, z, 0.44, 2.31, 1.71, color, true);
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
