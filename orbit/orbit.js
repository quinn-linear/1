import { arena } from "./world.js";
const $ = (id) => document.getElementById(id),
  panel = $("panel"),
  call = $("call");
const missions = [
  [
    "Workbench",
    "Prepare a launch agenda without changing code.",
    [
      "Where do you start?",
      "Workbench → New chat…",
      "Inbox",
      "Triage",
      "Workbench keeps agent conversations together. Enable it under Preferences → Workbench if the beta is available.",
    ],
    [
      "Choose a mode",
      "Chat",
      "Code",
      "Chat is for questions and planning. Code is for repository work.",
    ],
    [
      "Give the agent the launch plan.",
      "+ → Context → Search context… → Aurora",
      "Send without context",
      "Attach Aurora so the agent knows which project you mean.",
    ],
    [
      "Aurora attached · Select a prompt",
      "Prioritize the decisions for launch.",
      "Implement a fix and open a pull request.",
      "Ask for a decision agenda, not an implementation.",
    ],
    "Aurora · Agenda ready. Return to this conversation for follow-ups.",
  ],
  [
    "Issues",
    "Capture a broken invite link for the Web team.",
    [
      "Start a new issue",
      "Create new issue  ·  C",
      "New project",
      "A single fix belongs in an issue. Press C to start.",
    ],
    [
      "Team · Who owns the fix?",
      "Web",
      "Mobile",
      "The report says Web owns this fix.",
    ],
    ["title"],
    [
      "Status · It is ready to start, but nobody has begun.",
      "Todo",
      "Done",
      "In Progress",
      "Todo means ready, not started.",
    ],
    "WEB-42 · Todo. A new issue needs a team, title and status.",
  ],
  [
    "Triage",
    "Support sent WEB-43. It reports the same broken invite as WEB-42.",
    [
      "Keep the original as the source of truth.",
      "Mark as duplicate  ·  3",
      "Accept  ·  1",
      "Snooze  ·  H",
      "Snooze postpones review. A duplicate should point to the original.",
    ],
    [
      "Choose the original",
      "WEB-42  ·  Broken invite",
      "WEB-38  ·  Dark mode",
      "Match the reported behavior.",
    ],
    "WEB-43 merged into WEB-42. The original keeps the report.",
  ],
  [
    "Ownership",
    "Mina is starting the launch fix. Make her responsible and reflect the work.",
    [
      "WEB-42 · Choose a property",
      "Assignee",
      "Priority",
      "Priority tells us urgency, not ownership.",
    ],
    ["Assignee", "Mina", "Unassigned", "Choose the person doing the work."],
    [
      "Status",
      "In Progress",
      "Todo",
      "Done",
      "Mina has started but has not finished.",
    ],
    "WEB-42 · Mina · In Progress. Status tells teammates where the work stands.",
  ],
  [
    "Cycles",
    "The Web team committed to WEB-42 for the current time box.",
    [
      "Set the scheduling property",
      "Cycle",
      "Milestone",
      "A cycle is a team time box. A milestone is a stage of a project.",
    ],
    [
      "Web · Cycle",
      "Current cycle",
      "Next cycle",
      "The team committed to this period.",
    ],
    "WEB-42 · Current cycle. Cycles organize time, not releases.",
  ],
  [
    "Projects",
    "Put WEB-42 in the beta stage of the Aurora launch.",
    [
      "Project",
      "Aurora",
      "Mobile redesign",
      "Select the launch project first.",
    ],
    [
      "Aurora · Add to milestone  ·  Shift M",
      "Beta",
      "General availability",
      "Milestones are stages within projects.",
    ],
    "Aurora → Beta · WEB-42 now contributes to milestone progress.",
  ],
  [
    "Views",
    "Build a reusable list of Mina’s active work.",
    [
      "Filter by owner",
      "Assignee → Mina",
      "Creator → Mina",
      "The creator reported the work. The assignee owns it.",
    ],
    [
      "Add a second filter",
      "Status → In Progress",
      "Status → Done",
      "Only work underway belongs here.",
    ],
    [
      "Keep these filters for later",
      "Save as custom view",
      "Clear filters",
      "A saved view keeps the filters available.",
    ],
    "Mina’s active work · 1 match. Share a saved view to reuse the same filters.",
  ],
  [
    "Code",
    "Investigate WEB-42 with a coding agent, then review the change.",
    [
      "Workbench → New chat…",
      "Code",
      "Chat",
      "Code can work in a linked repository.",
    ],
    [
      "Send a scoped request",
      "Investigate WEB-42 and open a draft PR with tests.",
      "Prepare a launch agenda.",
      "Describe the issue and the desired output.",
    ],
    [
      "The draft is ready. What should you check?",
      "Diff and test results",
      "Only the title",
      "Inspect what changed and how it was tested.",
    ],
    "Draft reviewed. Keep follow-up questions in the same conversation.",
  ],
  [
    "Launch check",
    "A second invite report arrives during beta. Brief the team without editing code.",
    [
      "WEB-51 repeats WEB-42.",
      "Mark duplicate → WEB-42",
      "Accept as new work",
      "Keep related reports together under the original.",
    ],
    [
      "Group the original with the beta stage.",
      "Aurora → Milestone → Beta",
      "Cycle → Next",
      "A project stage is a milestone.",
    ],
    [
      "Ask for a briefing.",
      "Workbench → New chat → Chat → attach Aurora",
      "Workbench → New chat → Code → implement",
      "Attach the project in Chat for an informed briefing.",
    ],
    "Launch brief ready.",
  ],
];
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
  step = 0,
  current = -1,
  mistakes = 0,
  best = 0,
  audio,
  beat = 0,
  next = 0;
