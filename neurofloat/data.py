"""Load a FLOATBench tower and add the wave ranks used by NeuroFLOAT."""

import os

import pandas as pd

# Tower names as in the paper and as folders of the FLOATBench dataset.
TOWERS = {"Ref": "ref", "Opt1": "opt1", "Opt2": "opt2"}


def add_wave_ranks(df: pd.DataFrame) -> pd.DataFrame:
    """Adds the 0-based ranks of Hs and Tp inside each wind-speed bin.

    The campaign samples seven Hs per wind speed and seven Tp per Hs, so
    the ranks run from 0 to 6 on both axes.
    """
    df = df.copy()
    df["hs_rank"] = (df.groupby("wind_speed")["wave_hs"].rank(
        method="dense").astype(int) - 1)
    df["tp_rank"] = (df.groupby(["wind_speed", "hs_rank"])["wave_tp"].rank(
        method="dense").astype(int) - 1)
    return df


def load_tower(data_dir: str, tower: str) -> pd.DataFrame:
    """Reads ``<data_dir>/<tower>/data.csv`` of FLOATBench and adds ranks.

    Args:
        data_dir: Folder with the FLOATBench tower folders (ref, opt1, opt2).
        tower: "Ref", "Opt1" or "Opt2" (or the folder name).

    Returns:
        One row per (simulation, section) with ``damage``,
        ``damage_weight`` (expected number of 600 s windows in 25 years),
        ``hs_rank`` and ``tp_rank``.
    """
    folder = TOWERS.get(tower, tower)
    df = pd.read_csv(os.path.join(data_dir, folder, "data.csv"),
                     low_memory=False)
    return add_wave_ranks(df)
