"""Predict the removed simulations of a tower with a trained surrogate.

Writes ``predictions.csv`` (sim_id, section_id, predicted_damage) for
scripts/stage2/run.py. Uses FLOATBench's predictor (on PYTHONPATH).

    python scripts/predict/run.py --flagfile=scripts/predict/config.cfg
"""

import os

import pandas as pd
from absl import app, flags, logging

from floatbench import AGDamagePredictor

FLAGS = flags.FLAGS
flags.DEFINE_string("test_csv", None, "Removed simulations (split step).")
flags.DEFINE_string("model_cfg_path", None, "autogluon_meta.json of the run.")
flags.DEFINE_string("model_name", "WeightedEnsemble_L2", "Model to use.")
flags.DEFINE_string("out_csv", None, "Predictions CSV.")


def main(_):
    df = pd.read_csv(FLAGS.test_csv, low_memory=False)
    out_dir = os.path.dirname(FLAGS.out_csv) or "."
    pred = AGDamagePredictor(model_cfg_path=FLAGS.model_cfg_path,
                             model_name=FLAGS.model_name,
                             output_dir=out_dir)
    df["predicted_damage"] = pred.predict(df, save_csv=False)
    df[["sim_id", "section_id", "predicted_damage"]].to_csv(FLAGS.out_csv,
                                                             index=False)
    logging.info("wrote %s", FLAGS.out_csv)


if __name__ == "__main__":
    app.run(main)
