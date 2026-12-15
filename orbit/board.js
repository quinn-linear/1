// Each card has exactly one home; move it by drag, keyboard or two taps.
export function board(i, root, finish, fail) {
  const [cards, lanes, goal] = {
    2: [
      [
        "WEB-51 · Invite URL returns 404",
        "WEB-52 · Right edge cut off",
        "WEB-53 · Reset email missing",
      ],
      [
        "Triage",
        "WEB-38 · Layout clips",
        "WEB-42 · Broken invite",
        "Accept as new",
      ],
      [2, 1, 3],
    ],
    3: [
      ["WEB-42 · Invite fix", "WEB-38 · Layout"],
      [
        "Unassigned",
        "Mina · Todo",
        "Mina · In Progress",
        "Ada · Todo",
        "Ada · In Progress",
      ],
      [2, 3],
    ],
    4: [
      [
        "Invite fix · 3",
        "Typography · 5",
        "Invite test · 2",
        "Documentation · 1",
      ],
      ["Backlog", "Current cycle", "Next cycle"],
      [1, 0, 1, 2],
    ],
    5: [
      ["Announcement", "Prototype", "Invite test", "Draft announcement"],
      ["Unscheduled", "Alpha", "Beta", "Launch"],
      [3, 1, 2, 2],
    ],
  }[i];
  let state = cards.map(() => 0),
    history = [],
    selected = -1;
  let holder = root.closest("dialog");
  holder.classList.add("planner");
  function move(k) {
    if (selected < 0 || state[selected] === k) return;
    history.push([...state]);
    state[selected] = k;
    selected = -1;
    draw();
  }
  function draw() {
    root.replaceChildren();
    document.getElementById("hint").textContent = "";
    let intro = document.createElement("small");
    intro.textContent =
      "Drag a card to a lane, or select it and tap the destination.";
    root.append(intro);
    const track = document.createElement("div");
    track.className = "lanes";
    root.append(track);
    let info = document.createElement("div");
    info.className = "meter";
    root.append(info);
    let sum = (k) =>
      state.reduce((n, s, j) => n + (s === k ? [3, 5, 2, 1][j] : 0), 0);
    let count = state.filter(Boolean).length;
    info.textContent =
      i === 4
        ? "Current: " + sum(1) + " / 5 pts   ·   Next: " + sum(2) + " / 3 pts"
        : i === 2
          ? state.filter((x) => x === 1 || x === 2).length +
            " linked   ·   " +
            state.filter((x) => x === 3).length +
            " accepted   ·   " +
            (3 - count) +
            " pending"
          : i === 3
            ? count + " / 2 assigned"
            : count + " / 4 scheduled";
    if (i === 4) {
      let bar = document.createElement("progress");
      bar.max = 5;
      bar.value = sum(1);
      info.append(bar);
      if (sum(1) > 5 || sum(2) > 3) {
        info.style.color = "#ffa994";
        info.append(" Over capacity");
      }
    }
    if (i === 5 && state[2] && (!state[1] || state[1] >= state[2]))
      info.append(" · Build the prototype before testing.");
    lanes.forEach((name, k) => {
      const lane = document.createElement("div");
      lane.className = "lane";
      let title = document.createElement("button");
      title.textContent = name + "  ·  " + state.filter((x) => x === k).length;
      title.className = "laneTitle";
      lane.append(title);
      lane.onclick = () => move(k);
      lane.ondragover = (e) => {
        e.preventDefault();
        lane.classList.add("over");
      };
      lane.ondragleave = () => lane.classList.remove("over");
      lane.ondrop = (e) => {
        e.preventDefault();
        lane.classList.remove("over");
        move(k);
      };
      track.append(lane);
      cards.forEach((item, j) => {
        if (state[j] !== k) return;
        let b = document.createElement("button");
        b.className = "movable";
        b.textContent = item;
        b.draggable = true;
        b.ondragstart = (e) => {
          selected = j;
          e.dataTransfer.setData("text/plain", item);
        };
        b.onclick = (e) => {
          e.stopPropagation();
          selected = selected === j ? -1 : j;
          for (let x of track.querySelectorAll(".movable"))
            x.classList.remove("selected");
          b.classList.toggle("selected", selected === j);
        };
        lane.append(b);
      });
    });
    let actions = document.createElement("div");
    actions.className = "pair";
    root.append(actions);
    let undo = document.createElement("button");
    undo.textContent = "↶ Undo";
    undo.disabled = !history.length;
    undo.onclick = () => {
      state = history.pop();
      selected = -1;
      draw();
    };
    let submit = document.createElement("button");
    submit.className = "primary";
    submit.textContent = [
      "Review",
      "Review",
      "Process triage",
      "Update board",
      "Commit plan",
      "Publish roadmap",
    ][i];
    submit.onclick = () => {
      if (state.every((x, j) => x === goal[j])) return finish();
      fail(
        {
          2: "Match symptoms, not numbers. The missing reset email is new.",
          3: "Match each owner and distinguish work underway from work ready to begin.",
          4: "Keep the invite pair together, put docs next and leave typography in the backlog.",
          5: "Prototype first, test and draft during Beta, then announce at launch.",
        }[i],
      );
    };
    actions.append(undo, submit);
  }
  draw();
}
