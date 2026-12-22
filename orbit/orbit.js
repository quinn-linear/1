import { inLibrary, readBook } from "./library.js";
import { inCinema } from "./cinema.js";
import { missions, lab } from "./labs.js";
import { club } from "./club.js";
import { arena } from "./world.js";
import settings from "./lights-out.json";
const $ = (id) => document.getElementById(id),
  panel = $("panel"),
  call = $("call");
let world;
try {
  world = arena(missions.slice(0, 8).map((m) => m[0]));
} catch (error) {
  document.body.textContent =
    "Orbit needs WebGL 2. Enable hardware acceleration and reopen this file in a recent desktop browser.";
  throw error;
}
let done = new Set(),
  target = 0,
  near = -1,
  points = 0,
  started = false,
  current = -1,
  mistakes = 0,
  best = 0;
try {
  best = Number(localStorage.orbitBest) || 0;
} catch {}
const music = club($("music"), () => done.size, world.pos);
world.crew.syncMusic(music);
function show(tag, title, body, actions, closable = true) {
  panel.onkeydown = null;
  panel.className = started ? "" : "intro";
  panel.innerHTML =
    (closable
      ? '<button id=exit aria-label="Return to arena">×</button>'
      : "") +
    "<small>" +
    tag +
    "</small><h1>" +
    title +
    "</h1><p>" +
    body +
    "</p><section></section><div role=status id=hint></div>";
  if ($("exit")) $("exit").onclick = leave;
  for (let [label, fn, primary] of actions) {
    let b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    if (primary) b.className = "primary";
    panel.querySelector("section").append(b);
  }
  release();
  if (!panel.open) panel.showModal();
  panel.querySelector("section button")?.focus();
}
function leave() {
  current = -1;
  panel.querySelector("iframe")?.remove();
  panel.close();
  updatePointer();
  capture();
}
panel.oncancel = (e) => {
  e.preventDefault();
  if (started) leave();
};
function navigate(i) {
  target = i;
  world.face(i);
  leave();
}
function map() {
  if (world.slide.active || world.lights.committed) return;
  show(
    "Navigation / Choose a station",
    "Workspace directory",
    "Follow a route on the floor plan or travel straight to a room.",
    [
      ...(world.crew.online
        ? [
            [
              "Leave multiplayer · Continue solo",
              () => {
                world.crew.stop();
                leave();
              },
            ],
          ]
        : []),
      ["◉   Central orb", () => visit(0)],
      ["●   Lights Out · Main room", () => visit(15)],
      ["♫   DJ console", () => visit(11)],
      [
        music.effectsOn ? "Mute ambience & slide sounds" : "Enable ambience & slide sounds",
        () => {
          music.effects(!music.effectsOn);
          leave();
        },
      ],
      ["⚑   Flag Rush", () => visit(12)],
      ["❄   Library · Snow Tower", () => visit(14)],
      ["✧   Orbit (26) canopy", () => visit(9)],
      ["✦   Angel detail", () => visit(10)],
      ["◌   Observation deck · Space slide", () => visit(1)],
      ["⇄   Sync Engine", () => visit(2)],
      ["▶   Cinema", () => visit(3)],
      ["▥   Library", () => visit(4)],
      ["☕   Reading nook", () => visit(8)],
      ["▧   Poster gallery", () => visit(5)],
      ["◈   Library credits", () => visit(6)],
      ["◉   Birch stool", () => visit(7)],
    ].concat(
      world.gates
        .map(({ name }, i) => [
          (done.has(i) ? "✓ " : "0" + (i + 1) + "  ") + name,
          () =>
            show("Station 0" + (i + 1), name, missions[i][1], [
              ["Follow route", () => navigate(i)],
              [
                "Travel to room",
                () => {
                  target = i;
                  world.travel(i);
                  leave();
                },
              ],
              ["Open practice console", () => begin(i)],
            ]),
        ])
        .concat(
          done.size === 8 ? [["Final · Launch check", () => begin(8)]] : [],
        ),
    ),
  );
}
$("route").onclick = map;
function visit(i) {
  world.vista(i);
  leave();
}
function begin(i) {
  current = i;
  mistakes = 0;
  let m = missions[i];
  show(
    "Aurora  /  Web  /  " + (i === 7 ? "Workbench" : "Practice"),
    m[0],
    m[1],
    [],
  );
  panel.className = "lab";
  lab(i, panel.querySelector("section"), finish, () => mistakes++);
  panel.scrollTop = 0;
}
function finish() {
  let m = missions[current],
    q = m[2];
  let gain = done.has(current) ? 0 : Math.max(50, 100 - mistakes * 10);
  points += gain;
  if (current === 8) {
    best = Math.max(best, points);
    try {
      localStorage.orbitBest = best;
    } catch {}
    current = -1;
    show(
      "Launch complete / Personal best " + best,
      points + " / 900 XP",
      q +
        " You practiced eight workflows. In Linear, try attaching a real project in Workbench and asking for its next decision.",
      [["Replay arena", () => location.reload(), true]],
      false,
    );
    started = false;
    panel.className = "";
    return;
  }
  done.add(current);
  let nextGate = world.gates.findIndex((_, i) => !done.has(i));
  current = -1;
  show("Route powered  /  +" + gain + " XP", m[0], q, [
    [
      nextGate < 0 ? "Start launch check" : "Face next station",
      () => (nextGate < 0 ? begin(8) : navigate(nextGate)),
      true,
    ],
    ["Sync Engine · " + done.size + " / 8", () => visit(2)],
    ["Explore freely", leave],
  ]);
  return;
}
function interact() {
  if (world.slide.active) return;
  if (world.lights.atSwitch && !world.crew.online) {
    if (hosted) return lobby();
    return show("Lights Out", "Multiplayer required", "Open the hosted game with your crew to play Lights Out.", [["Back", leave]]);
  }
  if (world.lights.interact()) return;
  if (
    world.tower.active() &&
    (world.tower.aimed() ||
      world.tower.held() >= 0 ||
      !Number.isInteger(world.volume()))
  )
    return world.tower.interact();
  if (world.extras.inside()) return visit(13);
  if (world.extras.byDoor()) return world.extras.open();
  if (world.extras.playing()) {
    const hit = world.extras.hit(0, 0);
    if (Number.isInteger(hit)) return world.crew.flags.choose(hit);
    return visit(0);
  }
  if (world.atDeck()) return world.crew.dj();
  if (inLibrary(world.pos.x, world.pos.z))
    return readBook(show, panel, world.volume());
  if (inCinema(world.pos.x, world.pos.z))
    return world.cinema.menu(show, panel, leave, hosted ? lobby : null);
  if (near >= 0) begin(near);
  else if (done.size === 8) begin(8);
  else navigate(target);
}
call.onclick = interact;
const view = $("view");
let inputType = matchMedia("(pointer: fine)").matches ? "mouse" : "touch",
  anchor = null,
  pending = false;
