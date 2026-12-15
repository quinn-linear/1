import { board } from "./board.js";
export const missions = [
  [
    "Workbench",
    "Attach Aurora as context and ask about launch blockers.",
    "Mina owns WEB-42. The conversation retained Aurora as context. Return to it for follow-ups.",
    "workbench",
  ],
  [
    "Issues",
    "Create a Web issue for a broken invite link. Leave it ready to start.",
    "WEB-42 created · Web / Todo. Press C in Linear to create an issue.",
    "creating-issues",
  ],
  [
    "Triage",
    "Link duplicates to the originals and accept the one new report.",
    "Two duplicate reports consolidated. Their originals retain the context.",
    "triage",
  ],
  [
    "Ownership",
    "Mina has started the invite fix. Ada owns the layout work but hasn’t started.",
    "The assignee and status now show who owns each issue and what’s underway.",
    "assigning-issues",
  ],
  [
    "Cycles",
    "Plan the current cycle. Include the invite fix and its test. Put documentation next cycle and leave typography in the backlog. Current capacity: 5 points.",
    "The plan fits. A cycle is a time box, not a release.",
    "use-cycles",
  ],
  [
    "Projects",
    "Build Aurora’s roadmap. Put the prototype in Alpha, invite test and draft in Beta and announcement in Launch.",
    "The project now has three milestones. Shift M changes an issue’s milestone.",
    "project-milestones",
  ],
  [
    "Views",
    "Save a named view of only Mina’s work in progress.",
    "Saved filters keep the view current as issues change.",
    "custom-views",
  ],
  [
    "Code",
    "Ask Code to fix WEB-42. Inspect the diff and tests, then flag the line that breaks the expected seven-day expiry.",
    "Review sent. Code revised the expiry to seven days and the test now passes.",
    "workbench",
  ],
  [
    "Launch check",
    "Find Ada’s Todo issue, then schedule it in the current cycle. Leave every other issue untouched.",
    "Launch plan synchronized.",
    "filters",
  ],
];
export function lab(i, root, finish, miss) {
  let $ = (s) => root.querySelector(s),
    hint = document.getElementById("hint");
  function fail(s) {
    hint.textContent = s;
    miss();
  }
  function add(html) {
    root.insertAdjacentHTML("beforeend", html);
  }
  function button(name, fn, primary = false) {
    let b = document.createElement("button");
    b.textContent = name;
    b.onclick = fn;
    if (primary) b.className = "primary";
    root.append(b);
    return b;
  }
  function select(label, values) {
    return (
      "<label>" +
      label +
      '<select aria-label="' +
      label +
      '">' +
      values.map((v) => "<option>" + v + "</option>").join("") +
      "</select></label>"
    );
  }
  function render() {
    root.replaceChildren();
    hint.textContent = "";
    if (i === 0 || i === 7) {
      let code = i === 7;
      button("＋ New chat", () => {
        root.replaceChildren();
        add(select("Mode", ["Chat", "Code"]) + "<div id=context></div>");
        if (!code)
          button("＋ Context", (e) => {
            e.currentTarget.remove();
            $("#context").innerHTML =
              '<input type=search placeholder="Search context…" aria-label="Search context"><div id=matches></div>';
            let input = $("input");
            input.oninput = () => {
              let matches = $("#matches");
              matches.replaceChildren();
              for (let name of ["Aurora", "Borealis"])
                if (name.toLowerCase().includes(input.value.toLowerCase())) {
                  let b = document.createElement("button");
                  b.textContent = name;
                  b.onclick = () => {
                    $("#context").textContent = "◈ " + name;
                    $("#context").dataset.name = name;
                  };
                  matches.append(b);
                }
            };
            input.focus();
          });
        add('<textarea rows=2 placeholder="Message Linear Agent…"></textarea>');
        button(
          "Send ↑",
          () => {
            let msg = $("textarea").value.trim();
            if ($("select").value !== (code ? "Code" : "Chat"))
              return fail(
                code
                  ? "Use Code for repository work."
                  : "Use Chat for planning.",
              );
            if (!code && $("#context").dataset.name !== "Aurora")
              return fail("Use + Context and search for Aurora.");
            if (
              code
                ? !/web-42/i.test(msg) ||
                  !/(fix|repair|resolve|patch|implement)/i.test(msg)
                : !/(block|risk|prevent|delay|stuck|hold|impediment)/i.test(msg)
            )
              return fail(
                code
                  ? "Name WEB-42 and ask for a fix."
                  : "Ask what could block the launch.",
              );
            if (!code) {
              root.replaceChildren();
              add(
                '<div class=record>Linear Agent · Launch is blocked by WEB-42. The invite test is waiting for that fix.</div><textarea placeholder="Write a follow-up asking who owns the fix…"></textarea>',
              );
              button(
                "Send follow-up",
                () => {
                  if (!/who|owner|assign|responsib/i.test($("textarea").value))
                    return fail("Ask who owns the blocker.");
                  finish();
                },
                true,
              );
              return;
            }
            root.replaceChildren();
            function patch() {
              root.replaceChildren();
              add(
                "<small>WEB-42 · Suggested revision · Change the expiry multiplier and rerun the test.</small><label>Expiry in days<input id=days type=number min=1 max=30 value=1></label><pre id=diff></pre><output id=result></output>",
              );
              let days = $("#days");
              function update() {
                $("#diff").textContent =
                  "− expiry = day × 1\\n+ expiry = day × " + days.value;
                $("#result").textContent = "Test pending";
              }
              days.oninput = update;
              update();
              button(
                "Run expiry test",
                () => {
                  let seconds = Number(days.value) * 86400;
                  $("#result").textContent =
                    "Expected 604800 seconds · got " + seconds;
                  if (seconds !== 604800)
                    return fail(
                      "Expiry should be one week. Adjust the multiplier and try again.",
                    );
                  finish();
                },
                true,
              );
            }
            let tests = false,
              line = false;
            button("Tests · 1 failed", (e) => {
              tests = true;
              e.currentTarget.textContent =
                "Expiry: expected 7 days · received 1 day";
            });
            add("<small>Diff · invite.js · Tap a line to annotate</small>");
            for (let [n, txt] of [
              "  const day = 86400",
              "+ const expiry = day * 1",
              "  return expiry",
            ].entries())
              button(txt, (e) => {
                line = n === 1;
                root
                  .querySelectorAll(".selected")
                  .forEach((b) => b.classList.remove("selected"));
                e.currentTarget.classList.add("selected");
              });
            add('<input placeholder="Review note · suggest a correction">');
            button(
              "Request changes",
              () =>
                tests && line && /7|seven/i.test($("input").value)
                  ? patch()
                  : fail(
                      "Inspect Tests, highlight the expiry calculation and mention the expected duration.",
                    ),
              true,
            );
          },
          true,
        );
      });
      return;
    }
    if (i === 1) {
      button("Create new issue · C", () => {
        root.replaceChildren();
        add(
          select("Team", ["Choose team", "Web", "Design"]) +
            '<input placeholder="Issue title">' +
            select("Status", ["Backlog", "Todo", "In Progress", "Done"]),
        );
        add(
          '<textarea placeholder="Describe how to reproduce the problem…"></textarea><div class=record id=preview></div>',
        );
        function preview() {
          let [team, status] = root.querySelectorAll("select");
          $("#preview").textContent =
            team.value +
            " · " +
            status.value +
            "   /   " +
            ($("input").value || "Untitled");
        }
        root
          .querySelectorAll("input,select")
          .forEach((f) => (f.oninput = preview));
        preview();
        button(
          "Create issue",
          () => {
            let [team, status] = root.querySelectorAll("select");
            if (team.value !== "Web" || status.value !== "Todo")
              return fail("Use Web and Todo for ready, unstarted work.");
            let name = $("input").value;
            if (!/invit/i.test(name) || name.trim().length < 7)
              return fail("Describe the invite problem in the title.");
            if ($("textarea").value.trim().length < 10)
              return fail(
                "Give a teammate at least one step to reproduce the broken link.",
              );
            finish();
          },
          true,
        );
      });
      return;
    }
    if (i === 6 || i === 8) {
      add(
        "<div class=pair>" +
          select("Assignee", ["All", "Mina", "Ada"]) +
          select("Status", ["All", "Todo", "In Progress"]) +
          "</div><div id=rows></div>",
      );
      let rows = [
          ["Mina", "In Progress", "Invite fix"],
          ["Mina", "Todo", "Test invites"],
          ["Ada", "Todo", "Layout"],
          ["Ada", "In Progress", "Icons"],
        ],
        fields = root.querySelectorAll("select"),
        scheduled = new Set();
      function filter() {
        let list = $("#rows");
        list.replaceChildren();
        rows.forEach((r, j) => {
          if (
            Array.from(fields).some(
              (f, k) => f.value !== "All" && f.value !== r[k],
            )
          )
            return;
          let b = document.createElement(i === 8 ? "button" : "div");
          b.className = "record";
          b.textContent =
            r.join(" · ") +
            (i === 8
              ? scheduled.has(j)
                ? " → Current cycle"
                : " · + Cycle"
              : "");
          b.onclick = () => {
            if (i === 8) {
              if (scheduled.has(j)) scheduled.delete(j);
              else scheduled.add(j);
              filter();
            }
          };
          list.append(b);
        });
      }
      fields.forEach((f) => (f.onchange = filter));
      filter();
      if (i === 6) add('<input placeholder="View name">');
      button(
        i === 6 ? "Save view" : "Confirm launch",
        () => {
          if (i === 6)
            return fields[0].value === "Mina" &&
              fields[1].value === "In Progress" &&
              $("input").value.trim()
              ? finish()
              : fail("Filter on both properties and name the view.");
          if (
            fields[0].value === "Ada" &&
            fields[1].value === "Todo" &&
            scheduled.size === 1 &&
            scheduled.has(2)
          )
            finish();
          else
            fail(
              "Use both filters. Tap the matching issue to toggle scheduling. Clear filters to check for extras.",
            );
        },
        true,
      );
      return;
    }
    board(i, root, finish, fail);
  }
  render();
}
