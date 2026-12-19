function addAIMessage(text, who = "bot", steps = []) {
  const box = $("#aiMessages"),
    msg = document.createElement("div");
  msg.className = "ai-message " + who;
  const name = document.createElement("b");
  name.textContent = who === "user" ? "You" : "AllInMath";
  msg.appendChild(name);
  const p = document.createElement("p");
  p.textContent = text;
  msg.appendChild(p);
  if (steps.length) {
    const ol = document.createElement("ol");
    ol.className = "steps";
    steps.forEach((s) => {
      const li = document.createElement("li");
      li.textContent = s;
      ol.appendChild(li);
    });
    msg.appendChild(ol);
  }
  box.appendChild(msg);
  box.scrollTop = box.scrollHeight;
}
function allInMathReply(raw) {
  const q = raw
    .toLowerCase()
    .replace(/[?]/g, " ")
    .replace(/\bwhat is\b|\bcalculate\b|\bsolve\b|\bplease\b|\banswer\b/g, " ")
    .replace(/×|✕/g, "*")
    .replace(/÷|\/|\bdivided by\b|\bover\b/g, " / ")
    .replace(/\btimes\b|\bmultiplied by\b/g, " * ")
    .replace(/\bplus\b/g, " + ")
    .replace(/\bminus\b/g, " - ")
    .replace(/\badded to\b/g, " + ")
    .replace(/\bsubtract\b/g, " - ")
    .replace(/\bequals?\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (/practice|quiz|give me a question|test me/.test(q)) {
    const kind = ["addition", "multiplication", "division"][
        Math.floor(Math.random() * 3)
      ],
      a = rand(12) + 1,
      b = rand(12) + 1;
    let text, answer;
    if (kind === "addition") {
      text = a + " + " + b;
      answer = a + b;
    } else if (kind === "multiplication") {
      text = a + " × " + b;
      answer = a * b;
    } else {
      answer = a;
      text = a * b + " ÷ " + b;
      answer = a;
    }
    window.aiPracticeAnswer = answer;
    return {
      text:
        "Let’s practice! What is " + text + "? Type your answer into the chat.",
      steps: [
        "Take your time and work it out.",
        "When you are ready, type your answer as a number.",
      ],
      practice: true,
    };
  }
  if (window.aiPracticeAnswer !== undefined && /^\d+$/.test(q)) {
    const n = Number(q),
      expected = window.aiPracticeAnswer,
      correct = n === expected;
    delete window.aiPracticeAnswer;
    return {
      text: correct
        ? "Correct! 🎉 Nice work."
        : "Not quite — the correct answer is " + expected + ".",
      steps: correct
        ? ["You got it right. Want another practice question?"]
        : [
            "Check the operation and try to see where your calculation changed.",
            "Ask me for another practice question when you are ready.",
          ],
    };
  }
  let expr = q
    .replace(/\bdivide\s+(-?\d+(?:\.\d+)?)\s+by\s+(-?\d+(?:\.\d+)?)/, "$1 / $2")
    .replace(
      /\bdivided\s+(-?\d+(?:\.\d+)?)\s+by\s+(-?\d+(?:\.\d+)?)/,
      "$1 / $2",
    )
    .replace(
      /\bmultiply\s+(-?\d+(?:\.\d+)?)\s+by\s+(-?\d+(?:\.\d+)?)/,
      "$1 * $2",
    )
    .replace(
      /\bmultiplied\s+(-?\d+(?:\.\d+)?)\s+by\s+(-?\d+(?:\.\d+)?)/,
      "$1 * $2",
    )
    .replace(/\badd\s+(-?\d+(?:\.\d+)?)\s+and\s+(-?\d+(?:\.\d+)?)/, "$1 + $2")
    .replace(/\band\b/g, " + ")
    .replace(/\s+/g, " ")
    .trim();
  const match = expr.match(/(-?\d+(?:\.\d+)?)\s*([+*\-])\s*(-?\d+(?:\.\d+)?)/);
  const divMatch = expr.match(/(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)/);
  const m = match || divMatch;
  if (m) {
    const a = Number(m[1]),
      op = divMatch && !match ? "/" : m[2],
      b = Number(divMatch && !match ? m[2] : m[3]);
    if (op === "/" && b === 0)
      return {
        text: "You can’t divide by zero. Division by zero is undefined.",
        steps: ["Choose a nonzero divisor and try again."],
      };
    let result =
      op === "+" ? a + b : op === "-" ? a - b : op === "*" ? a * b : a / b;
    const fmt = (n) =>
      Number.isInteger(n) ? String(n) : String(Number(n.toFixed(6)));
    let steps;
    if (op === "+")
      steps = [
        "Start with " + fmt(a) + " and add " + fmt(b) + ".",
        "Combine the two amounts: " +
          fmt(a) +
          " + " +
          fmt(b) +
          " = " +
          fmt(result) +
          ".",
      ];
    else if (op === "-")
      steps = [
        "Start with " + fmt(a) + ".",
        "Take away " + fmt(b) + ".",
        "The difference is " + fmt(result) + ".",
      ];
    else if (op === "*")
      steps = [
        "Multiplication means equal groups.",
        "Break it down: " + fmt(a) + " groups of " + fmt(b) + ".",
        "The product is " + fmt(a) + " × " + fmt(b) + " = " + fmt(result) + ".",
      ];
    else
      steps = [
        "Ask how many groups of " + fmt(b) + " fit into " + fmt(a) + ".",
        "Check by multiplying " +
          fmt(b) +
          " × " +
          fmt(result) +
          " = " +
          fmt(a) +
          ".",
        "The quotient is " + fmt(result) + ".",
      ];
    return { text: "The answer is " + fmt(result) + ".", steps };
  }
  if (/how do i add|explain addition|what is addition/.test(q))
    return {
      text: "Addition combines quantities to find the total.",
      steps: [
        "Line up place values when adding larger numbers.",
        "Add the ones first, then tens, hundreds, and so on.",
        "If a column totals 10 or more, carry to the next column.",
        "Example: 27 + 15 → 7 + 5 = 12, write 2 and carry 1; 2 + 1 + 1 = 4. The answer is 42.",
      ],
    };
  if (/how do i subtract|explain subtraction|what is subtraction/.test(q))
    return {
      text: "Subtraction finds the difference between numbers.",
      steps: [
        "Line up the place values.",
        "Subtract each column from right to left.",
        "Regroup (borrow) from the next column if the top digit is too small.",
        "Example: 42 − 17 = 25.",
      ],
    };
  if (
    /how do i multiply|explain multiplication|what is multiplication|times table/.test(
      q,
    )
  )
    return {
      text: "Multiplication is repeated addition: 4 × 3 means 4 groups of 3.",
      steps: [
        "For small facts, count equal groups or use a times table.",
        "For larger numbers, multiply each place value and add the partial products.",
        "Example: 12 × 4 = (10 × 4) + (2 × 4) = 40 + 8 = 48.",
      ],
    };
  if (/how do i divid|explain division|what is division|remainder/.test(q))
    return {
      text: "Division splits a quantity into equal groups.",
      steps: [
        "Ask how many times the divisor fits into the number.",
        "Multiply to check, then subtract.",
        "If anything is left over, that is the remainder.",
        "Example: 17 ÷ 5 = 3 remainder 2, because 5 × 3 = 15 and 17 − 15 = 2.",
      ],
    };
  return {
    text: "I can help with addition, subtraction, multiplication, division, and practice questions. Try asking “What is 24 × 6?” or “Explain division.”",
    steps: [
      "Include two numbers and an operation for a calculation.",
      "For a concept, ask “How do I multiply?” or “Explain division.”",
      "I’m an offline, rule-based first version, so I may not understand every word problem yet.",
    ],
  };
}
$("#aiForm").onsubmit = (e) => {
  e.preventDefault();
  const input = $("#aiInput"),
    raw = input.value.trim();
  if (!raw) return;
  addAIMessage(raw, "user");
  input.value = "";
  const reply = allInMathReply(raw);
  addAIMessage(reply.text, "bot", reply.steps || []);
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-ai-prompt]");
  if (b) {
    $("#aiInput").value = b.dataset.aiPrompt;
    $("#aiForm").requestSubmit();
  }
});

route("assistant", "assistant", () => {});
