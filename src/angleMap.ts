import type { Atom, Bond } from "./model";
import { periodicBondSegments, type orthogonalCell } from "./periodicBonds.ts";

export type Sector = {
  directions: number[];
  start: number;
  gap: number;
  reentrant: boolean;
};

export function angleMap(atoms: Map<number, Atom>, bonds: Bond[], cell: ReturnType<typeof orthogonalCell>) {
  const rays = new Map<number, Map<number, number>>();
  for (const id of atoms.keys()) rays.set(id, new Map());
  const invalid = new Set<number>();
  for (const { i, j } of bonds) {
    const a = atoms.get(i), b = atoms.get(j);
    if (!a || !b) {
      invalid.add(i);
      invalid.add(j);
      continue;
    }
    // Sum the pieces so a tiny segment near a cell edge cannot set the angle.
    let x = 0, y = 0;
    for (const [from, to] of periodicBondSegments(a, b, cell)) {
      x += to.x - from.x;
      y += to.y - from.y;
    }
    if (x === 0 && y === 0) {
      invalid.add(i);
      invalid.add(j);
      continue;
    }
    rays.get(i)!.set(j, Math.atan2(y, x));
    rays.get(j)!.set(i, Math.atan2(-y, -x));
  }

  const sectors = new Map<number, Sector>();
  for (const [id, neighbors] of rays) {
    if (invalid.has(id) || neighbors.size < 3) continue;
    const directions = [...neighbors.values()].sort((a, b) => a - b);
    let start = directions[directions.length - 1];
    let gap = directions[0] + 2 * Math.PI - start;
    for (let n = 1; n < directions.length; n++) {
      const span = directions[n] - directions[n - 1];
      if (span > gap) {
        start = directions[n - 1];
        gap = span;
      }
    }
    // Opposite rays can differ from π by roundoff after wrapping.
    sectors.set(id, { directions, start, gap, reentrant: gap > Math.PI + 1e-12 });
  }
  return sectors;
}
