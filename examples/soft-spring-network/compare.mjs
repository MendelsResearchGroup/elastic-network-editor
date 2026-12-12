import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { LammpsClient } from "lammps.js/client";
import { generateLmp, parseLmp } from "../../src/parse.ts";
import { calculateBoxMeasurement } from "../../src/poisson.ts";

const read = path => readFile(new URL(path, import.meta.url), "utf8");
const { atoms, bonds, model } = parseLmp(await read("original-network.lmp"));
const script = await read("grip.in");

const cases = [
  ["uniform", 1, 1],
  ["original", 0.5, 0.3],
  ["softer", 0.25, 0.15],
];
const results = [];
for (const [name, left, right] of cases) {
  const variant = bonds.map(bond => ({
    ...bond,
    k: bond.id === 5 || bond.id === 16 ? left : bond.id === 19 || bond.id === 26 ? right : bond.k,
  }));

  let reference;
  let gripEnd;
  const errors = [];
  const print = message => {
    const line = String(message);
    if (line.startsWith("EDITOR_REFERENCE ")) {
      const [, width, height] = line.split(/\s+/).map(Number);
      reference = { width, height };
    }
    if (line.startsWith("GRIP_END ")) gripEnd = line.split(/\s+/).slice(1).map(Number);
    if (line.includes("ERROR:")) errors.push(line);
  };
  const client = await LammpsClient.create({ print, printErr: print });
  try {
    client.start();
    client.writeFile("network.lmp", generateLmp(atoms, variant, model));
    await client.runScriptAsync(script, () => {});
    assert.deepEqual(errors, []);
    assert.ok(reference, "The compression must report a relaxed reference cell");
    assert.ok(gripEnd, "The compression must report the final motif dimensions");
    const [width, height] = gripEnd;
    const end = calculateBoxMeasurement(reference, { width, height });
    assert.ok(end && Math.abs(end.axialStrain + 0.03) < 1e-6, "Expected 3% compression");
    results.push({ name, left, right, reference, ...end });
  } finally {
    client.dispose();
  }
}
console.log(JSON.stringify(results, null, 2));
