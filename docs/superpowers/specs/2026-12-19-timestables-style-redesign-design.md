# Times-tables learning path (timestables.com-style) — design

Date: 2026-12-19 · Status: approved in conversation ("Build this design")

## Intent
The owner asked to make the Add, Multiply & Divide site "be like timestables.com".
Reading (offered to the owner, not corrected): kids should learn each times table
step by step and prove it (medals, a table test, a printable diploma) instead of only
answering random questions. We copy how timestables.com *works*, never its name,
logo, look, characters, pictures or wording.

## Goals (as proposed to and approved by the owner)
- **Home:** 12 big table cards (1× to 12×); each shows the medals earned for that table.
- **A page per table with 6 steps:** 1 Look and say · 2 Fill in, in order ·
  3 Match (tap a question, then its answer) · 4 Fill in, mixed up ·
  5 Multiple choice against the clock · 6 Table test, scored bronze/silver/gold
  (gold = everything right). Finishing a step puts a medal on that table's card.
- **Speed test:** pick any tables, 10 seconds per question, faster answers score more;
  the end shows your mistakes and your best score.
- **Diplomas:** Starter (tables 1, 2, 3, 4, 5, 10) and Master (all 12). Timed; every
  answer must be right. On a pass, type your name and print the diploma.
- **Trophies page:** every medal and diploma in one place.
- **Worksheets:** choose tables and how many questions, print, optional answer sheet.
- **Keep** add/multiply/divide practice, the 5 games, AllInMath and the chart, in the
  same purple style.
- **Fix** the typo that breaks the whole page (a stray `\n` before the last
  `document.addEventListener`, added with AllInMath) and AllInMath's two bugs
  (double-escaped regexes: typed answers to its practice questions are never checked;
  "divide 84 by 7" is not understood).

## Non-goals
- Logins, teacher/parent accounts, multiplayer, XP/levels: they need a server and the
  site is static on GitHub Pages.
- Syncing progress between devices: progress stays in this browser (localStorage).

## Anti-goals (a failure even if it "works")
- Anything that copies timestables.com's branding, look, characters or text.
- A build step, package install, or external runtime dependency; the site must keep
  working by opening `index.html` and on GitHub Pages.
- Losing existing saved stats (localStorage key `amd-progress`).
- Timers that keep running after leaving a page.

## Constraints
- Plain HTML, CSS and JavaScript; classic `<script>` tags (ES modules break on `file://`).
- Phone-first responsive layout (no sideways scrolling at 360 px), keyboard usable,
  feedback not shown by colour alone.
- Print styles for the diploma, worksheets and chart.

## Approaches
1. **Times-tables path up front, keep the existing features (chosen by the owner).**
   Home leads with the 12 table cards and challenges; practice, games, AllInMath and
   the chart stay as extra sections. Matches the site's name and keeps the owner's work.
2. **Times tables only** (drop add/divide practice and AllInMath). Closest to
   timestables.com but throws away work the owner built. Offered; not chosen.
3. **Bolt on a speed test and diploma only.** Smallest change, but misses the heart of
   timestables.com: the step-by-step path for each table. Rejected.

## Builder's calls (not discussed with the owner; change freely)
- **Files:** split the single `index.html` into `index.html`, `css/styles.css` and a few
  `js/*.js` files sharing one global scope; existing code is reformatted, not rewritten.
- **Routing:** hash routes (`#/`, `#/table/7`, `#/speed`, `#/diploma`, `#/trophies`,
  `#/worksheets`, `#/practice`, `#/games`, `#/assistant`, `#/chart`) so Back works and
  pages can be linked; leaving a page stops its timers.
- **Step rules:** step 1 done by pressing "I know it"; steps 2 and 4 done when all 12
  are right; step 3 done with at most 2 wrong taps; step 5 is 12 questions, 10 s each,
  done with 10+ right; step 6 is 20 typed questions in 3 minutes: gold 20, silver 18–19,
  bronze 15–17 (best result kept).
- **Speed test:** 20 questions; a right answer scores 10 points plus the whole seconds
  left; best score and last 5 results kept.
- **Diplomas:** Starter 30 questions in 5 minutes; Master 48 questions (4 per table) in
  10 minutes; the first wrong answer ends the attempt and links to that table.
- **Typed answers** in tests use an on-screen number pad plus the physical keyboard.
- **Storage:** new key `amd-tables-v1` for medals, diplomas and speed results;
  `amd-progress` totals keep counting answers from the new question-by-question modes.
- **Tests:** Playwright smoke tests under `tests/`, run with `node --test tests/`;
  not needed to use the site.
