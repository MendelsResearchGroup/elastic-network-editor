import assert from "node:assert/strict";
import test from "node:test";
import { measurementsCsv } from "../src/measurements.ts";

const reference = { width: 10, height: 5 };
const first = { step: 1500, box: reference, reference, temperature: null };

test("compression exports each recorded step with unrounded engineering strain", () => {
  const frames = [first, { ...first, step: 4500, box: { width: 9, height: 5.25 } }];
  assert.equal(measurementsCsv(frames, true), [
    "frame,step,width_lj,height_lj,area_lj2,axial_strain,transverse_strain,poisson_ratio",
    "1,1500,10,5,50,0,0,",
    "2,4500,9,5.25,47.25,-0.1,0.05,0.5",
    "",
  ].join("\r\n"));
});

test("thermal output distinguishes zero from missing values and gives percent change", () => {
  const frames = [
    { ...first, temperature: 0 },
    { ...first, step: 2000, temperature: 0.123456789, box: { width: 7.5, height: 5 } },
    { ...first, step: 2500, box: null },
  ];
  assert.equal(measurementsCsv(frames, false), [
    "frame,step,width_lj,height_lj,area_lj2,temperature_lj,area_change_percent",
    "1,1500,10,5,50,0,0",
    "2,2000,7.5,5,37.5,0.123456789,-25",
    "3,2500,,,,,",
    "",
  ].join("\r\n"));
});
