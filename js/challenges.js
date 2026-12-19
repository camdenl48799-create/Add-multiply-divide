// The speed test and the diplomas.

/* ---------- Speed test ---------- */

const SPEED_QUESTIONS = 20;
const SPEED_SECONDS = 10;

// A right answer scores 10 points plus one point for every whole second left.
function speedPoints(secondsLeft) {
  return 10 + Math.floor(secondsLeft);
}

// Saves a result. Keeps the best score and the last 5 results, newest first.
function saveSpeedResult(entry) {
  const speed = progress.speed;
  const newBest = entry.points > speed.best;
  if (newBest) speed.best = entry.points;
  speed.history = [entry, ...speed.history].slice(0, 5);
  saveProgress();
  return newBest;
}

function speedHistory() {
  const history = progress.speed.history;
  if (!history.length) return null;
  return el(
    "div",
    { class: "panel speed-history" },
    el("h3", { text: "Last results" }),
    el(
      "table",
      { class: "history" },
      el(
        "thead",
        {},
        el("tr", {}, el("th", { text: "Date" }), el("th", { text: "Tables" }), el("th", { text: "Points" }), el("th", { text: "Right" })),
      ),
      el(
        "tbody",
        {},
        history.map((entry) =>
          el(
            "tr",
            {},
            el("td", { text: formatDate(entry.date) }),
            el("td", { text: tablesLabel(entry.tables) }),
            el("td", { text: String(Number(entry.points) || 0) }),
            el("td", { text: `${Number(entry.correct) || 0}/${SPEED_QUESTIONS}` }),
          ),
        ),
      ),
    ),
  );
}

function renderSpeed() {
  let tables = progress.speed.lastTables.slice();
  const startButton = el("button", {
    class: "primary start-btn",
    type: "button",
    text: "Start the speed test",
    onclick: () => startSpeed(tables),
  });
  const picker = tablePicker(tables, (list) => {
    tables = list;
    startButton.disabled = list.length === 0;
    if (list.length) {
      progress.speed.lastTables = list;
      saveProgress();
    }
  });
  $("#speedPage").replaceChildren(
    el(
      "div",
      { class: "speed-layout" },
      el(
        "div",
        { class: "panel" },
        el("h3", { class: "panel-title", text: "Which tables?" }),
        picker,
        el(
          "p",
          { class: "muted" },
          `${SPEED_QUESTIONS} questions. A right answer scores 10 points, plus 1 point for every second left on the clock.`,
        ),
        el("div", { class: "step-actions" }, startButton),
      ),
      el(
        "div",
        { class: "speed-side" },
        el(
          "div",
          { class: "panel best-box" },
          el("span", { class: "muted", text: "Your best score" }),
          el("strong", { text: progress.speed.best ? `${progress.speed.best} points` : "No score yet" }),
        ),
        speedHistory(),
      ),
    ),
  );
}

function startSpeed(tables) {
  const area = el("div", { class: "panel quiz-area" });
  $("#speedPage").replaceChildren(area);
  runQuiz(area, {
    questions: pickQuestions(tables, SPEED_QUESTIONS, { flip: true }),
    input: "pad",
    perQuestionSeconds: SPEED_SECONDS,
    scoreFn: speedPoints,
    onFinish: (result) => showSpeedResult(result, tables),
  });
}

function showSpeedResult(result, tables) {
  const newBest = saveSpeedResult({
    date: todayISO(),
    tables,
    points: result.points,
    correct: result.correct,
  });
  if (newBest) toast(`🎉 New best score: ${result.points} points!`);
  $("#speedPage").replaceChildren(
    el(
      "div",
      { class: "panel result" },
      newBest ? el("p", { class: "new-best", text: "🎉 New best!" }) : null,
      el("p", { class: "result-big" }, el("span", { class: "result-points", text: String(result.points) }), " points"),
      el("p", { text: `${result.correct} of ${result.total} right · ${tablesLabel(tables)}` }),
      mistakesList(result.answers),
      el(
        "div",
        { class: "step-actions" },
        el("button", { class: "primary", type: "button", text: "Play again", onclick: () => startSpeed(tables) }),
        el("button", { class: "soft", type: "button", text: "Change tables", onclick: renderSpeed }),
      ),
    ),
  );
  const history = speedHistory();
  if (history) $("#speedPage").append(history);
}

route("speed", "speed", renderSpeed);

/* ---------- Diplomas ---------- */

const DIPLOMAS = {
  starter: {
    title: "Starter diploma",
    blurb: "Shows you know the 1, 2, 3, 4, 5 and 10 times tables.",
    tables: [1, 2, 3, 4, 5, 10],
    questions: 30,
    seconds: 300,
  },
  master: {
    title: "Master diploma",
    blurb: "Shows you know every times table from 1 to 12.",
    tables: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    questions: 48,
    seconds: 600,
  },
};

function diplomaCard(kind) {
  const d = DIPLOMAS[kind];
  const record = progress.diplomas[kind];
  return el(
    "div",
    { class: "panel diploma-card" + (record ? " earned" : ""), "data-kind": kind },
    el("div", { class: "diploma-icon", "aria-hidden": "true", text: kind === "starter" ? "🎓" : "🏆" }),
    el("h3", { text: d.title }),
    el("p", { class: "muted", text: d.blurb }),
    el(
      "ul",
      { class: "rules" },
      el("li", { text: `${d.questions} questions` }),
      el("li", { text: `${d.seconds / 60} minutes` }),
      el("li", { text: "Every answer must be right" }),
    ),
    record
      ? el(
          "p",
          { class: "earned-note" },
          `✓ Earned by ${record.name} on ${formatDate(record.date)} · `,
          el("a", { href: `#/diploma/show/${kind}`, text: "Show diploma" }),
        )
      : null,
    el("button", {
      class: (record ? "soft" : "primary") + " start-btn",
      type: "button",
      text: record ? "Try again" : "Start",
      onclick: () => startDiploma(kind),
    }),
  );
}

