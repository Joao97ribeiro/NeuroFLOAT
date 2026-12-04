"""Stage 1: probability-weighted reduction of the wave plane and seeds.

For every tower, computes the lifetime-damage profile of each k x k wave
plane (six seeds) and of the 3 x 3 plane with every subset of N_s seeds,
and compares it with the full campaign. Reproduces the Stage 1 numbers of
the paper (tab:stage1_budget, tab:seed_budget and the Stage 1 errors at
the governing section).

    python scripts/stage1/run.py --flagfile=scripts/stage1/config.cfg
"""

import itertools
import json
import os

import numpy as np
from absl import app, flags, logging

import neurofloat as nf

FLAGS = flags.FLAGS
flags.DEFINE_string("data_dir", "data", "FLOATBench folder (download step).")
flags.DEFINE_list("towers", ["Ref", "Opt1", "Opt2"], "Towers.")
flags.DEFINE_list("planes", ["1", "2", "3", "4", "5", "6", "7"],
                  "k of the k x k wave planes (six seeds).")
flags.DEFINE_integer("seed_plane", 3, "Plane of the seed-subset sweep.")
flags.DEFINE_string("out_dir", "results/stage1", "Output folder.")


def main(_):
    os.makedirs(FLAGS.out_dir, exist_ok=True)
    out = {}
    for tower in FLAGS.towers:
        df = nf.load_tower(FLAGS.data_dir, tower)
        ref = nf.reference_profile(df)
        res = {"planes": {}, "seeds": {}}
        for k in map(int, FLAGS.planes):
            mask = nf.reduced_mask(df, nf.WAVE_PRESETS[k])
            e = nf.errors(nf.stage1_profile(df, mask), ref)
            res["planes"][k] = {
                "n_sim": int(mask.sum() // 30),
                "mre_pct": e.mre_pct,
                "gov_section": e.gov_section,
                "gov_error_pct": e.gov_error_pct,
                "n_under": e.n_under
            }
            logging.info("%s %dx%d: %d sims, MRE %.2f%%, gov %+.2f%%, "
                         "%d/30 under", tower, k, k, res["planes"][k]["n_sim"],
                         e.mre_pct, e.gov_error_pct, e.n_under)
        ranks = nf.WAVE_PRESETS[FLAGS.seed_plane]
        for n_s in range(1, 7):
            mres = []
            for seeds in itertools.combinations(range(1, 7), n_s):
                mask = nf.reduced_mask(df, ranks, seeds)
                mres.append(nf.errors(nf.stage1_profile(df, mask), ref).mre_pct)
            res["seeds"][n_s] = {
                "mean_pct": float(np.mean(mres)),
                "best_pct": float(np.min(mres)),
                "worst_pct": float(np.max(mres)),
                "n_subsets": len(mres)
            }
            logging.info("%s %dx%d, %d seeds: mean %.2f%% (%.2f-%.2f)", tower,
                         FLAGS.seed_plane, FLAGS.seed_plane, n_s,
                         np.mean(mres), np.min(mres), np.max(mres))
        out[tower] = res
    path = os.path.join(FLAGS.out_dir, "stage1.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(out, f, indent=2)
    logging.info("wrote %s", path)


if __name__ == "__main__":
    app.run(main)
