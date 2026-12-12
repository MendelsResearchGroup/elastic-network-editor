# Testing spring stiffness in a hand-designed elastic network

## Research question

Can selectively softening four springs in a diamond-shaped motif make it narrow when compressed? The [original drawing](original-network.lmp) is the 16-atom, 32-spring network previously shown on the editor's homepage. It started as an exploratory design for auxeticity. Most springs have harmonic coefficient 1. Bonds 5 and 16 have coefficient 0.5, and bonds 19 and 26 have coefficient 0.3. The file captures the current editor's export of that drawing, including 108 automatically generated bending terms.

Grima and Evans showed that a periodic array of rigid squares connected by freely rotating corner hinges has a Poisson ratio of −1. Later work on semi-rigid squares showed that the response depends on the rigidity of the squares and the loading direction. The diamond motif gives us a reason to test how its connectivity and spring coefficients affect deformation. [Grima and Evans (2000)](https://jngrima.com/wp-content/uploads/2017/11/grima-evans-2000-auxetic-behavior-from-rotating-squares.pdf) · [Grima et al. (2007)](https://doi.org/10.1002/pssb.200572706)

## Follow-up comparison

The original drawing has no springs crossing its initial cell boundaries, so the cell dimensions in the standard editor run do not measure the dimensions of the motif. We ran a separate finite-network test with lammps.js 1.6.2. We compressed the left and right pairs of outer atoms by 3% horizontally and minimized with their horizontal positions fixed and vertical positions free. We measured the change in mean vertical separation between the top and bottom pairs of atoms.

| Spring coefficients on bonds 5 and 16 / 19 and 26 | Transverse strain at 3% compression | Apparent secant Poisson ratio |
| --- | ---: | ---: |
| Uniform 1 / 1 | +1.395% | +0.465 |
| Original 0.5 / 0.3 | +1.763% | +0.588 |
| Further softened 0.25 / 0.15 | +2.033% | +0.678 |

The motif widened in every case. Softening the selected springs increased that widening for the tested geometry and loading direction. This comparison screens out those particular stiffness choices for an auxetic design. The [periodic rotating-square reconstruction](../rotating-squares/README.md) gives the complementary control with a documented rotation mechanism and a negative measured ratio. The modest set of stiffness changes and a single loading direction leave other stiffness assignments and geometries open.

## Repeat the comparison

From the repository root, run `npm ci` and `node examples/soft-spring-network/compare.mjs` with Node 24. The [grip protocol](grip.in) identifies the grip and measurement atoms. The [comparison script](compare.mjs) regenerates each LAMMPS input through the editor's exporter and prints the reference dimensions, final dimensions and strains.

To explore the geometry, use **Load .lmp** in the editor and select the original input. The browser's **Auxetic Compression** script measures the periodic cell, so use the grip protocol above for the finite-motif measurement.

The [October 2025 editor source](https://github.com/MendelsResearchGroup/elastic-network-editor/blob/da2b8cd9b89ca9964971eec54ec409a3a8f7c4dd/src/useGraph.ts#L31-L83) records the 16 positions, 32 connections and original spring coefficients. The angle terms, grip protocol and comparison of three stiffness assignments are part of the later reconstruction.
