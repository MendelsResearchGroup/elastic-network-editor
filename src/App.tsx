import { useMemo, useRef, useState } from "react";
import { EditableList, type FieldSpec } from "./EditableList";
import type { Atom, Bond } from "./model";
import rotatingSquares from "../examples/rotating-squares/rotating-squares.lmp?raw";
import thermalLattice from "../examples/negative-thermal-expansion/lattice.lmp?raw";
import sweepCsv from "../examples/reentrant-honeycomb/sweep.csv?raw";
import { honeycombSweep } from "./honeycomb";
import { HoneycombStudy } from "./HoneycombStudy";
import { parseLmp, generateLmp } from "./parse";
import CanvasView from "./CanvasView";
import { useGraph } from "./useGraph";
import Simulation from "./Simulation";
import { BaseButton } from "./BaseButton";
import { copyText } from "./clipboard";

const sweep = honeycombSweep(sweepCsv);
const defaultHoneycomb = sweep.find(point => point.gap === 220)!;
const examples = [
  { id: "reentrant-honeycomb", name: "Re-entrant honeycomb", input: defaultHoneycomb.input, script: "auxetic-compress" },
  { id: "rotating-squares", name: "Rotating squares", input: rotatingSquares, script: "auxetic-compress" },
  { id: "negative-thermal-expansion", name: "Negative thermal expansion", input: thermalLattice, script: "nte" },
] as const;
const example = examples.find(item => item.id === new URLSearchParams(location.search).get("example"));
const isStudy = example?.id === "reentrant-honeycomb";
const starter = parseLmp(rotatingSquares);
const exampleGraph = example?.id === "rotating-squares" ? starter : example && parseLmp(example.input);

const SIMULATION_SCRIPTS = [
  { id: "nte", label: "Cold and hot plateaus", path: "/nte.deformation" },
  {
    id: "thermal-expand",
    label: "Thermal Expansion",
    path: "/thermal-expand.deformation",
  },
  {
    id: "auxetic-compress",
    label: "Auxetic Compression",
    path: "/auxetic/compress.deformation",
    assets: [
      { path: "/auxetic/init.mod", target: "init.mod" },
      { path: "/auxetic/potential.mod", target: "potential.mod" },
    ],
  },
] as const;

function AtomTable({
  rows,
  onChange,
  onRemove,
}: {
  rows: Atom[];
  onChange: (r: Atom[]) => void;
  onRemove: (id: number) => void;
}) {
  const fields: FieldSpec<Atom>[] = [
    { key: "id", label: "id", readOnly: true },
    { key: "x", label: "x", kind: "number" },
    { key: "y", label: "y", kind: "number" },
  ];
  return (
    <EditableList
      title="Atoms"
      rows={rows}
      fields={fields}
      onChange={onChange}
      onRemove={onRemove}
    />
  );
}

function BondTable({
  rows,
  onChange,
  onRemove,
}: {
  rows: Bond[];
  onChange: (r: Bond[]) => void;
  onRemove: (id: number) => void;
}) {
  const fields: FieldSpec<Bond>[] = [
    { key: "id", label: "id", readOnly: true },
    { key: "i", label: "i", kind: "number" },
    { key: "j", label: "j", kind: "number" },
    { key: "k", label: "k", kind: "number" },
  ];
  return (
    <EditableList
      title="Bonds"
      rows={rows}
      fields={fields}
      onChange={onChange}
      onRemove={onRemove}
    />
  );
}

function LammpsPreview({ text }: { text: string }) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">(
    "idle"
  );

  const handleCopy = async () => {
    try {
      await copyText(text);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
  };

  return (
    <div className="rounded-2xl border p-3 h-[320px] flex flex-col">
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="font-semibold">LAMMPS data preview</div>
        <div className="flex items-center gap-2">
          {copyStatus !== "idle" && (
            <span
              className={`text-xs ${
                copyStatus === "copied" ? "text-emerald-700" : "text-rose-700"
              }`}
            >
              {copyStatus === "copied" ? "Copied" : "Copy failed"}
            </span>
          )}
          <BaseButton
            variant="ghost"
            disabled={!text}
            onClick={handleCopy}
            title="Copy LAMMPS data"
          >
            Copy
          </BaseButton>
        </div>
      </div>
      <textarea
        className="flex-1 w-full resize-none font-mono text-xs border rounded p-2 bg-slate-50"
        aria-label="LAMMPS data preview"
        value={text}
        readOnly
      />
    </div>
  );
}

