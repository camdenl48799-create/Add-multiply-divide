// The question runner, and table steps 5 (quick pick) and 6 (table test).
const test = require('node:test');
const assert = require('node:assert/strict');
const { openSite, solve, stored, savedTable, answerPad, answerChoices } = require('./helpers');

const ONE_TO_TWELVE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

test('pickQuestions covers 1-12 before repeating and balances tables', async (t) => {
  const { page, errors, close } = await openSite();
  t.after(close);
  const r = await page.evaluate(() => {
    const single = pickQuestions([7], 20);
    const lists = Array.from({ length: 50 }, () => pickQuestions([7], 20));
    const all = pickQuestions([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 48);
    const flipped = pickQuestions([3], 40, { flip: true });
    const counts = {};
    for (const q of all) counts[q.table] = (counts[q.table] || 0) + 1;
    return {
      length: single.length,
      tables: [...new Set(single.map((q) => q.table))],
      first12: single.slice(0, 12).map((q) => q.k).sort((a, b) => a - b),
      repeat: lists.some((list) => list.some((q, i) => i > 0 && q.text === list[i - 1].text)),
      counts: Object.values(counts),
      flippedTexts: flipped.map((q) => q.text),
      answersRight: [...single, ...all, ...flipped].every((q) => q.answer === q.table * q.k),
    };
  });
  assert.equal(r.length, 20);
  assert.deepEqual(r.tables, [7]);
  assert.deepEqual(r.first12, ONE_TO_TWELVE);
  assert.equal(r.repeat, false, 'the same question never comes twice in a row');
  assert.deepEqual(r.counts, Array(12).fill(4));
  assert.ok(r.flippedTexts.every((text) => /^\d+ × \d+$/.test(text)));
  assert.ok(r.flippedTexts.some((text) => /^3 × (?!3$)/.test(text)), 'some show 3 first');
  assert.ok(r.flippedTexts.some((text) => /^(?!3 ×).* × 3$/.test(text)), 'some show 3 last');
  assert.equal(r.answersRight, true);
  assert.deepEqual(errors, []);
});

test('choicesFor gives 4 different positive numbers including the answer', async (t) => {
  const { page, errors, close } = await openSite();
  t.after(close);
  const bad = await page.evaluate(() => {
    const problems = [];
    for (let a = 1; a <= 12; a++)
      for (let b = 1; b <= 12; b++) {
        const fact = makeFact(a, b);
        const c = choicesFor(fact);
        const ok =
          c.length === 4 &&
          new Set(c).size === 4 &&
          c.includes(fact.answer) &&
          c.every((x) => Number.isInteger(x) && x > 0);
        if (!ok) problems.push(fact.text + ': ' + c.join(','));
      }
    return problems;
  });
  assert.deepEqual(bad, []);
  assert.deepEqual(errors, []);
});

test('testTier gives gold, silver and bronze', async (t) => {
  const { page, close } = await openSite();
  t.after(close);
  assert.deepEqual(await page.evaluate(() => [20, 19, 18, 17, 15, 14, 0].map(testTier)), [3, 2, 2, 1, 1, 0, 0]);
});

test('step 5: 12 right answers earn the medal', async (t) => {
  const { page, errors, close } = await openSite('#/table/8/5');
  t.after(close);
  await page.click('#stepPanel .start-btn');
  await answerChoices(page, 12);
  assert.match(await page.locator('#stepPanel .result').textContent(), /12 of 12/);
  assert.equal((await savedTable(page, 8)).steps[4], true);
  assert.deepEqual(errors, []);
});

test('step 5: 3 wrong answers means no medal', async (t) => {
  const { page, errors, close } = await openSite('#/table/8/5');
  t.after(close);
  await page.click('#stepPanel .start-btn');
  await answerChoices(page, 12, { wrongAt: [0, 1, 2] });
  assert.match(await page.locator('#stepPanel .result').textContent(), /9 of 12/);
  assert.equal((await savedTable(page, 8)).steps[4], false);
  assert.equal(await page.locator('#stepPanel .mistakes li').count(), 3);
  assert.deepEqual(errors, []);
});

test('step 6 before any test shows no stray text', async (t) => {
  const { page, errors, close } = await openSite('#/table/9/6');
  t.after(close);
  await page.locator('#stepPanel .start-btn').waitFor();
  assert.doesNotMatch(await page.locator('#stepPanel').textContent(), /null|undefined/);
  assert.deepEqual(errors, []);
});

test('step 6: 20 right answers earn gold', async (t) => {
  const { page, errors, close } = await openSite('#/table/9/6');
  t.after(close);
  await page.click('#stepPanel .start-btn');
  await answerPad(page, 20);
  assert.match(await page.locator('#stepPanel .result').textContent(), /Gold/);
  const saved = await savedTable(page, 9);
  assert.equal(saved.test, 3);
  assert.equal(saved.testBest, 20);
  assert.deepEqual(errors, []);
});

test('step 6: a worse try keeps the better medal', async (t) => {
  const { page, errors, close } = await openSite('#/table/9/6');
  t.after(close);
  await page.click('#stepPanel .start-btn');
  await answerPad(page, 20, { wrongAt: [0, 1] });
  assert.match(await page.locator('#stepPanel .result').textContent(), /Silver/);
  assert.equal((await savedTable(page, 9)).test, 2);

  await page.click('#stepPanel >> text=Try again');
  await page.click('#stepPanel .start-btn');
  await answerPad(page, 20, { wrongAt: [0, 1, 2, 3, 4, 5] });
  await page.locator('#stepPanel .result').waitFor();
  const saved = await savedTable(page, 9);
  assert.equal(saved.test, 2);
  assert.equal(saved.testBest, 18);
  assert.deepEqual(errors, []);
});

test('number pad works and empty answers are ignored', async (t) => {
  const { page, errors, close } = await openSite('#/table/2/6');
  t.after(close);
  await page.click('#stepPanel .start-btn');
  const first = page.locator('.quiz[data-index="0"][data-state="ask"]');
  const answer = String(solve(await first.locator('.quiz-problem').textContent()));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  assert.equal(await first.count(), 1, 'an empty answer is not checked');
  for (const digit of answer) await page.click(`.pad [data-key="${digit}"]`);
  await page.click('.pad [data-key="9"]');
  await page.click('.pad [data-key="back"]');
  assert.equal(await page.locator('.quiz-answer').textContent(), answer);
  await page.click('.pad [data-key="enter"]');
  await page.locator('.quiz[data-index="1"][data-state="ask"]').waitFor();
  assert.equal((await stored(page, 'amd-progress')).correct, 1);
  assert.deepEqual(errors, []);
});

test('pressing Enter twice counts one answer', async (t) => {
  const { page, errors, close } = await openSite('#/table/2/6');
  t.after(close);
  await page.click('#stepPanel .start-btn');
  const first = page.locator('.quiz[data-index="0"][data-state="ask"]');
  await page.keyboard.type(String(solve(await first.locator('.quiz-problem').textContent())));
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.locator('.quiz[data-index="1"][data-state="ask"]').waitFor();
  assert.equal((await stored(page, 'amd-progress')).solved, 1);
  assert.deepEqual(errors, []);
});

test('leaving a quiz stops its timers', async (t) => {
  const { page, errors, close } = await openSite('#/table/3/5');
  t.after(close);
  await page.click('#stepPanel .start-btn');
  await page.locator('.quiz[data-index="0"][data-state="ask"]').waitFor();
  assert.ok((await page.evaluate(() => activeTimerCount())) > 0, 'the question clock is running');
  await page.click('nav >> text=Tables');
  await page.locator('#home.view.active').waitFor();
  assert.equal(await page.evaluate(() => activeTimerCount()), 0);
  assert.deepEqual(errors, []);
});

test('Enter still follows links during a typed quiz', async (t) => {
  const { page, errors, close } = await openSite('#/table/2/6');
  t.after(close);
  await page.click('#stepPanel .start-btn');
  await page.locator('.view.active .quiz[data-state="ask"]').waitFor();
  await page.focus('nav a[data-nav="speed"]');
  await page.keyboard.press('Enter');
  await page.locator('#speed.view.active').waitFor();
  assert.deepEqual(errors, []);
});

test('Enter after tapping the pad checks the answer once', async (t) => {
  const { page, errors, close } = await openSite('#/table/2/6');
  t.after(close);
  await page.click('#stepPanel .start-btn');
  const first = page.locator('.view.active .quiz[data-index="0"][data-state="ask"]');
  const answer = String(solve(await first.locator('.quiz-problem').textContent()));
  for (const digit of answer) await page.click(`.pad [data-key="${digit}"]`);
  await page.keyboard.press('Enter');
  await page.locator('.view.active .quiz[data-index="1"][data-state="ask"]').waitFor();
  const stats = await stored(page, 'amd-progress');
  assert.equal(stats.solved, 1);
  assert.equal(stats.correct, 1);
  assert.deepEqual(errors, []);
});
