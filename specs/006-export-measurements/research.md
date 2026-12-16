# Measurement choices

LAMMPS provides a step for every recorded frame. Sampling cadence varies by
script, so deriving steps from frame numbers would lose information. The viewer
already keeps the box, its reference and temperature. Export these directly to
avoid rounding display strings. Keep plateau averages separate from samples.
