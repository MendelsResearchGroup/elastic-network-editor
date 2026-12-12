import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { strict as assert } from "node:assert";
import { LammpsClient } from "lammps.js/client";
import serialAtomify from "lammps.js/wasm-atomify-serial";
import { generateLmp, parseLmp } from "../../src/parse.ts";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const output = new URL("./output/", import.meta.url);
const save = (path, data) => writeFile(new URL(path, output), data);
const messages = { print: reportErrors, printErr: reportErrors };
const dumpFormat = 'modify sort id format line "%d %d %.12g %.12g %.12g"';

function reportErrors(line) {
  if (String(line).includes("ERROR")) console.error(line);
}

function dump(client, filename) {
  return client.module.FS.readFile(filename, { encoding: "utf8" });
}

async function rotatingSquares() {
  const root = "../../";
  const graph = parseLmp(await read(root + "examples/rotating-squares/rotating-squares.lmp"));
  const original = await read(root + "public/auxetic/compress.deformation");
  const longerRun = original.replace("variable strain equal 0.03", "variable strain equal 0.15");
  assert.notEqual(longerRun, original);
  const start = longerRun.replace(/^(print "EDITOR_REFERENCE[^\n]*")/m,
    '$1\nwrite_dump all custom relaxed.dump id type x y z ' + dumpFormat);
  assert.notEqual(start, longerRun);
  const client = await LammpsClient.create({ ...messages });
  try {
    client.start();
    client.writeFile("network.lmp", generateLmp(graph.atoms, graph.bonds, graph.model));
    for (const name of ["init.mod", "potential.mod"]) {
      client.writeFile(name, await read(root + "public/auxetic/" + name));
    }
    await client.runScriptAsync(start + '\nwrite_dump all custom compressed.dump id type x y z ' + dumpFormat, () => {}, { every: 10000 });
    assert.equal(client.getCurrentStep(), 1500001);
    await save("relaxed.dump", dump(client, "relaxed.dump"));
    await save("compressed.dump", dump(client, "compressed.dump"));
    await save("square-bonds.json", JSON.stringify(graph.bonds));
    console.log("Rotating squares: relaxed and compressed snapshots saved.");
  } finally {
    client.dispose();
  }
}

// Pin both input files to the LAMMPS version bundled in lammps.js 1.6.2.
async function loadExample(name, hash) {
  const url = "https://raw.githubusercontent.com/lammps/lammps/stable_30Sep2026_update1/examples/peptide/" + name;
  const response = await fetch(url);
  if (!response.ok) throw new Error(url + " returned " + response.status);
  const text = await response.text();
  assert.equal(createHash("sha256").update(text).digest("hex"), hash, name);
  await save(name, text);
  return text;
}

async function peptide() {
  const data = await loadExample("data.peptide", "6809254d4459950fc66ca7493c87290db7e811939995a09923c7ae6357daf73b");
  const input = await loadExample("in.peptide", "e3e1649362b2ae1d1aec3b49a8718b4dd9ff476403876c6ae59e208cc7e36aa3");
  const module = await serialAtomify({ ...messages });
  const client = new LammpsClient(module, new module.LAMMPSWeb());
  try {
    client.start();
    client.writeFile("data.peptide", data);
    client.runScript(input + '\nwrite_dump peptide custom peptide.dump id type xu yu zu ' + dumpFormat);
    assert.equal(client.getCurrentStep(), 300);
    assert.equal(client.syncParticles().count, 2004);
    await save("peptide.dump", dump(client, "peptide.dump"));
    console.log("Solvated peptide: step 300 snapshot saved (2,004 simulation atoms).");
  } finally {
    client.dispose();
  }
}

await mkdir(output, { recursive: true });
await peptide();
await rotatingSquares();
