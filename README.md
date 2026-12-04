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

**NeuroFLOAT** extends [FLOAT](https://github.com/Joao97ribeiro/FLOAT) in two
stages to cut the time-domain fatigue campaign that each new floating
tower design needs.

- **Stage 1, probability-weighted reduction.** Keep all 22 wind speeds and
  six seeds, but only 3×3 of the 7×7 wave plane: 1,188 OpenFAST simulations
  per tower instead of 6,468 (5.4× fewer). At the governing section the
  lifetime damage stays within +0.42 to +0.57% of the full campaign, on the
  conservative side.
- **Stage 2, surrogate reconstruction.** An AutoGluon ensemble trained on the
  1,188 simulations predicts the removed wave states. It lowers the
  profile-average error to 0.43–0.48% and gives per-simulation predictions
  with a 90% interval.

With one full campaign to verify the budget, a family of two designs needs
1.7× fewer simulations, three designs 2.2× and five 2.9×.

<p align="center">
  <img src="docs/figures/overview.png" alt="NeuroFLOAT overview" width="900"/>
</p>

### Authors
- **João Alves Ribeiro** (corresponding; MIT, University of Porto, University of Aveiro)
- **Francisco Pimenta** (University of Porto)
- **Bruno Alves Ribeiro** (TU Delft & Brown University)
- **João Manuel R. S. Tavares** (University of Porto)
- **Sérgio M. O. Tavares** (University of Aveiro)
- **Faez Ahmed** (MIT)

## Data

The simulation campaigns are the FLOATBench datasets, on Hugging Face under
CC-BY-4.0 at
[`DeCoDELab/FLOATBench`](https://huggingface.co/datasets/DeCoDELab/FLOATBench)
(revision `15c3219`): three IEA 22 MW towers (Ref, Opt1, Opt2), 22 × 7 × 7
wind–wave conditions, six turbulence seeds and 30 tower sections.

## Code

```
neurofloat/            Stage 1 and Stage 2 lifetime-damage estimators
scripts/download/      FLOATBench campaigns from Hugging Face (revision 15c3219)
scripts/stage1/        Stage 1 sweep: k x k wave planes and seed subsets
scripts/split/         reduced-campaign train/test split of one tower
scripts/train/         Stage 2 surrogate (AutoGluon, via FLOATBench), one config per tower
scripts/predict/       predictions for the removed simulations
scripts/stage2/        Stage 2 lifetime damage, errors against the full campaign
results/predictions/   released predictions of the paper (best preset, 8 runs)
results/stage1, stage2 outputs of the two stages
```

Every script is driven by a `config.cfg` (absl `--flagfile`).

### Reproduce the paper numbers (CPU, a few minutes)

```bash
pip install -r requirements.txt
export PYTHONPATH=.
python scripts/download/run.py --flagfile=scripts/download/config.cfg
python scripts/stage1/run.py   --flagfile=scripts/stage1/config.cfg
python scripts/stage2/run.py   --flagfile=scripts/stage2/config.cfg
```

`stage2/run.py` uses the released predictions, so no training is needed.
Expected output at the retained scheme (3×3 wave plane, six seeds,
1,188 simulations):

| Tower | Stage 1 MRE | Stage 1 at governing section | Stage 2 MRE | Stage 2 at governing section |
|---|---|---|---|---|
| Ref  | 0.52% | +0.57% | 0.45% | −0.86% |
| Opt1 | 1.03% | +0.42% | 0.43% | −0.95% |
| Opt2 | 1.01% | +0.47% | 0.48% | −0.85% |

and on Opt2 the budget sweep (Stage 1 / Stage 2 MRE): 2×2×6 1.71 / 1.75%,
3×3×3 2.39 / 3.22%, 3×3×4 1.17 / 2.17%, 3×3×5 0.46 / 1.44%,
4×4×6 0.75 / 0.40%.

### Retrain the surrogates (GPU)

```bash
git clone https://github.com/Joao97ribeiro/FLOATBench ../FLOATBench
pip install -r ../FLOATBench/requirements.txt
export PYTHONPATH=.:../FLOATBench
python scripts/split/run.py   --flagfile=scripts/split/config.cfg --tower=Ref
python scripts/train/run.py   --flagfile=scripts/train/ref.cfg
python scripts/predict/run.py --flagfile=scripts/predict/config.cfg
```

Training uses AutoGluon-Tabular 1.5.0 (`best` preset, `zeroshot`
portfolio, 8 bagging folds, 4 h limit) with the train/validation split
fixed by `--random_state=42`. AutoGluon itself is not bit-reproducible, so
a retrained ensemble gives close but not identical numbers.

The simulations follow the FLOAT framework, whose code and tower model are
public at [Joao97ribeiro/FLOAT](https://github.com/Joao97ribeiro/FLOAT) and
[Joao97ribeiro/FLOAT-22-280-RWT-Semi](https://github.com/Joao97ribeiro/FLOAT-22-280-RWT-Semi).

## Related work

- **FLOAT**: fatigue-aware tower design optimisation for floating wind
  ([code](https://github.com/Joao97ribeiro/FLOAT)).
- **FLOATBench**: dataset and benchmark for tower fatigue prediction
  ([code](https://github.com/Joao97ribeiro/FLOATBench),
  [page](https://joao97ribeiro.github.io/FLOATBench/)).

## License

Code under the MIT license (see `LICENSE.txt`). Data under CC-BY-4.0.
