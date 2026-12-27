import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { moveAtoms } from "./workspaceGraph";
import type { Atom, Bond, ImportedModel } from "./model";
import { orthogonalCell, periodicBondSegments } from "./periodicBonds";
import { angleMap, type Sector } from "./angleMap";
import { AngleReadout } from "./AngleReadout";

type Fragment = { A: Atom[]; B: Bond[]; angles: ImportedModel["angles"] };

type CanvasViewProps = {
  children: React.ReactNode;
  showAngles: boolean;
  study: React.ReactNode;
  model?: ImportedModel;
  appendSelection: (atoms: Atom[], bonds: Bond[], angles: ImportedModel["angles"]) => void;
  atoms: Atom[];
  bonds: Bond[];
  scale: number;
  selected: Set<number>;
  setSelected: (ids: Set<number>) => void;
  setAtoms: React.Dispatch<React.SetStateAction<Atom[]>>;
  setBonds: React.Dispatch<React.SetStateAction<Bond[]>>;
  removeByIds: (ids: number[]) => void; 
  addBond: () => void;
};

export default function CanvasView({
  children,
  showAngles,
  study,
  atoms: savedAtoms,
  bonds,
  scale,
  selected,
  setSelected,
  setAtoms,
  setBonds,
  removeByIds,
  model, appendSelection,
  addBond,
}: CanvasViewProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const dragRef = useRef<{
    start: { x: number; y: number };
    id: number | null;
    moved: boolean;
    ids: Set<number>;
  } | null>(null);
  const [preview, setPreview] = useState<{ atoms: Atom[]; id: number } | null>(null);
  const atoms = preview?.atoms ?? savedAtoms;

  const byId = useMemo(() => new Map(atoms.map(a => [a.id, a])), [atoms]);
  const cell = useMemo(() => orthogonalCell(model), [model]);
  const tilted = Boolean(model && !cell);
  const sectors = useMemo(() => showAngles && !tilted ? angleMap(byId, bonds, cell) : new Map<number, Sector>(),
    [showAngles, tilted, byId, bonds, cell]);
  const inspected = preview?.id ?? (selected.size === 1 ? [...selected][0] : undefined);

  // Reframe on cell changes, keeping the camera still during a drag.
  const box = model?.box.join();
  function frameNetwork() {
    let { left, right, top, bottom } = cell ?? { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
    for (const atom of atoms) {
      left = Math.min(left, atom.x); right = Math.max(right, atom.x);
      top = Math.min(top, atom.y); bottom = Math.max(bottom, atom.y);
    }
    return {
      box,
      x: atoms.length ? (left + right) / 2 : 0, y: atoms.length ? (top + bottom) / 2 : 0,
      width: Math.max(1, right - left), height: Math.max(1, bottom - top), initialScale: scale,
    };
  }
  const [view, setView] = useState(frameNetwork);
  if (view.box !== box) setView(frameNetwork());
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 400 });
  const WORLD = Math.max(1, Math.min(50, (canvasSize.width - 52) / (view.width * view.initialScale),
    (canvasSize.height - 52) / (view.height * view.initialScale)));
  const MOVE_EPS = 3 / (scale * WORLD);

  const [showLabels, setShowLabels] = useState(false);
  const [gridSnap, setGridSnap] = useState(!study);
  const [gridShow, setGridShow] = useState(!study);
  const [gridSize, setGridSize] = useState(0.5);
  const snap = (v: number) => gridSnap ? Math.round(v / gridSize) * gridSize : v;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(([entry]) => setCanvasSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  const atomsRef = useRef(atoms); useEffect(() => { atomsRef.current = atoms; }, [atoms]);
  const bondsRef = useRef(bonds); useEffect(() => { bondsRef.current = bonds; }, [bonds]);

  const editorInputRef = useRef<HTMLInputElement>(null);
  const [editor, setEditor] = useState<null | { bondId: number; value: string; left: number; top: number }>(null);

  const validateStr = (s: string) => {
    if (s === "" || s === "-" || s === "." || s === "-.") return false;
    const n = Number(s); return Number.isFinite(n);
  };
  const commitEditorIfOpen = useCallback((save: boolean) => {
    if (!editor) return;
    if (save && validateStr(editor.value)) {
      const val = Number(editor.value);
      const id = editor.bondId;
      setBonds(prev => prev.map(b => (b.id === id ? { ...b, k: val } : b)));
    }
    setEditor(null);
  }, [editor, setBonds]);

  function getCanvasPoint(e: React.PointerEvent<HTMLCanvasElement> | React.MouseEvent<HTMLCanvasElement>) {
    const c = canvasRef.current!; const rect = c.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const xDev = (e.clientX - rect.left) * dpr; const yDev = (e.clientY - rect.top) * dpr;
    const a = dpr * scale * WORLD;
    return { x: (xDev - c.width / 2) / a + view.x, y: (yDev - c.height / 2) / a + view.y };
  }
  function worldToCanvasCss(x: number, y: number) {
    const c = canvasRef.current!; const dpr = window.devicePixelRatio || 1;
    const a = dpr * scale * WORLD; const xDev = (x - view.x) * a + c.width / 2; const yDev = (y - view.y) * a + c.height / 2;
    return { cx: xDev / dpr, cy: yDev / dpr };
  }
  function hitTestAtom(x: number, y: number) {
    const r = 12 / (scale * WORLD);
    for (let i = atoms.length - 1; i >= 0; i--) {
      const a = atoms[i];
      if (Math.hypot(a.x - x, a.y - y) <= r) return a.id;
    }
    return null;
  }

  useEffect(() => {
    const c = canvasRef.current; if (!c) return;
    const ctx = c.getContext("2d"); if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const cssW = c.clientWidth, cssH = c.clientHeight;
    c.width = Math.max(1, Math.floor(cssW * dpr));
    c.height = Math.max(1, Math.floor(cssH * dpr));

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.setTransform(dpr * scale * WORLD, 0, 0, dpr * scale * WORLD, c.width / 2, c.height / 2);

    ctx.translate(-view.x, -view.y);
    const px = (n: number) => n / (scale * WORLD);

    if (gridShow) {
      const halfW = c.width / (2 * dpr * scale * WORLD);
      const halfH = c.height / (2 * dpr * scale * WORLD);
      const gs = gridSize;
      const majorEvery = 10;

      ctx.save();
      ctx.lineWidth = px(1);
      ctx.globalAlpha = 0.85;

      const xStart = Math.ceil((view.x - halfW) / gs) * gs;
      const xEnd = Math.floor((view.x + halfW) / gs) * gs;
      for (let x = xStart; x <= xEnd; x = +(x + gs).toFixed(12)) {
        const major = Math.round(x / gs) % majorEvery === 0;
        ctx.beginPath();
        ctx.moveTo(x, view.y - halfH);
        ctx.lineTo(x, view.y + halfH);
        ctx.strokeStyle = major ? "#bfd1db" : "#dfe9ee";
        ctx.globalAlpha = major ? 0.76 : 0.62;
        ctx.stroke();
      }

      const yStart = Math.ceil((view.y - halfH) / gs) * gs;
      const yEnd = Math.floor((view.y + halfH) / gs) * gs;
      for (let y = yStart; y <= yEnd; y = +(y + gs).toFixed(12)) {
        const major = Math.round(y / gs) % majorEvery === 0;
        ctx.beginPath();
        ctx.moveTo(view.x - halfW, y);
        ctx.lineTo(view.x + halfW, y);
        ctx.strokeStyle = major ? "#bfd1db" : "#dfe9ee";
        ctx.globalAlpha = major ? 0.76 : 0.62;
        ctx.stroke();
      }
      ctx.restore();
    }

    const px2 = (n: number) => n / (scale * WORLD);

    if (cell) {
      ctx.save();
      ctx.strokeStyle = "#658399";
      ctx.lineWidth = px2(1.4);
      ctx.setLineDash([px2(3), px2(4)]);
      ctx.strokeRect(cell.left, cell.top, cell.right - cell.left, cell.bottom - cell.top);
      ctx.restore();
    }

    for (const [id, { start, gap, reentrant }] of sectors) {
      if (!reentrant && id !== inspected) continue;
      const { x, y } = byId.get(id)!;
      ctx.beginPath();
      ctx.arc(x, y, px(id === inspected ? 26 : 18), start, start + gap);
      ctx.strokeStyle = reentrant ? "#c3650b" : "#087d76";
      ctx.lineWidth = px(id === inspected ? 2.5 : 1.5);
      ctx.stroke();
      ctx.lineTo(x, y);
      ctx.fillStyle = reentrant ? "#fbb3384a" : "#2dd4bf40";
      ctx.fill();
    }

    ctx.lineWidth = px2(2);
    ctx.globalAlpha = 0.95;
    bonds.forEach(b => {
      const ai = byId.get(b.i), aj = byId.get(b.j); if (!ai || !aj) return;
      const bothSel = selected.has(b.i) && selected.has(b.j);
      const segments = periodicBondSegments(ai, aj, cell);
      ctx.beginPath();
      for (const [start, end] of segments) {
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
      }
      ctx.strokeStyle = bothSel ? "#c45a12" : "#334f6b";
      ctx.lineWidth = bothSel ? px2(3) : px2(2);
      ctx.stroke();

      if (!showLabels && !bothSel) return;
      const [start, end] = segments.reduce((longest, segment) => {
        const length = ([a, b]: typeof segment) => Math.hypot(a.x - b.x, a.y - b.y);
        return length(segment) > length(longest) ? segment : longest;
      });
      const mx = (start.x + end.x) / 2, my = (start.y + end.y) / 2;
      const label = `k=${b.k}`;
      ctx.font = `${px2(12)}px ui-sans-serif`;
      const metrics = ctx.measureText(label);
      const padX = px2(4), h = px2(16);
      ctx.save(); ctx.translate(mx, my);
      ctx.globalAlpha = 0.92; ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = px2(1);
      roundedRect(ctx, -(metrics.width/2 + padX), -h/2, metrics.width + padX*2, h, px2(6));
      ctx.fill(); ctx.stroke();
      ctx.globalAlpha = 1; ctx.fillStyle = "#0f172a";
      ctx.fillText(label, -metrics.width/2, px2(4.5));
      ctx.restore();
    });

    ctx.globalAlpha = 1;
    atoms.forEach(a => {
      const sel = selected.has(a.id);
      const r = px2(7.5);
      if (sel) {
        ctx.beginPath(); ctx.arc(a.x, a.y, r * 1.65, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(249,142,48,0.23)"; ctx.fill();
      }
      ctx.beginPath(); ctx.arc(a.x, a.y, r, 0, Math.PI * 2);
      ctx.fillStyle = sel ? "#fb923c" : "#13b7ae"; ctx.fill();
      ctx.lineWidth = px2(1.8); ctx.strokeStyle = sel ? "#9a410d" : "#09565e"; ctx.stroke();
      ctx.fillStyle = "#111827"; ctx.font = `${px2(12)}px ui-sans-serif`; if (showLabels || sel) ctx.fillText(`${a.id}`, a.x + px2(10), a.y - px2(10));
    });
  }, [atoms, bonds, scale, byId, selected, gridShow, gridSize, showLabels, WORLD, canvasSize, view, cell, sectors, inspected]);

  function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    const rr = Math.min(r, Math.abs(w)/2, Math.abs(h)/2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.arcTo(x + w, y, x + w, y + rr, rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
    ctx.lineTo(x + rr, y + h);
    ctx.arcTo(x, y + h, x, y + h - rr, rr);
    ctx.lineTo(x, y + rr);
    ctx.arcTo(x, y, x + rr, y, rr);
  }

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    wrapperRef.current?.focus({ preventScroll: true });
    if (editor && e.target !== editorInputRef.current) commitEditorIfOpen(true);
    e.preventDefault();
    const p = getCanvasPoint(e);
    const id = hitTestAtom(p.x, p.y);
    const ids = id == null ? new Set<number>() : selected.has(id) ? selected : new Set([id]);
    dragRef.current = { start: p, id, moved: false, ids };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d || d.id == null || !(e.buttons & 1)) return;
    const p = getCanvasPoint(e);
    const dx = p.x - d.start.x, dy = p.y - d.start.y;
    if (!d.moved && Math.hypot(dx, dy) <= MOVE_EPS) return;
    d.moved = true;
    setPreview({ id: d.id, atoms: moveAtoms(savedAtoms, d.ids, d.id, dx, dy, gridSnap ? gridSize : 0) });
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (!d) return;

    if (d.moved) {
      if (preview && preview.atoms !== savedAtoms && e.type !== "pointercancel") {
        setAtoms(preview.atoms);
        if (showAngles) setSelected(d.ids);
      }
      setPreview(null);
    } else {
      const id = d.id;
      if (id != null) {
        if (e.shiftKey || e.pointerType === "touch") {
          const next = new Set(selected);
          if (next.has(id)) next.delete(id); else next.add(id);
          setSelected(next);
        } else {
          setSelected(new Set([id]));
        }
      } else {
        if (!e.shiftKey) setSelected(new Set());
      }
    }
    dragRef.current = null;
  };

  const onDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const p = getCanvasPoint(e);
    let best: { id: number; mx: number; my: number; dist: number; k: number } | null = null;
    for (const b of bondsRef.current) {
      const ai = byId.get(b.i), aj = byId.get(b.j); if (!ai || !aj) continue;
      for (const [a, z] of periodicBondSegments(ai, aj, cell)) {
        const mx = (a.x + z.x) / 2, my = (a.y + z.y) / 2;
        const d = Math.hypot(mx - p.x, my - p.y);
        if (!best || d < best.dist) best = { id: b.id, mx, my, dist: d, k: b.k };
      }
    }
    if (!best) return;
    const hitRadius = 18 / (scale * WORLD); if (best.dist > hitRadius) return;
    const { cx, cy } = worldToCanvasCss(best.mx, best.my);
    setEditor({ bondId: best.id, value: String(best.k), left: cx, top: cy });
  };

  function nextAtomId(list: Atom[]) { let m = 0; for (const a of list) if (typeof a.id === "number" && a.id > m) m = a.id; return m + 1; }
  function nextBondId(list: Bond[]) { let m = 0; for (const b of list) if (typeof b.id === "number" && b.id > m) m = b.id; return m + 1; }

  const clipboard = useRef<Fragment | undefined>(undefined);

  function copySelection() {
    const sel = selected; if (sel.size === 0) return null;
    const A = atomsRef.current.filter(a => sel.has(a.id)).map(a => ({ ...a }));
    const idSet = new Set(A.map(a => a.id));
    const B = bondsRef.current.filter(b => idSet.has(b.i) && idSet.has(b.j)).map(b => ({ ...b }));
    const angles = model?.angles.filter(a => [a.i, a.j, a.k].every(id => idSet.has(id))) ?? [];
    return { A, B, angles };
  }

  function pasteSelection(payload?: Fragment) {
    const data = payload ?? copySelection(); if (!data || data.A.length === 0) return;
    const srcAtoms = data.A, srcBonds = data.B;

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const a of srcAtoms) { if (a.x < minX) minX = a.x; if (a.y < minY) minY = a.y; if (a.x > maxX) maxX = a.x; if (a.y > maxY) maxY = a.y; }
    const w = maxX - minX, h = maxY - minY;
    const dx = Math.max(0.06, w * 0.15), dy = Math.max(0.06, h * 0.15);

    const atomStart = nextAtomId(atomsRef.current);
    const bondStart = nextBondId(bondsRef.current);

    const idMap = new Map<number, number>();
    let nextId = atomStart;
    const newAtoms: Atom[] = srcAtoms.map(a => { const nid = nextId++; idMap.set(a.id, nid); return { ...a, id: nid, x: snap(a.x + dx), y: snap(a.y + dy) }; });
    let nextBond = bondStart;
    const newBonds: Bond[] = srcBonds.map(b => ({ ...b, id: nextBond++, i: idMap.get(b.i)!, j: idMap.get(b.j)! }));

    const angles = data.angles.map(a => ({ ...a, i: idMap.get(a.i)!, j: idMap.get(a.j)!, k: idMap.get(a.k)! }));
    appendSelection(newAtoms, newBonds, angles);
    setSelected(new Set(newAtoms.map(a => a.id)));
  }

  const onWrapperKeyDown: React.KeyboardEventHandler<HTMLDivElement> = (e) => {
    if (editor && document.activeElement === editorInputRef.current) return;

    const mod = e.ctrlKey || e.metaKey;
    const key = e.key;

    if (key === "Delete" || key === "Backspace" || e.code === "Delete" || e.code === "Backspace") {
      const ids = [...selected];
      if (ids.length) {
        commitEditorIfOpen(true);
        removeByIds(ids);
        setSelected(new Set());
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }

    if (mod && (key === "c" || key === "C")) {
      const payload = copySelection();
      if (payload) { clipboard.current = payload; e.preventDefault(); e.stopPropagation(); }
      return;
    }

    if (mod && (key === "v" || key === "V")) {
      const payload = clipboard.current;
      if (!payload && selected.size > 0) {
        const p = copySelection(); if (p) clipboard.current = p;
      }
      pasteSelection(clipboard.current);
      e.preventDefault(); e.stopPropagation();
      return;
    }

    if (mod && (key === "b" || key === "B")) {
      if (selected.size === 2) {
        addBond();
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }
  };

  useEffect(() => {
    const el = wrapperRef.current; if (!el) return;
    const handler = (ev: MouseEvent) => {
      if (!editor) return;
      if (ev.target === editorInputRef.current) return;
      commitEditorIfOpen(true);
    };
    el.addEventListener("mousedown", handler, { capture: true });
    return () => el.removeEventListener("mousedown", handler, { capture: true });
  }, [editor, commitEditorIfOpen]);

  return (
    <div className={showAngles ? "angle-layout" : ""}>
      <div
        ref={wrapperRef}
        tabIndex={0}
        onKeyDown={onWrapperKeyDown}
        className="relative"
      >
        <style>{`
          .bond-k-input { -moz-appearance: textfield; }
          .bond-k-input::-webkit-outer-spin-button,
          .bond-k-input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
        `}</style>

        <canvas
          ref={canvasRef}
          aria-label="Network editing canvas"
          style={{ touchAction: "none", cursor: preview ? "grabbing" : "default" }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onDoubleClick={onDoubleClick}
          onContextMenu={(e) => e.preventDefault()}
        />

        {editor && (
          <input
            ref={editorInputRef}
            className="bond-k-input absolute z-10 rounded-xl shadow-sm px-2 py-1 text-xs font-mono bg-white
                       border border-slate-300 outline-none focus:border-sky-400 ring-2 ring-sky-300"
            aria-label="Bond stiffness" type="number" inputMode="decimal" step="0.001"
            value={editor.value}
            onChange={(e) => setEditor(ed => ed ? { ...ed, value: e.target.value } : ed)}
            onBlur={() => commitEditorIfOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Escape") { commitEditorIfOpen(false); }
              else if (e.key === "Enter") { (e.currentTarget as HTMLInputElement).blur(); }
            }}
            style={{ left: Math.max(4, Math.min(editor.left + 8, canvasSize.width - 92)), top: Math.max(4, editor.top - 12), width: 88 }}
            autoFocus
          />
        )}
      </div>
      {showAngles && <aside className="angle-panel" aria-label="Angle map">
        <AngleReadout sectors={sectors} inspected={inspected} tilted={tilted} />
        {study ? !preview && study :
          <a href="?example=reentrant-honeycomb" target="_blank" rel="noreferrer">Explore the honeycomb study ↗</a>}
      </aside>}
      <div className="view-tools">
        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-1">
            <input type="checkbox" checked={gridShow} onChange={e => setGridShow(e.target.checked)} />
            <span>Grid</span>
          </label>
          <label className="inline-flex items-center gap-1">
            <input type="checkbox" checked={gridSnap} onChange={(e) => setGridSnap(e.target.checked)} />
            <span>Snap</span>
          </label>
        </div>
        <label>Spacing
          <select
            value={String(gridSize)}
            onChange={e => setGridSize(Number(e.target.value))}
            className="rounded-md border border-slate-300 px-1 py-1"
          >
            <option value="0.5">0.5</option>
            <option value="0.25">0.25</option>
            <option value="0.1">0.1</option>
            <option value="0.05">0.05</option>
            <option value="0.01">0.01</option>
          </select>
        </label>
        <label><input type="checkbox" checked={showLabels} onChange={e => setShowLabels(e.target.checked)} /> Labels</label>
        {children}
        <details><summary>Shortcuts</summary><p>
          Shift+click or tap to select multiple atoms. Drag to move the selection. Ctrl/⌘+B connects two atoms. Delete removes the selection. Ctrl/⌘+C and Ctrl/⌘+V duplicate it. Double-click a bond midpoint to edit its stiffness.
        </p></details>
      </div>
    </div>
  );
}
