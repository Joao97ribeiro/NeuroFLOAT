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
    // height on x (base -> top), damage or error on y
    var t = D.towers[tower], g = t.gov, h = t.height, traces;
    if (view === "damage") {
      traces = [
        { x: h, y: t.full, name: "Full campaign", mode: "lines",
          line: { color: "#8a8a8a", width: 2 } },
        { x: h, y: t.stage1, name: "Stage 1", mode: "lines",
          line: { color: NAVY, width: 2 } },
        { x: h, y: t.stage2, name: "Stage 2", mode: "lines",
          line: { color: RED, width: 2, dash: "dot" } },
        { x: [h[g]], y: [t.full[g]], name: "Governing section",
          mode: "markers", marker: { color: "#555", size: 10 } }
      ];
    } else {
      var e1 = t.stage1.map(function (v, i) { return pct(v, t.full[i]); });
      var e2 = t.stage2.map(function (v, i) { return pct(v, t.full[i]); });
      traces = [
        { x: h, y: h.map(function () { return 0; }), name: "Full campaign",
          mode: "lines", line: { color: "#8a8a8a", width: 2 } },
        { x: h, y: e1, name: "Stage 1", mode: "lines+markers",
          line: { color: NAVY, width: 2 }, marker: { size: 4 } },
        { x: h, y: e2, name: "Stage 2", mode: "lines+markers",
          line: { color: RED, width: 2, dash: "dot" }, marker: { size: 4 } },
        { x: [h[g], h[g]], y: [e1[g], e2[g]], name: "Governing section",
          mode: "markers", marker: { color: [NAVY, RED], size: 11 } }
      ];
    }
    var lay = {
      font: FONT, margin: { l: 70, r: 20, t: 10, b: 50 }, height: 400,
      paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
      xaxis: { title: "Tower height (m), base → top", range: [-3, 152],
               showgrid: true, gridcolor: "#eee", zeroline: false },
      yaxis: { title: view === "damage" ? "Lifetime damage D" :
               "Error vs full campaign (%)",
               zeroline: false, showgrid: true, gridcolor: "#eee" },
      legend: { orientation: "h", y: -0.2 },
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

  /* ---------- configuration comparison ---------- */
  var TEAL = "#7cc0cd", GPC = "#8f7a6e";
  var ORDER = ["2-6", "3-3", "3-4", "3-5", "3-6", "4-6", "5-6"];
  // paper palette: coarse-to-fine ramp (RAMP6 of paper_style.py) by number of
  // simulations, ink for the retained campaign
  var CCOL = { "2-6": "#b02c27", "3-3": "#d06662", "3-4": "#8f7a6e", "3-5": "#9aa3ab",
               "3-6": "#333333", "4-6": "#7cc0cd", "5-6": "#294366" };
  var cmp = { tower: "Opt2", stage: 1, on: { "2-6": true, "3-6": true, "4-6": true } };

  function cfgOf(t, key) {
    var kn = key.split("-").map(Number);
    return D.configs[t].filter(function (c) { return c.k === kn[0] && c.ns === kn[1]; })[0];
  }
  function label(key) {
    var kn = key.split("-");
    return kn[0] + "×" + kn[0] + " · " + kn[1] + " seeds";
  }
  function buildPicker() {
    var box = document.getElementById("cfg-pick");
    if (!box.querySelectorAll) { return; }
    box.innerHTML = ORDER.map(function (k) {
      return "<button class='button is-small is-rounded cfg-pick' data-v='" + k + "'>" + label(k) + "</button>";
    }).join("");
    box.querySelectorAll(".cfg-pick").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = b.getAttribute("data-v");
        cmp.on[k] = !cmp.on[k];
        if (!Object.keys(cmp.on).some(function (q) { return cmp.on[q]; })) { cmp.on["3-6"] = true; }
        drawCfg();
      });
    });
  }
  function styleButtons() {
    var box = document.getElementById("cfg-pick");
    if (!box.querySelectorAll) { return; }
    box.querySelectorAll(".cfg-pick").forEach(function (b) {
      var k = b.getAttribute("data-v"), on = !!cmp.on[k];
      b.classList.toggle("is-on", on);
      b.style.background = on ? CCOL[k] : "";
      b.style.borderColor = CCOL[k];
    });
  }
  function drawCfg() {
    // Stage 2 exists for every campaign on OPT2, only for 3x3 with six seeds on REF and OPT1
    styleButtons();
    var t = D.towers[cmp.tower], P = D.cfg_profiles[cmp.tower];
    function err(p) { return p.map(function (v, i) { return pct(v, t.full[i]); }); }
    var tr = [{ x: t.height, y: t.height.map(function () { return 0; }),
                name: "Full campaign (6,468)", mode: "lines",
                line: { color: "#000000", width: 1.5, dash: "dash" }, hoverinfo: "skip" }];
    var rows = [], missing = [];
    ORDER.forEach(function (k) {
      if (!cmp.on[k]) { return; }
      var c = cfgOf(cmp.tower, k), pr = P[k];
      rows.push([k, c]);
      var prof = cmp.stage === 2 ? pr.s2 : pr.s1;
      if (!prof) { missing.push(label(k)); return; }
      tr.push({ x: t.height, y: err(prof), name: label(k) + " (" + c.sims.toLocaleString("en-US") + ")",
                mode: "lines", line: { color: CCOL[k], width: k === "3-6" ? 3.5 : 2,
                                       dash: cmp.stage === 2 ? "dot" : "solid" },
                hovertemplate: "%{x:.0f} m: %{y:+.2f}%<extra>" + label(k) + "</extra>" });
    });
    Plotly.react("cfg-plot", tr, {
      font: FONT, margin: { l: 70, r: 20, t: 10, b: 50 }, height: 360,
      paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
      xaxis: { title: "Tower height (m), base → top", range: [-3, 152],
               gridcolor: "#eee", zeroline: false },
      yaxis: { title: "Stage " + cmp.stage + " error vs full campaign (%)",
               gridcolor: "#eee", zeroline: false },
      legend: { orientation: "h", y: -0.28 }
    }, CFG);
    document.getElementById("cfg-plot-title").innerHTML =
      "Stage " + cmp.stage + " error along the <span class='tw-" + cmp.tower.toLowerCase() + "'>" +
      cmp.tower.toUpperCase() + "</span> tower. Above zero is conservative.";
    var html = "<thead><tr><th>Campaign</th><th>Simulations</th><th>Fewer than full</th>" +
      "<th style='color:" + NAVY + "'>Stage 1 MRE</th><th style='color:#4a9aa8'>Bilinear MRE</th>" +
      "<th style='color:" + RED + "'>Stage 2 MRE</th></tr></thead><tbody>";
    rows.forEach(function (r) {
      var k = r[0], c = r[1];
      html += "<tr class='" + (k === "3-6" ? "is-kept" : "") + "'><td><span style='color:" + CCOL[k] +
        "'>●</span> " + label(k) + (k === "3-6" ? " (kept)" : "") + "</td><td>" +
        c.sims.toLocaleString("en-US") + "</td><td>" + (D.full_sims / c.sims).toFixed(1) + "×</td><td>" +
        c.s1.toFixed(2) + "%</td><td>" + c.bil.toFixed(2) + "%</td><td>" +
        (c.s2 === null ? "–" : c.s2.toFixed(2) + "%") + "</td></tr>";
    });
    document.getElementById("cfg-table").innerHTML = html + "</tbody>";
    document.getElementById("cfg-note").innerHTML =
      (missing.length ? "No Stage 2 model for " + missing.join(", ") +
       " on this tower (models were trained for 3×3 with six seeds on all towers and for every campaign on OPT2). " : "") +
      "3×3 with six seeds is the smallest campaign that keeps Stage 1 within about 1% and on the safe side at every section of all three towers; " +
      "with fewer seeds the result also depends on which seeds are drawn.";
    drawEns();
  }

  /* ---------- surrogates ---------- */
  function drawSurr() {
    var T = ["Ref", "Opt1", "Opt2"], M = [["GP", GPC], ["Bilinear", TEAL], ["Stage 2", RED]], tr = [];
    M.forEach(function (m, q) {
      tr.push({ x: T.map(function (t) { return t.toUpperCase(); }),
                y: T.map(function (t) { return D.surrogates[t][m[0]][0]; }),
                name: m[0] === "Stage 2" ? "Stage 2 (AutoGluon)" : m[0] === "GP" ? "Gaussian process" : "Bilinear",
                type: "bar", marker: { color: m[1] }, xaxis: "x", yaxis: "y",
                legendgroup: m[0], hovertemplate: "%{y:.2f}%<extra></extra>" });
      tr.push({ x: T.map(function (t) { return t.toUpperCase(); }),
                y: T.map(function (t) { return D.surrogates[t][m[0]][1]; }),
                name: m[0], type: "bar", marker: { color: m[1] }, xaxis: "x2", yaxis: "y2",
                legendgroup: m[0], showlegend: false, hovertemplate: "%{y:+.2f}%<extra></extra>" });
    });
    Plotly.react("surr-plot", tr, {
      font: FONT, margin: { l: 55, r: 10, t: 10, b: 40 }, height: 330, barmode: "group",
      paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
      grid: { rows: 1, columns: 2, pattern: "independent" },
      yaxis: { title: "Profile MRE (%)", gridcolor: "#eee" },
      yaxis2: { title: "Error at governing section (%)", gridcolor: "#eee", zerolinecolor: INK },
      legend: { orientation: "h", y: -0.18 }
    }, CFG);
  }

  function drawEns() {
    var t = cmp.tower, e = D.ensembles[t + " 3x3 6"];
    var names = Object.keys(e).sort(function (a, b) { return e[b] - e[a]; });
    var MC = { CatBoost: "#294366", LightGBM: "#7cc0cd", XGBoost: "#8f7a6e",
               RandomForest: "#9aa3ab", NeuralNetTorch: "#b02c27" };
    Plotly.react("ens-plot", [{ type: "pie", hole: 0.55, labels: names,
      values: names.map(function (n) { return e[n]; }),
      marker: { colors: names.map(function (n) { return MC[n] || "#ccc"; }) },
      textinfo: "percent", sort: false,
      hovertemplate: "%{label}: %{percent}<extra></extra>" }], {
      font: FONT, margin: { l: 10, r: 10, t: 10, b: 10 }, height: 300,
      paper_bgcolor: "rgba(0,0,0,0)", legend: { orientation: "h", y: -0.05 },
      annotations: [{ text: t.toUpperCase(), showarrow: false, font: { size: 14 } }]
    }, CFG);
    document.getElementById("ens-note").innerHTML =
      "Members of the Stage 2 AutoGluon ensemble (<code>best</code> preset) of <span class='tw-" +
      t.toLowerCase() + "'>" + t.toUpperCase() + "</span>, 3×3 with six seeds. Gradient-boosted trees (CatBoost) carry most of the weight.";
  }

  /* ---------- tower geometry ---------- */
  function drawTowers() {
    // height on the vertical axis, as in the paper figure
    var T = ["Ref", "Opt1", "Opt2"], tr = [];
    T.forEach(function (t) {
      var h = D.towers[t].height, G = D.geometry[t];
      [["diameter_m", "x", "y", " m"], ["thickness_mm", "x2", "y2", " mm"]].forEach(function (a) {
        tr.push({ y: h, x: G[a[0]], xaxis: a[1], yaxis: a[2], name: t.toUpperCase(),
                  legendgroup: t, showlegend: a[0] === "diameter_m", mode: "lines",
                  line: { color: TCOL[t], width: 2.5 },
                  hovertemplate: "%{y:.1f} m: %{x:.2f}" + a[3] + "<extra>" + t.toUpperCase() + "</extra>" });
      });
      tr.push({ y: h, x: D.towers[t].full, xaxis: "x3", yaxis: "y3", name: t.toUpperCase(),
                legendgroup: t, showlegend: false, mode: "lines",
                line: { color: TCOL[t], width: 2.5 },
                hovertemplate: "%{y:.1f} m: D = %{x:.3f}<extra>" + t.toUpperCase() + "</extra>" });
    });
    var ay = { gridcolor: "#eee", zeroline: false, range: [-3, 152] };
    Plotly.react("tower-plot", tr, {
      font: FONT, margin: { l: 60, r: 15, t: 40, b: 50 }, height: 420,
      paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
      grid: { rows: 1, columns: 3, pattern: "independent" },
      yaxis: Object.assign({ title: "Height (m)" }, ay), yaxis2: ay, yaxis3: ay,
      xaxis: { title: "Outer diameter (m)", gridcolor: "#eee" },
      xaxis2: { title: "Wall thickness (mm)", gridcolor: "#eee" },
      xaxis3: { title: "Lifetime damage D (log)", type: "log", gridcolor: "#eee" },
      legend: { orientation: "h", x: 0.5, xanchor: "center", y: 1.14 }
    }, CFG);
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
    var hrs = full - nf;   // about one CPU-hour per 1,000 s OpenFAST run
    document.getElementById("family-time").textContent =
      hrs.toLocaleString("en-US") + " h";
    document.getElementById("family-time-sub").textContent =
      "\u2248 " + (hrs / 24 / 365).toFixed(1) + " CPU-years, or " +
      Math.round(hrs / 64 / 24) + " days on a 64-core machine";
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
    bindButtons("cfg-tower", "data-v", function (v) { cmp.tower = v; drawCfg(); });
    bindButtons("cfg-stage", "data-v", function (v) { cmp.stage = +v; drawCfg(); });
    buildPicker();
    document.getElementById("family-n").addEventListener("input", drawFamily);
    drawProfile(); drawCfg(); drawSurr(); drawFamily(); drawTowers();
  });
})();
