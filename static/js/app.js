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

  /* ---------- configuration explorer ---------- */
  var TEAL = "#7cc0cd", GPC = "#8f7a6e";
  var cfg = { tower: "Ref", k: 3, ns: 6 };

  function findCfg(t, k, ns) {
    return D.configs[t].filter(function (c) { return c.k === k && c.ns === ns; })[0];
  }
  function card(val, lab, col, sub) {
    return "<div class='column is-half-mobile'><p class='title is-4' style='color:" +
      col + ";margin-bottom:0.2rem'>" + val + "</p><p class='how' style='margin:0'>" +
      lab + (sub ? "<br><span style='color:#718096'>" + sub + "</span>" : "") + "</p></div>";
  }
  function drawCfg() {
    // only 3x3 has fewer than six seeds
    document.querySelectorAll(".cfg-ns").forEach(function (b) {
      var ok = cfg.k === 3 || +b.getAttribute("data-v") === 6;
      b.disabled = !ok;
    });
    if (cfg.k !== 3 && cfg.ns !== 6) {
      cfg.ns = 6;
      document.querySelectorAll(".cfg-ns").forEach(function (b) {
        b.classList.toggle("is-dark", b.getAttribute("data-v") === "6");
      });
    }
    var c = findCfg(cfg.tower, cfg.k, cfg.ns);
    var red = D.full_sims / c.sims;
    var html = card(c.sims.toLocaleString("en-US"), "simulations per tower", INK,
                    red.toFixed(1) + "× fewer than 6,468");
    html += card(c.s1.toFixed(2) + "%", "Stage 1 MRE", NAVY, "physics only");
    html += card(c.bil.toFixed(2) + "%", "Bilinear MRE", "#4a9aa8",
                 "gov. " + fmt(c.bil_gov, 2) + "%, " + c.bil_neg + "/30 under");
    html += card(c.s2 === null ? "–" : c.s2.toFixed(2) + "%", "Stage 2 MRE", RED,
                 c.s2 === null ? "not fitted for this case" : "Stage 1 + surrogate");
    document.getElementById("cfg-cards").innerHTML = html;
    var retained = cfg.k === 3 && cfg.ns === 6;
    var note;
    if (retained) {
      note = "The retained scheme: Stage 1 stays within about 1% and over-predicts at all 30 sections on the three towers.";
    } else if (cfg.ns < 6) {
      var sd = D.seeds[cfg.ns][cfg.tower];
      note = "These are seeds S1 to S" + cfg.ns + ". Over all subsets of " + cfg.ns +
        " seeds the Stage 1 MRE on this tower is " + sd[0].toFixed(2) + "% on average and up to " +
        sd[2].toFixed(2) + "% for the worst draw, so the result depends on which seeds are run.";
    } else if (cfg.k < 3) {
      note = "Too coarse: Stage 1 is above 1% on OPT1 and OPT2 (1.60% and 1.71%).";
    } else {
      note = "More accurate, but " + (c.sims - 1188).toLocaleString("en-US") +
        " more simulations than the retained 3\u00d73 with six seeds.";
    }
    document.getElementById("cfg-note").innerHTML = note;

    // error along the tower of the chosen campaign, against the retained one
    var t = D.towers[cfg.tower], P = D.cfg_profiles[cfg.tower];
    var pr = P[cfg.k + "-" + cfg.ns], base = P["3-6"];
    function err(p) { return p.map(function (v, i) { return pct(v, t.full[i]); }); }
    var name = cfg.k + "\u00d7" + cfg.k + ", " + cfg.ns + " seeds";
    var tr = [{ x: t.height, y: t.height.map(function () { return 0; }),
                name: "Full campaign (6,468 simulations)", mode: "lines",
                line: { color: "#8a8a8a", width: 2 }, hoverinfo: "skip" }];
    if (!retained) {
      tr.push({ x: t.height, y: err(base.s1), name: "Retained 3\u00d73, 6 seeds: Stage 1",
                mode: "lines", line: { color: NAVY, width: 1.5, dash: "dash" }, opacity: 0.35 });
    }
    tr.push({ x: t.height, y: err(pr.s1), name: name + ": Stage 1",
              mode: "lines+markers", line: { color: NAVY, width: 2.5 }, marker: { size: 4 } });
    if (pr.s2) {
      tr.push({ x: t.height, y: err(pr.s2), name: name + ": Stage 2",
                mode: "lines+markers", line: { color: RED, width: 2.5, dash: "dot" },
                marker: { size: 4 } });
    }
    Plotly.react("cfg-plot", tr, {
      font: FONT, margin: { l: 70, r: 20, t: 10, b: 50 }, height: 360,
      paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
      xaxis: { title: "Tower height (m), base \u2192 top", range: [-3, 152],
               gridcolor: "#eee", zeroline: false },
      yaxis: { title: "Error vs full campaign (%)", gridcolor: "#eee", zeroline: false },
      legend: { orientation: "h", y: -0.28 }
    }, CFG);
    document.getElementById("cfg-plot-title").innerHTML =
      "Error along the <span class='tw-" + cfg.tower.toLowerCase() + "'>" +
      cfg.tower.toUpperCase() + "</span> tower with " + name +
      " (" + c.sims.toLocaleString("en-US") + " simulations)" +
      (retained ? "" : ", against the retained scheme (faint dashed)") +
      ". Above zero is conservative.";
    drawEns();
  }

  /* ---------- seeds ---------- */
  function drawSeeds() {
    var ns = [1, 2, 3, 4, 5, 6], tr = [], off = { Ref: -0.12, Opt1: 0, Opt2: 0.12 };
    ["Ref", "Opt1", "Opt2"].forEach(function (t) {
      var m = ns.map(function (n) { return D.seeds[n][t][0]; });
      tr.push({ x: ns.map(function (n) { return n + off[t]; }), y: m, name: t.toUpperCase(),
                mode: "lines+markers", line: { color: TCOL[t], width: 2 }, marker: { size: 7 },
                error_y: { type: "data", symmetric: false,
                           array: ns.map(function (n) { return D.seeds[n][t][2] - D.seeds[n][t][0]; }),
                           arrayminus: ns.map(function (n) { return D.seeds[n][t][0] - D.seeds[n][t][1]; }),
                           color: TCOL[t], thickness: 1.2, width: 3 },
                hovertemplate: "%{y:.2f}%<extra>" + t.toUpperCase() + "</extra>" });
    });
    Plotly.react("seed-plot", tr, {
      font: FONT, margin: { l: 60, r: 20, t: 10, b: 50 }, height: 330,
      paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
      xaxis: { title: "Seeds per bin (3×3 plane)", tickvals: ns },
      yaxis: { title: "Stage 1 MRE (%)", rangemode: "tozero", gridcolor: "#eee" },
      legend: { orientation: "h", y: -0.25 }
    }, CFG);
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
    var key = cfg.tower + " " + cfg.k + "x" + cfg.k + " " + cfg.ns, e = D.ensembles[key];
    var note = document.getElementById("ens-note");
    if (!e) {
      Plotly.purge("ens-plot");
      note.innerHTML = "No Stage 2 model was trained for this configuration. Models were trained for the retained 3×3 with six seeds on all towers, and for the sweep on <span class='tw-opt2'>OPT2</span>.";
      return;
    }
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
      annotations: [{ text: cfg.k + "×" + cfg.k + "<br>" + cfg.ns + " seeds",
                      showarrow: false, font: { size: 13 } }]
    }, CFG);
    note.innerHTML = "Members of the AutoGluon ensemble (<code>best</code> preset) for " +
      "<span class='tw-" + cfg.tower.toLowerCase() + "'>" + cfg.tower.toUpperCase() + "</span>, " +
      cfg.k + "×" + cfg.k + " with " + cfg.ns + " seeds. Gradient-boosted trees (CatBoost) carry most of the weight.";
  }

  /* ---------- tower geometry ---------- */
  function drawTowers() {
    var T = ["Ref", "Opt1", "Opt2"], tr = [];
    var DASH = { Ref: "solid", Opt1: "solid", Opt2: "solid" };
    T.forEach(function (t, q) {
      var h = D.towers[t].height, G = D.geometry[t];
      [["diameter_m", "x", "y", " m"], ["thickness_mm", "x2", "y2", " mm"]].forEach(function (a) {
        tr.push({ x: h, y: G[a[0]], xaxis: a[1], yaxis: a[2], name: t.toUpperCase(),
                  legendgroup: t, showlegend: a[0] === "diameter_m", mode: "lines",
                  line: { color: TCOL[t], width: 2.5, dash: DASH[t] },
                  hovertemplate: "%{x:.1f} m: %{y:.2f}" + a[3] + "<extra>" + t.toUpperCase() + "</extra>" });
      });
      tr.push({ x: h, y: D.towers[t].full, xaxis: "x3", yaxis: "y3", name: t.toUpperCase(),
                legendgroup: t, showlegend: false, mode: "lines",
                line: { color: TCOL[t], width: 2.5 },
                hovertemplate: "%{x:.1f} m: D = %{y:.3f}<extra>" + t.toUpperCase() + "</extra>" });
    });
    var ax = { title: "Height (m)", gridcolor: "#eee", zeroline: false, range: [-3, 152] };
    Plotly.react("tower-plot", tr, {
      font: FONT, margin: { l: 55, r: 15, t: 40, b: 50 }, height: 340,
      paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
      grid: { rows: 1, columns: 3, pattern: "independent" },
      xaxis: ax, xaxis2: ax, xaxis3: ax,
      yaxis: { title: "Outer diameter (m)", gridcolor: "#eee" },
      yaxis2: { title: "Wall thickness (mm)", gridcolor: "#eee" },
      yaxis3: { title: "Lifetime damage D (log)", type: "log", gridcolor: "#eee" },
      legend: { orientation: "h", x: 0.5, xanchor: "center", y: 1.18 }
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
    bindButtons("cfg-tower", "data-v", function (v) { cfg.tower = v; drawCfg(); });
    bindButtons("cfg-k", "data-v", function (v) { cfg.k = +v; drawCfg(); });
    bindButtons("cfg-ns", "data-v", function (v) { cfg.ns = +v; drawCfg(); });
    document.getElementById("family-n").addEventListener("input", drawFamily);
    drawProfile(); drawCfg(); drawSurr(); drawFamily(); drawTowers();
  });
})();
