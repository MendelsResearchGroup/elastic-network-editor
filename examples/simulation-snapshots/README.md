# Reproduce the network and peptide snapshots

Use Node 24 and Python 3.12 with a virtual environment. Run these commands from the editor repository root.

```sh
npm ci
python -m pip install -r examples/simulation-snapshots/requirements.txt
node examples/simulation-snapshots/simulate.mjs
python examples/simulation-snapshots/plot.py
```

The scripts write the downloaded inputs, coordinate dumps, connectivity and `simulation-examples.png` to `examples/simulation-snapshots/output/`. The simulations use the two serial builds in lammps.js 1.6.2. Only the peptide input download needs internet access after installation.

## Panels a and b

The [rotating-squares benchmark](../rotating-squares/) uses 3% horizontal compression. For visibility the figure uses a separate 15% run at the same strain rate. The script changes the target strain in memory, captures the relaxed and final cells and checks the final step. The plot checks the strain and the opposite signs of the highlighted rotations (about +20° and −20°). It displays the cells at the same scale with periodic copies clipped to their boundaries. Diagonal braces remain in the simulation and are hidden in the plot.

To reproduce the **3% measurement**, run `node examples/rotating-squares/reproduce.mjs` separately. Its 3% endpoint check stays in place.

## Panel c

The script fetches [the LAMMPS peptide example](https://github.com/lammps/lammps/tree/stable_30Sep2026_update1/examples/peptide) and checks the SHA-256 digests of both input files. The Atomify serial build runs the full solvated system of 2,004 atoms for 300 steps. The plot uses unwrapped coordinates of the peptide and the bonds from the input. Water and hydrogen atoms are hidden. The peptide has its own scale.
