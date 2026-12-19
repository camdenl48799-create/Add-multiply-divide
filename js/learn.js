// The home page with the 12 table cards, and the page for each table with its 6 steps.

// The order we suggest learning the tables in: the Starter tables first.
const LEARNING_ORDER = [1, 2, 3, 4, 5, 10, 6, 7, 8, 9, 11, 12];

/* ---------- Home ---------- */

function tableCard(n) {
  const t = tableProgress(n);
  const medals = medalCount(n);
  const dots = t.steps.map((done) => el("span", { class: "medal-dot" + (done ? " on" : "") }));
  const cup = el("span", { class: "medal-cup " + TIERS[t.test], text: "★" });
  return el(
    "a",
    {
      class: "table-card" + (medals === 6 && t.test === 3 ? " complete" : ""),
      href: "#/table/" + n,
      "data-medals": medals,
      "aria-label": `${n} times table: ${medals} of 6 medals`,
    },
    STARTER_TABLES.includes(n) ? el("span", { class: "starter-tag", text: "Starter" }) : null,
    el("span", { class: "table-num", text: n + "×" }),
    el("span", { class: "table-label", text: n + " times table" }),
    el("span", { class: "medal-row", "aria-hidden": "true" }, dots, cup),
  );
}

// The first table (in learning order) that still has medals to earn.
function suggestedTable() {
  return (
    LEARNING_ORDER.find((n) => medalCount(n) < 6) ||
    LEARNING_ORDER.find((n) => tableProgress(n).test < 3) ||
    null
  );
}

function renderHome() {
  $("#tableCards").replaceChildren(...LEARNING_ORDER.slice().sort((a, b) => a - b).map(tableCard));
  renderStats();
  const link = $("#continueLink");
  const next = suggestedTable();
  if (next === null) {
    link.href = "#/diploma";
    link.textContent = "Go for your diploma →";
  } else {
    link.href = "#/table/" + next;
    link.textContent =
      (medalCount(next) ? "Carry on with the " : "Start with the ") + next + " times table →";
  }
}

route("home", "home", renderHome);

/* ---------- One table: the 6 steps ---------- */

const STEPS = ["Look and say", "In order", "Match", "Mixed up", "Quick pick", "Table test"];

const STEP_INTROS = [
  (n) =>
    `Read each line out loud, like “${n} times 3 is ${n * 3}”. Then hide the answers and test yourself.`,
  () => "Fill in the whole table in order. Get all 12 right to earn the medal.",
  () => "Tap a question, then tap its answer. Make 2 mistakes or fewer to earn the medal.",
  () => "The same table, mixed up. Get all 12 right to earn the medal.",
  () => "12 questions with 10 seconds each. Tap the right answer. Get 10 or more right to earn the medal.",
  () => "20 questions in 3 minutes. Type each answer. 15 right earns bronze, 18 silver and all 20 gold.",
];

const TIPS = {
  1: "Anything times 1 stays the same: 1 × 8 = 8.",
  2: "Just double the number: 2 × 7 is 7 + 7 = 14.",
  3: "Count up in 3s: 3, 6, 9, 12… The digits of every answer add up to 3, 6 or 9 (3 × 7 = 21, and 2 + 1 = 3).",
  4: "Double, then double again: 4 × 6 → 12 → 24.",
  5: "The answers always end in 5 or 0. Or take half of 10 times: 5 × 8 is half of 80, which is 40.",
  6: "Use the 5 times table and add one more: 6 × 7 = 5 × 7 + 7 = 42. And 6 times an even number ends with that number: 6 × 4 = 24.",
  7: "You already know most of these from other tables! The new ones are 7 × 7 = 49 and 7 × 8 = 56 (just say 5, 6, 7, 8).",
  8: "Double three times: 8 × 3 → 6 → 12 → 24.",
  9: "Up to 9 × 10, the tens digit is one less than the number you multiply by, and the two digits add up to 9: 9 × 6 = 54.",
  10: "Put a 0 on the end: 10 × 7 = 70.",
  11: "Up to 11 × 9, write the number twice: 11 × 4 = 44. Then 11 × 10 = 110, 11 × 11 = 121 and 11 × 12 = 132.",
  12: "Do 10 times plus 2 times: 12 × 6 = 60 + 12 = 72.",
};
function tipFor(n) {
  return TIPS[n];
}

// The first step of table n that is not done yet (6 once steps 1-5 are done).
function nextStepFor(n) {
  const i = tableProgress(n).steps.indexOf(false);
  return i === -1 ? 6 : i + 1;
}

