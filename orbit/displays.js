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
  const dim = "#989aa5",
    line = "#292a30",
    base = "#101114";
  rect(0, 0, 1280, 720, "#16171b", 0);
  rect(265, 9, 1007, 705, line, 14);
  rect(266, 10, 1005, 703, base, 14);
  rect(22, 26, 31, 31, "#6266ed", 7);
  type("A", 29, 49, 21, "white", 700);
  type("Aurora  ⌄", 65, 50, 23, "#eeeef0", 600);
  type("⌕    ✎", 183, 50, 24, dim);
  let links = [
    ["▱  Inbox", -1],
    ["◎  My issues", 3],
    ["✧  Workbench", 0],
    ["Workspace", -1],
    ["◆  Projects", 5],
    ["▦  Views", 6],
    ["Your teams", -1],
    ["▾  Web", -1],
    ["    ◫  Issues", 1],
    ["    ◇  Triage", 2],
    ["    ◷  Cycles", 4],
    ["    ◆  Projects", -1],
    ["    ▦  Views", -1],
  ];
  links.forEach(([label, id], j) => {
    let y = 102 + j * 45,
      heading = j === 3 || j === 6,
      active = id === (index === 7 ? 0 : index);
    if (active) rect(12, y - 29, 241, 39, "#2c2d33", 7);
    type(
      label,
      26,
      y,
      heading ? 18 : 21,
      active ? "#fff" : heading ? "#878994" : "#c3c4cc",
      heading ? 600 : 500,
    );
  });
  type("⚙   Settings", 26, 684, 19, dim);
  let name = [
    "Workbench",
    "Issues",
    "Triage",
    "My issues",
    "Cycles",
    "Projects",
    "Views",
    "Workbench",
  ][index];
  type(
    (index === 0 || index === 7
      ? "✧   "
      : index === 3
        ? "◎   "
        : "Web   ›   ") + name,
    295,
    51,
    23,
    "#e5e5eb",
    600,
  );
  type(
    complete ? "✓  Complete" : "•••      ＋",
    1100,
    51,
    21,
    complete ? "#70dbad" : dim,
  );
  rect(267, 76, 1004, 1, line);
  let tabs = [
    "New chat     Recent",
    "All issues       Active       Backlog",
    "Triage       Snoozed",
    "Assigned       Created       Subscribed",
    "Current       Upcoming       Past",
    "All projects       Roadmap",
    "Mina’s active work",
    "Code      /      WEB-42",
  ][index];
  type(tabs, 298, 115, 20, "#dddde4");
  rect(295, 132, 90, 2, "#a9aaff");
  rect(267, 135, 1004, 1, line);
  type("≡   Filter", 298, 174, 20, dim);
  rect(1100, 145, 145, 39, "#23242a", 7);
  type("☷   Display", 1117, 172, 19, "#dddde5");
  rect(267, 194, 1004, 1, line);
  function status(x, y, j) {
    c.beginPath();
    c.arc(x, y, 10, 0, Math.PI * 2);
    c.lineWidth = 3;
    c.strokeStyle = ["#92959e", "#f3c34e", "#828cf6"][j];
    c.stroke();
    if (j === 1) {
      c.beginPath();
      c.arc(x, y, 6, -Math.PI / 2, Math.PI / 2);
      c.fillStyle = "#f3c34e";
      c.fill();
    }
    if (j === 2) {
      dot(x, y, "#717ce9");
      type("✓", x - 7, y + 5, 15, "white", 700);
    }
  }
  function avatar(x, y, j) {
    rect(x - 14, y - 14, 28, 28, ["#654784", "#266766", "#975835"][j], 14);
    type(["M", "A", "J"][j], x - 7, y + 6, 16, "#fff", 600);
  }
  const rows = [
    "Fix broken invite link",
    "Audit keyboard navigation",
    "Draft launch announcement",
    "Polish onboarding",
    "Test invite flow",
  ];
  function row(i, label, meta) {
    let y = 207 + i * 75;
    rect(267, y, 1003, 74, i === 0 ? "#202126" : base, 0);
    rect(267, y + 74, 1003, 1, line);
    type("▥", 294, y + 45, 19, dim);
    type("WEB-" + (42 + i), 334, y + 45, 19, dim);
    status(450, y + 37, i % 3);
    type(label, 480, y + 45, 21);
    type(meta, 991, y + 45, 19, dim);
    avatar(1216, y + 37, i % 3);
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
        ? "WEB-42     +24   −6      1 test failed"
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
  } else if (index === 5) {
    for (let i = 0; i < 10; i++) rect(605 + i * 65, 235, 2, 390, line);
    ["Discovery", "Build", "Beta", "Launch"].forEach((s, i) => {
      type(s, 337, 298 + i * 95);
      rect(610 + i * 143, 262 + i * 95, 174, 47, i === 2 ? accent : "#464a66");
      dot(620 + i * 143, 285 + i * 95, "white");
    });
    rect(982, 211, 3, 448, accent);
  } else if (index === 1) {
    ["Todo", "In Progress", "Done"].forEach((s, j) => {
      let x = 282 + j * 327;
      status(x + 16, 231, j);
      type(s, x + 39, 239, 21);
      type("" + [2, 3, 1][j], x + 180, 239, 18, dim);
      type("•••   +", x + 244, 239, 18, dim);
      for (let k = 0; k < [2, 3, 1][j]; k++) {
        let y = 261 + k * 146;
        rect(x, y, 312, 135, "#34353c", 11);
        rect(x + 1, y + 1, 310, 133, "#1b1c21", 10);
        type("WEB-" + (42 + j * 3 + k), x + 17, y + 31, 18, dim);
        avatar(x + 282, y + 25, (j + k) % 3);
        status(x + 24, y + 64, j);
        type(
          ["Fix invite link", "New layout", "Test beta", "Review copy"][j + k],
          x + 45,
          y + 71,
          21,
          "#eeeef3",
          550,
        );
        rect(x + 15, y + 92, 104, 28, "#292a30", 14);
        rect(x + 25, y + 102, 8, 8, k ? "#9d9aff" : "#ee7584", 4);
        type(k ? "Feature" : "Bug", x + 41, y + 112, 16);
        type("◈  Aurora", x + 146, y + 112, 16, dim);
      }
    });
  } else if (index === 6) {
    rect(291, 211, 425, 37, "#252631");
    type("Assignee: Mina    ·    Status: In Progress", 302, 237, 19);
    type("◐    In Progress     1", 302, 303, 22);
    type("WEB-42      Fix broken invite link", 312, 369, 22);
    avatar(1190, 360, 0);
  } else if (index === 4) {
    type("Cycle 24", 300, 259, 32, "#eee", 600);
    type("3 of 5 points   ·   Current cycle", 300, 304, 21, dim);
    rect(300, 336, 910, 9, line);
    rect(300, 336, 546, 9, "#818cf8");
    row(3, rows[0], "3 points");
    row(4, rows[4], "2 points");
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