function renderDiploma(mode, kind) {
  const page = $("#diplomaPage");
  if (mode === "show") {
    const record = DIPLOMAS[kind] ? progress.diplomas[kind] : null;
    if (!record) {
      redirect("diploma");
      return;
    }
    renderCertificate(page, kind, record);
    return;
  }
  page.replaceChildren(
    el("div", { class: "diploma-grid" }, diplomaCard("starter"), diplomaCard("master")),
    el("p", { class: "muted diploma-tip", text: "Tip: the speed test is great practice before you try." }),
  );
}

function startDiploma(kind) {
  const d = DIPLOMAS[kind];
  const area = el("div", { class: "quiz-area" });
  $("#diplomaPage").replaceChildren(el("div", { class: "panel" }, el("h3", { class: "panel-title", text: d.title }), area));
  runQuiz(area, {
    questions: pickQuestions(d.tables, d.questions, { flip: true }),
    input: "pad",
    totalSeconds: d.seconds,
    stopOnWrong: true,
    onFinish: (result) => diplomaFinished(kind, result),
  });
}

function diplomaFinished(kind, result) {
  if (result.reason === "done" && result.correct === result.total) {
    askName(kind, result);
    return;
  }
  const tryAgain = el("button", { class: "primary", type: "button", text: "Try again", onclick: () => startDiploma(kind) });
  let body;
  if (result.reason === "wrong") {
    const missed = result.answers[result.answers.length - 1].q;
    body = [
      el("p", { class: "result-big", text: "Oops!" }),
      el("p", {}, el("strong", { text: `${missed.text} = ${missed.answer}` }), ". A diploma needs every answer right."),
      el("p", { class: "muted", text: `You got ${result.correct} right before that one.` }),
      el(
        "div",
        { class: "step-actions" },
        el("a", { class: "button soft", href: `#/table/${missed.table}`, text: `Practise the ${missed.table} times table` }),
        tryAgain,
      ),
    ];
  } else {
    body = [
      el("p", { class: "result-big", text: "Time's up!" }),
      el("p", { text: `You got ${result.correct} of ${result.total} right. Try to be a little faster.` }),
      el("div", { class: "step-actions" }, el("a", { class: "button soft", href: "#/speed", text: "Practise speed" }), tryAgain),
    ];
  }
  $("#diplomaPage").replaceChildren(
    el("div", { class: "panel result" }, el("div", { class: "result-medal", "aria-hidden": "true", text: "↻" }), body),
  );
}

function askName(kind, result) {
  const d = DIPLOMAS[kind];
  const input = el("input", { id: "diplomaName", type: "text", maxlength: "30", autocomplete: "given-name", placeholder: "Your name" });
  const error = el("p", { class: "bad name-error", "aria-live": "polite" });
  const make = () => {
    const name = input.value.trim().slice(0, 30);
    if (!name) {
      error.textContent = "Please type your name.";
      input.focus();
      return;
    }
    const record = { name, date: todayISO(), seconds: result.seconds };
    progress.diplomas[kind] = record;
    saveProgress();
    toast(`🎓 ${d.title} earned!`);
    renderCertificate($("#diplomaPage"), kind, record);
  };
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      make();
    }
  });
  $("#diplomaPage").replaceChildren(
    el(
      "div",
      { class: "panel result" },
      el("div", { class: "result-medal gold", "aria-hidden": "true", text: "★" }),
      el("p", { class: "result-big", text: "You did it!" }),
      el("p", { text: `All ${result.total} answers right in ${formatTime(result.seconds)}.` }),
      el("label", { class: "name-label", for: "diplomaName", text: "Name on the diploma" }),
      el(
        "div",
        { class: "name-row" },
        input,
        el("button", { class: "primary make-cert", type: "button", text: "Show my diploma", onclick: make }),
      ),
      error,
    ),
  );
  input.focus();
}

function renderCertificate(container, kind, record) {
  const d = DIPLOMAS[kind];
  const tables = d.tables.length === 12 ? "Tables 1 to 12" : "Tables " + d.tables.join(", ");
  container.replaceChildren(
    el(
      "div",
      { class: "certificate" },
      el(
        "div",
        { class: "cert-inner" },
        el("p", { class: "cert-kicker", text: "Times tables" }),
        el("h2", { class: "cert-title", text: d.title }),
        el("p", { class: "cert-line", text: "This diploma is awarded to" }),
        el("p", { class: "cert-name", text: record.name }),
        el("p", {
          class: "cert-line",
          text: `for getting all ${d.questions} questions right in ${formatTime(Number(record.seconds) || 0)}`,
        }),
        el("p", { class: "cert-tables", text: tables }),
        el(
          "div",
          { class: "cert-foot" },
          el("div", {}, el("strong", { text: formatDate(record.date) }), el("small", { text: "Date" })),
          el("div", { class: "cert-seal", "aria-hidden": "true", text: "★" }),
          el("div", {}, el("strong", { text: "Add, Multiply & Divide" }), el("small", { text: "Awarded by" })),
        ),
      ),
    ),
    el(
      "div",
      { class: "step-actions cert-actions no-print" },
      el("button", { class: "primary", type: "button", text: "🖨️ Print my diploma", onclick: () => window.print() }),
      el("a", { class: "button soft", href: "#/diploma", text: "Back to diplomas" }),
    ),
  );
}

route("diploma", "diploma", renderDiploma);