function stepTabs(n, current) {
  const t = tableProgress(n);
  return el(
    "nav",
    { class: "step-tabs", "aria-label": "Steps" },
    STEPS.map((name, i) => {
      const step = i + 1;
      const done = step <= 5 ? t.steps[i] : t.test > 0;
      return el(
        "a",
        {
          class:
            "step-tab" +
            (done ? " done" : "") +
            (step === 6 && t.test ? " " + TIERS[t.test] : "") +
            (step === current ? " current" : ""),
          href: `#/table/${n}/${step}`,
          "aria-current": step === current ? "step" : null,
        },
        el("span", { class: "step-num", text: done ? "✓" : String(step) }),
        el("span", { class: "step-name", text: name }),
      );
    }),
  );
}

// On narrow screens the tabs scroll sideways: bring the current one into view.
function showCurrentTab() {
  const tabs = $("#tablePage .step-tabs");
  const current = $(".step-tab.current", tabs);
  if (current)
    tabs.scrollLeft += current.getBoundingClientRect().left - tabs.getBoundingClientRect().left - 12;
}

// Redraws the step tabs and the medal count after a medal is earned.
function refreshTableHead(n, step) {
  $("#tablePage .step-tabs").replaceWith(stepTabs(n, step));
  $("#tableMedals").textContent = `${medalCount(n)} of 6 medals`;
  showCurrentTab();
}

function renderTable(nParam, stepParam) {
  if (!/^(?:[1-9]|1[0-2])$/.test(nParam || "")) {
    redirect("");
    return;
  }
  const n = Number(nParam);
  const step = /^[1-6]$/.test(stepParam || "") ? Number(stepParam) : nextStepFor(n);
  $("#tablePage").replaceChildren(
    el("a", { class: "back-link", href: "#/", text: "← All tables" }),
    el(
      "div",
      { class: "table-head" },
      el("h2", { text: `The ${n} times table` }),
      el("p", { class: "muted", id: "tableMedals", text: `${medalCount(n)} of 6 medals` }),
    ),
    stepTabs(n, step),
    el(
      "div",
      { class: "table-layout" },
      el("div", { class: "panel step-panel", id: "stepPanel" }),
      el(
        "aside",
        { class: "panel tip-box" },
        el("h3", { text: `💡 Tip for the ${n} table` }),
        el("p", { text: tipFor(n) }),
      ),
    ),
  );
  showCurrentTab();
  renderStep(n, step);
}

const STEP_RENDERERS = [
  renderLookAndSay,
  (panel, n) => renderFillSheet(panel, n, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 2),
  renderMatch,
  (panel, n) => renderFillSheet(panel, n, shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]), 4),
  renderQuickPick,
  renderTableTest,
];

function renderStep(n, step) {
  stopAll();
  const panel = $("#stepPanel");
  panel.replaceChildren(
    el("h3", { text: `Step ${step} · ${STEPS[step - 1]}` }),
    el("p", { class: "muted step-intro", text: STEP_INTROS[step - 1](n) }),
  );
  STEP_RENDERERS[step - 1](panel, n);
  panel.append(el("div", { class: "step-end", "aria-live": "polite" }));
}

// Awards the medal for step 1-5 and shows the way to the next step.
function finishStep(n, step) {
  if (awardStep(n, step)) toast(`🏅 Medal earned: ${STEPS[step - 1]}!`);
  refreshTableHead(n, step);
  $("#stepPanel .step-end").replaceChildren(
    el("p", { text: `✓ Step ${step} done!` }),
    el("a", {
      class: "button primary next-step",
      href: `#/table/${n}/${step + 1}`,
      text: `Next: ${STEPS[step]} →`,
    }),
  );
}

/* Step 1: look at the table, read it out loud, hide the answers to test yourself. */
function renderLookAndSay(panel, n) {
  const facts = tableFacts(n);
  let hidden = false;
  const list = el("ol", { class: "fact-list" });
  const answer = (f) => el("span", { class: "fact-a", text: String(f.answer) });
  function draw() {
    list.replaceChildren(
      ...facts.map((f) =>
        el(
          "li",
          { class: "fact" },
          el("span", { class: "fact-q", text: f.text + " =" }),
          " ",
          hidden
            ? el("button", {
                class: "fact-reveal",
                type: "button",
                text: "?",
                "aria-label": `Show the answer to ${f.text}`,
                onclick: (e) => e.currentTarget.replaceWith(answer(f)),
              })
            : answer(f),
        ),
      ),
    );
  }
  const hideButton = el("button", {
    class: "soft",
    type: "button",
    "aria-pressed": "false",
    text: "Hide answers",
    onclick: () => {
      hidden = !hidden;
      hideButton.textContent = hidden ? "Show answers" : "Hide answers";
      hideButton.setAttribute("aria-pressed", String(hidden));
      draw();
    },
  });
  const readButton =
    "speechSynthesis" in window
      ? el("button", {
          class: "soft",
          type: "button",
          text: "🔊 Read aloud",
          onclick: () => {
            speechSynthesis.cancel();
            for (const f of facts) {
              const line = new SpeechSynthesisUtterance(`${f.table} times ${f.k} is ${f.answer}`);
              line.rate = 0.9;
              speechSynthesis.speak(line);
            }
          },
        })
      : null;
  draw();
  panel.append(
    el("div", { class: "step-tools" }, hideButton, readButton),
    list,
    el(
      "div",
      { class: "step-actions" },
      el("button", { class: "primary", type: "button", text: "I know it →", onclick: () => finishStep(n, 1) }),
    ),
  );
}

