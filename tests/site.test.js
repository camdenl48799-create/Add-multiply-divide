// The features that existed before the times-tables redesign keep working.
const test = require('node:test');
const assert = require('node:assert/strict');
const { openSite, solve } = require('./helpers');

test('page loads with no script errors', async (t) => {
  const { page, errors, close } = await openSite();
  t.after(close);
  await page.waitForTimeout(300);
  assert.deepEqual(errors, []);
});

test('practice counts a right answer', async (t) => {
  const { page, errors, close } = await openSite();
  t.after(close);
  await page.click('nav >> text=Practice');
  await page.locator('#practice.view.active').waitFor();
  const text = await page.locator('#problem').textContent();
  await page.fill('#answer', String(solve(text)));
  await page.press('#answer', 'Enter');
  await page.locator('#feedback', { hasText: 'Correct' }).waitFor();
  assert.equal(await page.locator('#sessionCorrect').textContent(), '1');
  assert.deepEqual(errors, []);
});

for (const title of ['60-second speed quiz', 'Number match', '3×3 Speed Escape', 'Balloon pop', 'Times-table sprint']) {
  test(`game starts: ${title}`, async (t) => {
    const { page, errors, close } = await openSite();
    t.after(close);
    await page.click('nav >> text=Games');
    await page.click(`#games .tile:has-text("${title}")`);
    await page.locator('#gameTitle', { hasText: title }).waitFor();
    assert.deepEqual(errors, []);
  });
}

test('chart shows a 12 by 12 table', async (t) => {
  const { page, errors, close } = await openSite();
  t.after(close);
  await page.click('nav >> text=Chart');
  await page.locator('#chart').waitFor();
  assert.equal(await page.locator('#chartGrid > div').count(), 169);
  assert.deepEqual(errors, []);
});

async function ask(page, question) {
  const before = await page.locator('#aiMessages .ai-message.bot').count();
  await page.fill('#aiInput', question);
  await page.press('#aiInput', 'Enter');
  await page.locator('#aiMessages .ai-message.bot').nth(before).waitFor();
  return page.locator('#aiMessages .ai-message.bot').last().textContent();
}

test('AllInMath answers 24 × 6', async (t) => {
  const { page, errors, close } = await openSite();
  t.after(close);
  await page.click('nav >> text=AllInMath');
  assert.match(await ask(page, 'What is 24 × 6?'), /144/);
  assert.deepEqual(errors, []);
});

test('AllInMath solves "How do I divide 84 by 7?"', async (t) => {
  const { page, errors, close } = await openSite();
  t.after(close);
  await page.click('nav >> text=AllInMath');
  assert.match(await ask(page, 'How do I divide 84 by 7?'), /The answer is 12\b/);
  assert.deepEqual(errors, []);
});

test('AllInMath checks its practice question', async (t) => {
  const { page, errors, close } = await openSite();
  t.after(close);
  await page.click('nav >> text=AllInMath');
  const bots = page.locator('#aiMessages .ai-message.bot');
  const before = await bots.count();
  await page.click('[data-ai-prompt="Give me a practice question"]');
  await bots.nth(before).waitFor();
  const prompt = await bots.last().textContent();
  const m = prompt.match(/What is (\d+) ([+×÷]) (\d+)\?/);
  assert.ok(m, 'expected a practice question, got: ' + prompt);
  assert.match(await ask(page, String(solve(m[0]))), /Correct!/);
  assert.deepEqual(errors, []);
});
