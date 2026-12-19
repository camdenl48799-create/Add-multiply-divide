// The question runner used by table steps 5 and 6, the speed test and the diplomas.

// 95 -> "1:35"
function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

// An on-screen number pad. onKey gets "0"-"9", "back" or "enter".
function numberPad(onKey) {
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "back", "0", "enter"];
  const labels = { back: "⌫", enter: "✓" };
  const names = { back: "Delete", enter: "Check answer" };
  return el(
    "div",
    { class: "pad" },
    keys.map((key) =>
      el("button", {
        type: "button",
        class: "pad-" + (labels[key] ? key : "digit"),
        "data-key": key,
        "aria-label": names[key] || null,
        text: labels[key] || key,
        onclick: () => onKey(key),
      }),
    ),
  );
}

// Four choices: the answer and three believable wrong answers.
function choicesFor(fact) {
  const { table: t, k, answer } = fact;
  const nearby = shuffle([
    t * (k + 1),
    t * (k - 1),
    (t + 1) * k,
    (t - 1) * k,
    answer + 1,
    answer - 1,
    answer + 2,
    answer + 10,
    answer - 10,
  ]);
  const wrong = [];
  for (const n of nearby) if (wrong.length < 3 && n > 0 && n !== answer && !wrong.includes(n)) wrong.push(n);
  for (let extra = 3; wrong.length < 3; extra++) if (!wrong.includes(answer + extra)) wrong.push(answer + extra);
  return shuffle([answer, ...wrong]);
}

// A box listing the questions that went wrong (null when there were none).
function mistakesList(answers) {
  const wrong = answers.filter((a) => !a.ok);
  if (!wrong.length) return null;
  return el(
    "div",
    { class: "mistakes-box" },
    el("h4", { text: "Practise these:" }),
    el(
      "ul",
      { class: "mistakes" },
      wrong.map((a) =>
        el(
          "li",
          {},
          el("strong", { text: `${a.q.text} = ${a.q.answer}` }),
          a.timedOut ? " · too slow" : ` · you said ${a.given}`,
        ),
      ),
    ),
  );
}

