// Trophies, worksheets and the multiplication chart.

/* ---------- Trophies ---------- */

function renderTrophies() {
  const diplomasEarned = Object.values(progress.diplomas).filter(Boolean).length;
  const rows = [];
  for (let n = 1; n <= 12; n++) {
    const t = tableProgress(n);
    rows.push(
      el(
        "div",
        { class: "trophy-row", "data-table": n },
        el("a", { class: "trophy-table", href: `#/table/${n}`, text: n + "×" }),
        el(
          "div",
          { class: "trophy-steps" },
          t.steps.map((done, i) =>
            el("span", {
              class: "step-medal" + (done ? " on" : ""),
              title: STEPS[i] + (done ? ": done" : ": not yet"),
              "aria-label": STEPS[i] + (done ? ": done" : ": not yet"),
              text: done ? "✓" : String(i + 1),
            }),
          ),
        ),
        el("span", {
          class: "trophy-test " + TIERS[t.test],
          text: t.test ? `★ ${TIER_NAMES[t.test]}` : "No test medal",
        }),
      ),
    );
  }
  const diplomaRow = (kind) => {
    const record = progress.diplomas[kind];
    return el(
      "div",
      { class: "diploma-row" + (record ? " earned" : ""), "data-kind": kind },
      el("strong", { text: DIPLOMAS[kind].title }),
      record
        ? el(
            "span",
            {},
            `Earned by ${record.name} on ${formatDate(record.date)} · `,
            el("a", { href: `#/diploma/show/${kind}`, text: "Show and print" }),
          )
        : el("span", {}, "Not earned yet · ", el("a", { href: "#/diploma", text: "Try it" })),
    );
  };
  const reset = () => {
    if (!confirm("Remove all medals, diplomas and speed test results on this device? This cannot be undone.")) return;
    resetProgress();
    renderTrophies();
    toast("All progress was reset.");
  };
  $("#trophiesPage").replaceChildren(
    el(
      "div",
      { class: "stats trophy-stats" },
      el("div", { class: "stat" }, el("strong", { text: `${totalMedals()} of 72` }), el("span", { text: "Medals" })),
      el("div", { class: "stat" }, el("strong", { text: `${diplomasEarned} of 2` }), el("span", { text: "Diplomas" })),
      el(
        "div",
        { class: "stat" },
        el("strong", { text: progress.speed.best ? String(progress.speed.best) : "—" }),
        el("span", { text: "Best speed test score" }),
      ),
    ),
    el(
      "div",
      { class: "trophy-layout" },
      el("div", { class: "panel" }, el("h3", { class: "panel-title", text: "Medals for each table" }), el("div", { class: "trophy-list" }, rows)),
      el(
        "div",
        { class: "speed-side" },
        el("div", { class: "panel" }, el("h3", { class: "panel-title", text: "Diplomas" }), diplomaRow("starter"), diplomaRow("master")),
        speedHistory(),
      ),
    ),
    el(
      "div",
      { class: "step-actions" },
      el("button", { class: "danger", type: "button", text: "Reset all progress", onclick: reset }),
    ),
  );
}

route("trophies", "trophies", renderTrophies);

/* ---------- Worksheets ---------- */

// Questions for a worksheet. With `missing`, every third question hides a
// number on the left instead of the answer.
function makeWorksheet({ tables, count, missing }) {
  return pickQuestions(tables, count, { flip: true }).map((fact, i) => {
    const [a, b] = fact.text.split(" × ").map(Number);
    const full = `${a} × ${b} = ${fact.answer}`;
    if (missing && i % 3 === 2) {
      return Math.random() < 0.5
        ? { text: `____ × ${b} = ${fact.answer}`, answer: a, full }
        : { text: `${a} × ____ = ${fact.answer}`, answer: b, full };
    }
    return { text: `${a} × ${b} = ____`, answer: fact.answer, full };
  });
}

let worksheetTables = [2, 3, 4, 5];

