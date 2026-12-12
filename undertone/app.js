import { createAudio } from "./audio.js";
import { reef, duration, bonusDepth, baseDrops } from "./reef.mjs";
import { paint, card, specimen } from "./art.js";
const $ = (id) => document.getElementById(id),
  sea = $("sea"),
  ctx = sea.getContext("2d"),
  audio = createAudio(),
  book = $("book"),
  result = $("result");
let pixelLimit = 1080,
  slowFrames = 0;
function resize() {
  const pixels = Math.min(
    pixelLimit,
    Math.round(sea.clientWidth * Math.min(2, devicePixelRatio)),
  );
  if (!pixels) return;
  sea.width = sea.height = pixels;
  ctx.setTransform(pixels / 600, 0, 0, pixels / 600, 0, 0);
  paint(ctx, r, aim, r.t);
}
new ResizeObserver(resize).observe(sea);
$("expand").onclick = () => {
  const big = document.body.classList.toggle("focused");
  $("expand").setAttribute("aria-pressed", big);
  $("expand").setAttribute(
    "aria-label",
    big ? "Restore layout" : "Expand reef",
  );
  $("expand").textContent = big ? "×" : "⛶";
  sea.focus({ preventScroll: true });
};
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
let shownTime, shownScore;
function hud() {
  const left = Math.max(0, duration - r.t);
  const seconds = Math.ceil(left / 60);
  if (seconds !== shownTime) {
    shownTime = seconds;
    $("time").textContent = "0:" + String(seconds).padStart(2, "0");
  }
  if (shownScore !== r.score) {
    shownScore = r.score;
    $("points").textContent = fmt(r.score);
  }
  $("bar").style.transform = "scaleX(" + left / duration + ")";
}
function hint() {
  const n = r.drops.length;
  $("pearls").setAttribute("aria-label", r.remaining + " drops left");
  $("pearls").innerHTML =
    Array.from({ length: baseDrops }, (_, i) =>
      i < baseDrops - n ? '<i class="full"></i>' : "<i></i>",
    ).join("") +
    (r.bonus
      ? '<i class="bonus ' + (r.remaining ? "full" : "") + '"></i>'
      : "");
  $("phase").textContent = n
    ? "Chain peak ×" + r.depth
    : "Five drops · 25 seconds";
  if (n >= baseDrops && r.remaining) {
    $("headline").textContent = "Bonus drop!";
    $("tip").textContent = "Use your gold drop before time runs out.";
    return;
  }
  const stage = Math.min(n, baseDrops);
  $("headline").textContent = [
    "Start a ripple.",
    "Watch for light.",
    "Find a sunstar.",
    "Let them rest.",
    "One last drop.",
    "Surfacing…",
  ][stage];
  $("tip").textContent = [
    "Aim at a cluster. Hold and slide on touch, then release. Each glow starts another ripple.",
    "Dotted halos mean twice the points and a longer ripple.",
    "Gold stars reach farthest. Every fourth link releases a wider gold surge.",
    "Dim creatures wake after four seconds. Try a fresh patch.",
    "Wait for a bright halo, then make it count.",
    "Your final ripples are still spreading.",
  ][stage];
  if (!r.bonus && n < baseDrops)
    $("tip").textContent += " Reach " + bonusDepth + " links for +1 drop.";
  if (r.bonus && n === baseDrops - 1)
    $("headline").textContent = "Two drops left.";
}
function start() {
  $("reward").textContent = "";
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
  $("details").textContent = details + (r.bonus ? " · +1 drop earned" : "");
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
    (r.bonus ? " links · +1 drop" : " links") +
    "\n" +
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
  dirty = true;
}
let touchId = null;
sea.onpointermove = (e) => {
  if (e.isPrimary) point(e);
};
sea.onpointercancel = () => {
  touchId = null;
};
sea.onpointerup = (e) => {
  if (e.pointerId !== touchId) return;
  touchId = null;
  point(e);
  if (aim.x >= 0 && aim.y >= 0 && aim.x <= 600 && aim.y <= 600) fire();
};
sea.onpointerdown = (e) => {
  if (e.isPrimary && e.button === 0) {
    point(e);
    if (e.pointerType === "touch") {
      touchId = e.pointerId;
      sea.setPointerCapture(touchId);
    } else fire();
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
  if (e.key === "Escape" && document.body.classList.contains("focused")) {
    $("expand").click();
    return;
  }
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
let dirty = true;
function tick(now) {
  requestAnimationFrame(tick);
  if (document.hidden || book.open || result.open) return;
  if (!active) {
    if (!calm.matches || dirty) {
      paint(ctx, r, aim, calm.matches ? 0 : now * 0.025);
      dirty = false;
    }
    return;
  }
  // Leave simulation timing alone on slower displays. Trim raster detail only
  // after sustained misses, not a single late frame or a pause.
  const delta = Math.max(0, now - last);
  slowFrames = delta > 24 ? slowFrames + 2 : Math.max(0, slowFrames - 1);
  if (slowFrames >= 12 && sea.width > 640) {
    pixelLimit = Math.max(640, Math.floor(sea.width * 0.82));
    slowFrames = 0;
    resize();
  }
  elapsed += delta * 0.06;
  last = now;
  const hadBonus = r.bonus;
  let index = r.hits.length;
  while (elapsed >= 1 && !r.done) {
    r.step();
    elapsed--;
  }
  if (!hadBonus && r.bonus) {
    hint();
    $("reward").textContent = bonusDepth + " links · +1 drop!";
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
resize();
requestAnimationFrame(tick);
