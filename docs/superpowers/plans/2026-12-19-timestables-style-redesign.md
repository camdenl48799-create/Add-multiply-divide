# Times-tables learning path Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the broken one-file math site into a timestables.com-style times-tables course (12 table cards, a 6-step path per table, speed test, diplomas, trophies, worksheets) while keeping practice, games, AllInMath and the chart.

**Architecture:** Static site, no build. `index.html` holds one `<section class="view">` per page; classic scripts share one global scope and each feature file registers its own hash routes with a tiny router in `js/core.js`. Progress lives in localStorage; a shared question runner (`js/quiz.js`) powers every timed quiz.

**Tech Stack:** HTML, CSS, vanilla JS (ES2020, classic scripts). Dev only: Playwright 1.63 + `node:test` for tests, `npx prettier@3` once to reformat the old code.

**Spec:** `docs/superpowers/specs/2026-12-19-timestables-style-redesign-design.md`

## Global Constraints

- Plain HTML, CSS and JavaScript; classic `<script>` tags (ES modules break on `file://`).
- No build step, package install, or external runtime dependency; the site must keep working by opening `index.html` and on GitHub Pages.
- Never lose existing saved stats (localStorage key `amd-progress`); new data goes in `amd-tables-v1`.
- Phone-first: no sideways scrolling at 360 px; keyboard usable; right/wrong shown with ✓/✗ text, not colour alone.
- Print styles for the diploma, worksheets and chart.
- Copy how timestables.com works, never its name, logo, look, characters, pictures or wording. Keep the site's purple style.
- Leaving a page stops its timers.
- All user-visible text is set with `textContent` (never `innerHTML` with user input).
- Run tests with: `node --test 'tests/*.test.js'` (one file: `node --test tests/<name>.test.js`).

## Review Focus

1. Leaving mid-quiz or mid-game (nav link, Back button): every timer stops and stats stop changing. Tests: Task 3 (game), Task 5 (quiz).
2. Answering twice fast (Enter twice, double tap): counts once, no question skipped. Test: Task 5.
3. Old or broken saved data (bad JSON, missing fields, old `amd-progress`): page loads with defaults and keeps old totals. Test: Task 3.
4. Typed or stale addresses (`#/table/99`, `#/table/abc`, `#/nonsense`): show the home page, no errors. Tests: Tasks 3 and 4.
5. Diploma names: empty is refused, max 30 characters, HTML shows as plain text. Test: Task 7.

---

## File map

| File | Responsibility |
|------|----------------|
| `index.html` | Page shell: header/nav, one `section.view` per route, footer, script tags in order core → quiz → learn → challenges → extras → practice → games → assistant → main |
| `css/styles.css` | All styles (old ones reformatted + new components + `@media print`) |
| `js/core.js` | `$`/`$$`, random helpers, `el`, stats (`amd-progress`), progress store (`amd-tables-v1`), facts, timers registry, key handler, toast, router |
| `js/quiz.js` | `runQuiz` (number pad or choices, per-question or total timer), `numberPad`, `choicesFor`, `formatTime`, `mistakesList` |
| `js/learn.js` | Home table cards and the per-table 6-step page |
| `js/challenges.js` | Speed test and diplomas |
| `js/extras.js` | Trophies, worksheets, chart |
| `js/practice.js`, `js/games.js`, `js/assistant.js` | Existing features, moved and reformatted |
| `js/main.js` | Boot: `renderStats()`, `startRouter()`, AllInMath quick prompts |
| `tests/helpers.js` | Playwright helpers used by every test file |

Test helpers (written in Task 1, extended in Task 5), exported from `tests/helpers.js`:
- `openSite(hash = '', {width = 1100, height = 900, storage = null, fast = true}) -> {page, errors, close}`: new browser context; collects `pageerror` and console errors; an init script sets `window.__testFast = true` and seeds `storage` (object of key → string) once per context.
- `solve(text) -> number`: first `a op b` in text, op in `× + ÷`.
- `stored(page, key) -> object|null`: parsed localStorage value.
- `answerPad(page, count, {wrongAt = []})`, `answerChoices(page, count, {wrongAt = []})` (Task 5): answer questions `0..count-1` of the active `.quiz`, waiting for `.quiz[data-index=i][data-state=ask]`; a wrong pad answer is `solve + 1`.

---

### Task 1: Make the current page work again