export default function App() {
  const {
    atoms,
    bonds,
    model,
    setAtoms,
    setBonds,
    addAtom,
    addBond,
    removeAtom,
    removeBond,
    undo,
    redo,
    canUndo,
    canRedo,
    setSelected,
    removeByIds,
    selected,
    canAddBond,
    loadFromString,
    appendSelection,
  } = useGraph(starter, exampleGraph);

  const [zoomPercent, setZoomPercent] = useState(example && !isStudy ? 100 : 200);
  const [showSim, setShowSim] = useState(Boolean(example) && !isStudy);
  const [showAngles, setShowAngles] = useState(isStudy);
  const [simulationScriptId, setSimulationScriptId] =
    useState<typeof SIMULATION_SCRIPTS[number]["id"]>(example?.script ?? "auxetic-compress");
  const scale = zoomPercent / 100;

  const lmp = useMemo(() => generateLmp(atoms, bonds, model), [atoms, bonds, model]);
  // Only show reference measurements for the exact input used for the run.
  const preset = isStudy ? sweep.find(point => point.input === lmp) : undefined;
  const simulationScript =
    SIMULATION_SCRIPTS.find((s) => s.id === simulationScriptId) ?? SIMULATION_SCRIPTS[0];

  const [loadedFile, setLoadedFile] = useState(0);
  const [importError, setImportError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const onPickFile = () => fileRef.current?.click();
  const onLoadFile: React.ChangeEventHandler<HTMLInputElement> = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const input = e.currentTarget;
    try {
      loadFromString(await f.text());
      setImportError("");
      setSelected(new Set());
      setLoadedFile(version => version + 1);
    } catch (error) {
      setImportError(error instanceof Error ? error.message : String(error));
    } finally {
      input.value = "";
    }
  };

  return (
    <main className="studio">
      <header className="masthead">
        <h1>
          <svg className="network-mark" viewBox="0 0 36 36" aria-hidden="true">
            <path d="M8 13 22 7l6 15-14 6ZM8 13l20 9M22 7l-8 21" fill="none" stroke="#adf4e8" strokeWidth="1.6"/>
            <g fill="white">
              <circle cx="8" cy="13" r="3"/><circle cx="22" cy="7" r="3"/>
              <circle cx="28" cy="22" r="3"/><circle cx="14" cy="28" r="3"/>
            </g>
          </svg>
          Elastic Network Editor
        </h1>
        {!showSim && <BaseButton aria-pressed={showAngles} onClick={() => setShowAngles(!showAngles)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 5 4 19h17M12 12a10 10 0 0 1 3 7"/></svg>
          Angle map
        </BaseButton>}
        <details className="example-menu">
          <summary>Examples</summary>
          <nav aria-label="Network examples">{examples.map(item =>
            <a key={item.id} href={`?example=${item.id}`} target="_blank" rel="noreferrer">{item.name}</a>
          )}</nav>
        </details>
      </header>
      <section className="workbench">
        <div className="toolstrip">
          {showSim ? <BaseButton variant="ghost" onClick={() => setShowSim(false)}>← Edit network</BaseButton> : <div className="edit-tools">
            <BaseButton variant="primary" onClick={addAtom}>+ Atom</BaseButton>
            <BaseButton variant="primary" onClick={addBond} disabled={!canAddBond}>+ Bond</BaseButton>
            <BaseButton variant="ghost" disabled={!canUndo} onClick={undo} aria-label="Undo" title="Undo (Ctrl/⌘+Z)">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5 4 10l5 5M4 10h10a6 6 0 0 1 6 6v3"/></svg>
            </BaseButton>
            <BaseButton variant="ghost" disabled={!canRedo} onClick={redo} aria-label="Redo" title="Redo (Ctrl/⌘+Shift+Z)">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5 5 5-5 5M20 10H10a6 6 0 0 0-6 6v3"/></svg>
            </BaseButton>
            <BaseButton variant="ghost" onClick={onPickFile}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18V5h7l3 3h8v4M3 19h16l3-7H6Z"/></svg>
              Load .lmp
            </BaseButton>
            <input ref={fileRef} type="file" accept=".lmp,.data,.txt" hidden onChange={onLoadFile} />
          </div>}
          {!showSim && <div className="selection-hint" role="status">
            {showAngles && selected.size < 2 ? "Select or drag an atom to inspect its gap" :
              canAddBond ? "Use + Bond to connect the pair" :
              selected.size === 2 || atoms.length === 2 ? "These atoms are already bonded" :
              "Shift+click or tap two atoms to bond"}
          </div>}
          {showSim && preset && simulationScriptId === "auxetic-compress" &&
            <p className="text-sm text-slate-600">{preset.gap}° honeycomb · Reference mean ν {preset.mean.toFixed(4)} at 3% compression</p>}
          <div className="run-tools">
            <select aria-label="Simulation script" value={simulationScriptId} onChange={e => setSimulationScriptId(e.target.value as typeof simulationScriptId)}>
              {SIMULATION_SCRIPTS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            {!showSim && <BaseButton variant="success" disabled={!lmp} onClick={() => setShowSim(true)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4v16l14-8Z"/></svg>
              Simulate
            </BaseButton>}
          </div>
        </div>
        {importError && <p role="alert">{importError}</p>}
        {!showSim && <div className="stage">
          <CanvasView
            key={loadedFile}
            showAngles={showAngles}
            study={isStudy && <HoneycombStudy sweep={sweep} preset={preset}
              onChange={point => {
                loadFromString(point.input);
                setSelected(new Set());
                setImportError("");
              }} />}
            model={model}
            appendSelection={appendSelection}
            addBond={addBond}
            atoms={atoms}
            bonds={bonds}
            scale={scale}
            selected={selected}
            setSelected={setSelected}
            setAtoms={setAtoms}
            setBonds={setBonds}
            removeByIds={removeByIds}
          >
            <label className="zoom">Zoom
              <input type="range" min={50} max={250} value={zoomPercent} onChange={e => setZoomPercent(Number(e.target.value))} />
              <span>{zoomPercent}%</span>
            </label>
          </CanvasView>
        </div>}
        {showSim && lmp && <Simulation key={simulationScript.id} network={lmp} script={simulationScript} isOpen />}
      </section>
      <details className="network-details">
        <summary>
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M10 10v10"/></svg>
          Network data
          <span>{atoms.length} atoms · {bonds.length} bonds</span>
        </summary>
        <div className="data-panels">
          <LammpsPreview text={lmp} />
          <AtomTable rows={atoms} onChange={setAtoms} onRemove={removeAtom} />
          <BondTable rows={bonds} onChange={setBonds} onRemove={removeBond} />
        </div>
      </details>
    </main>
  );
}
