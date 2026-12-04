"""Write the reduced-campaign split of one tower for Stage 2 training.

Train = the retained simulations (k x k wave plane, chosen seeds, all 22
wind speeds); test = every removed simulation. Columns are those of the
FLOATBench data.csv, so FLOATBench's trainer reads them directly.

    python scripts/split/run.py --flagfile=scripts/split/config.cfg --tower=Ref
"""

import os

from absl import app, flags, logging

import neurofloat as nf

FLAGS = flags.FLAGS
flags.DEFINE_string("data_dir", "data", "FLOATBench folder.")
flags.DEFINE_string("tower", "Ref", "Ref, Opt1 or Opt2.")
flags.DEFINE_integer("plane", 3, "k of the retained k x k wave plane.")
flags.DEFINE_list("seeds", ["1", "2", "3", "4", "5", "6"], "Seeds kept.")
flags.DEFINE_string("out_dir", "splits", "Output root.")


def main(_):
    df = nf.load_tower(FLAGS.data_dir, FLAGS.tower)
    seeds = [int(s) for s in FLAGS.seeds]
    mask = nf.reduced_mask(df, nf.WAVE_PRESETS[FLAGS.plane], seeds)
    name = f"{FLAGS.plane}x{FLAGS.plane}xS{min(seeds)}-S{max(seeds)}"
    out = os.path.join(FLAGS.out_dir, nf.TOWERS[FLAGS.tower], name)
    os.makedirs(out, exist_ok=True)
    df[mask].to_csv(os.path.join(out, "train_damage.csv"), index=False)
    df[~mask].to_csv(os.path.join(out, "test_damage.csv"), index=False)
    logging.info("%s %s: %d train rows (%d simulations), %d test rows -> %s",
                 FLAGS.tower, name, mask.sum(), mask.sum() // 30,
                 (~mask).sum(), out)


if __name__ == "__main__":
    app.run(main)