**Files:**
- Modify: `index.html` (script only)
- Create: `tests/helpers.js`, `tests/site.test.js`

**Interfaces:**
- Produces: `openSite`, `solve`, `stored` (see helpers above). Selectors in these tests are text-based (`nav >> text=Practice`) so they survive the new nav in Task 3.

- [ ] **Step 1: Write the failing tests** in `tests/site.test.js` (each test: `const {page, errors, close} = await openSite(); t.after(close);` and ends with `assert.deepEqual(errors, [])`)

```js
test('page loads with no script errors')              // waitForTimeout(300); errors empty
test('practice counts a right answer')                // nav Practice; fill #answer with solve(#problem); Enter
  // #feedback has 'Correct'; #sessionCorrect === '1'
for (const title of ['60-second speed quiz', 'Number match', '3×3 Speed Escape', 'Balloon pop', 'Times-table sprint'])
  test(`game starts: ${title}`)                       // nav Games; click `#games .tile:has-text("${title}")`; #gameTitle has title
test('chart shows a 12 by 12 table')                  // nav chart; #chartGrid > div count === 169
test('AllInMath answers 24 × 6')                      // ask(page,'What is 24 × 6?') matches /144/
test('AllInMath solves "How do I divide 84 by 7?"')   // reply matches /The answer is 12\b/
test('AllInMath checks its practice question')        // click [data-ai-prompt="Give me a practice question"];
  // last bot text matches /What is (\d+) ([+×÷]) (\d+)\?/; send solve(...) ; reply matches /Correct!/
```
`ask(page, q)`: fill `#aiInput`, press Enter, return text of `#aiMessages .ai-message.bot` last.

- [ ] **Step 2: Run** `node --test tests/site.test.js` — Expected: FAIL, errors contain "Invalid or unexpected token".
- [ ] **Step 3: Fix three bugs in `index.html`**
  1. Delete the literal `\n` before the last `document.addEventListener('click',e=>{let v=…`.
  2. In `allInMathReply`, every `\\d`, `\\s`, `\\b`, `\\.` inside regex literals becomes `\d`, `\s`, `\b`, `\.` (the practice-answer check and the divide/multiply/add phrase rewrites).
  3. Move the four concept answers (add, subtract, multiply, divide explanations) to just before the final fallback `return`, so a question with numbers is calculated first.
- [ ] **Step 4: Run** `node --test tests/site.test.js` — Expected: all PASS.
- [ ] **Step 5: Commit** `git add index.html tests && git commit -m "Fix script error that broke every button; fix AllInMath parsing"`

### Task 2: Split the page into files (no behaviour change)

**Files:**
- Modify: `index.html`
- Create: `css/styles.css`, `js/core.js`, `js/practice.js`, `js/games.js`, `js/assistant.js`, `js/main.js`

**Interfaces:**
- Produces (globals, names unchanged from the old script): `$`, `$$`, `rand(n)`, `totals`, `save()`, `renderStats()`, `makeProblem(op, range)` in core; `newQuestion`, `goPractice`, `session`, `question` in practice; `startGame(kind)`, `gameTimer` in games; `allInMathReply`, `addAIMessage` in assistant; nav/`showView` wiring and boot in main.

- [ ] **Step 1: Move code** — `<style>` body → `css/styles.css`; `<script>` body → the js files by responsibility; reformat with `npx --yes prettier@3 --write css js`; `index.html` links the stylesheet and loads core, practice, games, assistant, main.
- [ ] **Step 2: Run** `node --test 'tests/*.test.js'` — Expected: all PASS (same tests as Task 1, untouched).
- [ ] **Step 3: Commit** `git add -A index.html css js && git commit -m "Split site into CSS and JS files"`

### Task 3: Router, new menu, timers and the home page with 12 table cards

**Files:**
- Modify: `index.html` (header/nav as links, new home, empty sections `#table #speed #diploma #trophies #worksheets`), `js/core.js`, `js/practice.js`, `js/games.js`, `js/main.js`, `css/styles.css`
- Create: `js/learn.js`, `js/challenges.js`, `js/extras.js` (registering routes only where needed), `tests/home.test.js`