/* Steps 2 and 4: fill in all 12 answers (in order, or mixed up), then check. */
function renderFillSheet(panel, n, ks, step) {
  const rows = ks.map((k) => {
    const fact = makeFact(n, k);
    const id = `fill-${step}-${k}`;
    const input = el("input", {
      id,
      type: "text",
      inputmode: "numeric",
      pattern: "[0-9]*",
      autocomplete: "off",
      maxlength: "3",
    });
    const mark = el("span", { class: "fill-mark", "aria-hidden": "true" });
    const row = el("div", { class: "fill-row" }, el("label", { for: id, text: fact.text + " =" }), input, mark);
    input.addEventListener("input", () => {
      input.value = input.value.replace(/\D/g, "").slice(0, 3);
      row.classList.remove("ok", "bad");
      mark.textContent = "";
    });
    return { row, input, mark, fact };
  });
  const result = el("p", { class: "fill-result", "aria-live": "polite" });

  function check() {
    let right = 0;
    for (const r of rows) {
      const ok = r.input.value !== "" && Number(r.input.value) === r.fact.answer;
      r.row.classList.toggle("ok", ok);
      r.row.classList.toggle("bad", !ok);
      r.mark.textContent = ok ? "✓" : "✗";
      if (ok) right++;
    }
    if (right === 12) {
      result.textContent = "All 12 right! 🎉";
      result.className = "fill-result good";
      finishStep(n, step);
    } else {
      result.textContent = `${right} of 12 right. Fix the ones marked ✗ and check again.`;
      result.className = "fill-result bad";
      rows.find((r) => r.row.classList.contains("bad")).input.focus();
    }
  }

  rows.forEach((r, i) =>
    r.input.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      if (i < rows.length - 1) rows[i + 1].input.focus();
      else check();
    }),
  );
  panel.append(
    el("div", { class: "fill-sheet" }, rows.map((r) => r.row)),
    result,
    el(
      "div",
      { class: "step-actions" },
      el("button", { class: "primary", type: "button", text: "Check answers", onclick: check }),
      el("button", { class: "soft", type: "button", text: "Start again", onclick: () => renderStep(n, step) }),
    ),
  );
}

/* Step 3: tap a question, then its answer. Two rounds of 6. */
function renderMatch(panel, n) {
  const order = shuffle(tableFacts(n));
  const rounds = [order.slice(0, 6), order.slice(6)];
  const value = new Map();
  let round = 0;
  let mistakes = 0;
  let selected = null;
  let left = 0;
  const board = el("div", { class: "match-board" });
  const status = el("p", { class: "match-status muted", "aria-live": "polite", text: "Round 1 of 2" });

  function tap(button) {
    if (button.classList.contains("matched")) return;
    if (selected === button) {
      button.classList.remove("selected");
      selected = null;
      return;
    }
    const sameColumn = selected && selected.classList.contains("match-q") === button.classList.contains("match-q");
    if (!selected || sameColumn) {
      if (selected) selected.classList.remove("selected");
      selected = button;
      button.classList.add("selected");
      return;
    }
    const other = selected;
    other.classList.remove("selected");
    selected = null;
    if (value.get(other) === value.get(button)) {
      for (const b of [other, button]) {
        b.classList.add("matched");
        b.disabled = true;
      }
      left--;
      if (left > 0) return;
      if (round === 0) {
        round = 1;
        status.textContent = "Round 1 done! Here come the other 6.";
        later(drawRound, wait(700));
      } else {
        finish();
      }
    } else {
      mistakes++;
      status.textContent = `✗ Not a pair. Mistakes: ${mistakes}`;
      for (const b of [other, button]) {
        b.classList.add("wrong");
        later(() => b.classList.remove("wrong"), wait(500));
      }
    }
  }

  function drawRound() {
    const facts = rounds[round];
    left = facts.length;
    const questions = shuffle(facts).map((f) => {
      const b = el("button", { class: "match-btn match-q", type: "button", text: f.text });
      value.set(b, f.answer);
      return b;
    });
    const answers = shuffle(facts).map((f) => {
      const b = el("button", { class: "match-btn match-a", type: "button", text: String(f.answer) });
      value.set(b, f.answer);
      return b;
    });
    for (const b of [...questions, ...answers]) b.addEventListener("click", () => tap(b));
    board.replaceChildren(
      el("div", { class: "match-col", "aria-label": "Questions" }, questions),
      el("div", { class: "match-col", "aria-label": "Answers" }, answers),
    );
    status.textContent = `Round ${round + 1} of 2` + (mistakes ? ` · Mistakes: ${mistakes}` : "");
  }

  function finish() {
    const passed = mistakes <= 2;
    const word = mistakes === 1 ? "mistake" : "mistakes";
    if (passed) finishStep(n, 3);
    status.replaceWith(
      el("p", {
        class: "match-result " + (passed ? "good" : "bad"),
        text: passed
          ? `All matched with ${mistakes} ${word}! 🎉`
          : `All matched, but with ${mistakes} ${word}. Get 2 or fewer for the medal.`,
      }),
    );
    if (!passed)
      $("#stepPanel .step-end").replaceChildren(
        el("button", { class: "primary", type: "button", text: "Try again", onclick: () => renderStep(n, 3) }),
      );
  }

  drawRound();
  panel.append(status, board);
}

