import { createAudio } from "./audio.js";
import { reef, duration } from "./reef.mjs";
import { paint, card, specimen } from "./art.js";
const $ = (id) => document.getElementById(id),
  sea = $("sea"),
  ctx = sea.getContext("2d"),
  audio = createAudio(),
  book = $("book"),
  result = $("result");
ctx.scale(2, 2);
let data = { counts: [0, 0, 0], best: {}, runs: 0, muted: false };
try {
  const saved = JSON.parse(localStorage.getItem("undertone-v1"));
  if (saved?.counts?.length === 3 && saved.best) data = saved;
} catch {}
function save() {
  try {
    localStorage.setItem("undertone-v1", JSON.stringify(data));
  } catch {
    $("journal").title = "Progress kept for this visit only";
  }
}
const names = ["Moon jelly", "Veil ray", "Sunstar"],
  notes = ["Short ripple", "Wide ripple", "Double points · widest"];
function list(id, detail) {
  $(id).replaceChildren();
  names.forEach((name, i) => {
    const row = document.createElement("div");
    row.className = "species";
    const icon = document.createElement("canvas");
    icon.width = icon.height = 100;
    const c = icon.getContext("2d");
    c.translate(50, 50);
    c.scale(2, 2);
    specimen(c, i, i, true);
    const label = document.createElement("div");
    label.textContent = name;
    const line = document.createElement("span");
    const n = data.counts[i];
    line.textContent =
      notes[i] +
      (detail
        ? " · " +
          n +
          " lit · " +
          (n >= 100
            ? "Gold"
            : n >= 30
              ? "Silver"
              : n >= 5
                ? "Bronze"
                : "Find 5")
        : "");
    label.append(line);
    row.append(icon, label);
    $(id).append(row);
  });
}
list("guide", false);
let daily = true,
  key,
  seed,
  r,
  aim,
  active,
  last,
  elapsed,
  shareText;
const day = () => new Date().toISOString().slice(0, 10),
  fmt = (n) => n.toLocaleString("en-US");