**Interfaces:**
- Produces in `js/core.js`:
  - `route(name, viewId, render)`; `render(...params)` gets the hash parts after the name as strings.
  - `parseHash(hash) -> {name, params}`: `'#/table/7/3'` → `{name:'table', params:['7','3']}`; `''`/`'#/'` → `{name:'home', params:[]}`.
  - `go(path)` sets `location.hash = '#/' + path`; `renderRoute()` calls `stopAll()`, shows `#viewId` (only one `.view.active`), marks `nav a[data-nav]` active (`table` → `home`), calls `render`, scrolls to top; unknown names render `home`. `startRouter()` listens to `hashchange` and renders once.
  - `later(fn, ms) -> id`, `every(fn, ms) -> id`, `stopTimer(id)`, `stopAll()` (clears tracked timers, the key handler and speech), `activeTimerCount() -> number`, `setKeyHandler(fn|null)` (one document `keydown` handler).
  - `FAST = !!window.__testFast`; `wait(ms) -> FAST ? Math.min(ms, 30) : ms` for every UI delay.
  - `el(tag, props = {}, ...children) -> Element`: `props.class`, `props.text` (textContent), other props set as attributes; children are nodes or strings.
  - `shuffle(arr) -> new array`; `recordAnswer(ok: boolean)` (updates `totals.solved/correct`, saves).
  - Progress: `progress` (loaded at start), `loadProgress() -> {tables: {1..12: {steps: [bool×5], test: 0|1|2|3, testBest: number}}, diplomas: {starter: null|Record, master: null|Record}, speed: {best: 0, history: [], lastTables: [1,2,3,4,5,10]}}` (bad JSON or missing fields → defaults merged), `saveProgress()`, `tableProgress(n)`, `medalCount(n) -> 0..6` (steps done + 1 if test > 0), `totalMedals() -> 0..72`, `awardStep(n, step 1..5) -> boolean` (true only when newly earned), `renderMedalTotal()` (header `#medalTotal` shows `🏅 N`), `resetProgress()`.
  - `toast(message)`: floating `.toast-pop`, plain `setTimeout` (not tracked) so it survives route changes.
- Produces in `js/learn.js`: `renderHome()` fills `#tableCards` with `a.table-card[href="#/table/N"][data-medals=M]` showing `N×`, `N times table`, 5 step dots and a test cup; stats `#statMedals #statSolved #statAccuracy #statStreak`.
- Menu links (text → route): Tables `#/`, Speed test `#/speed`, Diplomas `#/diploma`, Games `#/games`, Practice `#/practice`, Worksheets `#/worksheets`, Chart `#/chart`, AllInMath `#/assistant`, Trophies `#/trophies`.
- Routes moved into their files: `practice/:mode?` (sets `#operation` when mode valid, `newQuestion()`), `games/:game?` (shows `#gameArea` and `startGame` for a valid game, else hides it; "Back to games" → `go('games')`), `assistant`, `chart` (Task 8 moves chart code to extras). Old `data-view/data-go/data-mode/data-game` buttons become links; games use `every`/`later`/`stopTimer`.

- [ ] **Step 1: Write the failing tests** in `tests/home.test.js`

```js
test('home shows 12 table cards linking to each table')  // #tableCards .table-card count 12; nth(6) href '#/table/7', text /7 times table/
test('menu links show their page')     // for each label→id above: click `nav >> text=${label}`; `#${id}.view.active` visible; .view.active count 1
test('unknown addresses show the home page')            // openSite('#/nonsense') → #home.view.active
test('#/practice/division opens division practice')     // inputValue('#operation') === 'division'; #problem matches /÷/
test('#/games/memory starts number match')              // #gameTitle 'Number match'; #gameArea visible
test('leaving a running game stops its timer')          // '#/games/quiz': activeTimerCount() > 0; click nav Tables; === 0
test('old stats are kept and broken saved data is ignored')
  // storage {'amd-progress': '{"solved":5,"correct":4,"bestStreak":3}', 'amd-tables-v1': '{not json'}
  // #statSolved '5'; #statAccuracy '80%'; 12 cards; errors []
test('a medal shows on its card after reload')
  // evaluate awardStep(7,2) === true, again === false; reload; card #/table/7 data-medals '1'; #medalTotal has '1'