function renderWorksheets() {
  let questions = [];
  const count = el(
    "select",
    { id: "wsCount" },
    [20, 40, 60].map((n) => el("option", { value: n, text: `${n} questions` })),
  );
  const missing = el("input", { type: "checkbox", id: "wsMissing" });
  const answers = el("input", { type: "checkbox", id: "wsAnswers" });
  const make = el("button", { class: "primary ws-make", type: "button", text: "Make a new worksheet", onclick: draw });
  const print = el("button", { class: "soft", type: "button", text: "🖨️ Print", onclick: () => window.print() });
  const sheetArea = el("div", { class: "ws-sheet-area" });
  const picker = tablePicker(worksheetTables, (list) => {
    worksheetTables = list;
    make.disabled = print.disabled = list.length === 0;
    if (list.length) draw();
  });

  function answerSheet() {
    return el(
      "div",
      { class: "answer-sheet" },
      el("h3", { text: "Answers" }),
      el("ol", { class: "ws-grid" }, questions.map((q) => el("li", { class: "ws-a", text: q.full }))),
    );
  }

  function draw() {
    if (!worksheetTables.length) return;
    questions = makeWorksheet({ tables: worksheetTables, count: Number(count.value), missing: missing.checked });
    sheetArea.replaceChildren(
      el(
        "div",
        { class: "worksheet" },
        el(
          "div",
          { class: "ws-head" },
          el("h3", { text: "Times tables worksheet" }),
          el("span", { class: "ws-tables", text: tablesLabel(worksheetTables) }),
        ),
        el(
          "div",
          { class: "ws-name" },
          el("span", {}, "Name ", el("span", { class: "ws-blank" })),
          el("span", {}, "Date ", el("span", { class: "ws-blank short" })),
        ),
        el("ol", { class: "ws-grid" }, questions.map((q) => el("li", { class: "ws-q", text: q.text }))),
      ),
    );
    if (answers.checked) sheetArea.append(answerSheet());
  }

  count.addEventListener("change", draw);
  missing.addEventListener("change", draw);
  answers.addEventListener("change", () => {
    $(".answer-sheet", sheetArea)?.remove();
    if (answers.checked) sheetArea.append(answerSheet());
  });

  $("#worksheetsPage").replaceChildren(
    el(
      "div",
      { class: "panel ws-form no-print" },
      el("h3", { class: "panel-title", text: "Which tables?" }),
      picker,
      el(
        "div",
        { class: "ws-options" },
        el("label", { class: "field" }, el("span", { text: "How many questions" }), count),
        el("label", { class: "check" }, missing, " Add missing-number questions (like 7 × ____ = 56)"),
        el("label", { class: "check" }, answers, " Add an answer sheet"),
      ),
      el("div", { class: "step-actions" }, make, print),
    ),
    sheetArea,
  );
  make.disabled = print.disabled = worksheetTables.length === 0;
  draw();
}

route("worksheets", "worksheets", renderWorksheets);

/* ---------- Multiplication chart ---------- */

function renderChart() {
  const n = Number($("#chartSize").value || 12);
  const grid = $("#chartGrid");
  grid.style.gridTemplateColumns = "repeat(" + (n + 1) + ",minmax(0,1fr))";
  grid.replaceChildren();
  for (let r = 0; r <= n; r++)
    for (let c = 0; c <= n; c++) {
      const cell = el("div", {
        "data-r": r,
        "data-c": c,
        text: r === 0 ? (c === 0 ? "×" : c) : c === 0 ? r : r * c,
      });
      if (r === 0 && c === 0) cell.className = "corner";
      else if (r === 0 || c === 0) cell.className = "head";
      grid.append(cell);
    }
}

// Tapping a cell lights up its row and column; tapping it again clears them.
$("#chartGrid").addEventListener("click", (e) => {
  const cell = e.target.closest("#chartGrid > div");
  if (!cell) return;
  const r = Number(cell.dataset.r);
  const c = Number(cell.dataset.c);
  const again = cell.classList.contains("hl-cell");
  const cells = $$("#chartGrid > div");
  cells.forEach((d) => d.classList.remove("hl", "hl-cell"));
  if (again || (r === 0 && c === 0)) return;
  cells.forEach((d) => {
    if ((r && Number(d.dataset.r) === r) || (c && Number(d.dataset.c) === c)) d.classList.add("hl");
  });
  cell.classList.add("hl-cell");
});
$("#chartSize").addEventListener("change", renderChart);
$("#printChart").addEventListener("click", () => window.print());

route("chart", "chart", renderChart);
