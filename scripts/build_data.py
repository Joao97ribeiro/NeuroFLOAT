"""Build static/js/data.js for the NeuroFLOAT page from the paper outputs.

Usage: python scripts/build_data.py --paper_dir=<neurofloat-paper> --out=static/js/data.js
Reads _propagation_towers.json (per-section lifetime damage of the full
campaign, Stage 1 and Stage 2, governing section, Opt2 budget sweep) and
notes/revision_E/stratified_quadrature.json (Stage 1 MRE per k x k plane).
"""
import argparse
import json
import os

TOWERS = ["Ref", "Opt1", "Opt2"]

# Numbers copied from the paper tables (kept here so the page and the paper
# share one source): tab:app_spline (k, Ns, sims, bilinear MRE, e_gov, n_-,
# Stage 1 MRE, Stage 2 MRE or None), tab:seed_budget (mean, best, worst),
# tab:app_gp (GP, Stage 2, bilinear; profile MRE and e_gov), and the
# WeightedEnsemble_L2 members of the `best` preset (stage2_metrics.ENSEMBLES).
CONFIGS = {
    "Ref": [(3, 3, 594, 2.34, 2.87, 5, 2.48, None),
            (3, 4, 792, 1.09, 1.12, 5, 1.22, None),
            (3, 5, 990, 0.03, -0.00, 16, 0.22, None),
            (3, 6, 1188, 0.28, 0.29, 0, 0.52, 0.45),
            (2, 6, 528, 0.38, -0.41, 30, 0.54, None),
            (4, 6, 2112, 0.23, 0.28, 0, 0.37, None),
            (5, 6, 3300, 0.01, -0.01, 21, 0.23, None)],
    "Opt1": [(3, 3, 594, 2.05, -3.58, 8, 2.40, None),
             (3, 4, 792, 1.50, -3.52, 29, 1.19, None),
             (3, 5, 990, 0.63, -0.91, 28, 0.51, None),
             (3, 6, 1188, 0.52, 0.29, 0, 1.03, 0.43),
             (2, 6, 528, 1.08, -0.71, 30, 1.60, None),
             (4, 6, 2112, 0.47, 0.10, 0, 0.69, None),
             (5, 6, 3300, 0.14, 0.09, 23, 0.40, None)],
    "Opt2": [(3, 3, 594, 1.98, -3.69, 8, 2.39, 3.22),
             (3, 4, 792, 1.45, -3.82, 28, 1.17, 2.17),
             (3, 5, 990, 0.61, -1.18, 28, 0.46, 1.44),
             (3, 6, 1188, 0.43, 0.26, 0, 1.01, 0.48),
             (2, 6, 528, 1.22, -0.78, 30, 1.71, 1.75),
             (4, 6, 2112, 0.49, 0.14, 0, 0.75, 0.40),
             (5, 6, 3300, 0.12, 0.11, 22, 0.48, None)],
}
SEEDS = {  # Ns -> tower -> (mean, best, worst), 3x3 plane
    1: {"Ref": (4.34, 2.01, 8.70), "Opt1": (5.17, 3.39, 8.48), "Opt2": (5.32, 3.23, 8.03)},
    2: {"Ref": (2.61, 0.30, 5.61), "Opt1": (3.23, 0.22, 6.13), "Opt2": (3.19, 0.76, 6.38)},
    3: {"Ref": (1.94, 0.29, 4.41), "Opt1": (2.31, 0.63, 5.01), "Opt2": (2.28, 0.47, 5.19)},
    4: {"Ref": (1.42, 0.62, 2.73), "Opt1": (1.69, 0.34, 4.60), "Opt2": (1.74, 0.41, 4.70)},
    5: {"Ref": (0.95, 0.22, 1.70), "Opt1": (1.18, 0.30, 2.93), "Opt2": (1.16, 0.06, 2.82)},
    6: {"Ref": (0.52, 0.52, 0.52), "Opt1": (1.03, 1.03, 1.03), "Opt2": (1.01, 1.01, 1.01)},
}
SURROGATES = {  # tower -> {method: (profile MRE %, e_gov %)}
    "Ref": {"GP": (1.58, -1.51), "Stage 2": (0.45, -0.86), "Bilinear": (0.28, 0.29)},
    "Opt1": {"GP": (2.60, -2.01), "Stage 2": (0.43, -0.95), "Bilinear": (0.52, 0.29)},
    "Opt2": {"GP": (2.43, -2.09), "Stage 2": (0.48, -0.85), "Bilinear": (0.43, 0.26)},
}
ENSEMBLES = {  # members of the Stage 2 ensemble, `best` preset
    "Ref 3x3 6": {"CatBoost": 4 / 9, "NeuralNetTorch": 2 / 9, "LightGBM": 2 / 9, "RandomForest": 1 / 9},
    "Opt1 3x3 6": {"CatBoost": 9 / 13, "LightGBM": 3 / 13, "RandomForest": 1 / 13},
    "Opt2 3x3 6": {"CatBoost": 5 / 6, "RandomForest": 1 / 6},
    "Opt2 3x3 3": {"CatBoost": .80, "NeuralNetTorch": .20},
    "Opt2 3x3 4": {"CatBoost": 1.0},
    "Opt2 3x3 5": {"CatBoost": .92, "NeuralNetTorch": .08},
    "Opt2 2x2 6": {"XGBoost": .40, "LightGBM": .60},
    "Opt2 4x4 6": {"CatBoost": 2 / 3, "NeuralNetTorch": 1 / 6, "XGBoost": 1 / 6},
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--paper_dir", required=True)
    ap.add_argument("--out", default="static/js/data.js")
    ap.add_argument("--cfg_profiles", required=True,
                    help="Stage 1/2 profiles per configuration, from the "
                    "NeuroFLOAT repo (neurofloat.stage1_profile and "
                    "results/stage2/stage2.json)")
    ap.add_argument("--geometry", required=True,
                    help="Outer diameter and wall thickness per section, "
                    "from the FLOATBench section columns")
    a = ap.parse_args()
    prop = json.load(open(os.path.join(a.paper_dir, "_propagation_towers.json")))
    quad = json.load(open(os.path.join(a.paper_dir, "notes", "revision_E",
                                       "stratified_quadrature.json")))
    towers = {}
    for t in TOWERS:
        tw = prop["towers"][t]
        ps = tw["per_section"]
        towers[t] = {
            "height": [round(s["height_m"], 3) for s in ps],
            "full": [s["d_full"] for s in ps],
            "stage1": [s["d_physics"] for s in ps],
            "stage2": [s["d_ai"] for s in ps],
            "gov": tw["governing_section"]["index_0based"],
            "stage1_mre_k": [quad["presets"][str(k)]["towers"][t]["uniform"]
                             ["mre_pct"] for k in range(1, 8)],
        }
    sweep = [{"config": s["config"], "sims": s["train_sims"],
              "mre": s["best"]} for s in prop["sweep_opt2"]]
    data = {"towers": towers, "sweep_opt2": sweep,
            "full_sims": 6468, "reduced_sims": 1188,
            "configs": {t: [dict(zip(["k", "ns", "sims", "bil", "bil_gov",
                                      "bil_neg", "s1", "s2"], c))
                            for c in CONFIGS[t]] for t in TOWERS},
            "seeds": SEEDS, "surrogates": SURROGATES,
            "ensembles": ENSEMBLES,
            "cfg_profiles": json.load(open(a.cfg_profiles)),
            "geometry": json.load(open(a.geometry))}
    with open(a.out, "w", encoding="utf-8") as f:
        f.write("window.NF_DATA = " + json.dumps(data, separators=(",", ":"))
                + ";\n")
    print("wrote", a.out)


if __name__ == "__main__":
    main()
