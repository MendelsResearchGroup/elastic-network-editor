import type { Atom } from "./model";

// The simulation viewport is square. Use the same scale on both axes so
// angles and changes in the cell aspect ratio stay visible.
export function simulationView(positions: Float32Array, corners: Float32Array) {
  let left = Infinity, right = -Infinity, low = Infinity, high = -Infinity;
  for (const points of [positions, corners]) {
    for (let i = 0; i < points.length; i += 3) {
      left = Math.min(left, points[i]);
      right = Math.max(right, points[i]);
      low = Math.min(low, points[i + 1]);
      high = Math.max(high, points[i + 1]);
    }
  }
  return {
    x: (left + right) / 2, y: (low + high) / 2,
    span: Math.max(1e-3, right - left, high - low),
  };
}

export const angleTheta = (i: Atom, j: Atom, k: Atom) => {
  const v1x = i.x - j.x, v1y = i.y - j.y;
  const v2x = k.x - j.x, v2y = k.y - j.y;
  const dot = v1x * v2x + v1y * v2y;
  const n1 = Math.hypot(v1x, v1y), n2 = Math.hypot(v2x, v2y);
  const c = Math.min(1, Math.max(-1, dot / ((n1 || 1) * (n2 || 1))));
  return Math.acos(c);
}
