# Elastic Network Editor

[Open the editor](https://mendelsresearchgroup.github.io/elastic-network-editor/) to design 2D spring networks, run LAMMPS simulations in your browser, and download measurements for analysis. The editor starts with rotating squares and keeps your working network in local browser storage.

## Research examples

| Example | What to investigate |
| --- | --- |
| [Re-entrant honeycomb](examples/reentrant-honeycomb/README.md) | [Adjust the largest empty angle](https://mendelsresearchgroup.github.io/elastic-network-editor/?example=reentrant-honeycomb) and compare Poisson ratios from 39 compression runs. |
| [Rotating squares](examples/rotating-squares/README.md) | Measure the Poisson ratio under horizontal compression. |
| [Negative thermal expansion](examples/negative-thermal-expansion/README.md) | Compare the mean area at two temperatures. |
| [Spring stiffness](examples/soft-spring-network/README.md) | Change four springs and measure how a diamond motif deforms. |
| [Simulation snapshots](examples/simulation-snapshots/README.md) | Reproduce network and peptide figures with Node.js and Python. |

## Using the Editor

1. **Build a network**
   - Use _+ Atom_ to add a node. Shift+click or tap two atoms and choose _+ Bond_ to connect them.
   - Drag a selected atom to move the group. Undo restores the entire move.
   - Toggle the grid and snapping controls at the bottom of the canvas and adjust spacing to keep geometries tidy.
   - Double-click a bond midpoint or edit the tables under _Network data_ to change individual spring constants.
   - Turn on _Angle map_ and select or drag a node. Amber sectors show where all bonds lie on one side, leaving a gap greater than 180°. The map counts nodes with at least three distinct neighbors. It follows the visible bonds across rectangular periodic cells. Use a compression run to determine the response of the whole network.

2. **Import existing geometries**
   - Choose _Load .lmp_ and pick a LAMMPS data file (see `public/minimal_network.lmp` for the expected format).
   - The editor accepts 2D `Atoms # full` networks with harmonic bonds and angles. It retains the periodic cell, masses, atom IDs, equilibrium lengths, angular interactions, and supplied velocities. Unsupported sections or styles produce an import error.

3. **Export to LAMMPS**
   - The current network is always mirrored in the _LAMMPS data preview_. Copy the text into your own workflow or save it to disk.
   - For drawings, each spring takes its rest length from its endpoints and each pair of neighboring bonds creates an angle. Imported models keep their specified angles and spring rest lengths when you move atoms.

4. **Run a simulation**
   - Select a simulation from the dropdown and choose _Simulate_.
   - Pause, resume, or drag the slider to inspect recorded frames. The viewer uses three.js with a 2D fallback when WebGL is unavailable.
   - Compression measures strain relative to the relaxed cell before loading. Heating shows the instantaneous temperature, area and percentage area change from the initial cell. A free-standing network can leave most of a zero-pressure cell empty. Interpreting cell strains as material strains requires a network that transmits load across the periodic boundaries.

5. **Download measurements**
   - Open _Measurements_ and choose _Download CSV_. The file contains every recorded frame of the current run up to the time of download, even if you have scrubbed back.
   - Each row includes the frame number, LAMMPS step, width, height and area in reduced Lennard-Jones units. Compression adds fractional axial and transverse strain and Poisson ratio. Thermal runs add instantaneous temperature and percentage area change relative to the initial cell. The cold and hot plateau averages are shown separately in the viewer.
   - Empty cells indicate unavailable values. Download before starting another run or returning to the editor.

## Development

Use Node.js 22.18+ and npm 9+. From the repository root, run

```sh
npm ci
npm run dev
```

Open the URL Vite prints, usually [localhost:5173/elastic-network-editor/](http://localhost:5173/elastic-network-editor/).

| Command | Purpose |
| --- | --- |
| `npm run lint` | Check the source with ESLint. |
| `npm test` | Run the Node.js tests, including simulations with the real LAMMPS runtime. |
| `npm run build` | Type-check the app and create the production site in `dist/`. |
| `npm run preview` | Serve the production build locally. |

The app uses React, TypeScript, Vite, Tailwind CSS and three.js. Before development and production builds, [prepare-lammps.mjs](scripts/prepare-lammps.mjs) copies the installed `lammps.js` worker and WebAssembly runtime into `public/lammps-runtime/`. Git ignores that generated directory.

### Adding a simulation

- Store deformation scripts in `public/` and supporting files in a scenario folder such as [public/auxetic/](public/auxetic/).
- Register the script and its assets in `SIMULATION_SCRIPTS` in [src/App.tsx](src/App.tsx).
- Print `EDITOR_REFERENCE $(lx:%.17g) $(ly:%.17g)` immediately before loading or heating. Analysis starts when the reference cell is available.

### Deployment

The [GitHub Pages workflow](.github/workflows/deploy-pages.yml) runs lint, tests, the thermal expansion example and the production build on pushes to `main`. It publishes `dist/` after those checks pass.
