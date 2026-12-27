import type { honeycombSweep } from "./honeycomb";
import csvUrl from "../examples/reentrant-honeycomb/sweep.csv?url";
import figureUrl from "../examples/reentrant-honeycomb/sweep.svg?url";
import { BaseButton } from "./BaseButton";

type Preset = ReturnType<typeof honeycombSweep>[number];

export function HoneycombStudy({ sweep, preset, onChange }: {
  sweep: Preset[];
  preset?: Preset;
  onChange: (point: Preset) => void;
}) {
  const choose = (gap: number) => onChange(sweep.find(point => point.gap === gap)!);
  if (!preset) return (
    <section className="space-y-3">
      <h2>Edited network</h2>
      <p>The reference results apply only to the original honeycombs. Moving atoms leaves their rest angles unchanged. Run Auxetic Compression to measure this design.</p>
      <BaseButton onClick={() => choose(220)}>Reset honeycomb to 220°</BaseButton>
    </section>
  );

  const limit = Math.ceil(Math.max(...sweep.map(p => Math.abs(p.mean))) * 2) / 2;
  const x = (gap: number) => 32 + 2 * (gap - 120);
  const y = (mean: number) => 62 - 52 * mean / limit;
  const { gap, mean } = preset;
  return (
    <section className="honeycomb">
      <label>
        <span className="angle-row"><b>Honeycomb gap</b><b>{gap}°</b></span>
        <input type="range" min={120} max={240} step={10} value={gap} aria-label="Honeycomb gap"
          aria-valuetext={gap + " degrees"} onChange={event => choose(Number(event.target.value))} />
      </label>
      <div className="angle-row">
        <h2>Mean Poisson ratio</h2>
        <strong className="text-teal-800">{mean.toFixed(4).replace("-", "−")}</strong>
      </div>
      <p>Reference · 3 runs per gap · 3% x compression</p>
      <svg className="sweep" viewBox="0 0 294 140" role="img" aria-label="Mean Poisson ratio versus empty angle in degrees">
        <rect x="152" y="10" width="120" height="104" fill="#fff6e6" />
        {[-limit, 0, limit].map(tick => <g key={tick}>
          <line x1="32" y1={y(tick)} x2="272" y2={y(tick)} stroke={tick ? "#dae3eb" : "#8299ad"}/>
          <text x="24" y={y(tick) + 4} textAnchor="end">{tick}</text>
        </g>)}
        <path d="M152 10V114" stroke="#a86a2a" strokeDasharray="3 3" />
        {[120, 150, 180, 210, 240].map(tick =>
          <text key={tick} x={x(tick)} y="132" textAnchor="middle">{tick}°</text>)}
        <polyline points={sweep.map(p => `${x(p.gap)},${y(p.mean)}`).join(" ")}
          stroke="#087d76" strokeWidth="2" fill="none" />
        {sweep.map(p => <g key={p.gap} onClick={() => { if (p !== preset) onChange(p); }}>
          <title>{p.gap}° · ν = {p.mean.toFixed(4)}</title>
          <circle cx={x(p.gap)} cy={y(p.mean)} r={p === preset ? 5 : 2.75}
            fill={p === preset ? "#fff" : p.gap > 180 ? "#b45309" : "#087d76"} stroke="#087d76" strokeWidth={p === preset ? 3 : 0} />
          <rect x={x(p.gap) - 10} y="4" width="20" height="116" fill="transparent" cursor="pointer" />
        </g>)}
      </svg>
      <p>Negative ν means the cell also shrinks in y. Run <b>Auxetic Compression</b> to test this design.</p>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3">
        <a href={csvUrl} download="honeycomb-sweep.csv">Data CSV</a>
        <a href={figureUrl} download="honeycomb-sweep.svg">Figure SVG</a>
        <a href="https://github.com/MendelsResearchGroup/elastic-network-editor/tree/main/examples/reentrant-honeycomb" target="_blank" rel="noreferrer">Method ↗</a>
      </div>
    </section>
  );
}
