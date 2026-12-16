# Elastic Network Editor

Elastic Network Editor is a browser-based playground for sketching elastic spring networks, exporting them as LAMMPS data files, and running quick simulations to explore metamaterial behaviors such as auxetic responses or negative thermal expansion (NTE). Everything happens locally thanks to LAMMPS compiled to WebAssembly, so iterations are fast and reproducible.

## Research examples

- [Rotating-square auxetic network](examples/rotating-squares/README.md)
- [Negative thermal expansion in a square lattice](examples/negative-thermal-expansion/README.md)

## Highlights

- **Interactive graph editor** – Add or remove atoms and bonds, drag selections with optional grid snapping, and edit spring constants directly on the canvas or in the data tables.
- **Undo-friendly workflow** – Full undo/redo history, plus copy/paste and delete shortcuts for rapidly iterating on lattice layouts.
- **LAMMPS export on the fly** – Open Network data to see the current `.lmp` file, including angle terms and bond coefficients.
- **Measurement export** – Download frame-by-frame measurements as CSV for plotting and comparing simulation runs.
- **Built-in simulations** – Launch LAMMPS scripts in a three.js viewer without leaving the page; switch between scenarios like thermal expansion or auxetic compression.
- **Script extensibility** – Drop additional deformation scripts or support files in `public/` to prototype new load cases or potentials.

## Quick Start

Prerequisites:

- Node.js 22.18+ (includes TypeScript support for the test suite)
- npm 9+

Install dependencies and start the dev server:

```sh
npm install
npm run dev
```

Visit the printed local address (normally `http://localhost:5173`). The app also supports `npm run build` for production bundles and `npm run preview` to serve the built site locally.

## Using the Editor

1. **Build a network**
   - Use _+ Atom_ to add a node. Shift+click or tap two atoms and choose _+ Bond_ to connect them.
   - Drag a selected atom to move the group. Undo restores the entire move.
   - Toggle the grid and snapping controls at the bottom of the canvas and adjust spacing to keep geometries tidy.
   - Double-click a bond midpoint or edit the tables under _Network data_ to change individual spring constants.

2. **Import existing geometries**
   - Choose _Load .lmp_ and pick a LAMMPS data file (see `public/minimal_network.lmp` for the expected format).
   - The editor accepts 2D `Atoms # full` networks with harmonic bonds and angles. It retains the periodic cell, masses, atom IDs, equilibrium lengths, angular interactions, and supplied velocities. Unsupported sections or styles produce an import error.

3. **Export to LAMMPS**
   - The current network is always mirrored in the _LAMMPS data preview_. Copy the text into your own workflow or save it to disk.
   - For drawings, each spring takes its rest length from its endpoints and each pair of neighboring bonds creates an angle. Imported models keep their specified angles and spring rest lengths when you move atoms.

4. **Run a simulation**
   - Pick a scenario from the _Script_ dropdown and hit _Simulate_.
   - The WebAssembly LAMMPS engine (`lammps.js`) runs in the background; you can pause, resume, scrub through frames, or follow the live stream of timesteps.
   - Compression measures strain relative to the relaxed cell before loading. Heating shows the instantaneous temperature, area and percentage area change from the initial cell. A free-standing network can leave most of a zero-pressure cell empty. Interpreting cell strains as material strains requires a network that transmits load across the periodic boundaries.
   - Additional script assets (e.g., potentials, macros) are loaded from `public/` and mirrored into the LAMMPS virtual filesystem before each run.

5. **Download measurements**
   - Open _Measurements_ and choose _Download CSV_. The file contains every recorded frame of the current run up to the time of download, even if you have scrubbed back.
   - Each row includes the frame number, LAMMPS step, width, height and area in reduced Lennard-Jones units. Compression adds fractional axial and transverse strain and Poisson ratio. Thermal runs add instantaneous temperature and percentage area change relative to the initial cell. The cold and hot plateau averages are shown separately in the viewer.
   - Empty cells indicate unavailable values. Download before starting another run or returning to the editor.

## Extending Simulations

- Scripts live alongside the app in `public/*.deformation` (see `public/thermal-expand.deformation`).
- Scenario-specific assets belong in subdirectories (e.g., `public/auxetic/`) and are listed in `SIMULATION_SCRIPTS` inside `src/App.tsx`.
- The scenarios print `EDITOR_REFERENCE $(lx:%.17g) $(ly:%.17g)` immediately before loading or heating. Analysis starts when that reference cell is available.

## Tech Stack

- React 19 + Vite + TypeScript for the UI and state management.
- Tailwind utilities for layout and styling.
- three.js for the real-time 3D simulation viewer.
- `lammps.js` (WebAssembly build) to execute LAMMPS entirely in-browser.

## Useful npm Scripts

- `npm run dev` – start the Vite dev server with hot module reload.
- `npm run build` – type-check with `tsc --build` and create a production bundle.
- `npm run preview` – serve the production build locally.
- `npm run lint` – run ESLint across the project.

## GitHub Pages

This repo includes a Pages deploy workflow at `.github/workflows/deploy-pages.yml`.

One-time setup in GitHub:

- Open `Settings > Pages`
- Set `Source` to `GitHub Actions`

After that, every push to `main` will build the app and publish `dist/` to:

- `https://mendelsresearchgroup.github.io/elastic-network-editor/`

## Notes

- WebAssembly memory is finite; extremely dense networks may exhaust the default allocation. If that happens, raise the `-s TOTAL_MEMORY` flag in your LAMMPS build or trim the structure.
- Simulations run entirely in the browser. No data leaves your machine unless you export it manually.
- Tested in recent Chromium- and Firefox-based browsers; WebGL 2 support is required for rendering.

Happy exploring; let us know what exotic mechanical responses you uncover!
