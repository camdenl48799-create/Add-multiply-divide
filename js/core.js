// Shared helpers, saved progress, timers and the page router.
// Every script on the page shares these globals.

const $ = (s, root = document) => root.querySelector(s),
  $$ = (s, root = document) => [...root.querySelectorAll(s)];

// Tests set window.__testFast so pauses between questions are very short.
const FAST = !!window.__testFast;
function wait(ms) {
  return FAST ? Math.min(ms, 30) : ms;
}

/* ---------- Random helpers ---------- */

function rand(n) {
  return Math.floor(Math.random() * n) + 1;
}

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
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

/* ---------- Times-table facts ---------- */

// One fact from a table: makeFact(7, 3) is "7 × 3" (or "3 × 7" when flipped).
function makeFact(table, k, flip = false) {
  return { table, k, answer: table * k, text: flip ? `${k} × ${table}` : `${table} × ${k}` };
}
function tableFacts(n) {
  return Array.from({ length: 12 }, (_, i) => makeFact(n, i + 1));
}

// True when table × k is the same sum as `fact` (in either order).
function sameFact(fact, table, k) {
  return (fact.table === table && fact.k === k) || (fact.table === k && fact.k === table);
}

// Picks `count` questions from the given tables. Each table has a shuffled
// bag of multipliers 1-12, so every multiplier comes up before any repeats.
// Tables take turns, and the same sum never comes twice in a row.
function pickQuestions(tables, count, { flip = false } = {}) {
  const bags = new Map(tables.map((t) => [t, []]));
  const out = [];
  let turns = [];
  while (out.length < count) {
    if (!turns.length) turns = shuffle(tables);
    const table = turns.shift();
    if (!bags.get(table).length) bags.set(table, shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]));
    const bag = bags.get(table);
    let k = bag.pop();
    const prev = out[out.length - 1];
    if (prev && sameFact(prev, table, k)) {
      const i = bag.findIndex((other) => !sameFact(prev, table, other));
      if (i !== -1) {
        const other = bag.splice(i, 1)[0];
        bag.unshift(k);
        k = other;
      }
    }
    out.push(makeFact(table, k, flip && Math.random() < 0.5));
  }
  return out;
}

/* ---------- Building page elements ---------- */

// el("a", { class: "x", href: "#/", text: "Home" }, child, "more text")
// `text` is set with textContent, so it is always shown as plain text.
// Props starting with "on" that are functions become event listeners.
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key.startsWith("on") && typeof value === "function")
      node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? "" : value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : String(child));
  }
  return node;
}

// Buttons for choosing tables 1-12, plus "All", "Starter" and "Clear".
// onChange(tables) gets the chosen tables, smallest first.
function tablePicker(selected, onChange) {
  let chosen = new Set(selected);
  const chips = [];
  const paint = () => chips.forEach((chip, i) => chip.setAttribute("aria-pressed", String(chosen.has(i + 1))));
  const update = () => {
    paint();
    onChange([...chosen].sort((a, b) => a - b));
  };
  for (let n = 1; n <= 12; n++)
    chips.push(
      el("button", {
        type: "button",
        class: "chip",
        "data-table": n,
        text: n + "×",
        "aria-label": `${n} times table`,
        onclick: () => {
          if (chosen.has(n)) chosen.delete(n);
          else chosen.add(n);
          update();
        },
      }),
    );
  const pick = (name, label, list) =>
    el("button", {
      type: "button",
      class: "soft small",
      "data-pick": name,
      text: label,
      onclick: () => {
        chosen = new Set(list);
        update();
      },
    });
  paint();
  return el(
    "div",
    { class: "table-picker" },
    el("div", { class: "chips", role: "group", "aria-label": "Tables" }, chips),
    el(
      "div",
      { class: "pick-row" },
      pick("all", "All tables", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]),
      pick("starter", "Starter tables", STARTER_TABLES),
      pick("none", "Clear", []),
    ),
  );
}

// "All tables", "Starter tables" or "3×, 4×"
function tablesLabel(tables) {
  const list = Array.isArray(tables) ? tables : [];
  if (list.length === 12) return "All tables";
  if (list.length === STARTER_TABLES.length && STARTER_TABLES.every((n) => list.includes(n)))
    return "Starter tables";
  return list.map((n) => n + "×").join(", ");
}

/* ---------- Dates (saved as "2026-12-19") ---------- */

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function formatDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  if (!m) return "";
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/* ---------- Answer statistics (saved as "amd-progress") ---------- */

