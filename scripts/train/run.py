"""Train the Stage 2 surrogate of one tower on its reduced campaign.

Uses the AutoGluon trainer of FLOATBench (https://github.com/Joao97ribeiro/
FLOATBench); put that repository on PYTHONPATH. Target: D^(1/3) per
realisation; inputs: wind, waves and section geometry.

    python scripts/train/run.py --flagfile=scripts/train/ref.cfg
"""

import pandas as pd
from absl import app, flags, logging

from floatbench import AGDamageTrainer
from floatbench import data

FLAGS = flags.FLAGS
flags.DEFINE_string("train_csv", None, "Reduced-campaign train CSV.")
flags.DEFINE_float("valid_size", 0.2, "Validation share (by sim_id).")
flags.DEFINE_integer("random_state", 42, "Seed of the train/valid split.")
flags.DEFINE_list("features", None, "Feature columns.")
flags.DEFINE_boolean("target_transform_to_del", True, "Train on D^(1/3).")
flags.DEFINE_string("eval_metric", "root_mean_squared_error", "Metric.")
flags.DEFINE_string("presets", "best", "AutoGluon preset.")
flags.DEFINE_string("hyperparameters", "zeroshot", "AutoGluon portfolio.")
flags.DEFINE_integer("time_limit", 14400, "Seconds.")
flags.DEFINE_integer("num_cpus", 24, "CPUs.")
flags.DEFINE_integer("num_gpus", 1, "GPUs.")
flags.DEFINE_integer("num_bag_folds", 8, "Bagging folds.")
flags.DEFINE_integer("num_cpus_per_fold", 12, "CPUs per fold.")
flags.DEFINE_integer("num_gpus_per_fold", 1, "GPUs per fold.")
flags.DEFINE_string("output_dir", None, "Model folder.")


def main(_):
    df_train = data.ensure_section_name(
        pd.read_csv(FLAGS.train_csv, low_memory=False))
    trainer = AGDamageTrainer(
        features=FLAGS.features,
        target="damage",
        output_dir=FLAGS.output_dir,
        model_params={
            "eval_metric": FLAGS.eval_metric,
            "presets": FLAGS.presets,
            "time_limit": FLAGS.time_limit,
            "hyperparameters": FLAGS.hyperparameters,
            "num_cpus": FLAGS.num_cpus,
            "num_gpus": FLAGS.num_gpus,
            "num_bag_folds": FLAGS.num_bag_folds,
            "num_cpus_per_fold": FLAGS.num_cpus_per_fold,
            "num_gpus_per_fold": FLAGS.num_gpus_per_fold,
        },
        random_state=FLAGS.random_state,
        target_transform_to_del=FLAGS.target_transform_to_del,
    )
    trainer.train(df_train, None, valid_size=FLAGS.valid_size, df_test=None)
    logging.info("model saved in %s", FLAGS.output_dir)


if __name__ == "__main__":
    app.run(main)
