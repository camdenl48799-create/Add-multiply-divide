// Home page with the 12 table cards, the menu, page addresses and timers.
const test = require('node:test');
const assert = require('node:assert/strict');
const { openSite } = require('./helpers');

test('home shows 12 table cards linking to each table', async (t) => {
  const { page, errors, close } = await openSite();
  t.after(close);
  const cards = page.locator('#tableCards .table-card');
  assert.equal(await cards.count(), 12);
  assert.equal(await cards.nth(6).getAttribute('href'), '#/table/7');
  assert.match(await cards.nth(6).textContent(), /7 times table/);
  assert.deepEqual(errors, []);
});

test('menu links show their page', async (t) => {
  const { page, errors, close } = await openSite();
  t.after(close);
  const pages = {
    'Speed test': 'speed',
    Diplomas: 'diploma',
    Games: 'games',
    Practice: 'practice',
    Worksheets: 'worksheets',
    Chart: 'chart',
    AllInMath: 'assistant',
    Trophies: 'trophies',
    Tables: 'home',
  };
  for (const [label, id] of Object.entries(pages)) {
    await page.click(`nav >> text=${label}`);
    await page.locator(`#${id}.view.active`).waitFor();
    assert.equal(await page.locator('.view.active').count(), 1, `only ${id} is shown`);
  }
  assert.deepEqual(errors, []);
});

test('unknown addresses show the home page', async (t) => {
  const { page, errors, close } = await openSite();
  t.after(close);
  await page.click('nav >> text=Practice');
  await page.locator('#practice.view.active').waitFor();
  await page.evaluate(() => (location.hash = '#/nonsense'));
  await page.locator('#home.view.active').waitFor();
  assert.equal(await page.locator('.view.active').count(), 1);
  assert.deepEqual(errors, []);
});

test('#/practice/division opens division practice', async (t) => {
  const { page, errors, close } = await openSite('#/practice/division');
  t.after(close);
  await page.locator('#practice.view.active').waitFor();
  assert.equal(await page.inputValue('#operation'), 'division');
  assert.match(await page.locator('#problem').textContent(), /÷/);
  assert.deepEqual(errors, []);
});

test('#/games/memory starts number match', async (t) => {
  const { page, errors, close } = await openSite('#/games/memory');
  t.after(close);
  await page.locator('#gameTitle', { hasText: 'Number match' }).waitFor();
  assert.ok(await page.locator('#gameArea').isVisible());
  assert.deepEqual(errors, []);
});

test('leaving a running game stops its timer', async (t) => {
  const { page, errors, close } = await openSite('#/games/quiz');
  t.after(close);
  await page.locator('#gTime').waitFor();
  assert.ok((await page.evaluate(() => activeTimerCount())) > 0, 'the quiz clock is running');
  await page.click('nav >> text=Tables');
  await page.locator('#home.view.active').waitFor();
  assert.equal(await page.evaluate(() => activeTimerCount()), 0);
  assert.deepEqual(errors, []);
});

test('old stats are kept and broken saved data is ignored', async (t) => {
  const { page, errors, close } = await openSite('', {
    storage: {
      'amd-progress': '{"solved":5,"correct":4,"bestStreak":3}',
      'amd-tables-v1': '{not json',
    },
  });
  t.after(close);
  assert.equal(await page.locator('#statSolved').textContent(), '5');
  assert.equal(await page.locator('#statAccuracy').textContent(), '80%');
  assert.equal(await page.locator('#tableCards .table-card').count(), 12);
  assert.deepEqual(errors, []);
});

test('a medal shows on its card after reload', async (t) => {
  const { page, errors, close } = await openSite();
  t.after(close);
  assert.equal(await page.evaluate(() => awardStep(7, 2)), true);
  assert.equal(await page.evaluate(() => awardStep(7, 2)), false, 'a medal is only earned once');
  await page.reload();
  const card = page.locator('#tableCards .table-card[href="#/table/7"]');
  assert.equal(await card.getAttribute('data-medals'), '1');
  assert.match(await page.locator('#medalTotal').textContent(), /\b1\b/);
  assert.deepEqual(errors, []);
});

test('home fits a 360px phone screen', async (t) => {
  const { page, errors, close } = await openSite('', { width: 360, height: 740 });
  t.after(close);
  await page.locator('#tableCards .table-card').first().waitFor();
  assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 360);
  assert.deepEqual(errors, []);
});
