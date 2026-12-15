import * as T from "three";
export const rooms = [
  [0, -1],
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
  [1, 0],
  [1, -1],
];
export const colors = [
  "#a29bff",
  "#7eb7ff",
  "#ffac7f",
  "#e99abc",
  "#6adac8",
  "#bd9bff",
  "#91afff",
  "#75dcac",
];
export function screen(title, index, complete = false) {
  let sheet = document.createElement("canvas");
  sheet.width = 1280;
  sheet.height = 720;
  let c = sheet.getContext("2d"),
    accent = complete ? "#65efbd" : colors[index] || "#a09aff";
  function rect(x, y, w, h, color, r = 12) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function type(s, x, y, size = 27, color = "#eff0fb", weight = 500) {
    c.fillStyle = color;
    c.font = weight + " " + size + "px system-ui,sans-serif";
    c.fillText(s, x, y);
  }
  function dot(x, y, col) {
    rect(x - 10, y - 10, 20, 20, col, 10);
  }
  let dim = "#a8acbe",
    line = "#292b38",
    base = "#13141b";
  rect(0, 0, 1280, 720, base, 0);
  rect(0, 0, 286, 720, "#1b1c25", 0);
  rect(26, 28, 42, 42, accent);
  type("A", 36, 59, 26, base, 800);
  type("Aurora", 84, 59, 30, "white", 650);
  type("⌄", 232, 58);
  [
    "✧   Workbench",
    "▤   Issues",
    "◇   Triage",
    "◎   My issues",
    "◷   Cycles",
    "▱   Projects",
    "⊞   Views",
    "⌘   Code",
  ].forEach((s, i) => {
    if (i === index) rect(14, 101 + i * 67, 254, 57, "#363746");
    type(s, 32, 139 + i * 67, 25, i === index ? "white" : dim);
  });
  type("TEAM    /    WEB", 32, 687, 19, dim);
  type("Web    /    " + title, 330, 57, 26);
  type(complete ? "✓   Complete" : "•••     +", 1045, 57, 25, accent);
  rect(286, 90, 994, 2, line);
  type(title, 334, 179, 52, "white", 650);
  type("AURORA    /    0" + (index + 1), 1008, 174, 20, accent);
  const rows = [
    "Fix broken invite link",
    "Audit keyboard navigation",
    "Draft launch announcement",
    "Polish onboarding",
    "Test invite flow",
  ];
  function row(i, label, meta) {
    let y = 226 + i * 87;
    rect(327, y, 910, 80, i === 0 ? "#292b3a" : "#1a1b23");
    dot(364, y + 40, i === 0 ? accent : "#646879");
    type(label, 395, y + 50, 26);
    type(meta, 1018, y + 50, 22, dim);
  }
  if (index === 0 || index === 7) {
    rect(334, 225, 895, 340, "#1b1c27");
    type("✦   Linear Agent", 376, 288, 32, accent, 650);
    type(
      index ? "Review the invite fix" : "What should we discuss first?",
      376,
      357,
      35,
    );
    type(
      index
        ? "WEB-42     +24   −6      ✓ Tests passed"
        : "＋   Context      /      Aurora",
      376,
      452,
      25,
      dim,
    );
    rect(373, 489, 115, 51, "#343648");
    type(index ? "Code" : "Chat", 397, 524, 24);
    rect(1140, 486, 55, 55, accent);
    type("↑", 1155, 525, 32, base);
    type("Recent    /    Launch readiness", 338, 640, 26, dim);
  } else if (index === 5 || index === 4) {
    for (let i = 0; i < 10; i++) rect(605 + i * 65, 235, 2, 390, line);
    ["Discovery", "Build", "Beta", "Launch"].forEach((s, i) => {
      type(s, 337, 298 + i * 95);
      rect(610 + i * 143, 262 + i * 95, 174, 47, i === 2 ? accent : "#464a66");
      dot(620 + i * 143, 285 + i * 95, "white");
    });
    rect(982, 211, 3, 448, accent);
  } else if (index === 1 || index === 6) {
    ["Todo", "In Progress", "Done"].forEach((s, j) => {
      let x = 329 + j * 306;
      dot(x + 14, 253, colors[j + 2]);
      type(s, x + 39, 262, 25);
      for (let k = 0; k < [2, 3, 1][j]; k++) {
        let y = 289 + k * 126;
        rect(x, y, 289, 112, "#272934");
        type("WEB-" + (42 + j * 3 + k), x + 17, y + 34, 19, dim);
        type(
          ["Invite link", "New layout", "Test beta", "Review"][j + k],
          x + 17,
          y + 76,
          26,
        );
        dot(x + 257, y + 30, colors[k]);
      }
    });
  } else
    rows.forEach((s, i) =>
      row(
        i,
        s,
        index === 2
          ? ["Duplicate", "New", "New", "Snoozed", "New"][i]
          : ["Mina", "You", "Ada", "Mina", "You"][i],
      ),
    );
  let tex = new T.CanvasTexture(sheet);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
export function placard(text, color, sub = "") {
  let el = document.createElement("canvas");
  el.width = 1024;
  el.height = 192;
  let c = el.getContext("2d");
  c.fillStyle = "#10121c";
  c.fillRect(0, 0, 1024, 192);
  c.fillStyle = color;
  c.fillRect(0, 0, 10, 192);
  c.font = "600 72px system-ui";
  c.fillText(text, 54, 99);
  c.font = "500 33px monospace";
  c.fillText(sub, 58, 156);
  let t = new T.CanvasTexture(el);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
