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


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--paper_dir", required=True)
    ap.add_argument("--out", default="static/js/data.js")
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
            "full_sims": 6468, "reduced_sims": 1188}
    with open(a.out, "w", encoding="utf-8") as f:
        f.write("window.NF_DATA = " + json.dumps(data, separators=(",", ":"))
                + ";\n")
    print("wrote", a.out)


if __name__ == "__main__":
    main()
