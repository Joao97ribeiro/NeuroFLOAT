<p align="center">
  <img src="docs/figures/logo.png" alt="NeuroFLOAT" width="500"/>
</p>

# NeuroFLOAT: Probability-Weighted Simulation Reduction and Surrogate Reconstruction for Floating Offshore Wind Turbine Tower Fatigue

<p align="center">
  <a href="https://joao97ribeiro.github.io/NeuroFLOAT/">
    <img src="https://img.shields.io/badge/project-page-2c5282.svg">
  </a>
  <a href="https://huggingface.co/datasets/DeCoDELab/FLOATBench">
    <img src="https://img.shields.io/badge/dataset-DeCoDELab%2FFLOATBench-ffcc00.svg?logo=huggingface&logoColor=white">
  </a>
  <a href="https://opensource.org/licenses/MIT">
    <img src="https://img.shields.io/badge/code--license-MIT-blue.svg">
  </a>
</p>

<p align="center"><strong>Check the fatigue of a new floating tower design with 1,188 OpenFAST simulations instead of 6,468.</strong></p>

**NeuroFLOAT** extends [FLOAT](https://github.com/Joao97ribeiro/FLOAT), our
fatigue-aware tower design framework, in two stages:

| | What it does | Result on three IEA 22 MW towers |
|---|---|---|
| **Stage 1**<br>probability-weighted reduction | Keeps all 22 wind speeds and six seeds, but only 3×3 of the 7×7 wave plane, and gives each retained simulation the probability of those it replaces. | 1,188 simulations instead of 6,468 (**5.4× fewer**). Damage at the governing section +0.42 to +0.57%, on the safe side. |
| **Stage 2**<br>surrogate reconstruction | Trains an AutoGluon ensemble on those 1,188 simulations and predicts every removed one. | Profile-average error **0.43–0.48%**, with a prediction and a 90% interval for each simulation. |

With one full campaign to verify the budget, a family of two designs needs
**1.7×** fewer simulations, three designs **2.2×** and five **2.9×**.

<p align="center">
  <img src="docs/figures/overview.png" alt="NeuroFLOAT overview" width="900"/>
</p>

<p align="center">
  <a href="https://joao97ribeiro.github.io/NeuroFLOAT/#video">
    <img src="docs/figures/video_thumb.jpg" alt="Watch the NeuroFLOAT explainer video" width="640"/>
  </a>
  <br><em>Watch the explainer video (under three minutes)</em>
</p>

### Authors
- **João Alves Ribeiro** (corresponding; MIT, University of Porto, University of Aveiro)
- **Francisco Pimenta** (University of Porto)
- **Bruno Alves Ribeiro** (TU Delft & Brown University)
- **João Manuel R. S. Tavares** (University of Porto)
- **Sérgio M. O. Tavares** (University of Aveiro)
- **Faez Ahmed** (MIT)

---

## Contents

1. [Quick start: reproduce the paper numbers](#quick-start-reproduce-the-paper-numbers)
2. [Install](#install)
3. [What's in this repo](#whats-in-this-repo)
4. [Use it on a campaign](#use-it-on-a-campaign)
5. [Retrain the surrogates](#retrain-the-surrogates)
6. [Data](#data)
7. [Related work](#related-work)

---

## Quick start: reproduce the paper numbers

Runs on a CPU in a few minutes, without training: Stage 2 uses the
predictions released in [`results/predictions/`](./results/predictions).

```bash
git clone https://github.com/Joao97ribeiro/NeuroFLOAT
cd NeuroFLOAT
pip install -r requirements.txt
export PYTHONPATH=.

python scripts/download/run.py --flagfile=scripts/download/config.cfg   # FLOATBench data (~110 MB)
python scripts/stage1/run.py   --flagfile=scripts/stage1/config.cfg     # Stage 1
python scripts/stage2/run.py   --flagfile=scripts/stage2/config.cfg     # Stage 2
```

Expected output at the retained scheme (3×3 wave plane, six seeds,
1,188 simulations per tower). MRE is the lifetime-damage error averaged
over the 30 sections; "gov." is the signed error at the most damaged
section (positive = conservative).

| Tower | Stage 1 MRE | Stage 1 gov. | Stage 2 MRE | Stage 2 gov. |
|---|---|---|---|---|
| Ref  | 0.52% | +0.57% | 0.45% | −0.86% |
| Opt1 | 1.03% | +0.42% | 0.43% | −0.95% |
| Opt2 | 1.01% | +0.47% | 0.48% | −0.85% |

Budget sweep on Opt2 (MRE, Stage 1 / Stage 2):

| Wave plane × seeds | Simulations | Stage 1 | Stage 2 |
|---|---|---|---|
| 2×2 × 6 | 528   | 1.71% | 1.75% |
| 3×3 × 3 | 594   | 2.39% | 3.22% |
| 3×3 × 4 | 792   | 1.17% | 2.17% |
| 3×3 × 5 | 990   | 0.46% | 1.44% |
| **3×3 × 6** | **1,188** | **1.01%** | **0.48%** |
| 4×4 × 6 | 2,112 | 0.75% | 0.40% |

`scripts/stage1/run.py` also writes every k×k plane (1×1 to 7×7) and the
mean, best and worst subset of 1 to 6 seeds for each tower.
Outputs: `results/stage1/stage1.json` and `results/stage2/stage2.json`
(errors plus the three lifetime-damage profiles per run).

## Install

```bash
pip install -r requirements.txt        # Stage 1, Stage 2 and the quick start
```

Training and prediction ([Retrain the surrogates](#retrain-the-surrogates))
also need AutoGluon-Tabular 1.5.0 and a GPU; they reuse the trainer of
[FLOATBench](https://github.com/Joao97ribeiro/FLOATBench), installed with
its own `requirements.txt`.

## What's in this repo

```
neurofloat/              Python package
  data.py                  load a FLOATBench tower, add the Hs and Tp ranks
  campaign.py              full, Stage 1 and Stage 2 lifetime-damage profiles and errors
scripts/                 one folder per step, each with run.py + config.cfg
  download/                FLOATBench data from Hugging Face (revision 15c3219)
  stage1/                  Stage 1 for every wave plane and seed subset
  split/                   reduced-campaign train/test CSVs of one tower
  train/                   Stage 2 surrogate, one config per tower
  predict/                 predictions for the removed simulations
  stage2/                  Stage 2 lifetime damage and errors
results/
  predictions/             predictions of the 8 surrogates of the paper (best preset)
  stage1/, stage2/         outputs of the quick start
docs/figures/            logo and overview figure
```

Every script reads its options from a `config.cfg`
(`--flagfile=...`); any option can be overridden on the command line,
e.g. `--towers=Opt2`.

## Use it on a campaign

The package works on any table with one row per (simulation, section) and
the columns `sim_id`, `section_id`, `wind_speed`, `wave_hs`, `wave_tp`,
`wind_seed_id`, `damage` and `damage_weight` (the FLOATBench schema).

```python
import pandas as pd
import neurofloat as nf

df   = nf.load_tower("data", "Opt2")                    # full campaign
ref  = nf.reference_profile(df)                         # lifetime damage per section

keep = nf.reduced_mask(df, nf.WAVE_PRESETS[3], seeds=range(1, 7))   # 3x3, six seeds
s1   = nf.stage1_profile(df, keep)                      # Stage 1
print(nf.errors(s1, ref))   # MRE 1.01%, governing section 29 +0.47%, 0/30 sections under-predicted

preds = pd.read_csv("results/predictions/opt2_3x3xS1-S6.csv.gz")
s2   = nf.stage2_profile(df, keep, preds)               # Stage 2
print(nf.errors(s2, ref))   # MRE 0.48%, governing section 29 -0.85%, 30/30 sections under-predicted
```

- **Stage 1** sums `damage × damage_weight` over the retained simulations
  and rescales each wind-speed bin by N<sub>total</sub>/N<sub>kept</sub>.
- **Stage 2** keeps the simulated damage of the retained simulations and
  adds the predicted damage of every removed one with its own weight.

For a new design family, first run the full campaign on one tower and
check the budget with `scripts/stage1`; the 3×3 plane is not guaranteed to
transfer to other families.

## Retrain the surrogates

```bash
git clone https://github.com/Joao97ribeiro/FLOATBench ../FLOATBench
pip install -r ../FLOATBench/requirements.txt
export PYTHONPATH=.:../FLOATBench

python scripts/split/run.py   --flagfile=scripts/split/config.cfg --tower=Ref   # splits/ref/3x3xS1-S6/
python scripts/train/run.py   --flagfile=scripts/train/ref.cfg                  # models/ref/3x3xS1-S6/best/
python scripts/predict/run.py --flagfile=scripts/predict/config.cfg             # predictions/ref_3x3xS1-S6.csv
```

Then point `--runs` of `scripts/stage2/config.cfg` to the new predictions.
Repeat with `opt1.cfg` and `opt2.cfg` for the other towers.

Settings of the paper: target D<sup>1/3</sup>; inputs mean and standard
deviation of the wind speed, H<sub>s</sub>, T<sub>p</sub>, and section
height, radius and thickness; AutoGluon `best` preset with the `zeroshot`
portfolio, 8 bagging folds, 4 h limit; 20% of the simulations for
validation, split with `--random_state=42`. AutoGluon is not bit-for-bit
reproducible, so a retrained ensemble gives close but not identical
numbers; the released predictions give the exact ones.

## Data

The simulation campaigns are the
[FLOATBench](https://huggingface.co/datasets/DeCoDELab/FLOATBench) datasets
(CC-BY-4.0, revision `15c3219`): three IEA 22 MW towers on the same
semi-submersible (Ref, Opt1, Opt2), 22 wind speeds × 7 H<sub>s</sub> ×
7 T<sub>p</sub>, six turbulence seeds and 30 tower sections, run in
OpenFAST under DLC 1.2. The simulations follow the FLOAT framework, whose
code and tower model are public at
[Joao97ribeiro/FLOAT](https://github.com/Joao97ribeiro/FLOAT) and
[Joao97ribeiro/FLOAT-22-280-RWT-Semi](https://github.com/Joao97ribeiro/FLOAT-22-280-RWT-Semi).

## Related work

- **FLOAT**: fatigue-aware tower design optimisation for floating wind
  ([code](https://github.com/Joao97ribeiro/FLOAT),
  [page](https://joao97ribeiro.github.io/FLOAT/)).
- **FLOATBench**: dataset and benchmark of tabular surrogates for tower
  fatigue on the same three towers
  ([code](https://github.com/Joao97ribeiro/FLOATBench),
  [page](https://joao97ribeiro.github.io/FLOATBench/)).

## License

Code under the MIT license (see [`LICENSE.txt`](./LICENSE.txt)). Data under CC-BY-4.0.
