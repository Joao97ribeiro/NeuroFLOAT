"""Lifetime-damage profiles of the full, Stage 1 and Stage 2 campaigns.

Lifetime damage of section j: D_j = sum over simulations of
damage x damage_weight.

Stage 1 keeps all wind speeds, a subset of the 7 x 7 wave ranks and a
subset of the six seeds. Each wind-speed bin is rescaled by
N_total / N_kept, so every retained simulation takes the probability of
the simulations it replaces (uniform renormalisation).

Stage 2 keeps the simulated damage of the retained simulations and adds
the surrogate prediction for every removed one, with its own weight.
"""

from dataclasses import dataclass, field
from typing import Iterable, Optional

import numpy as np
import pandas as pd

# Retained wave ranks of the k x k plane (same ranks on Hs and Tp).
WAVE_PRESETS = {
    1: (3,),
    2: (1, 4),
    3: (0, 3, 6),
    4: (0, 2, 4, 6),
    5: (0, 1, 3, 5, 6),
    6: (0, 1, 2, 3, 5, 6),
    7: (0, 1, 2, 3, 4, 5, 6),
}


def reduced_mask(df: pd.DataFrame,
                 ranks: Iterable[int],
                 seeds: Optional[Iterable[int]] = None) -> pd.Series:
    """Rows of the reduced campaign: the k x k wave plane and the seeds."""
    ranks = list(ranks)
    mask = df["hs_rank"].isin(ranks) & df["tp_rank"].isin(ranks)
    if seeds is not None:
        mask &= df["wind_seed_id"].isin(list(seeds))
    return mask


def reference_profile(df: pd.DataFrame) -> pd.Series:
    """Lifetime damage per section of the full campaign."""
    return (df["damage"] * df["damage_weight"]).groupby(
        df["section_id"]).sum()


def stage1_profile(df: pd.DataFrame, mask: pd.Series) -> pd.Series:
    """Stage 1: retained simulations, renormalised per wind-speed bin."""
    n_total = df.groupby("wind_speed").size()
    sub = df[mask]
    scale = (n_total / sub.groupby("wind_speed").size()).rename("scale")
    sub = sub.join(scale, on="wind_speed")
    return (sub["damage"] * sub["damage_weight"] * sub["scale"]).groupby(
        sub["section_id"]).sum()


def stage2_profile(df: pd.DataFrame, mask: pd.Series,
                   predictions: pd.DataFrame) -> pd.Series:
    """Stage 2: simulated damage where kept, predicted damage elsewhere.

    Args:
        df: Full campaign (``load_tower``).
        mask: Retained rows (``reduced_mask``).
        predictions: Columns ``sim_id``, ``section_id`` and
            ``predicted_damage`` for every removed row.
    """
    kept = df[mask]
    removed = df[~mask].merge(
        predictions[["sim_id", "section_id", "predicted_damage"]],
        on=["sim_id", "section_id"],
        how="left")
    if removed["predicted_damage"].isna().any():
        raise ValueError("Missing predictions for "
                         f"{removed['predicted_damage'].isna().sum()} rows.")
    d_kept = (kept["damage"] * kept["damage_weight"]).groupby(
        kept["section_id"]).sum()
    d_pred = (removed["predicted_damage"] * removed["damage_weight"]).groupby(
        removed["section_id"]).sum()
    return d_kept.add(d_pred, fill_value=0.0)


@dataclass
class CampaignErrors:
    """Errors of an estimated profile against the full campaign.

    Attributes:
        mre_pct: Lifetime-damage MRE averaged over the 30 sections (%).
        gov_section: Governing section (1 = base, 30 = top).
        gov_error_pct: Signed error at the governing section (%); positive
            is conservative.
        n_under: Number of sections that under-predict.
        signed_pct: Signed error of every section (%).
    """
    mre_pct: float
    gov_section: int
    gov_error_pct: float
    n_under: int
    signed_pct: np.ndarray = field(repr=False)

    def __str__(self) -> str:
        return (f"MRE {self.mre_pct:.2f}%, governing section "
                f"{self.gov_section} {self.gov_error_pct:+.2f}%, "
                f"{self.n_under}/30 sections under-predicted")


def errors(estimate: pd.Series, reference: pd.Series) -> CampaignErrors:
    """Compares an estimated lifetime-damage profile with the full one."""
    signed = (estimate.reindex(reference.index) - reference) / reference * 100
    gov = int(reference.idxmax())
    return CampaignErrors(mre_pct=float(signed.abs().mean()),
                          gov_section=gov,
                          gov_error_pct=float(signed.loc[gov]),
                          n_under=int((signed < 0).sum()),
                          signed_pct=signed.values)