try {
  best = Number(localStorage.orbitBest) || 0;
} catch {}
function tone(
  hz,
  duration,
  vol,
  start = audio?.currentTime,
  end = hz,
  type = "sine",
) {
  if (!audio || audio.state !== "running") return;
  let osc = audio.createOscillator(),
    amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(hz, start);
  osc.frequency.exponentialRampToValueAtTime(end, start + duration);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(vol, start + 0.009);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(amp).connect(audio.destination);
  osc.start(start);
  osc.stop(start + duration);
}
setInterval(() => {
  if (audio?.state !== "running") return;
  next = Math.max(next, audio.currentTime);
  while (next < audio.currentTime + 0.15) {
    let root = [55, 43.654, 65.406, 49][Math.floor(beat / 16) % 4];
    if (beat % 4 === 0) tone(136, 0.29, 0.16, next, 36);
    if (beat % 4 === 2) {
      tone(root, 0.28, 0.075, next, root, "triangle");
      tone(8200, 0.045, 0.013, next, 3900, "triangle");
    }
    if (beat % 16 === 0)
      for (let n of [4, 4.7568, 5.993, 8.98]) tone(root * n, 2.9, 0.022, next);
    if ([3, 6, 11, 14].includes(beat % 16))
      tone(root * [8, 12, 9.51, 14.25][beat % 4], 0.49, 0.024, next);
    beat++;
    next += 15 / 118;
  }
}, 50);
async function music() {
  audio ??= new AudioContext();
  if (audio.state === "running" && $("music").textContent.includes("On"))
    await audio.suspend();
  else await audio.resume();
  $("music").textContent = audio.state === "running" ? "♫ On" : "♫ Off";
}
$("music").onclick = music;
function show(tag, title, body, actions, closable = true) {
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
  if (!panel.open) panel.showModal();
  panel.querySelector("section button")?.focus();
}
function leave() {
  current = -1;
  panel.close();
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
  show(
    "Navigation / Choose a station",
    "Workspace directory",
    "Follow a route on the floor plan or travel straight to a room.",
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
  );
}
$("route").onclick = map;
function begin(i) {
  current = i;
  step = 2;
  mistakes = 0;
  draw();
}
function advance() {
  step++;
  tone(660, 0.23, 0.04);
  draw();
}
function draw() {
  let m = missions[current],
    q = m[step];
  if (typeof q === "string") {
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
      ["Explore freely", leave],
    ]);
    return;
  }
  let tag =
    "Linear Agent  /  " + m[0] + "  ·  " + (step - 1) + " of " + (m.length - 3);
  if (q[0] === "title") {
    show(
      tag,
      "New issue",
      "Web · Give the invite problem a short, descriptive title.",
      [
        [
          "Continue",
          () => {
            let value = $("title").value.trim();
            if (value.length < 5) {
              $("hint").textContent =
                "Try a specific title like “Fix broken invite link”.";
              return;
            }
            advance();
          },
          true,
        ],
      ],
    );
    let input = document.createElement("input");
    input.id = "title";
    input.placeholder = "Issue title";
    input.maxLength = 100;
    panel.querySelector("section").prepend(input);
    input.focus();
    input.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        panel.querySelector("section button").click();
      }
    };
    return;
  }
  let choices = q.slice(1, -1);
  let pivot = Math.floor(Math.random() * choices.length);
  choices = choices.slice(pivot).concat(choices.slice(0, pivot));
  show(
    tag,
    q[0],
    m[1],
    choices.map((label) => [
      label,
      (e) => {
        if (label === q[1]) advance();
        else {
          mistakes++;
          e.currentTarget.disabled = true;
          e.currentTarget.style.opacity = 0.45;
          $("hint").textContent = q.at(-1);
        }
      },
    ]),
  );
}
function interact() {
  if (near >= 0) begin(near);
  else if (done.size === 8) begin(8);
  else navigate(target);
}
call.onclick = interact;
addEventListener("keydown", (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  let k = e.key.toLowerCase();
  if (panel.open) {
    if (current === 1 && step === 2 && k === "c") advance();
    else if (current === 2 && step === 2 && k === "3") advance();
    return;
  }
  if (k === "m") map();
  if (k === "e") interact();
});
function start(sound) {
  started = true;
  if (sound) music();
  navigate(0);
}
show(
  "Linear  /  Training grounds",
  "Orbit",
  "Explore Aurora’s workspace. Walk through the board, visit Workbench and complete eight missions.<br><br>Move with WASD or the left stick. Drag to look around. Press E or tap Open near a display.<br><br>Offline practice · No workspace changes",
  [
    ["Enter with music　↗", () => start(true), true],
    ["Enter quietly", () => start(false)],
  ],
  false,
);
let last = 0,
  frozen = false;
