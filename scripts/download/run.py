"""Download the FLOATBench tower campaigns used by NeuroFLOAT.

    python scripts/download/run.py --flagfile=scripts/download/config.cfg
"""

from absl import app, flags, logging
from huggingface_hub import snapshot_download

FLAGS = flags.FLAGS
flags.DEFINE_string("repo_id", "DeCoDELab/FLOATBench", "Hugging Face dataset.")
flags.DEFINE_string("revision", "15c3219", "Dataset revision of the paper.")
flags.DEFINE_list("towers", ["ref", "opt1", "opt2"], "Tower folders.")
flags.DEFINE_string("out_dir", "data", "Where to write <tower>/data.csv.")


def main(_):
    path = snapshot_download(repo_id=FLAGS.repo_id,
                             repo_type="dataset",
                             revision=FLAGS.revision,
                             allow_patterns=[f"{t}/data.csv"
                                             for t in FLAGS.towers],
                             local_dir=FLAGS.out_dir)
    logging.info("FLOATBench data in %s", path)


if __name__ == "__main__":
    app.run(main)
