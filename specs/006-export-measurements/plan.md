# Export measurements

[Specification](spec.md) · 2026-12-16

## Summary

Download the current run as a CSV from Measurements. Keep the existing frame
buffer as the sole data source and serialize only on request.

## Technical context

React and TypeScript, the existing LAMMPS worker, browser Blob downloads and
Node tests. See [research](research.md) and the [frame model](data-model.md).

## Constitution check

The design keeps the browser architecture, simulation inputs, existing public
types and saved data intact. It adds no dependencies, persistent state or modes.
Verify the output with representative compression and thermal values.

## Project structure

Keep the step and trigger the download in `src/Simulation.tsx`. Format the
[CSV](contracts/measurements.md) in `src/measurements.ts` using the existing
strain calculation. Test via `tests/measurements.test.ts` and the [quickstart](quickstart.md).