test('home fits a 360px phone screen')                  // width 360: documentElement.scrollWidth <= 360
```
- [ ] **Step 2: Run** `node --test tests/home.test.js` — Expected: FAIL (no `#tableCards`, no `activeTimerCount`).
- [ ] **Step 3: Implement** the core interfaces, new header/nav and home in `index.html`, `renderHome`, the route registrations, and CSS for `.table-grid` (4 columns ≥ 760 px, 3 below), `.table-card`, `.medal-dot.on`, `.medal-cup.bronze|.silver|.gold`, the link-based nav (horizontal scroll on phones) and `.toast-pop`.
- [ ] **Step 4: Run** `node --test 'tests/*.test.js'` — Expected: all PASS.
- [ ] **Step 5: Commit** `git add -A index.html css js tests && git commit -m "Add router, new menu and home page with 12 table cards"`

### Task 4: Table page with steps 1–4

**Files:**
- Modify: `js/learn.js`, `js/core.js`, `css/styles.css`
- Create: `tests/table.test.js`

**Interfaces:**
- Consumes: `route`, `go`, `el`, `awardStep`, `tableProgress`, `wait`, `later`, `toast`, `shuffle`.
- Produces in `js/core.js`: `makeFact(table, k, flip = false) -> {table, k, answer, text}` (`text` is `"7 × 3"`, or `"3 × 7"` when flipped); `tableFacts(n) -> Fact[12]` in order.
- Produces in `js/learn.js`:
  - `STEPS = ['Look and say', 'In order', 'Match', 'Mixed up', 'Quick pick', 'Table test']` (step N is `STEPS[N-1]`).
  - Route `table/:n/:step?` → `renderTable(n, step)`: `n` must be an integer 1–12 else `go('')`; `step` 1–6, default `nextStepFor(n)` (first step not done; 6 when steps 1–5 are done). Page: back link, `h2` "The N times table", `nav.step-tabs` of six `a.step-tab[href="#/table/N/S"]` (`.done` when earned, `.current`), `#stepPanel`, tip box from `tipFor(n)`.
  - `finishStep(n, step)`: `awardStep`; if new, `toast('🏅 Medal earned: <step name>!')`; shows `a.next-step` to the next step.
  - Step 1: `.fact-list` of 12 `.fact` lines "7 × 1 = 7"; "Hide answers" toggle (answers become `?` buttons that reveal on tap); "🔊 Read aloud" only when `speechSynthesis` exists; button "I know it" → `finishStep(n,1)`.
  - Steps 2 and 4: `renderFillSheet(panel, n, ks, step)`: `.fill-row` with label "N × k =" and `input[inputmode=numeric]`; Enter moves to the next input (last one checks); button "Check answers" marks rows `.ok ✓` / `.bad ✗` and shows "X of 12 right"; 12/12 → `finishStep`. Step 2 `ks = 1..12`, step 4 `ks = shuffle(1..12)`.
  - Step 3: `renderMatch(panel, n)`: two rounds of 6 facts; `.match-q` buttons ("7 × 4") and `.match-a` buttons ("28") shuffled; tap one of each column: right pair → both `.matched` and disabled; wrong → `.wrong` flash, mistakes + 1. After 12 pairs: ≤ 2 mistakes → `finishStep(n,3)`, else message "N mistakes — get 2 or fewer for the medal" and a "Try again" button.

- [ ] **Step 1: Write the failing tests** in `tests/table.test.js`

```js
test('table page shows the 7 times table')     // '#/table/7/1': h2 /7 times table/; .fact count 12; first '7 × 1 = 7'; last '7 × 12 = 84'
test('bad table numbers show the home page')   // '#/table/99', '#/table/abc', '#/table/0' → #home.view.active; errors []
test('step 1: "I know it" earns the first medal')  // click text=I know it; stored(...).tables['7'].steps[0] === true; .step-tab.done count 1
test('step 2: all 12 right earns the medal, a wrong one does not')
  // '#/table/4/2': fill .fill-row input i with 4*(i+1), row 5 with 99; Check answers → .fill-row.bad count 1, text /11 of 12/, steps[1] false
  // fix row 5 → Check → .fill-row.ok count 12; steps[1] true
test('step 4: the same 12 facts, mixed up')    // '#/table/4/4': multipliers read from labels sort to 1..12 and are not in order;
  // fill all with solve(label) → steps[3] true
test('step 3: matching with no mistakes earns the medal')  // '#/table/6/3': while .match-q:not(.matched): click it, click .match-a with text solve(q) → steps[2] true
test('step 3: three mistakes means no medal')  // 3 wrong pairs first, then match all → steps[2] false; text /3 mistakes/
test('a table opens at its first unfinished step')
  // storage amd-tables-v1 {tables:{5:{steps:[true,true,false,false,false],test:0,testBest:0}}} → '#/table/5' → .step-tab.current has 'Match'
test('table page fits a 360px phone screen')   // '#/table/7/3' width 360: scrollWidth <= 360
```
- [ ] **Step 2: Run** `node --test tests/table.test.js` — Expected: FAIL (route `table` missing).
- [ ] **Step 3: Implement** the interfaces above plus `tipFor(n)` (one original tip per table, e.g. 9: "The tens digit is one less than the number you multiply by, and the two digits add up to 9: 9 × 6 = 54"), and CSS for `.step-tabs` (scrolls sideways inside itself on phones), `.fact-list`, `.fill-row`, `.match-board`.
- [ ] **Step 4: Run** `node --test 'tests/*.test.js'` — Expected: all PASS.
- [ ] **Step 5: Commit** `git add -A js css tests && git commit -m "Add table pages with steps 1-4"`

