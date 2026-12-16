# Export simulation measurements

## User Scenarios & Testing

### User Story 1 — Compare simulation runs (P1)

A researcher opens Measurements during or after a simulation and downloads the
recorded values for plotting. Check a compression run and a thermal run against
the numbers shown for the same frame.

### Edge Cases

Disable download before the first frame. Scrubbing or pausing preserves the
recorded history. Starting a new run replaces it. Keep unavailable cells empty.

## Requirements

### Functional Requirements

- Export all frames received so far in order, with a one-based frame number,
  simulation step, width, height and area. Identify the scenario in the filename.
- Include both strains and Poisson ratio for compression. Include instantaneous
  temperature and percentage area change for thermal runs.
- Keep the original precision and label units. Save locally without interrupting playback.

### Key Entities

Each recorded frame belongs to one run and uses its own reference cell.

## Success Criteria

The file contains exactly one data row per saved frame. In each example the last
row agrees with the displayed measurement at display precision. A researcher can
plot either run from the downloaded file without transcribing values.

## Assumptions

Researchers want sampled measurements in reduced Lennard-Jones units. Plateau
averages and particle trajectories are outside this export.
