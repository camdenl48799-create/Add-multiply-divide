// The Starter and Master diplomas.
const test = require('node:test');
const assert = require('node:assert/strict');
const { openSite, stored } = require('./helpers');

const STARTER = [1, 2, 3, 4, 5, 10];
const factors = (text) => text.split('×').map((s) => Number(s.trim()));
const savedDiploma = async (page, kind) => {
  const saved = await stored(page, 'amd-tables-v1');
  return saved ? saved.diplomas[kind] : null;
};

// Answers all 30 Starter questions right, then waits for the name box.
async function passStarter(page) {
  await page.click('.diploma-card[data-kind="starter"] .start-btn');
  for (let i = 0; i < 30; i++) {
    const text = await page.locator(`.quiz[data-index="${i}"][data-state="ask"] .quiz-problem`).textContent();
    const [a, b] = factors(text);
    assert.ok(STARTER.includes(a) || STARTER.includes(b), `${text} comes from a Starter table`);
    await page.keyboard.type(String(a * b));
    await page.keyboard.press('Enter');
  }
  await page.locator('#diplomaName').waitFor();
}

test('diploma page offers Starter and Master', async (t) => {
  const { page, errors, close } = await openSite('#/diploma');
  t.after(close);
  assert.equal(await page.locator('.diploma-card').count(), 2);
  const starter = await page.locator('.diploma-card[data-kind="starter"]').textContent();
  assert.match(starter, /30 questions/);
  assert.match(starter, /5 minutes/);
  const master = await page.locator('.diploma-card[data-kind="master"]').textContent();
  assert.match(master, /48 questions/);
  assert.match(master, /10 minutes/);
  assert.deepEqual(errors, []);
});

test('passing the Starter diploma shows a diploma with your name', async (t) => {
  const { page, errors, close } = await openSite('#/diploma');
  t.after(close);
  await passStarter(page);
  await page.fill('#diplomaName', 'Sam');
  await page.click('.make-cert');
  const certificate = await page.locator('.certificate').textContent();
  assert.match(certificate, /Sam/);
  assert.match(certificate, /Starter/);
  assert.equal((await savedDiploma(page, 'starter')).name, 'Sam');
  assert.deepEqual(errors, []);
});

test('one wrong answer ends the diploma and links to that table', async (t) => {
  const { page, errors, close } = await openSite('#/diploma');
  t.after(close);
  await page.click('.diploma-card[data-kind="starter"] .start-btn');
  let missed;
  for (let i = 0; i < 3; i++) {
    const text = await page.locator(`.quiz[data-index="${i}"][data-state="ask"] .quiz-problem`).textContent();
    const [a, b] = factors(text);
    if (i === 2) missed = [a, b];
    await page.keyboard.type(String(a * b + (i === 2 ? 1 : 0)));
    await page.keyboard.press('Enter');
  }
  assert.match(await page.locator('#diplomaPage .result').textContent(), /every answer right/);
  const href = await page.locator('#diplomaPage .result a[href^="#/table/"]').getAttribute('href');
  const table = Number(href.split('/').pop());
  assert.ok(missed.includes(table) && STARTER.includes(table), `link ${href} is for a table in ${missed.join(' × ')}`);
  assert.equal(await savedDiploma(page, 'starter'), null);
  assert.deepEqual(errors, []);
});

test('names are plain text and empty names are refused', async (t) => {
  const { page, errors, close } = await openSite('#/diploma');
  t.after(close);
  await passStarter(page);
  await page.click('.make-cert');
  assert.equal(await page.locator('.certificate').count(), 0);
  assert.match(await page.locator('#diplomaPage').textContent(), /type your name/);
  await page.fill('#diplomaName', '<b>Sam</b>');
  await page.click('.make-cert');
  assert.equal(await page.locator('.cert-name').textContent(), '<b>Sam</b>');
  assert.equal(await page.locator('.cert-name b').count(), 0);
  assert.deepEqual(errors, []);
});

test('the Master diploma has 48 questions', async (t) => {
  const { page, errors, close } = await openSite('#/diploma');
  t.after(close);
  await page.click('.diploma-card[data-kind="master"] .start-btn');
  assert.match(await page.locator('.quiz-progress').textContent(), /of 48/);
  assert.deepEqual(errors, []);
});

test('a saved diploma opens again and prints without the menu', async (t) => {
  const { page, errors, close } = await openSite('#/diploma');
  t.after(close);
  await passStarter(page);
  await page.fill('#diplomaName', 'Sam');
  await page.click('.make-cert');
  await page.evaluate(() => (location.hash = '#/'));
  await page.locator('#home.view.active').waitFor();
  await page.evaluate(() => (location.hash = '#/diploma/show/starter'));
  assert.match(await page.locator('.certificate').textContent(), /Sam/);
  await page.emulateMedia({ media: 'print' });
  assert.equal(await page.locator('.site-header').isHidden(), true);
  assert.equal(await page.locator('#diplomaPage .cert-actions').isHidden(), true);
  assert.equal(await page.locator('.certificate').isVisible(), true);
  assert.deepEqual(errors, []);
});
