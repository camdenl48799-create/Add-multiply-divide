// Starts the site: draws the chart, then opens the page named in the address bar.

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
route("chart", "chart", renderChart);

renderStats();
startRouter();
