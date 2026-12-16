import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { parseLmp } from "../src/parse.ts";
import { periodicBondSegments } from "../src/periodicBonds.ts";
import { bondEndpoints, moveAtoms, workspaceGraph } from "../src/workspaceGraph.ts";

const atoms = [{ id: 1, x: 0, y: 0 }, { id: 2, x: 1, y: 2 }, { id: 5, x: 2.1, y: 2.3 }];

test("bond creation uses two selected atoms and avoids duplicate or missing endpoints", () => {
  const graph = { atoms, bonds: [{ id: 1, i: 2, j: 1, k: 1 }] };
  assert.deepEqual(bondEndpoints(graph, new Set([2, 5])), { i: 2, j: 5 });
  for (const ids of [[], [2], [1, 2], [2, 3], [1, 2, 5]]) {
    assert.equal(bondEndpoints(graph, new Set(ids)), null);
  }
  assert.deepEqual(bondEndpoints({ atoms: atoms.slice(0, 2), bonds: [] }, new Set()), { i: 1, j: 2 });
});

test("snapping moves a group by one common offset and ignores sub-grid jitter", () => {
  const ids = new Set([2, 5]);
  assert.equal(moveAtoms(atoms, ids, 2, 0.1, 0.1, 0.5), atoms);
  const moved = moveAtoms(atoms, ids, 2, 0.4, -0.6, 0.5);
  assert.deepEqual(moved, [atoms[0], { id: 2, x: 1.5, y: 1.5 }, { id: 5, x: 2.6, y: 2.3 - 0.5 }]);
  assert.equal(moveAtoms(atoms, ids, 2, 0.1, 0.1, 0)[1].x, 1.1);
});

test("the homepage upgrades the untouched old starter and keeps edited networks", async () => {
  const read = (path: string) => readFile(new URL(path, import.meta.url), "utf8");
  const starter = parseLmp(await read("../examples/rotating-squares/rotating-squares.lmp"));
  const fixture = parseLmp(await read("../public/minimal_network.lmp"));
  // The old homepage saved the drawing without imported metadata.
  const saved = {
    atoms: fixture.atoms.map(({ id, x, y }) => ({ id, x, y })),
    bonds: fixture.bonds.map(({ id, i, j }) => ({
      id, i, j, k: [5, 16].includes(id) ? 0.5 : [19, 26].includes(id) ? 0.3 : 1,
    })),
  };
  assert.equal(workspaceGraph(starter, null), starter);
  assert.equal(workspaceGraph(starter, saved), starter);
  saved.atoms[0].x += 0.5;
  assert.deepEqual(workspaceGraph(starter, saved).atoms, saved.atoms);
  assert.deepEqual(workspaceGraph(starter, { atoms: [], bonds: [] }).atoms, []);
});

const cell = { left: 0, right: 8, top: 0, bottom: 8 };

test("a periodic spring ends and resumes at opposite cell edges", () => {
  assert.deepEqual(periodicBondSegments({ x: 7, y: 3 }, { x: 1, y: 5 }, cell), [
    [{ x: 7, y: 3 }, { x: 8, y: 4 }],
    [{ x: 0, y: 4 }, { x: 1, y: 5 }],
  ]);
});

test("a diagonal periodic spring can cross both edges before reaching its partner", () => {
  assert.deepEqual(periodicBondSegments({ x: 7.5, y: 6.5 }, { x: 1.5, y: 0.5 }, cell), [
    [{ x: 7.5, y: 6.5 }, { x: 8, y: 7 }],
    [{ x: 0, y: 7 }, { x: 1, y: 8 }],
    [{ x: 1, y: 0 }, { x: 1.5, y: 0.5 }],
  ]);
});
