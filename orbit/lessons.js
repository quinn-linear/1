import { board } from "./board.js";

// Each exercise owns only the open practice dialog. No workspace writes.
export function lesson(i, root, finish, miss, practice) {
  const panel = root.closest("dialog"),
    hint = panel.querySelector("#hint"),
    intro = panel.querySelector("p"),
    tag = panel.querySelector("small");
  const find = (s) => root.querySelector(s);
  function page(n, total, title, tip, html = "") {
    panel.classList.remove("planner");
    panel.onkeydown = null;
    root.replaceChildren();
    hint.textContent = "";
    tag.textContent = `AURORA   /   ${n} of ${total}   ·   Practice only`;
    intro.textContent = tip;
    const progress = document.createElement("div");
    progress.className = "steps";
    progress.setAttribute("aria-label", `Step ${n} of ${total}`);
    for (let j = 1; j <= total; j++) {
      const dot = document.createElement("i");
      if (j <= n) dot.className = "lit";
      progress.append(dot);
    }
    root.append(progress);
    root.insertAdjacentHTML("beforeend", `<h2>${title}</h2>${html}`);
    panel.scrollTop = 0;
    root.querySelector("h2").tabIndex = -1;
    root.querySelector("h2").focus({ preventScroll: true });
  }
  function button(label, fn, primary = false) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    if (primary) b.className = "primary";
    root.append(b);
    return b;
  }
  function fail(reason) {
    miss();
    hint.textContent = reason;
    hint.scrollIntoView({ block: "nearest" });
  }
  function choices(items) {
    for (const [name, result] of items)
      button(name, typeof result === "string" ? () => fail(result) : result);
  }
  function keys(map) {
    panel.onkeydown = (e) => {
      if (
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.target.matches("input,textarea,select")
      )
        return;
      const fn = map[e.key.toLowerCase()];
      if (fn) {
        e.preventDefault();
        fn();
      }
    };
  }
  function field(label, items) {
    return `<label>${label}<select>${items.map((t) => `<option>${t}</option>`).join("")}</select></label>`;
  }
  function recap(n, title, body) {
    page(
      n,
      n,
      title,
      body,
      '<div class="receipt">✓ Simulation complete · No workspace changes</div>',
    );
    button(
      "Collect XP →",
      () => {
        panel.onkeydown = null;
        finish();
      },
      true,
    );
  }
  if (i === 2) {
    const cases = [
      [
        "Slack · WEB-51",
        "Invite link opens a 404",
        "Support attached a screenshot. WEB-42 already tracks this exact invite failure.",
        "3",
        "WEB-51 was canceled as a duplicate. Its screenshot and customer request now live on WEB-42.",
      ],
      [
        "Support · WEB-52",
        "“Something looks wrong”",
        "You asked which screen and device. Hide it until tomorrow unless the reporter replies sooner.",
        "h",
        "Snoozed for the team. A reply will bring this back early.",
      ],
      [
        "Outside the team · WEB-53",
        "Reset emails never arrive",
        "A new issue, reproduced on three accounts. No existing report matches. Our team requires a priority.",
        "1",
        "The team accepted WEB-53 into its workflow with a priority.",
      ],
      [
        "Integration · WEB-54",
        "Automated test message",
        "The sender confirmed this was only a test. There is no work to do.",
        "2",
        "Declined. The issue is canceled. You can leave a comment explaining why.",
      ],
      [
        "New activity · WEB-52",
        "The missing detail arrived",
        "The reporter replied before tomorrow: the right edge of the page is cut off. WEB-38 tracks this exact layout bug.",
        "3",
        "The reply woke WEB-52 early. Its details are now on WEB-38.",
      ],
    ];
    const actions = [
      ["1", "Accept"],
      ["2", "Decline"],
      ["3", "Duplicate"],
      ["h", "Snooze"],
    ];
    function intake(k, last = "") {
      if (k === cases.length)
        return recap(
          6,
          "Inbox clear",
          "Two reports merged, one accepted and one declined. The snoozed report returned on a reply. In Linear, open Team Settings → Automations → Triage to configure intake and required priorities.",
        );
      const [src, title, clue, right, outcome] = cases[k];
      page(
        k + 1,
        6,
        title,
        k === 0
          ? "Triage is a team inbox before work enters the workflow. Integrations and people outside the team can send issues here. Review each report before deciding."
          : "Review the evidence. A duplicate keeps the context on an existing issue. Decline work that shouldn’t proceed. Snooze when you need to wait.",
        `${last ? `<div class="receipt">✓ ${last}</div>` : ""}<div class="case"><small>${src}</small><div>${clue}</div></div><div class="actions"></div>`,
      );
      const next = () => intake(k + 1, outcome),
        shortcuts = {};
      for (const [key, label] of actions) {
        const act = () => {
          if (key !== right)
            return fail(
              [
                "The same failure is already tracked. Keep one issue and preserve the screenshot.",
                "A comment asks for details, but the report stays visible. Which action brings it back on a reply?",
                "The team confirmed new work. Bring it into the workflow rather than delaying it.",
                "There’s nothing to investigate, and no original issue to merge into.",
                "The reporter confirmed a match. Preserve their reply on the existing layout issue.",
              ][k],
            );
          if (key === "2") return next();
          root.querySelector(".actions").remove();
          panel.onkeydown = null;
          hint.textContent = "";
          if (key === "3") {
            choices([
              [
                "WEB-38 · Layout clips",
                k === 4 ? next : "That issue is about layout, not links.",
              ],
              [
                "WEB-42 · Broken invite",
                k === 0 ? next : "The invite issue does not track clipping.",
              ],
            ]);
          }
          if (key === "h")
            choices([
              ["Next week", "The team needs to check tomorrow."],
              ["Tomorrow", next],
            ]);
          if (key === "1") {
            root.insertAdjacentHTML(
              "beforeend",
              field("Priority", [
                "No priority",
                "Urgent",
                "High",
                "Medium",
                "Low",
              ]),
            );
            button(
              "Accept issue",
              () =>
                find("select").selectedIndex
                  ? next()
                  : fail(
                      "This team requires an explicit priority. Choose one before accepting.",
                    ),
              true,
            );
          }
          root.querySelector("button,select")?.focus();
        };
        shortcuts[key] = act;
        find(".actions").append(button(`${key.toUpperCase()}   ${label}`, act));
      }
      keys(shortcuts);
    }
    return intake(0);
  }
  if (i === 5) {
    page(
      1,
      4,
      "Give Aurora a finish line",
      "Projects group issues around an outcome or completion date, even across teams. From Projects, click +. Only the name and status are required. A lead helps everyone know who’s coordinating.",
      `<div class="case">Web and Design are launching Aurora invites. Work has started. Mina is coordinating.</div><label>Project name<input placeholder="Name the launch"></label><div class="pair">${field("Status", ["Choose…", "Planned", "In Progress", "Completed"])}${field("Lead · optional", ["Unassigned", "Mina", "Ada"])}</div>`,
    );
    button(
      "Create project",
      () => {
        const name = find("input").value.trim();
        if (!name)
          return fail("Give the project a name that describes its outcome.");
        if (find("select").value !== "In Progress")
          return fail(
            "The teams have started work, but the feature hasn’t shipped.",
          );
        const lead = root.querySelectorAll("select")[1].value;
        if (lead === "Ada")
          return fail(
            "Mina is coordinating. You can also leave the lead unset.",
          );
        page(
          2,
          4,
          "Bring the launch work together",
          "Select existing issues and press Shift P to set their project. An issue can belong to one project at a time. Select the two invite issues without moving unrelated work.",
          `<div class="receipt"></div>`,
        );
        find(".receipt").textContent = `✓ ${name} · In Progress · ${lead}`;
        const cards = [
          "WEB-42 · Repair invite links",
          "WEB-19 · Billing export · Finance project",
          "DES-8 · Prototype invite screen",
        ].map((label) => {
          const b = button(label, () => {
            b.classList.toggle("selected");
            b.setAttribute(
              "aria-pressed",
              String(b.classList.contains("selected")),
            );
          });
          b.setAttribute("aria-pressed", "false");
          return b;
        });
        function assign() {
          if (cards[1].classList.contains("selected"))
            return fail(
              "This would move the export out of Finance. Deselect it.",
            );
          if (
            ![cards[0], cards[2]].every((b) => b.classList.contains("selected"))
          )
            return fail(
              "The launch spans Web and Design. Select both invite issues.",
            );
          page(
            3,
            4,
            "Sequence the launch",
            "Milestones are checkpoints inside a project. Prototype in Alpha. Test invites and draft the announcement in Beta. Publish the announcement at Launch.",
          );
          const area = document.createElement("div");
          root.append(area);
          board(
            5,
            area,
            () =>
              recap(
                4,
                "Roadmap published",
                "The overview holds milestones and target dates. Add the brief under Resources → + → Create Document. Press C in the project to create a new issue there.",
              ),
            fail,
          );
        }
        button("Set project · Shift P", assign, true);
        panel.onkeydown = (e) => {
          if (e.shiftKey && e.key.toLowerCase() === "p") {
            e.preventDefault();
            assign();
          }
        };
      },
      true,
    );
    return;
  }
  if (i === 6) {
    page(
      1,
      4,
      "Find the work in flight",
      "A custom view saves a filter, not a frozen list. Open Views → Issue → New view. Find only Mina’s in-progress issues across teams. Watch the results change.",
      `<div class="pair">${field("Assignee", ["All", "Mina", "Ada"])}${field("Status", ["All", "Todo", "In Progress"])}</div><div class="case" aria-live="polite"></div><label>View name<input placeholder="Name this view"></label>`,
    );
    const rows = [
      ["Mina", "In Progress", "WEB-42 · Invite fix"],
      ["Mina", "Todo", "DES-8 · Prototype"],
      ["Ada", "In Progress", "WEB-38 · Layout"],
      ["Ada", "Todo", "DES-9 · Icons"],
    ];
    const fields = [...root.querySelectorAll("select")];
    function filter() {
      const hits = rows.filter((row) =>
        fields.every((f, j) => !f.selectedIndex || row[j] === f.value),
      );
      find(".case").innerHTML =
        `<small>${hits.length} of 4 issues</small>` +
        hits.map(([a, s, t]) => `<div>${t} · ${a} · ${s}</div>`).join("");
    }
    fields.forEach((f) => (f.onchange = filter));
    filter();
    function save() {
      if (fields[0].value !== "Mina" || fields[1].value !== "In Progress")
        return fail(
          "Check both filters. You need Mina’s work, but not her Todo list.",
        );
      const name = find("input").value.trim();
      if (!name) return fail("Name the view so teammates can find it.");
      page(
        2,
        4,
        "A new issue starts",
        "Mina just moved DES-8 from Todo to In Progress. Nothing changed on WEB-42. Predict the saved view’s new count.",
        '<div class="case"></div>',
      );
      find(".case").textContent =
        name + " · Mina + In Progress · 1 match before the change";
      choices([
        [
          "1 · Only the original",
          "Saved filters run again when work changes. DES-8 now matches both.",
        ],
        ["2 · Both invite issues", share],
        [
          "3 · Include Ada’s layout",
          "Ada’s issue matches the status but not the assignee.",
        ],
      ]);
    }
    function share() {
      page(
        3,
        4,
        "Let the launch team see it",
        "A link doesn’t grant access. Make this All teams view available to full workspace members, then send it to the launch channel.",
        '<div class="receipt">✓ DES-8 joined automatically</div><div class="case" aria-live="polite"></div>',
      );
      rows[1][1] = "In Progress";
      filter();
      choices([
        [
          "Copy the private URL",
          "The link would still be private. Share the view first.",
        ],
        [
          "Share with Web only",
          "Design also needs this view. Use workspace sharing.",
        ],
        [
          "Share with workspace, then copy URL",
          () =>
            recap(
              4,
              "Live view shared",
              "Press O then V to reopen a view. Favorite it for the sidebar or subscribe from the menu to hear when matching issues arrive or close.",
            ),
        ],
      ]);
    }
    button("Save view · Alt / Option V", save, true);
    panel.onkeydown = (e) => {
      if (e.altKey && (e.code === "KeyV" || e.key.toLowerCase() === "v")) {
        e.preventDefault();
        save();
      }
    };
    return;
  }
  page(
    1,
    4,
    "Five minutes to check-in",
    "Workbench keeps agent conversations and results together. Use Chat to plan or compare issues. Use Code to investigate a repository or make a change.",
    '<div class="case">The launch lead needs a read-only briefing on Aurora blockers. No code changes.</div>',
  );
  choices([
    [
      "Code · Start a repository change",
      "There’s no implementation request here. Choose a planning conversation.",
    ],
    [
      "Chat · Prepare the briefing",
      () => {
        page(
          2,
          4,
          "Give the agent context",
          "Start a new chat. Choose Chat, use + Context to search for Aurora and ask what might block launch. Then ask who owns the fix in the same conversation.",
        );
        const area = document.createElement("div");
        root.append(area);
        practice(area, () => {
          page(
            3,
            4,
            "Return to the right conversation",
            "You snoozed the chat while the agent worked. In Workbench, press O then B to find it again. A Needs input badge means the agent is waiting for you.",
            '<div class="case">Aurora briefing · Needs input<br>“Should I change the issue priority or just report the blocker?”</div>',
          );
          choices([
            ["Mark as done", "The agent is still waiting for your decision."],
            [
              "Start an unrelated chat",
              "Keep the original context. Reply where the question was asked.",
            ],
            [
              "Reply here · Report only",
              () =>
                recap(
                  4,
                  "Briefing ready",
                  "Mina owns WEB-42. The invite test waits on that fix. Your reply kept the briefing read-only. In Linear, use Shift H to snooze until attention is needed.",
                ),
            ],
          ]);
        });
      },
    ],
  ]);
}