### Task 5: Question runner and steps 5–6

**Files:**
- Create: `js/quiz.js`, `tests/quiz.test.js`
- Modify: `js/core.js`, `js/learn.js`, `index.html` (script tag), `css/styles.css`, `tests/helpers.js` (`answerPad`, `answerChoices`)

**Interfaces:**
- Produces in `js/core.js`: `pickQuestions(tables, count, {flip = false} = {}) -> Fact[]` — per table a shuffled bag of multipliers 1–12 drawn without replacement and refilled when empty; tables taken round-robin, order reshuffled each cycle; never the same fact twice in a row; when `flip`, each fact flips with chance 0.5. Also `testTier(score) -> 3 if 20, 2 if 18–19, 1 if 15–17, else 0` and `awardTest(n, score) -> {tier, improved}` (keeps the best tier and best score).
- Produces in `js/quiz.js`:
  - `runQuiz(container, opts) -> {stop()}`. `opts`: `questions: Fact[]`, `input: 'pad'|'choices'`, `perQuestionSeconds?`, `totalSeconds?`, `stopOnWrong?`, `scoreFn?(secondsLeft) -> points`, `onFinish(result)`. Renders `.quiz[data-index][data-state=ask|feedback|done]` with `.quiz-progress` ("Question 3 of 20"), `.quiz-timer` (seconds left, or `m:ss` total) and `.timer-bar`, `.quiz-points` when `scoreFn`, `.quiz-problem` (`fact.text`), then either `.quiz-answer` + `numberPad` or `.quiz-choices` (4 buttons from `choicesFor`), and `.quiz-feedback` ("✓ Right!" / "✗ 7 × 8 = 56" / "⏱ Too slow! 7 × 8 = 56"). Input is ignored outside state `ask`; empty pad answers are ignored; answers max 4 digits. Each answer calls `recordAnswer`. Feedback pause `wait(700)` right, `wait(1400)` wrong. Per-question timeout is a wrong answer. Total timeout ends the quiz (`reason: 'time'`); the first wrong answer ends it when `stopOnWrong` (`reason: 'wrong'`). All timers via `every`/`later`; keyboard via `setKeyHandler` (digits, Backspace, Enter).
  - `result = {total, correct, points, seconds, reason: 'done'|'wrong'|'time', answers: [{q, given: number|null, ok, timedOut}]}`.
  - `numberPad(onKey) -> Element`: buttons `[data-key]` `1–9`, `0`, `back` (⌫), `enter` (✓).
  - `choicesFor(fact) -> number[4]`: the answer plus 3 different positive numbers from `t×(k±1)`, `(t±1)×k`, `answer±1`, `answer+2`, `answer±10` (fallback `answer+3, +4…`), shuffled.
  - `formatTime(s) -> 'm:ss'`; `mistakesList(answers) -> ul.mistakes` with `li` "7 × 8 = 56 · you said 54" or "· too slow".
- Produces in `js/learn.js`: step 5 = intro + `.start-btn` → `runQuiz` with `shuffle(tableFacts(n))`, `input:'choices'`, `perQuestionSeconds:10`; result "X of 12 right", mistakes, ≥ 10 → `finishStep(n,5)`; "Try again". Step 6 = intro + `.start-btn` → `runQuiz` with `pickQuestions([n], 20, {flip:true})`, `input:'pad'`, `totalSeconds:180`; result shows tier name (Gold/Silver/Bronze/"Keep practising") from `awardTest`, mistakes, "Try again"; tier ≥ 1 toasts the medal.

