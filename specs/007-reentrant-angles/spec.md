# Re-entrant angle map and honeycomb study

## User scenarios and testing

A researcher wants to know if moving junctions so their bonds point to one side
can reverse the transverse response under compression.

1. Open the angle map in the editor. Select or drag a junction and see its
   largest empty sector and the number of re-entrant nodes update.
2. Open the honeycomb example in its own tab. Move from a conventional geometry
   through a straight junction to a re-entrant one. Compare the measured end
   responses, then run an independent compression and inspect the final frame.
3. Export the reference data or the existing frame CSV for further analysis.

## Requirements

- Measure adjacent bond directions around a full turn, including the closing gap.
  Respect the displayed periodic connections. Count a node only when it has at
  least three distinct neighbors and the gap is strictly greater than 180°.
- Keep the angle map separate from the harmonic angle terms. Identify unavailable
  measurements, the selected node and the denominator used for the count.
- Label reference results, distinguish edits from presets, keep the saved workspace
  intact and allow a return from simulation to the current design.

## Success criteria

A 180° gap stays unmarked. A 220° gap is highlighted. An exported preset retains
its topology and equilibrium geometry. The study records actual results from the
same compression protocol for comparable geometries on both sides of 180°.
Users can reproduce the comparison from the repository.

## Assumptions

The angle is a geometric descriptor. Whether the whole network narrows during
horizontal compression requires a separate measurement.
