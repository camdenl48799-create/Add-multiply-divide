const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const safeLoad = () => {
  try {
    return JSON.parse(localStorage.getItem("amd-progress") || "{}");
  } catch {
    return {};
  }
};
let saved = safeLoad();
let totals = {
  solved: saved.solved || 0,
  correct: saved.correct || 0,
  bestStreak: saved.bestStreak || 0,
};
function save() {
  saved = { ...saved, ...totals };
  try {
    localStorage.setItem("amd-progress", JSON.stringify(saved));
  } catch {}
  renderStats();
}
function renderStats() {
  $("#statSolved").textContent = totals.solved;
  $("#statAccuracy").textContent = totals.solved
    ? Math.round((totals.correct / totals.solved) * 100) + "%"
    : "—";
  $("#statStreak").textContent = totals.bestStreak + " 🔥";
}
function rand(n) {
  return Math.floor(Math.random() * n) + 1;
}
function makeProblem(op, range) {
  if (op === "mixed")
    op = ["addition", "multiplication", "division"][rand(3) - 1];
  let a, b, ans, sym;
  if (op === "addition") {
    a = rand(range);
    b = rand(range);
    ans = a + b;
    sym = "+";
  } else if (op === "multiplication") {
    a = rand(Math.min(range, 12));
    b = rand(Math.min(range, 12));
    ans = a * b;
    sym = "×";
  } else {
    b = rand(Math.min(range, 12));
    ans = rand(Math.min(range, 12));
    a = b * ans;
    sym = "÷";
    return { text: a + " ÷ " + b + " = ?", answer: ans };
  }
  return { text: a + " " + sym + " " + b + " = ?", answer: ans };
}