- [ ] **Step 1: Write the failing tests** in `tests/quiz.test.js`

```js
test('pickQuestions covers 1-12 before repeating and balances tables')
  // evaluate: q=pickQuestions([7],20): length 20; all table 7; first 12 k sorted = 1..12; no q[i].text===q[i+1].text
  // m=pickQuestions([1..12],48): every table exactly 4 times; f=pickQuestions([3],40,{flip:true}): every text matches /^\d+ × \d+$/ and both orders appear
test('choicesFor gives 4 different positive numbers including the answer')  // all 144 facts
test('testTier gives gold, silver and bronze')  // [20,19,18,17,15,14,0].map(testTier) → [3,2,2,1,1,0,0]
test('step 5: 12 right answers earn the medal')   // '#/table/8/5' .start-btn; answerChoices(page,12); text /12 of 12/; steps[4] true
test('step 5: 3 wrong answers means no medal')    // wrongAt [0,1,2] → /9 of 12/; steps[4] false; .mistakes li count 3
test('step 6: 20 right answers earn gold')        // '#/table/9/6' start; answerPad(page,20); /Gold/; test === 3; testBest === 20
test('step 6: a worse try keeps the better medal') // wrongAt [0,1] → /Silver/, test 2; Try again; wrongAt [0..5] → test still 2
test('number pad works and empty answers are ignored')
  // '#/table/2/6' start: Enter on empty → data-index stays 0; click pad keys for the answer (plus one extra digit then back) then [data-key=enter] → index 1
test('pressing Enter twice counts one answer')    // type answer, Enter, Enter; wait index 1; stored amd-progress solved === 1
test('leaving a quiz stops its timers')           // '#/table/3/5' start: activeTimerCount() > 0; click nav Tables; === 0
```
- [ ] **Step 2: Run** `node --test tests/quiz.test.js` — Expected: FAIL (`pickQuestions` undefined).
- [ ] **Step 3: Implement** the interfaces above and CSS for `.quiz`, `.pad` (3-column grid, large keys), `.quiz-choices`, `.timer-bar`, `.result`, `.mistakes`.
- [ ] **Step 4: Run** `node --test 'tests/*.test.js'` — Expected: all PASS.
- [ ] **Step 5: Commit** `git add -A js css tests index.html && git commit -m "Add question runner and table steps 5-6"`

### Task 6: Speed test

**Files:**
- Modify: `js/challenges.js`, `index.html` (`#speed`), `css/styles.css`
- Create: `tests/speed.test.js`

**Interfaces:**
- Consumes: `runQuiz`, `pickQuestions`, `mistakesList`, `progress`, `saveProgress`.
- Produces: route `speed` → `renderSpeed()`: chips `.chip[data-table=N][aria-pressed]` 1–12, buttons `[data-pick=all|starter|none]` (starter = 1, 2, 3, 4, 5, 10), `.start-btn` disabled with no table chosen; selection saved in `progress.speed.lastTables`. `startSpeed(tables)`: `runQuiz` with `pickQuestions(tables, 20, {flip:true})`, `input:'pad'`, `perQuestionSeconds:10`, `scoreFn: speedPoints` where `speedPoints(s) = 10 + Math.floor(s)`. Result: points, "X of 20 right", "New best!" when beaten, mistakes, last results (date, tables, points), buttons "Play again" and "Change tables". `saveSpeedResult({date, tables, points, correct}) -> boolean newBest` keeps `best` and the last 5 in `history` (newest first).

- [ ] **Step 1: Write the failing tests** in `tests/speed.test.js`

