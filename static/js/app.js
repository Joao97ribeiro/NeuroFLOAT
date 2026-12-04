/* NeuroFLOAT page: interactive profile explorer, wave-plane budget and
   design-family calculator. Data in data.js (scripts/build_data.py). */
(function () {
  var D = window.NF_DATA;
  var NAVY = "#294366", RED = "#b02c27", GREY = "#b8b8b8", INK = "#2d3748";
  var TCOL = { Ref: "#8f8f8f", Opt1: "#294366", Opt2: "#b02c27" };
  var CFG = { displayModeBar: false, responsive: true };
  var FONT = { family: "Verdana, sans-serif", size: 12, color: INK };

  function pct(a, b) { return 100 * (a - b) / b; }
  function fmt(v, n) { return (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(n); }

  /* ---------- profile explorer ---------- */
  var tower = "Ref", view = "damage";

  function drawProfile() {
    var t = D.towers[tower], g = t.gov, h = t.height, traces;
    if (view === "damage") {
      traces = [
        { x: t.full, y: h, name: "Full campaign", mode: "lines",
          line: { color: GREY, width: 7 } },
        { x: t.stage1, y: h, name: "Stage 1", mode: "lines",
          line: { color: NAVY, width: 2 } },
        { x: t.stage2, y: h, name: "Stage 2", mode: "lines",
          line: { color: RED, width: 2, dash: "dot" } },
        { x: [t.full[g]], y: [h[g]], name: "Governing section",
          mode: "markers", marker: { color: "#555", size: 10 } }
      ];
    } else {
      var e1 = t.stage1.map(function (v, i) { return pct(v, t.full[i]); });
      var e2 = t.stage2.map(function (v, i) { return pct(v, t.full[i]); });
      traces = [
        { x: h.map(function () { return 0; }), y: h, name: "Full campaign",
          mode: "lines", line: { color: GREY, width: 5 } },
        { x: e1, y: h, name: "Stage 1", mode: "lines+markers",
          line: { color: NAVY, width: 2 }, marker: { size: 4 } },
        { x: e2, y: h, name: "Stage 2", mode: "lines+markers",
          line: { color: RED, width: 2, dash: "dot" }, marker: { size: 4 } },
        { x: [e1[g], e2[g]], y: [h[g], h[g]], name: "Governing section",
          mode: "markers", marker: { color: [NAVY, RED], size: 11 } }
      ];
    }
    var lay = {
      font: FONT, margin: { l: 60, r: 20, t: 10, b: 50 }, height: 420,
      paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
      xaxis: { title: view === "damage" ? "Lifetime damage D" :
               "Signed error against the full campaign (%)",
               zeroline: false, showgrid: true, gridcolor: "#eee" },
      yaxis: { title: "Tower height (m)", range: [-5, 152], showgrid: true,
               gridcolor: "#eee" },
      legend: { orientation: "h", y: -0.18 },
      hovermode: "closest"
    };
    Plotly.react("profile-plot", traces, lay, CFG);
    var e1g = pct(t.stage1[g], t.full[g]), e2g = pct(t.stage2[g], t.full[g]);
    document.getElementById("profile-note").innerHTML =
      "<span style='color:" + TCOL[tower] + ";font-weight:600'>" +
      tower.toUpperCase() + "</span>: governing section " + (g + 1) +
      " at " + h[g].toFixed(1) + " m, full-campaign damage " +
      t.full[g].toFixed(3) + ". Stage 1 <b style='color:" + NAVY + "'>" +
      fmt(e1g, 2) + "%</b>, Stage 2 <b style='color:" + RED + "'>" +
      fmt(e2g, 2) + "%</b>.";
  }

  function bindButtons(cls, attr, set) {
    var bs = document.querySelectorAll("." + cls);
    bs.forEach(function (b) {
      b.addEventListener("click", function () {
        bs.forEach(function (x) { x.classList.remove("is-dark"); });
        b.classList.add("is-dark");
        set(b.getAttribute(attr));
      });
    });
  }

  /* ---------- wave-plane budget ---------- */
  function drawBudget() {
    var ks = [1, 2, 3, 4, 5, 6, 7], traces = [];
    ["Ref", "Opt1", "Opt2"].forEach(function (t) {
      traces.push({
        x: ks.map(function (k) { return k + "×" + k; }),
        y: D.towers[t].stage1_mre_k, name: t.toUpperCase(),
        mode: "lines+markers", line: { color: TCOL[t], width: 2 },
        marker: { size: 7 },
        hovertemplate: "%{x}: %{y:.2f}%<extra>" + t.toUpperCase() + "</extra>"
      });
    });
    var lay = {
      font: FONT, margin: { l: 60, r: 20, t: 10, b: 50 }, height: 340,
      paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
      xaxis: { title: "Wave plane (22 wind speeds, 6 seeds)" },
      yaxis: { title: "Stage 1 lifetime-damage MRE (%)", rangemode: "tozero",
               gridcolor: "#eee" },
      shapes: [{ type: "rect", xref: "x", yref: "paper", x0: 1.6, x1: 2.4,
                 y0: 0, y1: 1, fillcolor: NAVY, opacity: 0.08, line: { width: 0 } }],
      annotations: [{ x: 2, y: 1, xref: "x", yref: "paper", text: "retained",
                      showarrow: false, yanchor: "bottom", font: { color: NAVY } }],
      legend: { orientation: "h", y: -0.25 }
    };
    Plotly.react("budget-plot", traces, lay, CFG);

    var s = D.sweep_opt2;
    var lay2 = {
      font: FONT, margin: { l: 60, r: 20, t: 10, b: 50 }, height: 340,
      paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
      xaxis: { title: "Simulations per tower", gridcolor: "#eee" },
      yaxis: { title: "Stage 2 MRE on OPT2 (%)", rangemode: "tozero",
               gridcolor: "#eee" },
      shapes: [{ type: "line", xref: "paper", x0: 0, x1: 1, y0: 1, y1: 1,
                 line: { color: "#999", dash: "dash", width: 1 } }],
      showlegend: false
    };
    Plotly.react("sweep-plot", [{
      x: s.map(function (r) { return r.sims; }),
      y: s.map(function (r) { return r.mre; }),
      text: s.map(function (r) { return r.config; }),
      mode: "markers+text", textposition: "top right",
      marker: { size: s.map(function (r) { return r.sims === 1188 ? 13 : 9; }),
                color: RED },
      hovertemplate: "%{text}<br>%{x} simulations<br>MRE %{y:.2f}%<extra></extra>"
    }], lay2, CFG);
  }

  /* ---------- design-family calculator ---------- */
  function drawFamily() {
    var n = +document.getElementById("family-n").value;
    var full = n * D.full_sims, nf = D.full_sims + (n - 1) * D.reduced_sims;
    document.getElementById("family-n-label").textContent = n;
    document.getElementById("family-full").textContent = full.toLocaleString("en-US");
    document.getElementById("family-nf").textContent = nf.toLocaleString("en-US");
    document.getElementById("family-ratio").textContent = (full / nf).toFixed(2) + "×";
    document.getElementById("family-saved").textContent = (full - nf).toLocaleString("en-US");
    var xs = [], a = [], b = [];
    for (var i = 1; i <= 10; i++) {
      xs.push(i); a.push(i * D.full_sims);
      b.push(D.full_sims + (i - 1) * D.reduced_sims);
    }
    Plotly.react("family-plot", [
      { x: xs, y: a, name: "Full campaign for every design", type: "bar",
        marker: { color: GREY } },
      { x: xs, y: b, name: "NeuroFLOAT (one full campaign, then 1,188 each)",
        type: "bar", marker: { color: xs.map(function (x) {
          return x === n ? RED : NAVY; }) } }
    ], {
      font: FONT, margin: { l: 70, r: 20, t: 10, b: 50 }, height: 320,
      paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
      barmode: "group", xaxis: { title: "Designs in the family", dtick: 1 },
      yaxis: { title: "Simulations", gridcolor: "#eee" },
      legend: { orientation: "h", y: -0.3 }
    }, CFG);
  }

  document.addEventListener("DOMContentLoaded", function () {
    bindButtons("tower-btn", "data-tower", function (v) { tower = v; drawProfile(); });
    bindButtons("view-btn", "data-view", function (v) { view = v; drawProfile(); });
    document.getElementById("family-n").addEventListener("input", drawFamily);
    drawProfile(); drawBudget(); drawFamily();
  });
})();
