// The home page with the 12 table cards.

// The order we suggest learning the tables in: the Starter tables first.
const LEARNING_ORDER = [1, 2, 3, 4, 5, 10, 6, 7, 8, 9, 11, 12];

function tableCard(n) {
  const t = tableProgress(n);
  const medals = medalCount(n);
  const dots = t.steps.map((done) => el("span", { class: "medal-dot" + (done ? " on" : "") }));
  const cup = el("span", { class: "medal-cup " + TIERS[t.test], text: "★" });
  return el(
    "a",
    {
      class: "table-card" + (medals === 6 && t.test === 3 ? " complete" : ""),
      href: "#/table/" + n,
      "data-medals": medals,
      "aria-label": `${n} times table: ${medals} of 6 medals`,
    },
    STARTER_TABLES.includes(n) ? el("span", { class: "starter-tag", text: "Starter" }) : null,
    el("span", { class: "table-num", text: n + "×" }),
    el("span", { class: "table-label", text: n + " times table" }),
    el("span", { class: "medal-row", "aria-hidden": "true" }, dots, cup),
  );
}

// The first table (in learning order) that still has medals to earn.
function suggestedTable() {
  return (
    LEARNING_ORDER.find((n) => medalCount(n) < 6) ||
    LEARNING_ORDER.find((n) => tableProgress(n).test < 3) ||
    null
  );
}

function renderHome() {
  $("#tableCards").replaceChildren(...LEARNING_ORDER.slice().sort((a, b) => a - b).map(tableCard));
  renderStats();
  const link = $("#continueLink");
  const next = suggestedTable();
  if (next === null) {
    link.href = "#/diploma";
    link.textContent = "Go for your diploma →";
  } else {
    link.href = "#/table/" + next;
    link.textContent =
      (medalCount(next) ? "Carry on with the " : "Start with the ") + next + " times table →";
  }
}

route("home", "home", renderHome);
