import { readFile, writeFile } from "node:fs/promises";
import { honeycombSweep } from "../../src/honeycomb.ts";

const results = honeycombSweep(await readFile(new URL("sweep.csv", import.meta.url), "utf8"));
const x = gap => 84 + 4.4 * (gap - 120);
const bottom = Math.floor(2 * Math.min(...results.map(r => r.mean))) / 2;
const y = ratio => 124 + (1 - ratio) * 260 / (1 - bottom);
const color = gap => gap > 180 ? "#b45309" : "#087d76";

// Draw one hexagon and the gap at its upper junction using the same rib lengths.
function cell(gap, cy) {
  const { mean } = results.find(r => r.gap === gap);
  const tilt = (180 - gap) * Math.PI / 360;
  const c = Math.cos(tilt), s = Math.sin(tilt);
  const dx = 33 * c, dy = 24.75 + 33 * s;
  const value = Math.abs(mean) < 0.0005 ? "≈ 0" : "= " + mean.toFixed(3).replace("-", "−");
  return `<g transform="translate(724 ${cy})">
    <path d="M0 ${-dy - 16}V${-dy}L${dx} -24.75V24.75L0 ${dy}L${-dx} 24.75V-24.75L0 ${-dy}"
      stroke="#334f6b" stroke-width="2.6" fill="none" stroke-linejoin="round"/>
    <path transform="translate(0 ${-dy})" d="M0 0L${16*c} ${16*s}A16 16 0 ${gap > 180 ? 1 : 0} 1 ${-16*c} ${16*s}Z"
      stroke="${color(gap)}" fill="${color(gap)}" fill-opacity=".2" stroke-width="2"/>
    <circle cy="${-dy}" r="4" fill="${color(gap)}"/>
    <text x="62" y="-6" font-size="21" font-weight="bold">${gap}°</text>
    <text x="62" y="20" font-size="20" fill="${color(gap)}">ν ${value}</text>
  </g>`;
}

const labels = [];
for (let tick = bottom; tick <= 1; tick += 0.5) {
  labels.push(`<path d="M84 ${y(tick)}H612" stroke="${tick ? "#d0dce4" : "#617488"}"/>
    <text text-anchor="end" x="70" y="${y(tick) + 6}">${String(tick).replace("-", "−")}</text>`);
}
for (let gap = 120; gap <= 240; gap += 20) {
  labels.push(`<text text-anchor="middle" x="${x(gap)}" y="410">${gap}°</text>`);
}
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 940 472" width="940" height="472"
  font-family="Arial,sans-serif" font-size="17" fill="#1c3146">
  <title>Poisson ratio of a periodic honeycomb under 3% horizontal compression</title>
  <rect width="940" height="472" fill="white"/>
  <text x="32" y="40" font-weight="bold" font-size="26">How does a honeycomb respond as its ribs fold inward?</text>
  <text x="32" y="70" fill="#435e74">LAMMPS · 3% compression along x · zero target pressure along y · 3 seeds per geometry</text>
  <text x="84" y="108" font-weight="bold">Mean secant Poisson ratio, ν</text>
  <rect x="348" y="124" width="264" height="260" fill="#fff6e6"/>
  <path d="M348 124V384" stroke="#a86a2a" stroke-dasharray="4 4"/>
  ${labels.join("\n  ")}
  <polyline points="${results.map(r => x(r.gap) + "," + y(r.mean)).join(" ")}" stroke="#334f6b" stroke-width="2.5" fill="none"/>
  ${results.map(r => `<circle cx="${x(r.gap)}" cy="${y(r.mean)}" r="6" stroke="white" stroke-width="1.5" fill="${color(r.gap)}"/>`).join("\n  ")}
  <text text-anchor="middle" x="348" y="449" font-weight="bold">Largest empty angle at each node</text>
  <path d="M655 103V449" stroke="#d0dce4"/>
  ${cell(140, 164)}
  ${cell(180, 282)}
  ${cell(220, 395)}
</svg>\n`;
await writeFile(new URL("sweep.svg", import.meta.url), svg);
