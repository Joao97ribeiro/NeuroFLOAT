"""Stage 2: lifetime damage with the removed simulations reconstructed.

Combines the simulated damage of the retained simulations with the
surrogate predictions of the removed ones and compares the profile with
the full campaign and with Stage 1. Works with your own predictions
(scripts/predict) or with the released ones in results/predictions.

    python scripts/stage2/run.py --flagfile=scripts/stage2/config.cfg
"""

import json
import os

import pandas as pd
from absl import app, flags, logging

import neurofloat as nf

FLAGS = flags.FLAGS
flags.DEFINE_string("data_dir", "data", "FLOATBench folder.")
flags.DEFINE_list("runs", None,
                  "tower:plane:first_seed-last_seed:predictions.csv[.gz]")
flags.DEFINE_string("out_dir", "results/stage2", "Output folder.")


def main(_):
    os.makedirs(FLAGS.out_dir, exist_ok=True)
    out = {}
    cache = {}
    for run in FLAGS.runs:
        tower, plane, seeds, path = run.split(":")
        s0, s1 = (int(s) for s in seeds.split("-"))
        if tower not in cache:
            cache[tower] = nf.load_tower(FLAGS.data_dir, tower)
        df = cache[tower]
        ref = nf.reference_profile(df)
        mask = nf.reduced_mask(df, nf.WAVE_PRESETS[int(plane)],
                               range(s0, s1 + 1))
        p1 = nf.stage1_profile(df, mask)
        p2 = nf.stage2_profile(df, mask, pd.read_csv(path))
        e1, e2 = nf.errors(p1, ref), nf.errors(p2, ref)
        key = f"{tower} {plane}x{plane} S{s0}-S{s1}"
        out[key] = {
            "n_sim": int(mask.sum() // 30),
            "stage1": {"mre_pct": e1.mre_pct, "gov_error_pct": e1.gov_error_pct,
                       "n_under": e1.n_under},
            "stage2": {"mre_pct": e2.mre_pct, "gov_error_pct": e2.gov_error_pct,
                       "n_under": e2.n_under},
            "gov_section": e2.gov_section,
            "profile": {"height_m": df.groupby("section_id")
                        ["section_height_m"].first().tolist(),
                        "full": ref.tolist(), "stage1": p1.tolist(),
                        "stage2": p2.tolist()},
        }
        logging.info("%s: %d sims | Stage 1 MRE %.2f%%, gov %+.2f%% | "
                     "Stage 2 MRE %.2f%%, gov %+.2f%%", key,
                     out[key]["n_sim"], e1.mre_pct, e1.gov_error_pct,
                     e2.mre_pct, e2.gov_error_pct)
    path = os.path.join(FLAGS.out_dir, "stage2.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(out, f, indent=2)
    logging.info("wrote %s", path)


if __name__ == "__main__":
    app.run(main)
