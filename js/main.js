function showView(name) {
  $$(".view").forEach((v) => v.classList.toggle("active", v.id === name));
  $$("[data-view]").forEach((b) =>
    b.classList.toggle("active", b.dataset.view === name),
  );
  if (name === "chart") renderChart();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function renderChart() {
  let n = Number($("#chartSize").value || 12),
    g = $("#chartGrid");
  g.style.gridTemplateColumns = "repeat(" + (n + 1) + ",minmax(0,1fr))";
  g.innerHTML = "";
  for (let r = 0; r <= n; r++)
    for (let c = 0; c <= n; c++) {
      let d = document.createElement("div");
      d.textContent = r === 0 ? (c === 0 ? "×" : c) : c === 0 ? r : r * c;
      if (r === 0 && c === 0) d.className = "corner";
      else if (r === 0 || c === 0) d.className = "head";
      g.appendChild(d);
    }
}
$("#chartSize").addEventListener("change", renderChart);
$("#printChart").addEventListener("click", () => window.print());
document.addEventListener("click", (e) => {
  let v = e.target.closest("[data-view]");
  if (v) showView(v.dataset.view);
  let g = e.target.closest("[data-go]");
  if (g) showView(g.dataset.go);
  let m = e.target.closest("[data-mode]");
  if (m) goPractice(m.dataset.mode);
  let game = e.target.closest("[data-game]");
  if (game) goGame(game.dataset.game);
});
renderStats();
renderChart();
newQuestion();
