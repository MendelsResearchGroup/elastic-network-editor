# Export measurements

## Setup and prerequisites
- [x] T001 Check the worker step and reference in src/useLammps.ts against the sampling rules in public/.

## Compare runs (P1)
- [x] T002 [P] [US1] Cover compression and heating examples in tests/measurements.test.ts.
- [x] T003 [P] [US1] Convert frames to CSV in src/measurements.ts.
- [x] T004 [US1] Retain step and download all recorded frames in src/Simulation.tsx.

## Verification
- [x] T005 Document the export in README.md and verify the build, test suite and browser checks in specs/006-export-measurements/quickstart.md.

After T001, the sample rows and formatter can be written independently.
Integrate both before checking a full run against the viewer.