const safeLoad = () => {
  try {
    const value = JSON.parse(localStorage.getItem("amd-progress") || "{}");
    return value && typeof value === "object" ? value : {};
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
  $("#statMedals").textContent = totalMedals();
}
function recordAnswer(ok) {
  totals.solved++;
  if (ok) totals.correct++;
  save();
}

/* ---------- Medals, diplomas and speed results (saved as "amd-tables-v1") ---------- */

const PROGRESS_KEY = "amd-tables-v1";
const STARTER_TABLES = [1, 2, 3, 4, 5, 10];
const TIERS = ["", "bronze", "silver", "gold"];
const TIER_NAMES = ["", "Bronze", "Silver", "Gold"];

// Reads saved progress. Anything missing or broken falls back to a fresh start.
function loadProgress() {
  let raw;
  try {
    raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}");
  } catch {
    raw = {};
  }
  if (!raw || typeof raw !== "object") raw = {};
  const savedTables = raw.tables && typeof raw.tables === "object" ? raw.tables : {};
  const tables = {};
  for (let n = 1; n <= 12; n++) {
    const t = savedTables[n] && typeof savedTables[n] === "object" ? savedTables[n] : {};
    const steps = Array.isArray(t.steps) ? t.steps : [];
    tables[n] = {
      steps: [0, 1, 2, 3, 4].map((i) => steps[i] === true),
      test: [0, 1, 2, 3].includes(t.test) ? t.test : 0,
      testBest: Number.isInteger(t.testBest) && t.testBest > 0 ? t.testBest : 0,
    };
  }
  const diplomas = raw.diplomas && typeof raw.diplomas === "object" ? raw.diplomas : {};
  const record = (r) => (r && typeof r === "object" && typeof r.name === "string" ? r : null);
  const speed = raw.speed && typeof raw.speed === "object" ? raw.speed : {};
  const validTables = (list) =>
    Array.isArray(list) &&
    list.length > 0 &&
    list.every((n) => Number.isInteger(n) && n >= 1 && n <= 12);
  return {
    tables,
    diplomas: { starter: record(diplomas.starter), master: record(diplomas.master) },
    speed: {
      best: Number.isFinite(speed.best) ? speed.best : 0,
      history: Array.isArray(speed.history)
        ? speed.history.filter((entry) => entry && typeof entry === "object").slice(0, 5)
        : [],
      lastTables: validTables(speed.lastTables) ? speed.lastTables : [...STARTER_TABLES],
    },
  };
}
let progress = loadProgress();

function saveProgress() {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {}
  renderMedalTotal();
}
function tableProgress(n) {
  return progress.tables[n];
}
// Medals for one table: one per finished step (1-5) plus one for the table test.
function medalCount(n) {
  const t = tableProgress(n);
  return t.steps.filter(Boolean).length + (t.test > 0 ? 1 : 0);
}
function totalMedals() {
  let sum = 0;
  for (let n = 1; n <= 12; n++) sum += medalCount(n);
  return sum;
}
// Marks step 1-5 of table n as done. Returns true only the first time.
function awardStep(n, step) {
  const t = tableProgress(n);
  if (t.steps[step - 1]) return false;
  t.steps[step - 1] = true;
  saveProgress();
  return true;
}
// Table test medal for a score out of 20: 3 gold, 2 silver, 1 bronze, 0 none.
function testTier(score) {
  return score >= 20 ? 3 : score >= 18 ? 2 : score >= 15 ? 1 : 0;
}
// Saves a table test score, keeping the best medal and best score.
function awardTest(n, score) {
  const t = tableProgress(n);
  const tier = testTier(score);
  const improved = tier > t.test;
  if (improved) t.test = tier;
  if (score > t.testBest) t.testBest = score;
  saveProgress();
  return { tier, improved };
}
function renderMedalTotal() {
  const node = $("#medalTotal");
  if (!node) return;
  const count = totalMedals();
  node.textContent = "🏅 " + count;
  node.setAttribute("aria-label", count + " medals earned");
}
function resetProgress() {
  try {
    localStorage.removeItem(PROGRESS_KEY);
  } catch {}
  progress = loadProgress();
  saveProgress();
}

/* ---------- Timers and keyboard (all stopped when the page changes) ---------- */

const timers = new Set();
function later(fn, ms) {
  const id = setTimeout(() => {
    timers.delete(id);
    fn();
  }, ms);
  timers.add(id);
  return id;
}
function every(fn, ms) {
  const id = setInterval(fn, ms);
  timers.add(id);
  return id;
}
function stopTimer(id) {
  if (!timers.has(id)) return;
  clearTimeout(id);
  clearInterval(id);
  timers.delete(id);
}
function activeTimerCount() {
  return timers.size;
}

let keyHandler = null;
document.addEventListener("keydown", (e) => {
  if (keyHandler) keyHandler(e);
});
function setKeyHandler(fn) {
  keyHandler = fn || null;
}

function stopAll() {
  for (const id of [...timers]) stopTimer(id);
  keyHandler = null;
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}

/* ---------- Pop-up messages ---------- */

let toastTimer = null;
function toast(message) {
  const box = $("#toastPop");
  box.textContent = message;
  box.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove("show"), FAST ? 300 : 2800);
}

/* ---------- Pages: "#/table/7/3" opens route "table" with ("7", "3") ---------- */

const routes = {};
const NAV_FOR = { table: "home" };

function route(name, viewId, render) {
  routes[name] = { viewId, render };
}
function parseHash(hash) {
  const parts = String(hash || "")
    .replace(/^#\/?/, "")
    .split("/")
    .filter(Boolean);
  return { name: parts[0] || "home", params: parts.slice(1) };
}
function go(path) {
  location.hash = "#/" + path;
}
// Like go(), but replaces the current address so Back does not return to it.
function redirect(path) {
  history.replaceState(null, "", "#/" + path);
  renderRoute();
}
function renderRoute() {
  stopAll();
  let { name, params } = parseHash(location.hash);
  if (!routes[name]) {
    name = "home";
    params = [];
    if (location.hash && location.hash !== "#/") history.replaceState(null, "", "#/");
  }
  const page = routes[name];
  $$(".view").forEach((v) => v.classList.toggle("active", v.id === page.viewId));
  const navName = NAV_FOR[name] || name;
  $$("nav a[data-nav]").forEach((a) => {
    const on = a.dataset.nav === navName;
    a.classList.toggle("active", on);
    if (on) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  window.scrollTo(0, 0);
  page.render(...params);
  renderMedalTotal();
}
function startRouter() {
  window.addEventListener("hashchange", renderRoute);
  renderRoute();
}
