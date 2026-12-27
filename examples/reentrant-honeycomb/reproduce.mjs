import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile, writeFile } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { LammpsClient } from "lammps.js/client";
import { honeycomb } from "../../src/honeycomb.ts";
import { generateLmp } from "../../src/parse.ts";
import { calculateBoxMeasurement } from "../../src/poisson.ts";

const asset = name => readFile(new URL("../../public/auxetic/" + name, import.meta.url), "utf8");
const compression = await asset("compress.deformation");
const init = await asset("init.mod");
const potential = await asset("potential.mod");
const seeds = [904297, 904298, 904299];

async function compress(input, seed) {
  let reference;
  const errors = [];
  const print = message => {
    const line = String(message);
    if (line.includes("ERROR:")) errors.push(line);
    if (line.startsWith("EDITOR_REFERENCE ")) {
      const [, width, height] = line.split(/\s+/).map(Number);
      reference = { width, height };
    }
  };
  const client = await LammpsClient.create({ print, printErr: print });
  try {
    client.start();
    client.writeFile("init.mod", init);
    client.writeFile("potential.mod", potential);
    client.writeFile("network.lmp", input);
    assert.match(compression, /5\.0 904297/);
    // Sample the same frame as the browser CSV. A post-run syncBox() reads
    // a slightly different state after LAMMPS finishes the step.
    let recorded;
    await client.runScriptAsync(compression.replace("5.0 904297", "5.0 " + seed), data => {
      if (data.step === 300000) {
        const [width, height] = data.box.lengths;
        recorded = { width, height };
      }
    }, { every: 1500 });
    assert.deepEqual(errors, []);
    assert.ok(reference && recorded);
    const result = calculateBoxMeasurement(reference, recorded);
    assert.ok(result && Math.abs(result.axialStrain + 0.03) < 1e-6, "Incomplete compression");
    return { reference, ...result };
  } finally {
    client.dispose();
  }
}

if (isMainThread) {
  const gaps = Array.from({ length: 13 }, (_, i) => 120 + 10 * i);
  const jobs = gaps.flatMap(gap => seeds.map(seed => ({ gap, seed })));
  const count = Math.min(6, availableParallelism());
  const batches = await Promise.all(Array.from({ length: count }, async (_, i) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, j) => j % count === i) });
    const [rows] = await once(worker, "message");
    return rows;
  }));
  const header = "gap_deg,seed,reference_width,reference_height,final_width,final_height,axial_strain,transverse_strain,poisson_ratio";
  const rows = batches.flat().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  await writeFile(new URL("sweep.csv", import.meta.url), [header, ...rows.map(row => row.join(","))].join("\n") + "\n");
} else {
  const rows = [];
  for (const { gap, seed } of workerData) {
    const { atoms, bonds, model } = honeycomb(gap);
    const r = await compress(generateLmp(atoms, bonds, model), seed);
    rows.push([gap, seed, r.reference.width, r.reference.height, r.width, r.height,
      r.axialStrain, r.transverseStrain, r.poissonRatio]);
    console.log(gap, seed, r.poissonRatio);
  }
  parentPort.postMessage(rows);
}