const locked = () => document.pointerLockElement === view;
const resume = $("resume");
function updatePointer() {
  if (panel.open && locked()) {
    document.exitPointerLock();
    return;
  }
  resume.hidden = panel.open || locked() || inputType !== "mouse" || !started;
}
function rejected() {
  pending = false;
  updatePointer();
  resume.textContent = "Click to center mouse · Arrow keys also work";
}
function capture() {
  if (!started || panel.open || inputType !== "mouse" || locked() || pending)
    return;
  if (!view.requestPointerLock) {
    resume.textContent = "Mouse capture unavailable · Use arrow keys";
    updatePointer();
    return;
  }
  pending = true;
  try {
    view.requestPointerLock()?.catch(rejected);
  } catch {
    rejected();
  }
}
function release() {
  anchor = null;
  if (locked()) document.exitPointerLock();
  resume.hidden = true;
}
document.addEventListener("pointerlockchange", () => {
  pending = false;
  resume.textContent = "Click to center mouse";
  updatePointer();
});
document.addEventListener("pointerlockerror", rejected);
addEventListener(
  "pointerdown",
  (e) => {
    inputType = e.pointerType;
    updatePointer();
  },
  true,
);
addEventListener("blur", () => {
  if (locked()) document.exitPointerLock();
});
resume.onclick = capture;
view.addEventListener("pointerdown", (e) => {
  anchor = { x: e.clientX, y: e.clientY, locked: locked(), id: e.pointerId };
});
view.addEventListener("pointerup", (e) => {
  let start = anchor;
  anchor = null;
  if (!start || start.id !== e.pointerId || panel.open || e.button !== 0)
    return;
  if (world.lights.playing) {
    if (!start.locked && e.pointerType === "mouse") capture();
    else if (e.pointerType === "mouse") world.lights.interact();
    return;
  }
  if (world.lights.hit(e, start.locked)) return interact();
  if (
    (world.tower.active() || world.extras.playing() || world.extras.byDoor()) &&
    Math.hypot(e.clientX - start.x, e.clientY - start.y) < 9
  ) {
    if (
      world.tower.active() &&
      world.tower.use(
        start.locked ? 0 : (2 * e.clientX) / innerWidth - 1,
        start.locked ? 0 : 1 - (2 * e.clientY) / innerHeight,
      )
    )
      return;
    if (world.tower.active()) {
      const book = world.volume(
        start.locked ? 0 : (2 * e.clientX) / innerWidth - 1,
        start.locked ? 0 : 1 - (2 * e.clientY) / innerHeight,
      );
      if (world.tower.held() < 0 && Number.isInteger(book))
        return readBook(show, panel, book);
      if (!start.locked && e.pointerType === "mouse") capture();
      return;
    }
    const hit = world.extras.hit(
      start.locked ? 0 : (2 * e.clientX) / innerWidth - 1,
      start.locked ? 0 : 1 - (2 * e.clientY) / innerHeight,
    );
    if (hit === "door") return world.extras.open();
    if (Number.isInteger(hit)) return world.crew.flags.choose(hit);
  }
  if (
    !start.locked &&
    world.atDeck() &&
    Math.hypot(e.clientX - start.x, e.clientY - start.y) < 9 &&
    world.hitDeck(
      (2 * e.clientX) / innerWidth - 1,
      1 - (2 * e.clientY) / innerHeight,
    )
  )
    return interact();
  if (e.pointerType === "mouse") {
    if (!start.locked) {
      capture();
      return;
    }
    if (
      locked() &&
      (world.atDeck() ||
        inLibrary(world.pos.x, world.pos.z) ||
        inCinema(world.pos.x, world.pos.z) ||
        near >= 0)
    )
      interact();
    return;
  }
  if (
    !inLibrary(world.pos.x, world.pos.z) ||
    Math.hypot(e.clientX - start.x, e.clientY - start.y) > 9
  )
    return;
  let j = world.volume(
    (2 * e.clientX) / innerWidth - 1,
    1 - (2 * e.clientY) / innerHeight,
  );
  if (Number.isInteger(j)) readBook(show, panel, j);
});
addEventListener("keydown", (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  let k = e.key.toLowerCase();
  if (panel.open) {
    if (
      current === 1 &&
      k === "c" &&
      !e.target.matches("input,textarea,select")
    )
      panel.querySelector("section button")?.click();
    return;
  }
  if (world.extras.playing() && ["1", "2", "3"].includes(k))
    return world.crew.flags.choose(Number(k) - 1);
  if (k === "m") map();
  if (k === "f" && world.lights.playing) world.lights.interact();
  if (k === "e") {
    e.preventDefault();
    interact();
  }
});
const hosted = /^https?:$/.test(location.protocol);
function lobby() {
  const fromCinema = started && (inCinema(world.pos.x, world.pos.z) || world.lights.atSwitch);
  show(
    "Orbit / Shared lounge",
    "Join the room",
    `Up to ${settings.maxPlayers} players on this deployment. <b>Joining turns on your mic if access is allowed.</b> Nearby players can hear you immediately. Press V to mute, or decline and keep playing. Voice connects directly or through a relay. The DJ console controls party music and lights for everyone. Use ♫ to mute locally.<br><br><label>Display name<input id="pilot" maxlength="20" placeholder="Guest" autocomplete="off"></label>`,
    [
      [
        "Join room　↗",
        async () => {
          const input = $("pilot"),
            button = panel.querySelector("section button");
          const name = input.value.trim() || input.placeholder;
          button.disabled = true;
          $("hint").textContent = "Connecting…";
          music.unlock();
          const error = await world.crew.join(name, (slot) => {
            if (fromCinema) return;
            world.vista(0);
            world.pos.x = [0, -1.6, 1.6, -3, 3, -1.6, 1.6, 0, -2.5, 2.5][slot - 1];
            world.pos.z = [-6.8, -4.7, -4.7, -5.4, -5.4, -7.3, -7.3, -4.3, -6.45, -6.45][
              slot - 1
            ];
          });
          if (!input.isConnected) return;
          if (error) {
            button.disabled = false;
            $("hint").textContent = error;
            return;
          }
          started = true;
          music.start();
          leave();
        },
        true,
      ],
      [
        fromCinema ? "Back to station" : "Play solo",
        () => {
          world.crew.stop();
          if (fromCinema) leave();
          else start(false);
        },
      ],
    ],
    false,
  );
  $("pilot").placeholder = "Guest " + Math.floor(100 + Math.random() * 900);
  $("pilot").focus();
  $("pilot").onkeydown = (e) => {
    if (e.key === "Enter") panel.querySelector("section button").click();
  };
}
function start(sound) {
  started = true;
  music.start();
  if (sound) music();
  visit(0);
}
show(
  "Linear  /  Training grounds",
  "Orbit",
  "Explore Aurora’s workspace. Walk through the board, visit Workbench and complete eight missions.<br><br>Move with WASD or the left stick. Mouse look stays centered. Esc frees the cursor; click to resume. Click or press E to interact. Swipe on touch screens. Space or ↑ jumps. Use Map for the space window and Sync Engine.<br><br>" +
    (hosted ? "Shared lounge or solo practice" : "Offline practice") +
    " · No workspace changes",
  [
    ...(hosted ? [[`Multiplayer · ${settings.maxPlayers} seats`, lobby, true]] : []),
    [
      hosted ? "Solo with music" : "Enter with music　↗",
      () => start(true),
      !hosted,
    ],
    [hosted ? "Play solo" : "Enter with ambience", () => start(false)],
    ...(hosted ? [] : [["Enter quietly", () => {
      music.effects(false);
      start(false);
    }]]),
  ],
  false,
);
let last = 0,
  frozen = false;
