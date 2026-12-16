import { course, medal, routes } from "./current.mjs";
import { film, swim, swimTarget, stories, opening, prologue } from "./ocean.js";
export function voyage(audio, exit) {
  const $ = (id) => document.getElementById(id),
    dialog = $("voyage"),
    canvas = $("water"),
    c = canvas.getContext("2d", { alpha: false }),
    calm = matchMedia("(prefers-reduced-motion: reduce)");
  let w,
    h,
    index,
    stage = "closed",
    s,
    after,
    trial = false,
    misses = 0,
    age,
    last,
    remaining,
    id,
    origin,
    mouseTarget,
    dx = 0,
    dy = 0,
    request;
  let redraw = true,
    pixelBudget = 1150,
    late = 0;
  const keys = new Set();
  function clear() {
    keys.clear();
    mouseTarget = null;
    id = null;
    dx = dy = 0;
  }
  function resize() {
    redraw = true;
    w = dialog.clientWidth;
    h = dialog.clientHeight;
    const k = Math.min(1.5, devicePixelRatio, pixelBudget / Math.max(w, h));
    canvas.width = w * k;
    canvas.height = h * k;
    c.setTransform(k, 0, 0, k, 0, 0);
  }
  function close() {
    stage = "closed";
    clear();
    cancelAnimationFrame(request);
    dialog.close();
  }
  function leave() {
    close();
    exit();
  }
  $("leave").onclick = leave;
  dialog.oncancel = (e) => {
    e.preventDefault();
    if (stage === "swim") pause();
    else leave();
  };
  function set(name, title, body, label) {
    clear();
    redraw = true;
    stage = name;
    age = 0;
    last = performance.now();
    $("storyTitle").textContent = title;
    $("caption").textContent = body;
    $("action").textContent = label;
    $("panel").hidden = name === "swim";
    $("pause").hidden = name !== "swim";
    $("assist").hidden = trial || misses < 2 || name !== "lost";
    $("meter").hidden = name === "story";
    $("distance").hidden = name === "story";
    if (name !== "swim") $("action").focus();
    else canvas.focus();
  }
  function open() {
    if (!dialog.open) {
      dialog.showModal();
      resize();
      request = requestAnimationFrame(frame);
    }
  }
  let shot = -1;
  function story(i, next) {
    shot = -1;
    index = i;
    after = next;
    misses = 0;
    open();
    set(
      "story",
      stories[i][0],
      stories[i][1],
      calm.matches ? "Continue" : "Skip ›",
    );
    if (calm.matches) $("caption").textContent = stories[i].slice(1).join(" ");
    if (i !== 0) audio.bloom(i + 1, 0.5);
  }
  function ready() {
    s = course(index);
    remaining = 0;
    set(
      "ready",
      routes[index],
      "Move your mouse to aim, use arrows or drag on touch. Aim the white sight through rings. Follow gold arrows. Catch " +
        s.required +
        " rings and reach the reef before time runs out." +
        (s.hazards.length ? " Dodge red urchins or lose speed." : ""),
      "Swim →",
    );
  }
  function crossing(i, practice, done) {
    index = i;
    trial = practice;
    after = done;
    misses = 0;
    open();
    ready();
  }
  function pause() {
    if (stage === "swim")
      set("paused", "Drifting", "Your crossing is paused.", "Resume");
  }
  $("pause").onclick = pause;
  window.addEventListener("blur", pause);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
    last = performance.now();
  });
  window.addEventListener("resize", () => {
    if (dialog.open) resize();
  });
  function complete() {
    const next = after;
    close();
    next(s, false);
  }
  $("assist").onclick = () => {
    s.assisted = true;
    complete();
  };
  $("action").onclick = () => {
    audio.unlock();
    if (
      stage === "story" &&
      index === 0 &&
      calm.matches &&
      shot < prologue.length - 1
    ) {
      age = (shot + 1) * 4.6 + 0.01;
      redraw = true;
      return;
    }
    if (stage === "story" || stage === "won") complete();
    else if (stage === "lost") ready();
    else if (stage === "ready" || stage === "paused") set("swim", "", "", "");
  };
  function aim(e) {
    if (stage !== "swim" || id != null || keys.size) return;
    mouseTarget = swimTarget(s, canvas.getBoundingClientRect(), e.clientX, e.clientY);
  }
  canvas.onpointerleave = (e) => {
    if (e.pointerType === "mouse") mouseTarget = null;
  };
  canvas.onpointerdown = (e) => {
    if (stage !== "swim" || !e.isPrimary) return;
    if (e.pointerType === "mouse") return aim(e);
    mouseTarget = null;
    id = e.pointerId;
    origin = [e.clientX, e.clientY];
    canvas.setPointerCapture(id);
  };
  canvas.onpointermove = (e) => {
    if (e.pointerType === "mouse") return aim(e);
    if (id !== e.pointerId) return;
    dx = (e.clientX - origin[0]) / 48;
    dy = (origin[1] - e.clientY) / 48;
    const magnitude = Math.hypot(dx, dy);
    if (magnitude > 1) {
      dx /= magnitude;
      dy /= magnitude;
      origin = [e.clientX - dx * 48, e.clientY + dy * 48];
    }
  };
  canvas.onpointercancel =
    canvas.onlostpointercapture =
    canvas.onpointerup =
      (e) => {
        if (e.pointerId === id) clear();
      };
  dialog.onkeydown = (e) => {
    if (stage !== "swim") return;
    if (e.key.startsWith("Arrow")) {
      mouseTarget = null;
      keys.add(e.key);
      e.preventDefault();
    }
    if (e.code === "Space") {
      e.preventDefault();
      pause();
    }
  };
  dialog.onkeyup = (e) => keys.delete(e.key);
  function frame(now) {
    if (!dialog.open) return;
    request = requestAnimationFrame(frame);
    const dt = Math.max(0, now - last) / 1000;
    last = now;
    if (document.hidden) return;
    if (!redraw && stage !== "swim" && (stage !== "story" || calm.matches))
      return;
    redraw = false;
    if (!(calm.matches && stage === "story")) age += dt;
    if (stage === "story") {
      if (index === 0) {
        const current = Math.min(prologue.length - 1, Math.floor(age / 4.6));
        if (current !== shot) {
          shot = current;
          $("storyTitle").textContent = prologue[shot][0];
          $("caption").textContent = prologue[shot][1];
          if (calm.matches)
            $("action").textContent = shot === 4 ? "Play" : "Next ›";
          audio.cue(shot);
        }
        opening(c, w, h, shot, calm.matches ? 0.6 : (age / 4.6) % 1);
        if (age >= prologue.length * 4.6 && !calm.matches) complete();
        return;
      }
      if (
        !calm.matches &&
        age > 3.2 &&
        $("caption").textContent !== stories[index][2]
      ) {
        $("caption").textContent = stories[index][2];
        audio.bloom(5, 0.6);
      }
      film(c, w, h, index, calm.matches ? 0.5 : Math.min(age / 7, 1));
      if (age >= 7 && !calm.matches) complete();
      return;
    }
    if (stage === "swim") {
      // Reduce raster cost after repeated missed frames, never change physics.
      late = dt > 0.025 ? late + 2 : Math.max(0, late - 1);
      if (late >= 10 && pixelBudget > 860) {
        pixelBudget = Math.max(860, pixelBudget - 145);
        late = 0;
        resize();
      }
      remaining += Math.min(0.2, dt);
      const count = s.hits;
      while (remaining >= 1 / 60 && !s.done) {
        if (mouseTarget) {
          // Ease off over the last three units; step caps diagonal speed.
          s.step((mouseTarget.x - s.x) / 3, (mouseTarget.y - s.y) / 3);
        } else s.step(
          dx + Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft")),
          dy + Number(keys.has("ArrowUp")) - Number(keys.has("ArrowDown")),
        );
        remaining -= 1 / 60;
      }
      if (count !== s.hits) audio.bloom(s.streak + 2, 0.5);
      if (s.done) {
        if (s.won) {
          audio.finish();
          set(
            "won",
            ["", "Bronze", "Silver", "Gold"][medal(s)] + " current",
            s.hits + " rings · " + s.time.toFixed(2) + " s",
            trial ? "Trial results" : "Enter reef →",
          );
          after(s, true);
        } else {
          misses++;
          set(
            "lost",
            s.z >= s.length && s.hits < s.required
              ? "More rings needed"
              : "Caught in the tide",
            s.hits +
              " of " +
              s.required +
              " required rings · " +
              Math.min(100, Math.floor((s.z / s.length) * 100)) +
              "% crossed. " +
              (misses >= 2 && !trial
                ? "Take a tow or try again."
                : "Catch consecutive rings to gain speed."),
            "Retry crossing",
          );
        }
      }
    }
    swim(c, w, h, s, index, calm.matches);
    const text =
      Math.max(0, s.limit - s.time).toFixed(1) +
      "s  ·  " +
      s.hits +
      "/" +
      s.required +
      " needed · " +
      Math.round(s.speed) +
      " m/s";
    if ($("meter").textContent !== text) $("meter").textContent = text;
    $("distance").value = s.z / s.length;
    $("distance").hidden = false;
  }
  return {
    story,
    crossing,
    active: () => dialog.open,
    back: () => (stage === "swim" ? pause() : leave()),
  };
}
