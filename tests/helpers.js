// Shared helpers for the Playwright tests. Run all tests with:
//   node --test 'tests/*.test.js'
const path = require('node:path');
const { after } = require('node:test');
const { chromium } = require('playwright');

const SITE = 'file://' + path.resolve(__dirname, '..', 'index.html');

let browserPromise = null;
after(async () => {
  if (browserPromise) await (await browserPromise).close();
});

// Opens the site in a fresh browser context (so every test starts with empty
// localStorage). `storage` seeds localStorage once (key -> string value).
// `fast` makes the site shorten its feedback pauses so tests run quickly.
async function openSite(hash = '', { width = 1100, height = 900, storage = null, fast = true } = {}) {
  browserPromise ??= chromium.launch();
  const browser = await browserPromise;
  const context = await browser.newContext({ viewport: { width, height } });
  context.setDefaultTimeout(5000);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await context.addInitScript(
    ({ storage, fast }) => {
      if (fast) window.__testFast = true;
      if (storage && !sessionStorage.getItem('__seeded')) {
        for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
        sessionStorage.setItem('__seeded', '1');
      }
    },
    { storage, fast },
  );
  await page.goto(SITE + hash);
  return { page, errors, close: () => context.close() };
}

// Works out the first "a op b" in a piece of text: "7 × 8 = ?" -> 56.
function solve(text) {
  const m = String(text).match(/(\d+)\s*([×x+÷])\s*(\d+)/);
  if (!m) throw new Error('No sum found in: ' + text);
  const a = Number(m[1]);
  const b = Number(m[3]);
  if (m[2] === '+') return a + b;
  if (m[2] === '÷') return a / b;
  return a * b;
}

// Reads a localStorage value and parses it as JSON (null if missing).
function stored(page, key) {
  return page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), key);
}

// Saved medals for table n, or a fresh record when nothing is saved yet.
async function savedTable(page, n) {
  const saved = await stored(page, 'amd-tables-v1');
  return saved ? saved.tables[n] : { steps: [false, false, false, false, false], test: 0, testBest: 0 };
}

// Answers questions 0..count-1 of the running quiz by typing on the keyboard.
// Questions listed in wrongAt get the right answer plus one.
async function answerPad(page, count, { wrongAt = [] } = {}) {
  for (let i = 0; i < count; i++) {
    const problem = page.locator(`.view.active .quiz[data-index="${i}"][data-state="ask"] .quiz-problem`);
    const answer = solve(await problem.textContent()) + (wrongAt.includes(i) ? 1 : 0);
    await page.keyboard.type(String(answer));
    await page.keyboard.press('Enter');
  }
}

// Answers questions 0..count-1 of the running quiz by tapping a choice.
async function answerChoices(page, count, { wrongAt = [] } = {}) {
  for (let i = 0; i < count; i++) {
    const quiz = page.locator(`.view.active .quiz[data-index="${i}"][data-state="ask"]`);
    const answer = solve(await quiz.locator('.quiz-problem').textContent());
    const buttons = quiz.locator('.quiz-choices button');
    const values = (await buttons.allTextContents()).map(Number);
    const pick = wrongAt.includes(i) ? values.findIndex((v) => v !== answer) : values.indexOf(answer);
    await buttons.nth(pick).click();
  }
}

module.exports = { SITE, openSite, solve, stored, savedTable, answerPad, answerChoices };
