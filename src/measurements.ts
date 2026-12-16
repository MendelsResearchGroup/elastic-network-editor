import { calculateBoxMeasurement, type BoxDimensions } from "./poisson.ts";

type MeasurementFrame = {
  step: number;
  box: BoxDimensions | null;
  reference: BoxDimensions;
  temperature: number | null;
};

export function measurementsCsv(frames: MeasurementFrame[], compression: boolean) {
  const columns = compression
    ? "axial_strain,transverse_strain,poisson_ratio"
    : "temperature_lj,area_change_percent";
  const rows = ["frame,step,width_lj,height_lj,area_lj2," + columns];
  frames.forEach(({ step, box, reference, temperature }, index) => {
    const area = box && box.width * box.height;
    const values = [index + 1, step, box?.width, box?.height, area];
    if (compression) {
      const strain = box && calculateBoxMeasurement(reference, box);
      values.push(strain?.axialStrain, strain?.transverseStrain, strain?.poissonRatio);
    } else {
      values.push(temperature, area === null ? null : 100 * (area / (reference.width * reference.height) - 1));
    }
    rows.push(values.map(value => Number.isFinite(value) ? value : "").join(","));
  });
  return rows.join("\r\n") + "\r\n";
}