addEventListener("resize", () => (frozen = false));
function frame(ms) {
  if (panel.open && frozen) {
    last = 0;
    requestAnimationFrame(frame);
    return;
  }
  frozen = panel.open;
  let dt = last ? (ms - last) / 1000 : 0;
  last = ms;
  near = world.tick(ms / 1000, dt, panel.open, target, done);
  if (started) {
    if (done.has(target) && done.size < 8)
      target = world.gates.findIndex((_, i) => !done.has(i));
    let p = world.gates[target].g.position,
      d = Math.hypot(world.pos.x - p.x, world.pos.z - p.z);
    let score = done.size + "/8　" + points + " XP";
    if ($("score").textContent !== score) $("score").textContent = score;
    let heading =
      done.size === 8
        ? "Launch check"
        : missions[target][0] + "　" + Math.round(d) + " m";
    if ($("goal").dataset.h !== heading) {
      $("goal").dataset.h = heading;
      $("goal").innerHTML =
        "<small>Aurora  /  Flight path</small><strong>" +
        heading +
        "</strong><span>" +
        (done.size === 8
          ? "All routes online"
          : "Follow the violet route · Map for fast travel") +
        "</span>";
    }
    let action =
      near >= 0
        ? "E　" + (done.has(near) ? "Replay " : "Open ") + missions[near][0]
        : done.size === 8
          ? "E　Launch check"
          : "E　Face " + missions[target][0];
    if (matchMedia("(pointer:coarse)").matches) action = action.slice(2);
    if (call.textContent !== action) call.textContent = action;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