function hud() {
  const left = Math.max(0, duration - r.t);
  $("time").textContent = "0:" + String(Math.ceil(left / 60)).padStart(2, "0");
  $("points").textContent = fmt(r.score);
  $("bar").style.transform = "scaleX(" + left / duration + ")";
}
function hint() {
  const n = r.drops.length;
  $("pearls").innerHTML = Array.from({ length: 5 }, (_, i) =>
    i < 5 - n ? '<i class="full"></i>' : "<i></i>",
  ).join("");
  $("phase").textContent = n
    ? "Chain peak ×" + r.depth
    : "Five drops · 25 seconds";
  $("headline").textContent = [
    "Start a ripple.",
    "Watch for light.",
    "Find a sunstar.",
    "Let them rest.",
    "One last drop.",
    "Surfacing…",
  ][n];
  $("tip").textContent = [
    "Tap a cluster to drop. Each creature you light sends out another ripple.",
    "Dotted halos mean twice the points and a longer ripple.",
    "Gold stars reach the farthest. Aim between them and a bright cluster.",
    "Dim creatures wake after four seconds. Try a fresh patch.",
    "Wait for a bright halo, then make it count.",
    "Your final ripples are still spreading.",
  ][n];
}
function start() {
  audio.reset();
  result.close();
  book.close();
  key = daily ? day() : "free";
  seed = daily ? key : String(Math.random());
  r = reef(seed);
  active = false;
  aim = { x: 300, y: 300 };
  elapsed = 0;
  $("daily").setAttribute("aria-pressed", daily);
  $("free").setAttribute("aria-pressed", !daily);
  $("date").textContent = daily ? key + " UTC" : "Random reef";
  $("best").textContent = fmt(data.best[key] || 0);
  hud();
  hint();
  paint(ctx, r, aim, 0);
}
function sound() {
  audio.mute(data.muted);
  $("sound").textContent = data.muted ? "Sound off" : "Sound on";
}
$("sound").onclick = () => {
  audio.unlock();
  data.muted = !data.muted;
  sound();
  save();
};
sound();
$("daily").onclick = () => {
  daily = true;
  start();
  sea.focus({ preventScroll: true });
};
$("free").onclick = () => {
  daily = false;
  start();
  sea.focus({ preventScroll: true });
};
$("restart").onclick = $("again").onclick = () => {
  start();
  sea.focus({ preventScroll: true });
};
$("journal").onclick = () => {
  const n = data.counts.reduce((a, b) => a + b, 0),
    goals = [0, 25, 100, 300, 1000];
  const rank = goals.filter((x) => x <= n).length - 1;
  $("level").textContent = [
    "Beachcomber",
    "Drifter",
    "Reef keeper",
    "Deep diver",
    "Abyssal muse",
  ][rank];
  $("progress").textContent =
    data.runs +
    " dives · " +
    n +
    " blooms" +
    (goals[rank + 1]
      ? " · " + (goals[rank + 1] - n) + " to next rank"
      : " · Top rank");
  list("entries", true);
  book.showModal();
};
book.querySelector("button").onclick = () => book.close();
book.onclose = () => (last = performance.now());
function finish() {
  active = false;
  audio.finish();
  const best = data.best[key] || 0;
  data.best[key] = Math.max(best, r.score);
  data.runs++;
  for (const h of r.hits) data.counts[h.type]++;
  save();
  $("best").textContent = fmt(data.best[key]);
  $("label").textContent =
    (daily ? key : "Free play") +
    (r.score > best ? " · New best" : " · Dive complete");
  $("total").textContent = fmt(r.score);
  card($("print").getContext("2d"), r);
  const details =
    r.hits.length + " blooms · " + r.depth + " links · " + data.runs + " dives";
  $("details").textContent = details;
  const pattern = r.drops
    .map(
      (d) =>
        ["🟦", "🟩", "🟪", "🟧", "🟨"][Math.floor(d.x / 121)] +
        ["·", "∶", "⁝"][Math.floor(d.y / 201)],
    )
    .join(" ");
  shareText =
    "Undertone · " +
    (daily ? key + " UTC" : "Free play") +
    "\n" +
    fmt(r.score) +
    " points · " +
    r.depth +
    " links\n" +
    pattern +
    "\nCan you beat my dive?";
  $("share").href =
    "https://twitter.com/intent/tweet?text=" + encodeURIComponent(shareText);
  $("copy").textContent = "Copy result";
  $("fallback").hidden = true;
  result.showModal();
}
result.oncancel = (e) => {
  e.preventDefault();
  start();
};
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(shareText);
    $("copy").textContent = "Copied!";
  } catch {
    const field = $("fallback");
    field.hidden = false;
    field.value = shareText;
    field.select();
  }
};
function fire() {
  audio.unlock();
  if (!active && daily && key !== day()) {
    const p = aim;
    start();
    aim = p;
  }
  if (!r.drop(aim.x, aim.y)) return;
  if (!active) last = performance.now();
  active = true;
  audio.drop();
  hint();
}
function point(e) {
  const b = sea.getBoundingClientRect();
  aim = {
    x: ((e.clientX - b.left) * 600) / b.width,
    y: ((e.clientY - b.top) * 600) / b.height,
  };
  if (!active) paint(ctx, r, aim, 0);
}
sea.onpointermove = point;
sea.onpointerdown = (e) => {
  if (e.isPrimary && e.button === 0) {
    point(e);
    fire();
  }
};
window.onkeydown = (e) => {
  if (book.open || e.altKey || e.metaKey || e.ctrlKey) return;
  if (e.key.toLowerCase() === "r" && !e.repeat) {
    start();
    sea.focus();
    return;
  }
  if (result.open) return;
  const arrows = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  };
  if (Object.hasOwn(arrows, e.key)) {
    e.preventDefault();
    sea.focus({ preventScroll: true });
    const [x, y] = arrows[e.key];
    const clamp = (n) => Math.max(0, Math.min(600, n));
    aim = { x: clamp(aim.x + x * 20), y: clamp(aim.y + y * 20) };
    if (!active) paint(ctx, r, aim, 0);
  } else if (e.code === "Space" && !e.target.closest("button,a,textarea")) {
    e.preventDefault();
    if (!e.repeat) fire();
  }
};
document.onvisibilitychange = () => (last = performance.now());
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let idleFrame = 0;
function tick(now) {
  requestAnimationFrame(tick);
  if (document.hidden || book.open || result.open) return;
  if (!active) {
    if (!calm.matches && now - idleFrame >= 65) {
      paint(ctx, r, aim, now * 0.025);
      idleFrame = now;
    }
    return;
  }
  elapsed += Math.max(0, now - last) * 0.06;
  last = now;
  let index = r.hits.length;
  while (elapsed >= 1 && !r.done) {
    r.step();
    elapsed--;
  }
  if (index < r.hits.length) {
    for (const h of r.hits.slice(index).slice(-6))
      audio.bloom(h.depth, h.x / 600);
    $("phase").textContent = "Chain peak ×" + r.depth;
  }
  hud();
  paint(ctx, r, aim, r.t);
  if (r.done) finish();
}
start();
requestAnimationFrame(tick);