addEventListener("resize", () => (frozen = false));
function frame(ms) {
  if (world.lights.committed && panel.open) leave();
  if (panel.open && frozen && !inCinema(world.pos.x, world.pos.z)) {
    last = 0;
    requestAnimationFrame(frame);
    return;
  }
  frozen = panel.open;
  let dt = last ? (ms - last) / 1000 : 0;
  last = ms;
  near = world.tick(
    ms / 1000,
    dt,
    panel.open,
    target,
    done,
    music.pulse(),
    music.time(),
  );
  music.ride(world.slide.active);
  if (started && !world.slide.active) {
    if (done.has(target) && done.size < 8)
      target = world.gates.findIndex((_, i) => !done.has(i));
    let p = world.gates[target].g.position,
      d = Math.hypot(world.pos.x - p.x, world.pos.z - p.z);
    let score = done.size + "/8　" + points + " XP";
    if ($("score").textContent !== score) $("score").textContent = score;
    const cinema = inCinema(world.pos.x, world.pos.z);
    let library = inLibrary(world.pos.x, world.pos.z);
    const building = world.tower.active();
    let heading = building
      ? "❄ Snow Tower · " + (world.tower.snowing ? "Snow on" : "Snow off")
      : world.extras.playing()
        ? "Flag Rush"
        : world.extras.inside()
          ? "White room"
          : library
            ? "Library"
            : cinema
              ? "Orbit Cinema"
              : done.size === 8
                ? "Launch check"
                : missions[target][0] + "　" + Math.round(d) + " m";
    if ($("goal").dataset.h !== heading) {
      $("goal").dataset.h = heading;
      $("goal").innerHTML =
        "<small>Aurora  /  Flight path</small><strong>" +
        heading +
        "</strong><span>" +
        (building
          ? "Build steps 1 → 2 → 3 under ❄. Jump into the snowflake to toggle snow."
          : world.extras.playing()
            ? "Choose 1, 2 or 3 · Map to leave"
            : world.extras.inside()
              ? "E to return to the cinema"
              : done.size === 8
                ? "All routes online"
                : cinema
                  ? "Screen 01 · Choose a film"
                  : library
                    ? "Aim at a cover or browse the shelf"
                    : "Follow the violet route · Map for fast travel") +
        "</span>";
    }
    let action = building
      ? "E　" +
        (!world.tower.aimed() &&
        world.tower.held() < 0 &&
        Number.isInteger(world.volume())
          ? "Read books"
          : world.tower.action())
      : world.extras.inside()
        ? "E　Return to cinema"
        : world.extras.byDoor()
          ? "E　Open EXIT"
          : world.extras.playing()
            ? Number.isInteger(world.extras.hit(0, 0))
              ? "E　Lock answer"
              : "E　Leave arcade"
            : world.atDeck()
              ? music.active
                ? "E　Stop party"
                : "E　Start party"
              : library
                ? "E　Read books"
                : cinema
                  ? "E　" + world.cinema.hint
                  : near >= 0
                    ? "E　" +
                      (done.has(near) ? "Replay " : "Open ") +
                      missions[near][0]
                    : done.size === 8
                      ? "E　Launch check"
                      : "E　Face " + missions[target][0];
    if (matchMedia("(pointer:coarse)").matches) action = action.slice(2);
    if (building) action = world.tower.jumpHint ?? action;
    if (world.slide.near(world.pos)) action = "Walk into the space slide";
    action = world.lights.prompt || action;
    if (matchMedia("(pointer:coarse)").matches && world.lights.prompt) action = action.replace(/^E · /, "");
    if (call.textContent !== action) call.textContent = action;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
