// The page for one times table and its steps 1-4.
const test = require('node:test');
const assert = require('node:assert/strict');
const { openSite, solve, stored } = require('./helpers');

const clean = (s) => s.replace(/\s+/g, ' ').trim();
// Saved step medals for table n (nothing is saved until the first medal).
const steps = async (page, n) => {
  const saved = await stored(page, 'amd-tables-v1');
  return saved ? saved.tables[n].steps : [false, false, false, false, false];
};

test('table page shows the 7 times table', async (t) => {
  const { page, errors, close } = await openSite('#/table/7/1');
  t.after(close);
  assert.match(await page.locator('#tablePage h2').textContent(), /7 times table/);
  const facts = page.locator('#stepPanel .fact');
  assert.equal(await facts.count(), 12);
  assert.equal(clean(await facts.first().textContent()), '7 × 1 = 7');
  assert.equal(clean(await facts.last().textContent()), '7 × 12 = 84');
  assert.deepEqual(errors, []);
});

test('bad table numbers show the home page', async (t) => {
  for (const hash of ['#/table/99', '#/table/abc', '#/table/0']) {
    const { page, errors, close } = await openSite(hash);
    t.after(close);
    await page.locator('#home.view.active').waitFor();
    assert.deepEqual(errors, [], hash);
  }
});

test('step 1: "I know it" earns the first medal', async (t) => {
  const { page, errors, close } = await openSite('#/table/7/1');
  t.after(close);
  await page.click('#stepPanel >> text=I know it');
  await page.locator('.next-step').waitFor();
  assert.equal((await steps(page, 7))[0], true);
  assert.equal(await page.locator('.step-tab.done').count(), 1);
  assert.deepEqual(errors, []);
});

test('step 2: all 12 right earns the medal, a wrong one does not', async (t) => {
  const { page, errors, close } = await openSite('#/table/4/2');
  t.after(close);
  const inputs = page.locator('.fill-row input');
  assert.equal(await inputs.count(), 12);
  for (let i = 0; i < 12; i++) await inputs.nth(i).fill(String(i === 5 ? 99 : 4 * (i + 1)));
  await page.click('#stepPanel >> text=Check answers');
  assert.equal(await page.locator('.fill-row.bad').count(), 1);
  assert.match(await page.locator('#stepPanel').textContent(), /11 of 12/);
  assert.equal((await steps(page, 4))[1], false);

  await inputs.nth(5).fill('24');
  await page.click('#stepPanel >> text=Check answers');
  assert.equal(await page.locator('.fill-row.ok').count(), 12);
  assert.equal((await steps(page, 4))[1], true);
  assert.deepEqual(errors, []);
});

test('step 4: the same 12 facts, mixed up', async (t) => {
  const { page, errors, close } = await openSite('#/table/4/4');
  t.after(close);
  const labels = await page.locator('.fill-row label').allTextContents();
  const ks = labels.map((l) => Number(l.match(/4 × (\d+)/)[1]));
  assert.deepEqual([...ks].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.notDeepEqual(ks, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const inputs = page.locator('.fill-row input');
  for (let i = 0; i < 12; i++) await inputs.nth(i).fill(String(solve(labels[i])));
  await page.click('#stepPanel >> text=Check answers');
  assert.equal((await steps(page, 4))[3], true);
  assert.deepEqual(errors, []);
});

// Matches every question with its answer; `wrongFirst` wrong pairs are tapped first.
async function playMatch(page, wrongFirst = 0) {
  for (let i = 0; i < wrongFirst; i++) {
    const q = page.locator('.match-q:not(.matched)').first();
    const ans = solve(await q.textContent());
    await q.click();
    const answers = await page.locator('.match-a:not(.matched)').allTextContents();
    const wrong = answers.findIndex((a) => Number(a) !== ans);
    await page.locator('.match-a:not(.matched)').nth(wrong).click();
  }
  for (let i = 0; i < 12; i++) {
    const q = page.locator('.match-q:not(.matched)').first();
    await q.waitFor();
    const ans = solve(await q.textContent());
    await q.click();
    await page.locator('.match-a:not(.matched)', { hasText: new RegExp(`^${ans}$`) }).click();
  }
  await page.locator('.match-result').waitFor();
}

test('step 3: matching with no mistakes earns the medal', async (t) => {
  const { page, errors, close } = await openSite('#/table/6/3');
  t.after(close);
  await playMatch(page);
  assert.equal((await steps(page, 6))[2], true);
  assert.deepEqual(errors, []);
});

test('step 3: three mistakes means no medal', async (t) => {
  const { page, errors, close } = await openSite('#/table/6/3');
  t.after(close);
  await playMatch(page, 3);
  assert.match(await page.locator('.match-result').textContent(), /3 mistakes/);
  assert.equal((await steps(page, 6))[2], false);
  assert.deepEqual(errors, []);
});

test('a table opens at its first unfinished step', async (t) => {
  const saved = { tables: { 5: { steps: [true, true, false, false, false], test: 0, testBest: 0 } } };
  const { page, errors, close } = await openSite('#/table/5', {
    storage: { 'amd-tables-v1': JSON.stringify(saved) },
  });
  t.after(close);
  assert.match(await page.locator('.step-tab.current').textContent(), /Match/);
  assert.deepEqual(errors, []);
});

test('table page fits a 360px phone screen', async (t) => {
  const { page, errors, close } = await openSite('#/table/7/3', { width: 360, height: 740 });
  t.after(close);
  await page.locator('.match-board').waitFor();
  assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 360);
  assert.deepEqual(errors, []);
});
