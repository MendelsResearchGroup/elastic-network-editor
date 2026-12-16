# Measurements CSV

UTF-8 with one header and one row per recorded frame. Each file starts with
`frame,step,width_lj,height_lj,area_lj2`. Frame numbering starts at 1.

- Compression adds `axial_strain,transverse_strain,poisson_ratio`. Strains
  are fractions. The ratio is blank below the viewer's axial strain threshold.
- Thermal runs add `temperature_lj,area_change_percent`. Area change is relative
  to the initial cell. A missing measurement is an empty field.