/*
  Runs a quiz inside `container`.
  opts.questions          facts to ask, in order
  opts.input              "pad" (type the answer) or "choices" (tap one of four)
  opts.perQuestionSeconds time for each question; running out counts as wrong
  opts.totalSeconds       time for the whole quiz; running out ends it
  opts.stopOnWrong        end the quiz at the first wrong answer
  opts.scoreFn            points for a right answer, given the seconds left
  opts.onFinish(result)   result: {total, correct, points, seconds, reason, answers}
  The clock only runs while a question is waiting for an answer.
*/
function runQuiz(container, opts) {
  const { questions, input, perQuestionSeconds, totalSeconds, stopOnWrong = false, scoreFn, onFinish } = opts;
  const answers = [];
  let index = 0;
  let points = 0;
  let typed = "";
  let state = "ask";
  let stopped = false;
  let used = 0; // seconds spent answering so far
  let questionStart = 0;
  let nextTimer = null;

  const progressEl = el("span", { class: "quiz-progress" });
  const timerEl = el("span", { class: "quiz-timer" });
  const pointsEl = scoreFn ? el("span", { class: "quiz-points", text: "0 points" }) : null;
  const bar = el("span");
  const problemEl = el("div", { class: "quiz-problem" });
  const answerEl = input === "pad" ? el("div", { class: "quiz-answer", "aria-label": "Your answer" }) : null;
  const choicesEl = input === "choices" ? el("div", { class: "quiz-choices" }) : null;
  const feedbackEl = el("p", { class: "quiz-feedback", "aria-live": "polite" });
  const root = el(
    "div",
    { class: "quiz" },
    el("div", { class: "quiz-top" }, progressEl, pointsEl, timerEl),
    el("div", { class: "timer-bar", "aria-hidden": "true" }, bar),
    problemEl,
    answerEl,
    choicesEl,
    feedbackEl,
    input === "pad" ? numberPad(pressKey) : null,
    input === "pad" ? el("p", { class: "muted quiz-hint", text: "Type the answer and press Enter, or tap the keys." }) : null,
  );
  container.replaceChildren(root);

  function setState(next) {
    state = next;
    root.dataset.state = next;
  }

  function show() {
    const q = questions[index];
    root.dataset.index = index;
    progressEl.textContent = `Question ${index + 1} of ${questions.length}`;
    problemEl.textContent = q.text;
    feedbackEl.textContent = "";
    feedbackEl.className = "quiz-feedback";
    if (answerEl) {
      typed = "";
      answerEl.textContent = "";
      answerEl.className = "quiz-answer";
    }
    if (choicesEl)
      choicesEl.replaceChildren(
        ...choicesFor(q).map((value) =>
          el("button", { type: "button", text: String(value), onclick: () => submit(value) }),
        ),
      );
    questionStart = performance.now();
    setState("ask");
    tick();
  }

  function tick() {
    if (stopped || state !== "ask") return;
    const spent = (performance.now() - questionStart) / 1000;
    if (totalSeconds) {
      const left = totalSeconds - used - spent;
      timerEl.textContent = "⏱ " + formatTime(left);
      bar.style.width = Math.max(0, (left / totalSeconds) * 100) + "%";
      if (left <= 0) {
        answers.push({ q: questions[index], given: null, ok: false, timedOut: true });
        finish("time");
      }
    } else if (perQuestionSeconds) {
      const left = perQuestionSeconds - spent;
      timerEl.textContent = "⏱ " + Math.max(0, Math.ceil(left)) + "s";
      bar.style.width = Math.max(0, (left / perQuestionSeconds) * 100) + "%";
      if (left <= 0) submit(null, true);
    }
  }

  function submit(value, timedOut = false) {
    if (stopped || state !== "ask") return;
    const q = questions[index];
    const spent = (performance.now() - questionStart) / 1000;
    used += spent;
    setState("feedback");
    const ok = !timedOut && value === q.answer;
    answers.push({ q, given: timedOut ? null : value, ok, timedOut });
    recordAnswer(ok);
    if (ok && scoreFn) {
      points += scoreFn(perQuestionSeconds ? Math.max(0, perQuestionSeconds - spent) : 0);
      pointsEl.textContent = points + " points";
    }
    feedbackEl.textContent = ok ? "✓ Right!" : (timedOut ? "⏱ Too slow! " : "✗ ") + `${q.text} = ${q.answer}`;
    feedbackEl.className = "quiz-feedback " + (ok ? "good" : "bad");
    if (answerEl) answerEl.classList.add(ok ? "good" : "bad");
    if (choicesEl)
      for (const button of choicesEl.children) {
        const v = Number(button.textContent);
        button.disabled = true;
        if (v === q.answer) button.classList.add("correct");
        else if (v === value) button.classList.add("wrong");
      }
    if (!ok && stopOnWrong) {
      nextTimer = later(() => finish("wrong"), wait(1400));
      return;
    }
    const last = index === questions.length - 1;
    nextTimer = later(
      () => {
        if (last) finish("done");
        else {
          index++;
          show();
        }
      },
      wait(ok ? 700 : 1400),
    );
  }

  function pressKey(key) {
    if (stopped || state !== "ask") return;
    if (key === "enter") {
      if (typed !== "") submit(Number(typed));
      return;
    }
    if (key === "back") typed = typed.slice(0, -1);
    else if (/^\d$/.test(key) && typed.length < 4) typed += key;
    answerEl.textContent = typed;
  }

  if (input === "pad")
    setKeyHandler((e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (target && target.closest("input, textarea, select")) return;
      // Enter on a link or button (other than the number pad) keeps doing its normal job.
      if (e.key === "Enter" && target && target.closest("a, button") && !target.closest(".pad")) return;
      if (/^\d$/.test(e.key)) pressKey(e.key);
      else if (e.key === "Backspace" || e.key === "Enter") {
        e.preventDefault();
        pressKey(e.key === "Enter" ? "enter" : "back");
      }
    });

  function stop() {
    stopped = true;
    stopTimer(ticker);
    stopTimer(nextTimer);
    setKeyHandler(null);
  }

  function finish(reason) {
    if (stopped) return;
    if (state === "ask") used += (performance.now() - questionStart) / 1000;
    stop();
    setState("done");
    onFinish({
      total: questions.length,
      correct: answers.filter((a) => a.ok).length,
      points,
      seconds: Math.round(used),
      reason,
      answers,
    });
  }

  const ticker = every(tick, 200);
  show();
  return { stop };
}
