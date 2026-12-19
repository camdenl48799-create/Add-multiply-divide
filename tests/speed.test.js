// The speed test: choose tables, 20 questions, 10 seconds each, points for speed.
const test = require('node:test');
const assert = require('node:assert/strict');
const { openSite, solve, stored, answerPad } = require('./helpers');

const points = async (page) => Number(await page.locator('#speedPage .result-points').textContent());

test('speed test cannot start with no tables chosen', async (t) => {
  const { page, errors, close } = await openSite('#/speed');
  t.after(close);
  assert.equal(await page.isDisabled('#speedPage .start-btn'), false);
  await page.click('#speedPage [data-pick="none"]');
  assert.equal(await page.isDisabled('#speedPage .start-btn'), true);
  assert.deepEqual(errors, []);
});

test('speed test asks only the chosen table and scores right answers', async (t) => {
  const { page, errors, close } = await openSite('#/speed');
  t.after(close);
  await page.click('#speedPage [data-pick="none"]');
  await page.click('#speedPage .chip[data-table="3"]');
  await page.click('#speedPage .start-btn');
  for (let i = 0; i < 20; i++) {
    const text = await page.locator(`.quiz[data-index="${i}"][data-state="ask"] .quiz-problem`).textContent();
    const [a, b] = text.split('×').map((s) => Number(s.trim()));
    assert.ok(a === 3 || b === 3, `question ${text} uses the 3 times table`);
    await page.keyboard.type(String(solve(text)));
    await page.keyboard.press('Enter');
  }
  assert.match(await page.locator('#speedPage .result').textContent(), /20 of 20/);
  const score = await points(page);
  assert.ok(score >= 200 && score <= 400, `score ${score} is 10-20 points per right answer`);
  assert.deepEqual(errors, []);
});

test('wrong answers show in the mistakes list', async (t) => {
  const { page, errors, close } = await openSite('#/speed');
  t.after(close);
  await page.click('#speedPage .start-btn');
  await answerPad(page, 20, { wrongAt: [4] });
  await page.locator('#speedPage .result').waitFor();
  const mistakes = page.locator('#speedPage .mistakes li');
  assert.equal(await mistakes.count(), 1);
  assert.match(await mistakes.first().textContent(), /= \d+ · you said \d+/);
  assert.deepEqual(errors, []);
});

test('best score and last results are saved', async (t) => {
  const { page, errors, close } = await openSite('#/speed');
  t.after(close);
  await page.click('#speedPage .start-btn');
  await answerPad(page, 20);
  const first = await points(page);
  await page.click('#speedPage >> text=Play again');
  await answerPad(page, 20, { wrongAt: [0, 1, 2] });
  const second = await points(page);
  const speed = (await stored(page, 'amd-tables-v1')).speed;
  assert.equal(speed.history.length, 2);
  assert.equal(speed.history[0].points, second, 'newest result first');
  assert.equal(speed.best, Math.max(first, second));
  assert.deepEqual(errors, []);
});

test('broken saved results do not break the speed test or trophies', async (t) => {
  const saved = {
    speed: { best: 50, history: [null, 'oops', { date: '2026-12-01', tables: [2], points: 50, correct: 5 }] },
  };
  const { page, errors, close } = await openSite('#/speed', {
    storage: { 'amd-tables-v1': JSON.stringify(saved) },
  });
  t.after(close);
  await page.locator('#speedPage .start-btn').waitFor();
  assert.equal(await page.locator('#speedPage .history tbody tr').count(), 1);
  await page.evaluate(() => (location.hash = '#/trophies'));
  await page.locator('#trophiesPage .trophy-row').first().waitFor();
  assert.deepEqual(errors, []);
});
