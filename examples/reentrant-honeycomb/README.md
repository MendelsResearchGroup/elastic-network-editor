# Does folding a honeycomb inward make it auxetic?

[Open the interactive study](https://mendelsresearchgroup.github.io/elastic-network-editor/?example=reentrant-honeycomb) · [Download the measurements](sweep.csv) · [Open the vector figure](sweep.svg)

The **empty angle** is the largest gap between consecutive bonds around a node, including the gap that crosses the end of a full turn. When it exceeds 180°, all the bonds point into the same half-plane. The editor calls such a node *re-entrant* and highlights the gap in amber. It counts nodes with at least three distinct neighbors, following the geometric criterion in [Reid et al., Fig. 4](https://pmc.ncbi.nlm.nih.gov/articles/PMC5816187/).

## Results

Under 3% horizontal compression, the 140° honeycomb grew **2.184% taller** and the 220° honeycomb became **3.473% shorter**. At 180° the response was close to zero and its sign varied across seeds. The strongest auxetic response among the 13 tested geometries occurred at **220°**. Folding further to 240° reduced the magnitude of the response, even though all 24 nodes remained re-entrant.

![Mean Poisson ratio against empty angle for 13 periodic honeycombs, with examples at 140°, 180° and 220°](sweep.svg)

| Initial gap | Re-entrant nodes | Mean height change | Mean ν | Range across seeds |
| ---: | ---: | ---: | ---: | ---: |
| 140° | 0/24 | +2.184% | +0.7280 | +0.7269 to +0.7293 |
| 180° | 0/24 | −0.00046% | −0.0002 | −0.0006 to +0.0002 |
| 190° | 24/24 | −1.965% | −0.6550 | −0.6554 to −0.6545 |
| 210° | 24/24 | −3.452% | −1.1508 | −1.1511 to −1.1504 |
| 220° | 24/24 | −3.473% | −1.1578 | −1.1583 to −1.1573 |
| 240° | 24/24 | −3.069% | −1.0230 | −1.0235 to −1.0223 |

At 220° the magnitude of the transverse strain exceeds the applied strain. This directional ratio describes the change in box dimensions under x loading. It does not establish an isotropic elastic constant.

## Repeat the experiment

1. Move **Honeycomb gap** to 140°, 180° or 220°, or click a point on the plot. Each setting rebuilds the same network with a new geometry and matching equilibrium bends.
2. Choose **Auxetic Compression** and **Simulate**. At the last frame, compare the transverse strain and Poisson ratio with [the row for seed 904297](sweep.csv). **Measurements** lets you download the time series. The reference plot averages three seeds.
3. Return to **Edit network**. Drag a node and follow its gap on the **Angle map**. A manual move keeps the specified rest lengths and bend angles, so minimization may relax the edit away. **Undo** restores the previous geometry and its reference point.

To repeat all 39 runs from the repository root with Node.js 22.18+ and the pinned dependencies, run

```sh
npm ci
node examples/reentrant-honeycomb/reproduce.mjs
node examples/reentrant-honeycomb/figure.mjs
```

The [simulation script](reproduce.mjs) writes one CSV row per run. It reads the box from the same step 300,000 frame as the browser's measurement export. The [plot script](figure.mjs) uses that CSV to regenerate the figure. Widths and heights are in reduced Lennard-Jones units. Strains in the CSV are fractions.

## Model and measurement

The [generator](../../src/honeycomb.ts) builds a two-dimensional periodic network of 24 unit masses, 36 harmonic springs and 48 harmonic bends. Six staggered columns each contain two vertical ribs. Vertical ribs have length 1.5 and inclined ribs have length 1. All springs use harmonic coefficient 10. For a gap g, the signed rib inclination is θ = (180° − g) / 2. The initial cell measures 6 cos θ by 4 (1.5 + sin θ). Each junction has two harmonic terms between its vertical and inclined ribs, both with coefficient 0.5 and rest angle 90° + θ. The displayed gap is a measurement of the geometry. It is never used as a harmonic rest angle.

The [editor's compression script](../../public/auxetic/compress.deformation) first minimizes the energy while relaxing both box lengths at zero target pressure. It then shortens the width by 3% over 300,000 steps of 0.01 at a strain rate of 10⁻⁵. The height responds at zero target transverse pressure. The Langevin temperature target is 10⁻⁷. At each gap, lammps.js 1.6.2 runs with seeds 904297, 904298 and 904299.

For each run, the [box measurement](../../src/poisson.ts) uses the relaxed width and height as references. The secant Poisson ratio is ν = −εᵧ / εₓ, with εₓ = (W − W₀) / W₀ and εᵧ = (H − H₀) / H₀. Negative ν means the height decreases under horizontal compression. The figure shows the arithmetic mean of the three final ratios at each gap. Lines connect sampled points.

## Limits

These results describe one periodic lattice, one loading direction and a finite strain. Varying the geometry also changes the cell aspect ratio, density and equilibrium bends. The spread across seeds measures sensitivity to the thermostat noise only. A count of re-entrant nodes alone cannot establish auxeticity. [Hagh and Thorpe](https://doi.org/10.1103/PhysRevB.98.100101) describe auxetic networks without re-entrant polygons.
