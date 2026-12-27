import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { angleMap } from "../src/angleMap.ts";
import { honeycomb, honeycombSweep } from "../src/honeycomb.ts";
import { generateLmp, parseLmp } from "../src/parse.ts";
import { orthogonalCell, periodicBondSegments } from "../src/periodicBonds.ts";
import { calculateBoxMeasurement } from "../src/poisson.ts";
import { simulationView } from "../src/utils.ts";

const junction = [
  { id: 1, x: 0, y: 0 }, { id: 2, x: 0, y: 1 },
  { id: 3, x: 1, y: 0 }, { id: 4, x: 0, y: -1 },
];
const bonds = [2, 3, 4].map(j => ({ id: j - 1, i: 1, j, k: 1 }));
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-10, `${a} != ${b}`);

test("the simulation keeps wide and tall cells centered with one world scale", () => {
  const atoms = new Float32Array([2, 3, 0, 4, 4, 0]);
  assert.deepEqual(simulationView(atoms, new Float32Array([1, 2, 0, 7, 6, 0])), { x: 4, y: 4, span: 6 });
  assert.deepEqual(simulationView(atoms, new Float32Array([1, -4, 0, 5, 6, 0])), { x: 3, y: 1, span: 10 });
});

test("moving a node through a straight junction changes the closing gap and classification", () => {
  const atoms = new Map(junction.map(a => [a.id, a]));
  const measure = () => angleMap(atoms, bonds, undefined).get(1)!;
  close(measure().gap, Math.PI);
  assert.equal(measure().reentrant, false);
  atoms.set(1, { id: 1, x: -1, y: 0 });
  close(measure().gap, 1.5 * Math.PI);
  assert.equal(measure().reentrant, true);
  atoms.set(1, { id: 1, x: 0.25, y: 0 });
  assert.ok(measure().gap < Math.PI);
});

test("invalid endpoints, overlapping nodes and duplicate bonds cannot inflate the count", () => {
  const atoms = new Map(junction.map(a => [a.id, a]));
  assert.equal(angleMap(atoms, [bonds[0], bonds[1], bonds[1]], undefined).size, 0);
  const more = [...bonds, { id: 4, i: 5, j: 1, k: 1 }];
  assert.equal(angleMap(atoms, more, undefined).size, 0);
  atoms.set(5, { id: 5, x: 0, y: 0 });
  assert.equal(angleMap(atoms, more, undefined).size, 0);
});

test("wrapped rays point across the cell edge for either ordering of the bond", () => {
  const atoms = new Map(junction.map(a => [a.id, { ...a, x: a.x + 9, y: a.y + 5 }]));
  atoms.set(3, { id: 3, x: 1, y: 5 });
  const cell = { left: 0, right: 10, top: 0, bottom: 10 };
  for (const links of [bonds, bonds.map(b => ({ ...b, i: b.j, j: b.i }))]) {
    const sector = angleMap(atoms, links, cell).get(1)!;
    close(sector.directions[1], 0);
    assert.equal(sector.reentrant, false);
  }
});

test("every exported honeycomb preserves its requested gap, rest lengths and bends", () => {
  for (let gap = 120; gap <= 240; gap += 10) {
    const graph = honeycomb(gap);
    const input = generateLmp(graph.atoms, graph.bonds, graph.model);
    const { atoms, bonds, model } = parseLmp(input);
    assert.equal(generateLmp(atoms, bonds, model), input);
    assert.equal(atoms.length, 24);
    assert.equal(bonds.length, 36);
    assert.equal(model!.angles.length, 48);
    const points = new Map(atoms.map(a => [a.id, a]));
    const cell = orthogonalCell(model);
    const sectors = angleMap(points, bonds, cell);
    assert.equal(sectors.size, atoms.length);
    for (const sector of sectors.values()) {
      close(sector.gap * 180 / Math.PI, gap);
      assert.equal(sector.reentrant, gap > 180);
      assert.equal(sector.directions.length, 3);
    }
    function vector(i: number, j: number) {
      const parts = periodicBondSegments(points.get(i)!, points.get(j)!, cell);
      return parts.reduce(([x, y], [a, b]) => [x + b.x - a.x, y + b.y - a.y], [0, 0]);
    }
    for (const b of bonds) close(Math.hypot(...vector(b.i, b.j)), b.restLength!);
    for (const a of model!.angles) {
      const [x, y] = vector(a.j, a.i), [u, v] = vector(a.j, a.k);
      close(Math.atan2(Math.abs(x * v - y * u), x * u + y * v) * 180 / Math.PI, a.degrees);
    }
  }
});

test("the reference curve averages three final strain ratios per preset", async () => {
  const csv = await readFile(new URL("../examples/reentrant-honeycomb/sweep.csv", import.meta.url), "utf8");
  const sweep = honeycombSweep(csv);
  const rows = csv.trim().split("\n").slice(1).map(line => line.split(",").map(Number));
  assert.equal(rows.length, 39);
  assert.equal(sweep.length, 13);
  for (const [index, point] of sweep.entries()) {
    assert.equal(point.gap, 120 + index * 10);
    const runs = rows.filter(([gap]) => gap === point.gap);
    assert.deepEqual(runs.map(row => row[1]), [904297, 904298, 904299]);
    let mean = 0;
    for (const [, , w, h, width, height, axial, transverse, ratio] of runs) {
      const measured = calculateBoxMeasurement({ width: w, height: h }, { width, height })!;
      close(axial, measured.axialStrain);
      assert.ok(Math.abs(axial + 0.03) < 1e-6);
      close(transverse, measured.transverseStrain);
      close(ratio, measured.poissonRatio!);
      mean += ratio / runs.length;
    }
    close(mean, point.mean);
  }
  assert.ok(sweep.find(p => p.gap === 140)!.mean > 0);
  assert.ok(sweep.find(p => p.gap === 220)!.mean < 0);
});
