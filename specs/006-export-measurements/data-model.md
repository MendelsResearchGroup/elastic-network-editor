# Frame data

Frames arrive in playback order. Store the worker step alongside the current box,
reference dimensions and optional temperature. The reference is the relaxed cell
for compression and the initial cell for thermal runs. A missing box leaves its
derived measurements blank. Resetting the viewer clears the buffer.