```js
test('speed test cannot start with no tables chosen')  // '#/speed' click [data-pick=none] → .start-btn disabled
test('speed test asks only the chosen table and scores right answers')
  // none, chip 3, start; for 20 questions both factors parsed, one is 3; answer right
  // result text /20 of 20/; points (number in .result-points) between 200 and 400
test('wrong answers show in the mistakes list')  // wrongAt [4] → .mistakes li count 1 matching /= \d+ · you said \d+/
test('best score and last results are saved')    // two runs → stored speed.history length 2, best === max of both points
```
- [ ] **Step 2: Run** `node --test tests/speed.test.js` — Expected: FAIL.
- [ ] **Step 3: Implement** the interfaces above and CSS for `.chips`/`.chip`.
- [ ] **Step 4: Run** `node --test 'tests/*.test.js'` — Expected: all PASS.
- [ ] **Step 5: Commit** `git add -A js css tests index.html && git commit -m "Add speed test"`

### Task 7: Diplomas

**Files:**
- Modify: `js/challenges.js`, `css/styles.css`
- Create: `tests/diploma.test.js`

**Interfaces:**
- Produces: `DIPLOMAS = {starter: {title: 'Starter diploma', tables: [1,2,3,4,5,10], questions: 30, seconds: 300}, master: {title: 'Master diploma', tables: [1..12], questions: 48, seconds: 600}}`. Route `diploma/:mode?/:kind?` → `renderDiploma(mode, kind)`: no mode → two `.diploma-card[data-kind]` with rules ("30 questions", "5 minutes", "every answer must be right"), earned status and `.start-btn`; `show/<kind>` → saved certificate or `go('diploma')`. `startDiploma(kind)`: `runQuiz` with `pickQuestions(tables, questions, {flip:true})`, `input:'pad'`, `totalSeconds`, `stopOnWrong:true`. Pass (`reason 'done'`, all right) → "You did it!" + `input#diplomaName[maxlength=30]` + `button.make-cert` ("Show my diploma"); empty/blank name shows "Please type your name". Save `progress.diplomas[kind] = {name, date: 'YYYY-MM-DD', seconds}`. Wrong → `.result` "Oops! 7 × 8 = 56. A diploma needs every answer right." + `a[href="#/table/7"]` "Practise the 7 times table" + "Try again". Time → "Time's up!" + "Try again". `renderCertificate(container, kind, record)` → `.certificate` with `.cert-title` (title), "awarded to", `.cert-name` (textContent), "for getting all 30 questions right in m:ss", date, a seal, plus `.no-print` buttons "Print" (`window.print()`) and "Back".

- [ ] **Step 1: Write the failing tests** in `tests/diploma.test.js`

```js
test('diploma page offers Starter and Master')  // .diploma-card count 2; starter /30 questions/ /5 minutes/; master /48 questions/ /10 minutes/
test('passing the Starter diploma shows a diploma with your name')
  // start starter; answerPad(page,30) checking each problem has a factor in [1,2,3,4,5,10]; fill #diplomaName 'Sam'; click .make-cert
  // .certificate has 'Sam' and 'Starter'; stored diplomas.starter.name === 'Sam'
test('one wrong answer ends the diploma and links to that table')  // answerPad(page,3,{wrongAt:[2]}) → .result /every answer right/; a[href^="#/table/"] visible; diplomas.starter null
test('names are plain text and empty names are refused')
  // after passing: click .make-cert empty → no .certificate, text /type your name/; fill '<b>Sam</b>' → .cert-name text '<b>Sam</b>', no .cert-name b
test('the Master diploma has 48 questions')     // start master → .quiz-progress /of 48/
test('a saved diploma opens again and prints without the menu')
  // after passing: goto '#/diploma/show/starter' → .certificate 'Sam'; emulateMedia print → header hidden, .certificate visible
```
- [ ] **Step 2: Run** `node --test tests/diploma.test.js` — Expected: FAIL.
- [ ] **Step 3: Implement** the interfaces above; CSS `.diploma-card`, `.certificate` (double border, ribbon, seal; fits a portrait page) and `@media print` (hide `.site-header`, `.footer`, `.no-print`; white background; no shadows).
- [ ] **Step 4: Run** `node --test 'tests/*.test.js'` — Expected: all PASS.
- [ ] **Step 5: Commit** `git add -A js css tests && git commit -m "Add Starter and Master diplomas"`

### Task 8: Trophies, worksheets and chart

**Files:**
- Modify: `js/extras.js`, `js/main.js` or `js/practice.js` (move chart code out), `index.html` (`#trophies`, `#worksheets`, chart scroll wrapper), `css/styles.css`
- Create: `tests/extras.test.js`

