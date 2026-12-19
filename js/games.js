let gameTimer = null;
function goGame(game) {
  showView("games");
  $("#gameArea").classList.remove("hide");
  startGame(game);
  setTimeout(
    () => $("#gameArea").scrollIntoView({ behavior: "smooth", block: "start" }),
    50,
  );
}
function startGame(kind) {
  clearInterval(gameTimer);
  $("#gameContent").innerHTML = "";
  let titles = {
    quiz: "60-second speed quiz",
    memory: "Number match",
    escape: "3×3 Speed Escape",
    balloon: "Balloon pop",
    tables: "Times-table sprint",
  };
  $("#gameTitle").textContent = titles[kind] || "Game";
  $("#gamePill").textContent = kind.toUpperCase();
  if (kind === "quiz") quizGame();
  if (kind === "memory") memoryGame();
  if (kind === "escape") escapeGame();
  if (kind === "balloon") balloonGame();
  if (kind === "tables") tablesGame();
}
function quizGame() {
  let score = 0,
    left = 60,
    ended = false,
    q;
  $("#gameContent").innerHTML =
    '<div class="game-top"><span>Score: <b id="gScore">0</b></span><span class="timer">⏱ <b id="gTime">60</b>s</span></div><div class="problem" id="gProblem"></div><div class="choices" id="gChoices"></div><p id="gFeedback" class="feedback center" aria-live="polite"></p><div class="center"><button class="primary" id="restartQuiz">Restart quiz</button></div>';
  function ask() {
    q = makeProblem("mixed", 12);
    $("#gProblem").textContent = q.text;
    let opts = new Set([q.answer]);
    while (opts.size < 4) {
      let n = Math.max(0, q.answer + Math.floor(Math.random() * 15) - 7);
      opts.add(n);
    }
    $("#gChoices").innerHTML = "";
    [...opts]
      .sort(() => Math.random() - 0.5)
      .forEach((n) => {
        let b = document.createElement("button");
        b.textContent = n;
        b.onclick = () => {
          if (ended) return;
          if (n === q.answer) {
            score++;
            $("#gFeedback").textContent = "Correct! ⚡";
            $("#gFeedback").className = "feedback good";
          } else {
            $("#gFeedback").textContent = "Answer: " + q.answer;
            $("#gFeedback").className = "feedback bad";
          }
          $("#gScore").textContent = score;
          ask();
        };
        $("#gChoices").appendChild(b);
      });
  }
  function end() {
    ended = true;
    clearInterval(gameTimer);
    $("#gProblem").textContent = "Time is up!";
    $("#gChoices").innerHTML =
      '<div class="toast" style="grid-column:1/-1">You scored ' +
      score +
      " points. Try again to beat it!</div>";
    $("#gFeedback").textContent = "";
    totals.solved += score;
    totals.correct += score;
    save();
  }
  function restart() {
    clearInterval(gameTimer);
    score = 0;
    left = 60;
    ended = false;
    $("#gScore").textContent = 0;
    $("#gTime").textContent = 60;
    ask();
    gameTimer = setInterval(() => {
      left--;
      $("#gTime").textContent = left;
      if (left <= 0) end();
    }, 1000);
  }
  $("#restartQuiz").onclick = restart;
  restart();
}
function memoryGame() {
  let pairs = [];
  for (let i = 0; i < 6; i++) {
    let a = rand(12),
      b = rand(12);
    pairs.push(
      { id: i, text: a + " × " + b, match: a * b },
      { id: i, text: String(a * b), match: a + " × " + b },
    );
  }
  pairs.sort(() => Math.random() - 0.5);
  let open = [],
    matched = 0,
    moves = 0;
  $("#gameContent").innerHTML =
    '<p class="center muted">Match each multiplication problem to its answer.</p><div class="game-top"><span>Pairs: <b id="mPairs">0</b>/6</span><span>Moves: <b id="mMoves">0</b></span></div><div class="memory-grid" id="memoryGrid"></div><div class="center"><button class="primary" id="restartMemory">Shuffle cards</button></div>';
  let grid = $("#memoryGrid");
  pairs.forEach((p, i) => {
    let b = document.createElement("button");
    b.className = "memory-card";
    b.textContent = "?";
    b.dataset.i = i;
    b.onclick = () => {
      if (
        b.classList.contains("matched") ||
        b.classList.contains("revealed") ||
        open.length === 2
      )
        return;
      b.classList.add("revealed");
      b.textContent = p.text;
      open.push({ b, p });
      if (open.length === 2) {
        moves++;
        $("#mMoves").textContent = moves;
        if (open[0].p.id === open[1].p.id) {
          open.forEach((x) => {
            x.b.classList.add("matched");
            x.b.classList.remove("revealed");
          });
          matched++;
          $("#mPairs").textContent = matched;
          open = [];
          if (matched === 6) {
            $("#gameContent").insertAdjacentHTML(
              "beforeend",
              '<div class="toast center">You matched them all! 🧠</div>',
            );
            totals.solved += 6;
            totals.correct += 6;
            save();
          }
        } else
          setTimeout(() => {
            open.forEach((x) => {
              x.b.classList.remove("revealed");
              x.b.textContent = "?";
            });
            open = [];
          }, 700);
      }
    };
    grid.appendChild(b);
  });
  $("#restartMemory").onclick = () => memoryGame();
}
function escapeGame() {
  let player = 0,
    steps = 0,
    unlocked = new Set([0]),
    ended = false;
  const walls = new Set([1, 5]),
    exit = 8;
  let lockAnswer = 0;
  $("#gameContent").innerHTML =
    '<p class="center muted">Navigate the 3×3 grid. Solve a math lock each time you move. Reach the ⭐ exit before the timer runs out!</p><div class="game-top"><span>Moves: <b id="eMoves">0</b></span><span class="timer">⏱ <b id="eTime">45</b>s</span></div><div class="maze" id="maze"></div><div class="panel center" style="box-shadow:none"><div class="problem" style="font-size:2rem;margin:5px" id="eProblem">Solve to move!</div><form id="eForm"><input class="answer-input" id="eAnswer" type="number" inputmode="numeric" aria-label="Math lock answer" required><button class="primary">Unlock move</button></form><p id="eFeedback" class="feedback" aria-live="polite">Pick a direction below, then solve the lock.</p></div><div class="move-pad"><button data-dir="up" aria-label="Move up">↑</button><button data-dir="left" aria-label="Move left">←</button><button data-dir="stay" aria-label="Stay">•</button><button data-dir="right" aria-label="Move right">→</button><button data-dir="down" aria-label="Move down">↓</button></div><div class="center"><button class="soft" id="restartEscape">Restart escape</button></div>';
  let direction = null,
    left = 45;
  function draw() {
    let m = $("#maze");
    m.innerHTML = "";
    for (let i = 0; i < 9; i++) {
      let d = document.createElement("div");
      d.className = "maze-cell";
      if (i === 0) {
        d.classList.add("start");
        d.textContent = "🚪";
      }
      if (walls.has(i)) {
        d.classList.add("wall");
        d.textContent = "🧱";
      } else if (i === exit) {
        d.classList.add("exit");
        d.textContent = "⭐";
      }
      if (i === player) {
        d.classList.add("player");
        d.textContent = "🧑";
      }
      m.appendChild(d);
    }
  }
  function newLock() {
    let q = makeProblem("mixed", 12);
    lockAnswer = q.answer;
    $("#eProblem").textContent = q.text;
    $("#eAnswer").value = "";
  }
  function finish(win) {
    if (ended) return;
    ended = true;
    clearInterval(gameTimer);
    $("#eFeedback").textContent = win
      ? "ESCAPED! 🎉 You made it out!"
      : "Time up! Tap restart and try another route.";
    $("#eFeedback").className = "feedback " + (win ? "good" : "bad");
    if (win) {
      totals.solved += steps;
      totals.correct += steps;
      save();
    }
  }
  function restart() {
    clearInterval(gameTimer);
    player = 0;
    steps = 0;
    left = 45;
    ended = false;
    unlocked = new Set([0]);
    $("#eMoves").textContent = "0";
    $("#eTime").textContent = left;
    $("#eFeedback").textContent =
      "Pick a direction below, then solve the lock.";
    draw();
    newLock();
    gameTimer = setInterval(() => {
      left--;
      $("#eTime").textContent = left;
      if (left <= 0) finish(false);
    }, 1000);
  }
  $$("[data-dir]").forEach(
    (b) =>
      (b.onclick = () => {
        if (ended) return;
        direction = b.dataset.dir;
        $("#eFeedback").textContent =
          "Now solve the lock to move " + direction + ".";
        $("#eAnswer").focus();
      }),
  );
  $("#eForm").onsubmit = (e) => {
    e.preventDefault();
    if (ended || !direction) return;
    let r = Number($("#eAnswer").value);
    if (r !== lockAnswer) {
      $("#eFeedback").textContent =
        "Nope! The answer was " + lockAnswer + ". Try another lock.";
      $("#eFeedback").className = "feedback bad";
      newLock();
      return;
    }
    let row = Math.floor(player / 3),
      col = player % 3;
    if (direction === "up") row--;
    if (direction === "down") row++;
    if (direction === "left") col--;
    if (direction === "right") col++;
    let next = row * 3 + col;
    if (row < 0 || row > 2 || col < 0 || col > 2 || walls.has(next)) {
      $("#eFeedback").textContent = "Blocked! Pick a different direction.";
      $("#eFeedback").className = "feedback bad";
      newLock();
      return;
    }
    player = next;
    steps++;
    $("#eMoves").textContent = steps;
    $("#eFeedback").textContent = "Unlocked! Keep moving.";
    $("#eFeedback").className = "feedback good";
    direction = null;
    draw();
    if (player === exit) {
      finish(true);
      return;
    }
    newLock();
  };
  $("#restartEscape").onclick = restart;
  restart();
}
function balloonGame() {
  let score = 0,
    round = 0,
    q,
    ended = false;
  $("#gameContent").innerHTML =
    '<p class="center muted">Solve the problem, then pop the balloon with the right answer!</p><div class="game-top"><span>Score: <b id="bScore">0</b></span><span>Round: <b id="bRound">1</b>/10</span></div><div class="problem" id="bProblem"></div><div id="balloons" class="choices"></div><p id="bFeedback" class="feedback center"></p><div class="center"><button class="primary" id="restartBalloon">Play again</button></div>';
  function ask() {
    round++;
    if (round > 10) {
      $("#bProblem").textContent = "Pop-tastic! 🎈";
      $("#balloons").innerHTML =
        '<div class="toast" style="grid-column:1/-1">Final score: ' +
        score +
        "/10</div>";
      totals.solved += 10;
      totals.correct += score;
      save();
      return;
    }
    $("#bRound").textContent = round;
    q = makeProblem("mixed", 12);
    $("#bProblem").textContent = q.text;
    let arr = new Set([q.answer]);
    while (arr.size < 4)
      arr.add(Math.max(0, q.answer + Math.floor(Math.random() * 13) - 6));
    $("#balloons").innerHTML = "";
    [...arr]
      .sort(() => Math.random() - 0.5)
      .forEach((n) => {
        let b = document.createElement("button");
        b.style.cssText =
          "border-radius:48% 48% 42% 42%;min-height:78px;background:" +
          ["#ff6fae", "#a990ff", "#ffc96b", "#8ce5c1"][
            Math.floor(Math.random() * 4)
          ] +
          ";color:#292541;font-size:1.3rem;box-shadow:inset -6px -7px #0000000a";
        b.textContent = n;
        b.onclick = () => {
          if (ended || round > 10) return;
          if (n === q.answer) {
            score++;
            $("#bFeedback").textContent = "Pop! Correct 🎈";
            $("#bFeedback").className = "feedback good";
          } else {
            $("#bFeedback").textContent = "Almost! It was " + q.answer;
            $("#bFeedback").className = "feedback bad";
          }
          $("#bScore").textContent = score;
          setTimeout(ask, 550);
        };
        $("#balloons").appendChild(b);
      });
  }
  function restart() {
    score = 0;
    round = 0;
    ended = false;
    $("#bScore").textContent = "0";
    $("#bFeedback").textContent = "";
    ask();
  }
  $("#restartBalloon").onclick = restart;
  restart();
}
function tablesGame() {
  let score = 0,
    round = 0,
    q;
  $("#gameContent").innerHTML =
    '<p class="center muted">Ten multiplication questions. How many can you get right?</p><div class="game-top"><span>Score: <b id="tScore">0</b></span><span>Question: <b id="tRound">1</b>/10</span></div><div class="problem" id="tProblem"></div><form id="tForm" class="center"><input class="answer-input" id="tAnswer" type="number" inputmode="numeric" aria-label="Answer" required><button class="primary">Submit answer</button></form><p id="tFeedback" class="feedback center"></p><div class="center"><button class="soft" id="restartTables">Start over</button></div>';
  function ask() {
    round++;
    if (round > 10) {
      $("#tProblem").textContent = "Sprint complete!";
      $("#tFeedback").textContent = "You scored " + score + "/10. Nice effort!";
      totals.solved += 10;
      totals.correct += score;
      save();
      return;
    }
    $("#tRound").textContent = round;
    q = makeProblem("multiplication", 12);
    $("#tProblem").textContent = q.text;
    $("#tAnswer").value = "";
    $("#tAnswer").focus();
  }
  function restart() {
    score = 0;
    round = 0;
    $("#tScore").textContent = "0";
    $("#tFeedback").textContent = "";
    ask();
  }
  $("#tForm").onsubmit = (e) => {
    e.preventDefault();
    if (round > 10) return;
    let val = Number($("#tAnswer").value);
    if (val === q.answer) {
      score++;
      $("#tFeedback").textContent = "Correct! ✖️";
      $("#tFeedback").className = "feedback good";
    } else {
      $("#tFeedback").textContent = "The answer was " + q.answer;
      $("#tFeedback").className = "feedback bad";
    }
    $("#tScore").textContent = score;
    setTimeout(ask, 600);
  };
  $("#restartTables").onclick = restart;
  restart();
}
$("#closeGame").onclick = () => {
  $("#gameArea").classList.add("hide");
  clearInterval(gameTimer);
};
