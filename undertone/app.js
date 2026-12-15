import { voyage } from "./voyage.js";
import { routes, medal } from "./current.mjs";
import { createAudio } from "./audio.js";
import { reef, duration, bonusDepth, baseDrops, habitats } from "./reef.mjs";
import { paint, card, specimen } from "./art.js";
const $ = (id) => document.getElementById(id),
  sea = $("sea"),
  ctx = sea.getContext("2d"),
  audio = createAudio(),
  book = $("book"),
  result = $("result");
let pixelLimit = 1080,
  slowFrames = 0;
// CSS padding reserves a narrow strip for the overlays. The transparent
// gameplay canvas and its input share a content box; water covers the whole tank.
function resize() {
  const box = sea.getBoundingClientRect(),
    style = getComputedStyle(sea);
  const width =
      box.width -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight),
    height =
      box.height -
      parseFloat(style.paddingTop) -
      parseFloat(style.paddingBottom);
  if (width <= 0 || height <= 0) return;
  const scale = Math.min(
    2,
    devicePixelRatio,
    pixelLimit / Math.max(width, height),
  );
  const x = Math.round(width * scale),
    y = Math.round(height * scale);
  if (sea.width !== x || sea.height !== y) {
    sea.width = x;
    sea.height = y;
  }
  ctx.setTransform(x / 600, 0, 0, y / 600, 0, 0);
  r.ringScale = Math.sqrt(height / width);
  paint(ctx, r, aim, r.t);
}
new ResizeObserver(resize).observe(sea);
// Keep one set of controls and handlers across both layouts.
const nav = document.querySelector("header nav");
const controls = ["home", "restart", "expand"].map((id) => {
  const button = $(id),
    slot = document.createComment(id);
  button.before(slot);
  return { button, slot };
});
let immersive = true;
function layout(big) {
  immersive = big;
  document.body.classList.toggle("focused", big);
  for (const { button, slot } of controls) {
    if (big) nav.append(button);
    else slot.after(button);
  }
  $("expand").setAttribute("aria-pressed", String(big));
  $("expand").setAttribute(
    "aria-label",
    big ? "Exit fullscreen" : "Enter fullscreen",
  );
  $("expand").textContent = big ? "Exit" : "⛶";
  $("screenMode").textContent = big ? "Exit fullscreen" : "Enter fullscreen";
}
function enterScreen() {
  // Only ask during a deliberate gesture. Embedded browsers can stay edge to edge.
  if (!immersive || document.fullscreenElement || !document.fullscreenEnabled)
    return;
  document.documentElement
    .requestFullscreen({ navigationUI: "hide" })
    .catch(() => {});
}
function toggleScreen() {
  layout(!immersive);
  if (immersive) enterScreen();
  else if (document.fullscreenElement)
    document.exitFullscreen().catch(() => {});
}
$("expand").onclick = () => {
  toggleScreen();
  sea.focus({ preventScroll: true });
};
$("screenMode").onclick = toggleScreen;
document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement && immersive) layout(false);
});
document.addEventListener(
  "click",
  (e) => {
    if (
      e.target.closest(
        "#begin,#silent,#skipOpening,#daily,#free,#expedition,#trials,#replay",
      )
    )
      enterScreen();
  },
  true,
);
layout(true);
let data = { counts: [0, 0, 0], best: {}, runs: 0, muted: false };
try {
  const saved = JSON.parse(localStorage.getItem("undertone-v1"));
  if (Array.isArray(saved?.counts) && saved.counts.length >= 3 && saved.best)
    data = saved;
} catch {}
function save() {
  try {
    // Keep unlocks earned in another tab when this tab saves a preference or result.
    const stored = JSON.parse(localStorage.getItem("undertone-v1"));
    if (data.crossings && stored?.crossings)
      data.crossings = data.crossings.map((v, i) => v || stored.crossings[i]);
    for (const [id, score] of Object.entries(stored?.best || {}))
      data.best[id] = Math.max(score, data.best[id] || 0);
    localStorage.setItem("undertone-v1", JSON.stringify(data));
  } catch {
    $("journal").title = "Progress kept for this visit only";
    $("landing").lastElementChild.textContent =
      "Storage unavailable · Progress lasts this visit";
  }
}
const names = [
    "Moon jelly",
    "Veil ray",
    "Sunstar",
    "Ribbon kelp",
    "Lanternfish",
    "Fan coral",
    "Comb jelly",
  ],
  notes = [
    "Short ripple",
    "Wide ripple",
    "Double points · wide",
    "Roots · wakes in 1.5s",
    "Triple points",
    "Rooted · widest ripple",
    "Reach grows with depth",
  ];
