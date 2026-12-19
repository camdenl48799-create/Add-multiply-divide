// Every page fits a phone screen, shows no stray text, and prints cleanly.
const test = require('node:test');
const assert = require('node:assert/strict');
const { openSite } = require('./helpers');

const PAGES = [
  '#/',
  '#/table/7/1',
  '#/table/7/2',
  '#/table/7/3',
  '#/table/7/4',
  '#/table/7/5',
  '#/table/7/6',
  '#/speed',
  '#/diploma',
  '#/trophies',
  '#/worksheets',
  '#/practice',
  '#/games',
  '#/games/escape',
  '#/assistant',
  '#/chart',
];

async function checkPage(page, label) {
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(width <= 360, `${label} is ${width}px wide on a 360px screen`);
  assert.doesNotMatch(await page.locator('.view.active').textContent(), /null|undefined|NaN/, label);
}

test('every page fits a 360px phone screen', async (t) => {
  const { page, errors, close } = await openSite('', { width: 360, height: 740 });
  t.after(close);
  for (const hash of PAGES) {
    await page.evaluate((h) => (location.hash = h), hash);
    await page.waitForTimeout(120);
    await checkPage(page, hash);
  }
  assert.deepEqual(errors, []);
});

test('running quizzes fit a 360px phone screen', async (t) => {
  const { page, errors, close } = await openSite('', { width: 360, height: 740 });
  t.after(close);
  const quizzes = [
    ['#/table/7/5', '#stepPanel .start-btn'],
    ['#/table/7/6', '#stepPanel .start-btn'],
    ['#/speed', '#speedPage .start-btn'],
    ['#/diploma', '.diploma-card[data-kind="master"] .start-btn'],
  ];
  for (const [hash, start] of quizzes) {
    await page.evaluate((h) => (location.hash = h), hash);
    await page.click(start);
    await page.locator('.view.active .quiz[data-state="ask"]').waitFor();
    await checkPage(page, hash + ' (running)');
  }
  assert.deepEqual(errors, []);
});

test('printing a worksheet hides the menu and the form', async (t) => {
  const { page, errors, close } = await openSite('#/worksheets');
  t.after(close);
  await page.locator('.worksheet').waitFor();
  await page.emulateMedia({ media: 'print' });
  assert.equal(await page.locator('.site-header').isHidden(), true);
  assert.equal(await page.locator('.ws-form').isHidden(), true);
  assert.equal(await page.locator('#worksheets .section-head').isHidden(), true);
  assert.equal(await page.locator('.worksheet').isVisible(), true);
  assert.deepEqual(errors, []);
});
