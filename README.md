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

This repository will hold the reduced-campaign splits, the training of the
tower-specific models (Ref, Opt1 and Opt2, each on its own reduced campaign,
AutoGluon-Tabular 1.5.0 with fixed seeds) and the scripts that regenerate
every figure and table of the paper. The code is being added now.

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
