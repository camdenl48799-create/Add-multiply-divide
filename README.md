# Add, Multiply & Divide

A responsive, browser-based math site for learning the times tables step by step, plus practice for addition, multiplication, and division.

## Play locally
Open `index.html` in a modern browser. No install, build step, account, or API key is required.

## Features

### Learn the times tables
- **12 table cards** on the home page (1× to 12×). Each card shows the medals earned for that table, and the Starter tables (1, 2, 3, 4, 5 and 10) are marked.
- **Six steps for every table**, each earning a medal:
  1. Look and say: read the table out loud (or tap 🔊 to hear it), then hide the answers to test yourself
  2. In order: fill in the whole table
  3. Match: tap a question, then its answer (2 mistakes or fewer)
  4. Mixed up: fill in the table in a random order
  5. Quick pick: 12 multiple-choice questions, 10 seconds each (10 or more right)
  6. Table test: 20 typed answers in 3 minutes for a bronze (15), silver (18) or gold (20) medal
- A tip for every table, like the digit trick for the 9 times table.

### Challenges
- **Speed test**: pick any tables, answer 20 questions with 10 seconds each. A right answer scores 10 points plus the seconds left. Your best score, your last 5 results and your mistakes are shown.
- **Diplomas**: the Starter diploma (tables 1, 2, 3, 4, 5, 10; 30 questions in 5 minutes) and the Master diploma (all 12 tables; 48 questions in 10 minutes). Every answer must be right. Pass, type your name, and print your diploma.
- **Trophies**: every medal, test medal, diploma and speed result in one place, with a button to reset them.
- **Worksheets**: choose tables and 20, 40 or 60 questions, add missing-number questions or an answer sheet, then print.

### Also included
- Addition, multiplication, division, and mixed practice with adjustable number ranges
- Games: 60-second speed quiz, number match, 3×3 Speed Escape, balloon pop and times-table sprint
- Built-in AllInMath assistant with arithmetic answers, worked steps, concept explanations, and practice questions
- Printable 1–10 or 1–12 multiplication chart (tap a number to light up its row and column)
- Typed answers work with the on-screen number pad or a keyboard
- Responsive layout for phones, tablets, and desktops

## How the files are organized
| File | What it does |
|------|--------------|
| `index.html` | The page: menu, one section per page, footer |
| `css/styles.css` | All styles, including print styles for diplomas, worksheets and the chart |
| `js/core.js` | Shared helpers, saved progress, timers and the page addresses (`#/table/7`, `#/speed`, …) |
| `js/quiz.js` | The question runner used by steps 5–6, the speed test and the diplomas |
| `js/learn.js` | Home page table cards and the six steps for each table |
| `js/challenges.js` | Speed test and diplomas |
| `js/extras.js` | Trophies, worksheets and the chart |
| `js/practice.js`, `js/games.js`, `js/assistant.js` | Practice lab, games and AllInMath |
| `js/main.js` | Starts the site |
| `tests/` | Automated browser tests |

## Run the tests
The tests open the site in a headless browser. They need Node.js 18 or newer and [Playwright](https://playwright.dev/) (`npm install playwright`, then `npx playwright install chromium`):

```bash
node --test 'tests/*.test.js'
```

The site itself never needs any of this; it is only for checking changes.

## Publish with GitHub Pages
1. Open this repository's **Settings**.
2. Select **Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Choose the `main` branch and `/(root)`, then save.
5. Wait for GitHub Pages to publish the site. The Pages URL will appear in that section.

## Notes
- The site is built with plain HTML, CSS, and JavaScript.
- It has no external runtime dependencies and does not call an AI API. AllInMath is a local, rule-based math helper in this first version—not a general-purpose cloud language model—and may not understand every word problem.
- Progress (medals, diplomas, speed results and answer statistics) is stored locally in each browser, so it does not sync between devices.