**Interfaces:**
- Produces: route `trophies` → `renderTrophies()`: summary "N of 72 medals", diplomas "N of 2", speed best; `.trophy-row[data-table=N]` per table with 5 step medals (titled with `STEPS` names) and test tier name; diploma rows (name, date, link `#/diploma/show/<kind>`, or "Not earned yet" + link `#/diploma`); last speed results; button "Reset all progress" (`confirm()`, then `resetProgress()` and re-render).
- Route `worksheets` → `renderWorksheets()`: `.ws-form.no-print` with chips (same chip markup and `[data-pick]` buttons as the speed test), `select#wsCount` (20, 40, 60), `input#wsMissing`, `input#wsAnswers`, button "Make worksheet" (disabled with no tables), button "Print". `makeWorksheet({tables, count, missing}) -> [{text, answer}]` using `pickQuestions(tables, count, {flip:true})`; with `missing`, every third question hides a factor: `"7 × ____ = 56"` or `"____ × 8 = 56"` (answer is the hidden number), else `"7 × 8 = ____"`. Sheet `.worksheet` (title, tables, "Name ____ Date ____", `.ws-q` items in a 2–3 column grid) and, when checked, `.answer-sheet` (`ol`, starts a new printed page).
- Route `chart` → `renderChart()` moved here; tapping a cell toggles `.hl` on its row and column; the grid sits in `.chart-scroll` (`overflow-x:auto`) so phones never scroll the page sideways.

- [ ] **Step 1: Write the failing tests** in `tests/extras.test.js`

```js
test('trophies show medals, test medals and diplomas')
  // storage tables 7: steps all true, test 3, testBest 20; diplomas.starter {name:'Sam',date:'2026-12-19',seconds:200}
  // '#/trophies': text /6 of 72/; .trophy-row[data-table="7"] /Gold/; text 'Sam'; master /Not earned yet/
test('reset clears all progress')  // accept dialog; click text=Reset all progress → home card 7 data-medals '0'; stored tables['7'].test === 0
test('worksheet has the chosen number of questions from the chosen tables')
  // [data-pick=none], chips 6 and 7, #wsCount 40, Make worksheet → .ws-q count 40; each has a factor 6 or 7
test('answer sheet answers match the questions')  // check #wsAnswers → .answer-sheet li count 20, each equals the computed answer
test('missing-number questions appear when chosen')  // check #wsMissing → some .ws-q match /____ ×|× ____ =/
test('worksheet cannot be made with no tables')   // [data-pick=none] → Make worksheet disabled
test('chart highlights the tapped row and column') // click cell 7×8 → .chart-grid .hl count 25
```
- [ ] **Step 2: Run** `node --test tests/extras.test.js` — Expected: FAIL.
- [ ] **Step 3: Implement** the interfaces above and CSS (`.trophy-row`, `.worksheet`, `.answer-sheet { break-before: page }`, `.chart-scroll`, `.hl`).
- [ ] **Step 4: Run** `node --test 'tests/*.test.js'` — Expected: all PASS.
- [ ] **Step 5: Commit** `git add -A js css tests index.html && git commit -m "Add trophies, worksheets and chart highlighting"`

### Task 9: Phone check across pages, README

**Files:**
- Modify: `README.md`, `css/styles.css` (only if a page overflows)
- Create: `tests/layout.test.js`

- [ ] **Step 1: Write the test** in `tests/layout.test.js`

```js
test('every page fits a 360px phone screen')
  // for '#/', '#/table/7/1'…'#/table/7/6', '#/speed', '#/diploma', '#/trophies', '#/worksheets', '#/practice', '#/games', '#/games/escape', '#/assistant', '#/chart':
  // documentElement.scrollWidth <= 360, errors []
test('printing a worksheet hides the menu and the form')  // make worksheet; emulateMedia print → header and .ws-form hidden; .worksheet visible
```
- [ ] **Step 2: Run** `node --test tests/layout.test.js` — fix any page that overflows; Expected: PASS.
- [ ] **Step 3: Update README**: new features list (table path, speed test, diplomas, trophies, worksheets), file layout, how to run tests (`node --test 'tests/*.test.js'`, needs Node 18+ and Playwright), unchanged GitHub Pages steps.
- [ ] **Step 4: Run** `node --test 'tests/*.test.js'` — Expected: all PASS.
- [ ] **Step 5: Commit** `git add README.md css tests && git commit -m "Check phone layout on every page; update README"`
