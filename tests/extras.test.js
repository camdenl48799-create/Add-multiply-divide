// The trophies page, the worksheet maker and the multiplication chart.
const test = require('node:test');
const assert = require('node:assert/strict');
const { openSite, stored } = require('./helpers');

const SAVED = {
  tables: { 7: { steps: [true, true, true, true, true], test: 3, testBest: 20 } },
  diplomas: { starter: { name: 'Sam', date: '2026-12-19', seconds: 200 } },
};
const withProgress = { storage: { 'amd-tables-v1': JSON.stringify(SAVED) } };
// The numbers to the left of "=": "6 × ____ = 42" -> [6]
const leftNumbers = (text) => (text.split('=')[0].match(/\d+/g) || []).map(Number);

test('trophies show medals, test medals and diplomas', async (t) => {
  const { page, errors, close } = await openSite('#/trophies', withProgress);
  t.after(close);
  const text = await page.locator('#trophiesPage').textContent();
  assert.match(text, /6 of 72/);
  assert.match(await page.locator('.trophy-row[data-table="7"]').textContent(), /Gold/);
  assert.match(await page.locator('.diploma-row[data-kind="starter"]').textContent(), /Sam/);
  assert.match(await page.locator('.diploma-row[data-kind="master"]').textContent(), /Not earned yet/);
  assert.deepEqual(errors, []);
});

test('reset clears all progress', async (t) => {
  const { page, errors, close } = await openSite('#/trophies', withProgress);
  t.after(close);
  page.once('dialog', (dialog) => dialog.accept());
  await page.click('#trophiesPage >> text=Reset all progress');
  assert.match(await page.locator('#trophiesPage').textContent(), /0 of 72/);
  assert.equal((await stored(page, 'amd-tables-v1')).tables['7'].test, 0);
  await page.evaluate(() => (location.hash = '#/'));
  assert.equal(await page.locator('#tableCards .table-card[href="#/table/7"]').getAttribute('data-medals'), '0');
  assert.deepEqual(errors, []);
});

test('worksheet has the chosen number of questions from the chosen tables', async (t) => {
  const { page, errors, close } = await openSite('#/worksheets');
  t.after(close);
  await page.click('#worksheetsPage [data-pick="none"]');
  await page.click('#worksheetsPage .chip[data-table="6"]');
  await page.click('#worksheetsPage .chip[data-table="7"]');
  await page.selectOption('#wsCount', '40');
  await page.click('#worksheetsPage .ws-make');
  const questions = await page.locator('.worksheet .ws-q').allTextContents();
  assert.equal(questions.length, 40);
  for (const q of questions) {
    const nums = leftNumbers(q);
    assert.ok(nums.includes(6) || nums.includes(7), `${q} uses the 6 or 7 times table`);
  }
  assert.deepEqual(errors, []);
});

test('answer sheet answers match the questions', async (t) => {
  const { page, errors, close } = await openSite('#/worksheets');
  t.after(close);
  assert.equal(await page.locator('.answer-sheet').count(), 0, 'no answer sheet unless asked');
  await page.check('#wsAnswers');
  const questions = await page.locator('.worksheet .ws-q').allTextContents();
  const answers = await page.locator('.answer-sheet li').allTextContents();
  assert.equal(answers.length, 20);
  questions.forEach((q, i) => {
    const [a, b] = leftNumbers(q);
    assert.equal(answers[i].trim(), `${a} × ${b} = ${a * b}`);
  });
  assert.deepEqual(errors, []);
});

test('a worksheet without an answer sheet shows no stray text', async (t) => {
  const { page, errors, close } = await openSite('#/worksheets');
  t.after(close);
  await page.locator('.worksheet').waitFor();
  assert.doesNotMatch(await page.locator('#worksheetsPage').textContent(), /null|undefined/);
  assert.deepEqual(errors, []);
});

test('missing-number questions appear when chosen', async (t) => {
  const { page, errors, close } = await openSite('#/worksheets');
  t.after(close);
  await page.check('#wsMissing');
  const questions = await page.locator('.worksheet .ws-q').allTextContents();
  assert.ok(questions.some((q) => /____ ×|× ____ =/.test(q)));
  assert.deepEqual(errors, []);
});

test('worksheet cannot be made with no tables', async (t) => {
  const { page, errors, close } = await openSite('#/worksheets');
  t.after(close);
  await page.click('#worksheetsPage [data-pick="none"]');
  assert.equal(await page.isDisabled('#worksheetsPage .ws-make'), true);
  assert.deepEqual(errors, []);
});

test('chart highlights the tapped row and column', async (t) => {
  const { page, errors, close } = await openSite('#/chart');
  t.after(close);
  // Row 7, column 8 of the 13 × 13 grid (the first row and column are headings).
  await page.click('#chartGrid > div:nth-child(100)');
  assert.equal(await page.locator('#chartGrid > div:nth-child(100)').textContent(), '56');
  assert.equal(await page.locator('.chart-grid .hl').count(), 25);
  assert.deepEqual(errors, []);
});
