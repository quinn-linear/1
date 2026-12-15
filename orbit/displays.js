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
  if (index === 0 || index === 7) return workbench(index === 7, complete);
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
  if (index === 5) {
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

function workbench(code, done) {
  let el = document.createElement("canvas");
  el.width = 2146;
  el.height = 1152;
  let c = el.getContext("2d");
  const white = "#eef0f3",
    muted = "#a1a4ad",
    edge = "#26272a",
    bg = "#0e0f10";
  function box(x, y, w, h, col, r = 0) {
    c.fillStyle = col;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function text(s, x, y, col = white, size = 21, bold = 450) {
    c.fillStyle = col;
    c.font = bold + " " + size + "px system-ui";
    c.fillText(s, x, y);
  }
  function chip(s, x, y, w, active = false) {
    box(x, y, w, 45, edge, 23);
    box(x + 1, y + 1, w - 2, 43, active ? "#28292b" : "#18191b", 22);
    text(s, x + 16, y + 30, white, 19);
  }
  box(0, 0, 2146, 1152, "#090a0b");
  box(75, 0, 1, 1152, edge);
  for (let [x, w] of [
    [460, 574],
    [1048, 1086],
  ]) {
    box(x, 12, w, 1126, edge, 20);
    box(x + 1, 13, w - 2, 1124, bg, 19);
    box(x, 88, w, 1, edge);
  }
  box(12, 214, 52, 52, "#191a1b", 12);
  ["◍", "⌂", "▱", "◈", "⑂", "⌕"].forEach((s, i) =>
    text(s, 26, 59 + i * 61, i === 3 ? white : muted, 26),
  );
  text("Workbench", 108, 57);
  text("☷    ⌕    ＋", 309, 57, muted);
  text("⌘  Live trip experience", 110, 124, "#7fd8dd");
  ["Location sync notes", "Reconnect behavior", "Rollout plan"].forEach(
    (s, i) => text("├   " + s, 116, 174 + i * 49, muted),
  );
  box(95, 301, 345, 46, "#191a1c", 10);
  text("▢   Fix stale pickup ETA", 111, 332);
  text("⚒   Refresh trip state", 110, 381, muted);
  text("⑂", 399, 331, "#44c178");
  text("⑂", 399, 381, "#44c178");
  for (let y of [768, 1021, 1071]) box(76, y, 383, 1, edge);
  text("Working  2  ▾", 108, 820, muted);
  text("░  Handle rapid reconnects", 109, 869, muted);
  text("░  Add trip-sync coverage", 109, 920, muted);
  text("Snoozed  3   ›", 109, 1053, muted);
  text("Done  6   ›", 109, 1104, muted);
  text("◍  Fix stale pickup ETA", 491, 57);
  box(555, 123, 448, 149, "#1b1c1e", 20);
  [
    "Refresh the trip after reconnecting.",
    "Update the driver location and ETA",
    "without resetting the map.",
  ].forEach((s, i) => text(s, 574, 165 + i * 38, white, 23));
  text("Worked for 2m 14s   ▸", 491, 352, muted, 23);
  [
    "I’ll fetch the latest trip state, then resume live",
    "location updates.",
    "",
    "Ran pnpm test trip-sync",
    "",
    "Updated tripSync.tsx and added",
    "reconnect coverage.",
  ].forEach((s, i) => text(s, 491, 410 + i * 38, i === 3 ? muted : white, 22));
  box(479, 1041, 537, 72, "#1b1c1e", 36);
  text("Reply…", 506, 1086, muted, 22);
  text("＋    0:08  ■", 857, 1086, muted);
  text("⑂", 1081, 57, "#35c16b", 25);
  text("Refresh trip state after reconnect", 1118, 57);
  text("↗     ×", 2028, 57, muted);
  chip("Overview", 1066, 108, 113, true);
  chip("Guide", 1186, 108, 88);
  chip("Diff", 1281, 108, 71);
  chip("Cloudflare web preview   ⌄", 1466, 108, 293);
  chip("Autopilot On", 1770, 108, 168);
  chip("↗  Agent", 1950, 108, 151);
  text("Refresh trip state after reconnect", 1085, 230, white, 38, 640);
  text("●  Didier Catz", 1085, 280);
  text(
    "master ← didier/ride-4262-refresh-trip-on-reconnect",
    1248,
    280,
    muted,
    19,
  );
  ["Status", "Autopilot", "Risk", "Checks", "Branch"].forEach((s, i) => {
    let x = 1084 + i * 178;
    text(s, x, 352, muted, 18);
    chip(
      [
        done ? "✓  Done" : "⑂  Open",
        "◉ Working",
        "◈ High risk",
        "✓ Passed",
        "◉ Up to date",
      ][i],
      x,
      368,
      153,
    );
  });
  text(
    "Refreshes the active trip before live updates resume. Keeps the current map",
    1084,
    487,
    white,
    23,
  );
  text("position unchanged.", 1084, 526, white, 23);
  for (let i = 0; i < 2; i++) {
    let x = 1086 + i * 505;
    box(x, 567, 502, 285, "#18191b", 10);
    text(i ? "After" : "Before", x + 20, 601);
    box(x + 20, 638, 463, 188, "#28292b", 10);
    text(
      i
        ? "Driver en-route                        Arrives 8m"
        : "●  App Disconnected                  Reconnect",
      x + 38,
      685,
      white,
      17,
    );
    box(x + 20, 715, 463, 111, "#dae1dc");
    c.save();
    c.beginPath();
    c.rect(x + 20, 715, 463, 111);
    c.clip();
    for (let j = 0; j < 13; j++) {
      c.strokeStyle = j === 5 ? "#93b9e4" : "#fafafa";
      c.lineWidth = j === 5 ? 11 : 6;
      c.beginPath();
      c.moveTo(x + j * 47, 695);
      c.lineTo(x + j * 47 + (j % 2 ? 140 : -130), 850);
      c.stroke();
    }
    c.restore();
  }
  box(1086, 878, 1010, 257, "#151618", 18);
  text("◍  Linear Review", 1110, 922);
  text("Bugs", 1110, 995, muted);
  text(
    "○  Overlapping reconnects can apply an older trip snapshot",
    1110,
    1074,
  );
  let tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
