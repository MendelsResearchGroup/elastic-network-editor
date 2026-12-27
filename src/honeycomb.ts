import type { Atom, Bond, Graph, ImportedModel } from "./model";
import { generateLmp } from "./parse.ts";

// Six staggered columns of two vertical ribs. Each end meets two inclined
// ribs. Changing the gap changes the reference cell and equilibrium bends.
export function honeycomb(gapDegrees: number): Graph {
  const tilt = (180 - gapDegrees) / 2;
  const dx = Math.cos(tilt * Math.PI / 180);
  const height = 1.5;
  const pitch = height + Math.sin(tilt * Math.PI / 180);
  const width = 6 * dx, period = 4 * pitch;
  const atoms: Atom[] = [], bonds: Bond[] = [];
  const angles: ImportedModel["angles"] = [];
  const top = (col: number, row: number) => 1 + (col + 6) % 6 * 4 + (row + 2) % 2 * 2;
  const bend = 90 + tilt;
  for (let col = 0; col < 6; col++) {
    for (let row = 0; row < 2; row++) {
      const center = (2 * row + 1 + col % 2) * pitch;
      const x = (col + 0.5) * dx;
      const id = top(col, row);
      atoms.push({ id, x, y: center - height / 2 },
        { id: id + 1, x, y: (center + height / 2) % period });
      bonds.push({ id: bonds.length + 1, i: id, j: id + 1, k: 10, restLength: height });

      // Both diagonals run from a bottom end to the next staggered top end.
      for (const side of [-1, 1]) {
        const other = top(col + side, row + col % 2);
        bonds.push({ id: bonds.length + 1, i: id + 1, j: other, k: 10, restLength: 1 });
        angles.push({ id: angles.length + 1, i: id, j: id + 1, k: other, ktheta: 0.5, degrees: bend });
        angles.push({ id: angles.length + 1, i: id + 1, j: other, k: other + 1, ktheta: 0.5, degrees: bend });
      }
    }
  }
  return {
    atoms, bonds,
    model: {
      box: [`0 ${width} xlo xhi`, `0 ${period} ylo yhi`, "-0.1 0.1 zlo zhi"],
      masses: [1], bondCoefficients: [[10, height], [10, 1]], angleCoefficients: [[0.5, bend]], angles,
    },
  };
}

export function honeycombSweep(csv: string) {
  const byGap = new Map<number, number[]>();
  for (const row of csv.trim().split("\n").slice(1)) {
    const [gap, , , , , , , , ratio] = row.split(",").map(Number);
    if (!byGap.has(gap)) byGap.set(gap, []);
    byGap.get(gap)!.push(ratio);
  }
  return Array.from(byGap, ([gap, ratios]) => {
    const { atoms, bonds, model } = honeycomb(gap);
    const mean = ratios.reduce((sum, value) => sum + value, 0) / ratios.length;
    return { gap, mean, input: generateLmp(atoms, bonds, model) };
  });
}