while (data.counts.length < names.length) data.counts.push(0);
const menu = $("menu");
let mode = "free",
  level = 0,
  won = false;
const stageKey = (i) => "expedition:" + i;
function cleared(i) {
  return data.best[stageKey(i)] >= habitats[i].goal;
}
function icon(canvas, type) {
  const g = canvas.getContext("2d");
  g.clearRect(0, 0, 128, 128);
  g.save();
  g.translate(64, 64);
  g.scale(2.7, 2.7);
  specimen(g, type, 0.5, true);
  g.restore();
}
function list(id, detail) {
  $(id).replaceChildren();
  names.forEach((name, i) => {
    if (
      !detail &&
      (mode === "expedition" && level ? ![0, 2, 2 + level].includes(i) : i > 2)
    )
      return;
    if (detail && i > 2 && !data.counts[i]) return;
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
let daily = false,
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
  const signal = r.echo
    ? "Echo · 1.5× reach · " +
      ((Math.min(duration, r.echoUntil) - r.t) / 60).toFixed(1) +
      "s"
    : r.waves.some((w) => w.type === -2)
      ? "Sonar · Free pulse"
      : r.dolphin
        ? "Tap a dolphin for free sonar"
        : "";
  const echo = $("echo");
  if (echo.textContent !== signal) echo.textContent = signal;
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
    "Tap a dolphin for free sonar. Drop on gold to use Echo.",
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
  menu.close();
  touchId = null;
  won = false;
  key = daily ? day() : mode === "expedition" ? stageKey(level) : "free";
  seed = mode === "free" ? String(Math.random()) : key;
  r = reef(seed, mode === "expedition" ? level : 0);
  list("guide", false);
  active = false;
  aim = { x: 300, y: 300 };
  elapsed = 0;
  $("modeName").textContent = daily
    ? "Daily"
    : mode === "free"
      ? "Free play"
      : "Dive " + (level + 1);
  $("date").textContent = daily
    ? key + " UTC"
    : mode === "free"
      ? "Random reef"
      : habitats[level].name + " · " + fmt(habitats[level].goal) + " pts";
  $("mission").textContent = daily
    ? "One attempt. Your first drop commits the dive."
    : mode === "expedition"
      ? "Target: " +
        fmt(habitats[level].goal) +
        (level ? " · " + names[2 + level] + ": " + notes[2 + level] : "")
      : "";
  $("focusHint").textContent = daily
    ? "Daily · First drop uses your attempt"
    : mode === "expedition"
      ? habitats[level].name + " · " + fmt(habitats[level].goal) + " pts"
      : "Free play · Five drops";
  $("restart").hidden = daily;
  $("best").textContent = fmt(data.best[key] || 0);
  hud();
  hint();
  resize();
}
function sound() {
  audio.mute(data.muted);
  audio.setMusic(!!data.musicOff);
  $("music").textContent =
    data.musicOff || data.muted ? "Music off" : "Music on";
  $("sound").textContent = data.muted ? "Sound off" : "Sound on";
}
$("music").onclick = () => {
  data.musicOff = data.muted ? false : !data.musicOff;
  if (!data.musicOff) data.muted = false;
  sound();
  audio.unlock();
  save();
};
$("sound").onclick = () => {
  audio.unlock();
  data.muted = !data.muted;
  sound();
  save();
};
sound();
const dailyKey = (date) => "undertone:daily:" + date;
function status(date) {
  try {
    return localStorage.getItem(dailyKey(date));
  } catch {
    return "blocked";
  }
}
function refreshMenu() {
  const today = day(),
    entry = status(today);
  $("daily").disabled = !!entry;
  if (entry === "blocked")
    $("landing").lastElementChild.textContent =
      "Storage unavailable · Progress lasts this visit";
  $("today").textContent =
    entry === "blocked"
      ? "Enable local storage to play"
      : entry
        ? (entry === "started"
            ? "Attempt used"
            : "Score " + fmt(Number(entry))) + " · Resets 00:00 UTC"
        : "One attempt · Resets 00:00 UTC";
  $("route").textContent =
    habitats.filter((_, i) => cleared(i)).length +
    " / " +
    habitats.length +
    " reefs cleared · Discover new life";
}
function home(message = "") {
  active = false;
  touchId = null;
  audio.reset();
  result.close();
  book.close();
  $("notice").textContent = message;
  refreshMenu();
  $("landing").hidden = false;
  $("map").hidden = true;
  if (!menu.open) menu.showModal();
}
function choose(next, i = 0) {
  mode = next;
  daily = mode === "daily";
  level = i;
  start();
  sea.focus({ preventScroll: true });
}
const journey = voyage(audio, () => home());
// Earlier versions unlocked the next reef immediately after scoring.
if (!data.crossings) {
  data.crossings = routes.map((_, i) => cleared(i));
  save();
}
function story(i, next) {
  menu.close();
  result.close();
  journey.story(i, next);
}
function pass(i, trial = false) {
  menu.close();
  result.close();
  journey.crossing(i, trial, (s, checkpoint) => {
    if (checkpoint || s.assisted) {
      if (!trial) data.crossings[i] = true;
      if (s.won) {
        const k = (trial ? "rush2:" : "crossing2:") + i;
        data.best[k] = Math.max(
          data.best[k] || 0,
          100000 - Math.round(s.time * 60),
        );
        data.best[k + ":medal"] = Math.max(
          data.best[k + ":medal"] || 0,
          medal(s),
        );
      }
      save();
    }
    if (!checkpoint) {
      if (trial) map(true);
      else choose("expedition", i + 1);
    }
  });
}
function travel(i) {
  story(i + 1, () => pass(i));
}
function map(trial = false) {
  home();
  $("landing").hidden = true;
  $("map").hidden = false;
  $("stages").replaceChildren();
  $("mapTitle").textContent = trial ? "Current trials" : "Expedition";
  $("mapTip").textContent = trial
    ? "Race the currents. Catch every ring for gold."
    : "Clear each reef and ride the current to the next.";
  if (trial) {
    routes.forEach((name, i) => {
      const b = document.createElement("button"),
        k = "rush2:" + i;
      b.textContent =
        name +
        (data.best[k]
          ? " · " +
            ["", "Bronze", "Silver", "Gold"][data.best[k + ":medal"]] +
            " · " +
            "Fastest " +
            ((100000 - data.best[k]) / 60).toFixed(2) +
            "s"
          : " · Race →");
      b.onclick = () => pass(i, true);
      $("stages").append(b);
    });
    return;
  }
  habitats.forEach((h, i) => {
    const btn = document.createElement("button"),
      tile = document.createElement("canvas"),
      desc = document.createElement("span");
    tile.width = tile.height = 128;
    icon(tile, i ? i + 2 : 0);
    btn.disabled = i > 0 && !cleared(i - 1);
    btn.id = "dive" + i;
    desc.textContent = btn.disabled
      ? "Locked"
      : (cleared(i) ? "✓ " : "") +
        fmt(data.best[stageKey(i)] || 0) +
        " / " +
        fmt(h.goal);
    btn.append(tile, i + 1 + " · " + h.name, desc);
    const pending = i > 0 && cleared(i - 1) && !data.crossings[i - 1];
    if (pending) desc.textContent = "Swim to unlock →";
    btn.onclick = () => (pending ? travel(i - 1) : choose("expedition", i));
    $("stages").append(btn);
  });
}
for (const [i, id] of ["daily", "expedition", "free"].entries())
  icon($(id).querySelector("canvas"), [2, 3, 1][i]);
menu.oncancel = (e) => {
  e.preventDefault();
  if (!$("map").hidden) home();
};
$("home").onclick = () => {
  if (
    active &&
    daily &&
    !confirm("Leave Daily? This uses today’s attempt without saving a score.")
  )
    return;
  home();
};
$("modes").onclick = $("back").onclick = () => home();
$("daily").onclick = () => choose("daily");
$("free").onclick = () => choose("free");
$("expedition").onclick = () => map();
$("trials").onclick = () => map(true);
$("replay").onclick = () => {
  audio.unlock();
  story(0, () => home());
};
$("restart").onclick = () => {
  if (!daily) choose(mode, level);
};
$("again").onclick = () => {
  if (daily) home();
  else if (mode === "expedition" && won) {
    if (level + 1 === habitats.length) story(5, () => map());
    else if (data.crossings[level]) choose(mode, level + 1);
    else travel(level);
  } else choose(mode, level);
};
setInterval(() => {
  if (menu.open) refreshMenu();
}, 1000);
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
  if (daily) {
    try {
      localStorage.setItem(dailyKey(key), String(r.score));
    } catch {
      /* The first-drop mark still prevents another attempt. */
    }
  }
  won = mode === "expedition" && r.score >= habitats[level].goal;
  const next = habitats[level + 1];
  $("again").textContent = daily
    ? "Back to modes"
    : won
      ? next
        ? data.crossings[level]
          ? "Next reef →"
          : "Ride the current →"
        : "Hear the finale"
      : "Dive again";
  $("modes").hidden = daily;
  $("outcome").textContent = daily
    ? "Next Daily at 00:00 UTC"
    : mode === "free"
      ? ""
      : won
        ? next
          ? "Reef cleared · " + names[level + 3] + " awaits"
          : "Expedition complete!"
        : fmt(habitats[level].goal - r.score) + " points short · Try again";
  const best = data.best[key] || 0;
  data.best[key] = Math.max(best, r.score);
  data.runs++;
  for (const h of r.hits) data.counts[h.type]++;
  save();
  $("best").textContent = fmt(data.best[key]);
  $("label").textContent =
    (daily
      ? "Daily · " + key
      : mode === "expedition"
        ? habitats[level].name
        : "Free play") + (r.score > best ? " · New best" : " · Dive complete");
  $("total").textContent = fmt(r.score);
  card($("print").getContext("2d"), r);
  const details =
    r.hits.length + " blooms · " + r.depth + " links · " + data.runs + " dives";
  $("details").textContent =
    details +
    (r.bonus ? " · +1 drop earned" : "") +
    (r.sonarCount ? " · Sonar ×" + r.sonarCount : "") +
    (r.echoCount ? " · Echo ×" + r.echoCount : "");
  const pattern = r.drops
    .map(
      (d) =>
        ["🟦", "🟩", "🟪", "🟧", "🟨"][Math.floor(d.x / 121)] +
        ["·", "∶", "⁝"][Math.floor(d.y / 201)],
    )
    .join(" ");
  shareText =
    "Undertone · " +
    (daily
      ? "Daily · " + key + " UTC"
      : mode === "expedition"
        ? "Expedition · " + habitats[level].name
        : "Free play") +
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
  home();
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
let claiming = false;
async function fire() {
  if (menu.open || result.open || book.open || claiming || !r.canDrop) return;
  audio.unlock();
  if (!active && daily) {
    if (key !== day())
      return home("A new Daily is ready. Select Daily to see the new reef.");
    const round = r,
      spot = aim;
    const claim = () => {
      if (round !== r || menu.open || day() !== key) return false;
      if (status(key)) return false;
      localStorage.setItem(dailyKey(key), "started");
      return true;
    };
    claiming = true;
    let allowed = false;
    try {
      allowed = navigator.locks
        ? await navigator.locks.request(dailyKey(key), claim)
        : claim();
    } catch {
      if (round === r)
        home("Daily needs browser storage. Free play is still available.");
      return;
    } finally {
      claiming = false;
    }
    if (round !== r || menu.open) return;
    if (!allowed)
      return home(
        "Daily is unavailable. Check today’s entry or try Expedition.",
      );
    aim = spot;
  }
  const d = r.dolphinAt(aim.x, aim.y);
  if (d && r.sonar(d)) {
    audio.sonar(Math.max(0, Math.min(1, d.x / 600)));
    return;
  }
  if (!r.drop(aim.x, aim.y)) return;
  if (!active) last = performance.now();
  active = true;
  audio.drop();
  if (r.drops.at(-1).boosted) audio.bloom(7, aim.x / 600);
  hint();
}
function point(e) {
  const b = sea.getBoundingClientRect(),
    style = getComputedStyle(sea);
  const left = parseFloat(style.paddingLeft),
    top = parseFloat(style.paddingTop),
    width = b.width - left - parseFloat(style.paddingRight),
    height = b.height - top - parseFloat(style.paddingBottom);
  const axis = (v, length) => Math.max(0, Math.min(600, (600 * v) / length));
  aim = {
    x: axis(e.clientX - b.left - left, width),
    y: axis(e.clientY - b.top - top, height),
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
  const rect = sea.getBoundingClientRect();
  if (
    e.clientX >= rect.left &&
    e.clientX <= rect.right &&
    e.clientY >= rect.top &&
    e.clientY <= rect.bottom
  )
    fire();
};
sea.onpointerdown = (e) => {
  if (e.isPrimary && e.button === 0) {
    point(e);
    if (e.pointerType === "touch" && r.dolphinAt(aim.x, aim.y)) {
      touchId = null;
      fire();
      return;
    }
    if (e.pointerType === "touch") {
      touchId = e.pointerId;
      sea.setPointerCapture(touchId);
    } else fire();
  }
};
window.undertoneBack = () => {
  if ($("welcome").open) {
    $("skipOpening").click();
    return true;
  }
  if (journey.active()) journey.back();
  else if (book.open) book.close();
  else if (menu.open && !$("map").hidden) home();
  else if (menu.open) return false;
  else if (result.open) home();
  else if (document.body.classList.contains("focused")) $("expand").click();
  else $("home").click();
  return true;
};
window.onkeydown = (e) => {
  if ($("welcome").open) return;
  if (
    journey.active() ||
    menu.open ||
    book.open ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey
  )
    return;
  if (!daily && e.key.toLowerCase() === "r" && !e.repeat) {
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
  if ($("welcome").open) return;
  if (
    journey.active() ||
    document.hidden ||
    menu.open ||
    book.open ||
    result.open
  )
    return;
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
  if (slowFrames >= 12 && Math.max(sea.width, sea.height) > 640) {
    pixelLimit = Math.max(
      640,
      Math.floor(Math.max(sea.width, sea.height) * 0.82),
    );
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
function begin(silent, skip = false) {
  $("welcome").close();
  data.introSeen = true;
  if (!skip) {
    data.muted = silent;
    sound();
    if (!silent) audio.unlock();
  }
  save();
  if (skip) home();
  else story(0, () => home());
}
$("begin").onclick = () => begin(false);
$("silent").onclick = () => begin(true);
$("skipOpening").onclick = () => begin(false, true);
$("welcome").oncancel = (e) => {
  e.preventDefault();
  begin(false, true);
};
if (data.introSeen) home();
else $("welcome").showModal();
requestAnimationFrame(tick);
