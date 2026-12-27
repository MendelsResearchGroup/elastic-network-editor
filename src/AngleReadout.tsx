import type { Sector } from "./angleMap";

function SectorDiagram({ sector }: { sector: Sector }) {
  const { start, gap, reentrant, directions } = sector;
  const point = (angle: number, radius: number) =>
    [Math.cos(angle) * radius, Math.sin(angle) * radius].join(" ");
  const arc = `M0 0 L${point(start, 27)} A27 27 0 0 1 ${point(start + gap / 2, 27)} A27 27 0 0 1 ${point(start + gap, 27)} Z`;
  return (
    <svg width="76" height="76" viewBox="-38 -38 76 76" aria-hidden="true">
      <circle r="33" fill="#f8fafc" stroke="#c9d7e1" strokeDasharray="2 3" />
      <path d={arc} fill={reentrant ? "#ffe5b3" : "#ccf4ef"} stroke={reentrant ? "#c3650b" : "#087d76"} strokeWidth="1.5" />
      {directions.map((angle, i) => <path key={i} d={`M0 0 L${point(angle, 33)}`} stroke="#334f6b" strokeWidth="2" />)}
      <circle r="5" fill="#13b7ae" stroke="#09565e" strokeWidth="1.5" />
    </svg>
  );
}

export function AngleReadout({ sectors, inspected, tilted }: {
  sectors: Map<number, Sector>;
  inspected?: number;
  tilted: boolean;
}) {
  if (tilted) return <p>The angle map requires a rectangular cell.</p>;

  let count = 0, widest: number | undefined;
  for (const [id, sector] of sectors) {
    if (sector.reentrant) count++;
    if (widest === undefined || sector.gap > sectors.get(widest)!.gap + 1e-12) widest = id;
  }
  const id = inspected ?? widest;
  const sector = id !== undefined && sectors.get(id);

  return (
    <section>
      <div className="angle-row">
        <h2>Re-entrant nodes</h2>
        <strong className="angle-count">{count} of {sectors.size}</strong>
      </div>
      {sector ?
        <div className="flex items-center gap-3 my-2">
          <SectorDiagram sector={sector} />
          <div>
            <div>{inspected === undefined ? "Widest gap" : "Empty angle"} · Atom {id}</div>
            <strong className={sector.reentrant ? "text-amber-800" : "text-teal-800"}>
              {Number((sector.gap * 180 / Math.PI).toFixed(2))}°
            </strong>
            <span className="ml-2">{sector.directions.length} neighbors</span>
          </div>
        </div> :
        <p className="my-2">{inspected === undefined ? "No measurable junctions." : `Atom ${id} has no measurable gap.`}</p>}
      <p>Amber marks gaps over 180°. We count nodes with at least three distinct neighbors and valid bonds.</p>
    </section>
  );
}
