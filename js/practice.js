// The practice lab for adding, multiplying and dividing.
let session = { correct: 0, attempted: 0, streak: 0 };
let question = { answer: 0, asked: 0 };
function newQuestion() {
  let q = makeProblem($("#operation").value, Number($("#difficulty").value));
  question.answer = q.answer;
  question.asked++;
  $("#problem").textContent = q.text;
  $("#questionCount").textContent = "Question " + question.asked;
  $("#practiceProgress").style.width = (question.asked % 10) * 10 + "%";
  $("#answer").value = "";
  $("#feedback").textContent = "";
  $("#answer").focus({ preventScroll: true });
}
$("#answerForm").addEventListener("submit", (e) => {
  e.preventDefault();
  let val = Number($("#answer").value);
  session.attempted++;
  totals.solved++;
  if (val === question.answer) {
    session.correct++;
    session.streak++;
    totals.correct++;
    totals.bestStreak = Math.max(totals.bestStreak, session.streak);
    $("#feedback").textContent = "Correct! Great work 🎉";
    $("#feedback").className = "feedback good";
  } else {
    session.streak = 0;
    $("#feedback").textContent =
      "Not quite — the answer is " + question.answer + ". Keep going!";
    $("#feedback").className = "feedback bad";
  }
  $("#sessionCorrect").textContent = session.correct;
  $("#sessionAttempted").textContent = session.attempted;
  $("#currentStreak").textContent = session.streak;
  $("#streakPill").textContent = session.streak + " streak 🔥";
  save();
  later(newQuestion, 850);
});
$("#skip").addEventListener("click", newQuestion);
$("#resetSession").addEventListener("click", () => {
  session = { correct: 0, attempted: 0, streak: 0 };
  ["sessionCorrect", "sessionAttempted", "currentStreak"].forEach(
    (id, i) => ($("#" + id).textContent = 0),
  );
  question.asked = 0;
  newQuestion();
});

const PRACTICE_MODES = ["addition", "multiplication", "division", "mixed"];
route("practice", "practice", (mode) => {
  if (PRACTICE_MODES.includes(mode)) $("#operation").value = mode;
  newQuestion();
});