/* Step 5: 12 multiple-choice questions, 10 seconds each. */
function renderQuickPick(panel, n) {
  const area = el("div", { class: "quiz-area" });
  const start = () =>
    runQuiz(area, {
      questions: shuffle(tableFacts(n)),
      input: "choices",
      perQuestionSeconds: 10,
      onFinish: (result) => {
        const passed = result.correct >= 10;
        area.replaceChildren(
          el(
            "div",
            { class: "result" },
            el("p", { class: "result-big " + (passed ? "good" : "bad"), text: `${result.correct} of 12 right` }),
            el("p", { text: passed ? "Brilliant! That earns the medal." : "Get 10 or more right for the medal." }),
            mistakesList(result.answers),
            el(
              "div",
              { class: "step-actions" },
              el("button", {
                class: passed ? "soft" : "primary",
                type: "button",
                text: "Try again",
                onclick: () => renderStep(n, 5),
              }),
            ),
          ),
        );
        if (passed) finishStep(n, 5);
      },
    });
  area.append(el("button", { class: "primary start-btn", type: "button", text: "Start", onclick: start }));
  panel.append(area);
}

/* Step 6: the table test, 20 typed answers in 3 minutes, for a bronze, silver or gold medal. */
function renderTableTest(panel, n) {
  const area = el("div", { class: "quiz-area" });
  const t = tableProgress(n);
  const start = () =>
    runQuiz(area, {
      questions: pickQuestions([n], 20, { flip: true }),
      input: "pad",
      totalSeconds: 180,
      onFinish: (result) => tableTestDone(n, area, result),
    });
  area.append(
    t.test ? el("p", { class: "muted", text: `Your best so far: ${TIER_NAMES[t.test]} (${t.testBest} of 20)` }) : null,
    el("button", { class: "primary start-btn", type: "button", text: "Start the test", onclick: start }),
  );
  panel.append(area);
}

function tableTestDone(n, area, result) {
  const { tier, improved } = awardTest(n, result.correct);
  if (tier && improved) toast(`🏅 ${TIER_NAMES[tier]} medal for the ${n} times table!`);
  refreshTableHead(n, 6);
  const next = LEARNING_ORDER.find((m) => m !== n && medalCount(m) < 6);
  area.replaceChildren(
    el(
      "div",
      { class: "result" },
      el("div", { class: "result-medal " + TIERS[tier], "aria-hidden": "true", text: tier ? "★" : "↻" }),
      el("p", { class: "result-big", text: tier ? `${TIER_NAMES[tier]} medal!` : "Keep practising" }),
      el("p", {
        text: `${result.correct} of 20 right` + (result.reason === "time" ? ". The time ran out." : "."),
      }),
      mistakesList(result.answers),
      el(
        "div",
        { class: "step-actions" },
        el("button", { class: "primary", type: "button", text: "Try again", onclick: () => renderStep(n, 6) }),
        el("a", {
          class: "button soft",
          href: next ? `#/table/${next}` : "#/diploma",
          text: next ? `Next: the ${next} times table →` : "Go for your diploma →",
        }),
      ),
    ),
  );
}

route("table", "table", renderTable);
