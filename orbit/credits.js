import * as T from "three";
import people from "./credits.json";
export function wallOfNames(panel, box) {
  const sheet = document.createElement("canvas");
  sheet.width = 1800;
  sheet.height = 2340;
  const c = sheet.getContext("2d");
  c.fillStyle = "#131315";
  c.fillRect(0, 0, 1800, 2340);
  c.fillStyle = "#d5b27a";
  c.font = "36px monospace";
  c.fillText(
    "LINEAR    /    LIBRARY                                     218",
    82,
    110,
  );
  c.font = "600 103px system-ui";
  c.fillStyle = "#faf6ea";
  c.fillText("Credits", 77, 247);
  c.font = "32px system-ui";
  c.fillText(
    "Team & backers    ·    linear.app/about    ·    15 Dec 2026",
    82,
    324,
  );
  c.fillStyle = "#655846";
  c.fillRect(80, 366, 1640, 3);
  c.font = "27px system-ui";
  people.forEach((name, j) => {
    let col = Math.floor(j / 55);
    c.fillStyle = j < 8 || j >= 196 ? "#f4ca87" : "#dfdedc";
    c.fillText(name, 80 + col * 416, 421 + (j % 55) * 34, 395);
  });
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  box(21.31, 2.69, -9.75, 0.1, 4.62, 3.58, "#d9ae73");
  let o = panel(21.37, 2.69, -9.75, 3.46, 4.5, Math.PI / 2, map);
  o.userData.volume = -1;
}
export function credits(show, panel) {
  show(
    "Library   /   15 Dec 2026",
    "Credits",
    "Team and backers · Linear About",
    [],
  );
  panel.className = "credits";
  let section = panel.querySelector("section");
  section.innerHTML =
    '<input type=search placeholder="Find a name" aria-label="Find a name"><small></small><div class=roster></div><a href="https://linear.app/about" target=_blank rel=noopener>About Linear ↗</a>';
  let input = section.querySelector("input"),
    list = section.querySelector(".roster");
  function search() {
    list.replaceChildren();
    let clean = (s) =>
      s
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
    people.forEach((name, j) => {
      if (!clean(name).includes(clean(input.value.trim()))) return;
      let item = document.createElement("div");
      item.textContent = name;
      item.title = j >= 196 ? "Backer" : "Team";
      list.append(item);
    });
    section.querySelector("small").textContent =
      list.childElementCount + " / " + people.length + " names";
    list.scrollTop = 0;
  }
  input.oninput = search;
  search();
  input.focus();
}
