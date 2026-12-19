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
    speedHistory(),
  );
}

route("speed", "speed", renderSpeed);

/* ---------- Diplomas ---------- */

route("diploma", "diploma", () => {});
