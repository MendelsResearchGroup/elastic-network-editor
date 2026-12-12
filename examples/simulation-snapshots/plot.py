from itertools import product
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from matplotlib.colors import to_rgb
from matplotlib.patches import Circle, FancyArrowPatch, Polygon, Rectangle

HERE = Path(__file__).resolve().parent / "output"
INK = "#17263b"
MUTED = "#456078"
ACCENTS = ("#126781", "#a84618")
ELEMENT = {
    "C": "#3e536a",
    "N": "#2070bc",
    "O": "#ca3e4e",
    "S": "#b77a09",
}


def snapshot(name):
    lines = (HERE / name).read_text().splitlines()
    bounds = np.array([line.split() for line in lines[5:8]], float)
    atoms = {
        int(atom_id): (int(kind), np.array([x, y, z], float))
        for atom_id, kind, x, y, z in map(str.split, lines[9:])
    }
    assert len(atoms) == int(lines[3])
    return bounds, atoms


def cells(bounds, atoms, motifs):
    lengths = np.diff(bounds[:2]).ravel()
    origin = bounds[:2].mean(1)
    tiles = []
    for motif in motifs:
        points = np.array([atoms[atom_id][1][:2] for atom_id in motif]) - origin
        offsets = points - points[0]
        offsets -= np.round(offsets / lengths) * lengths
        points = points[0] + offsets
        points -= lengths * np.floor(points.mean(0) / lengths + 0.5)
        centered = points - points.mean(0)
        order = np.argsort(np.arctan2(centered[:, 1], centered[:, 0]))
        tiles.append((points[order], centered[0]))
    return lengths, tiles


def rotation_arrow(ax, center, sense, color):
    angles = np.deg2rad(np.linspace(-142, -16, 30))
    points = center + 0.30 * np.column_stack((np.cos(angles), np.sin(angles)))
    if sense < 0:
        points = points[::-1]
    ax.plot(*points.T, color=color, lw=1.5, solid_capstyle="round", zorder=8)
    ax.add_patch(FancyArrowPatch(points[-5], points[-1], arrowstyle="-|>",
                                mutation_scale=10, lw=1.3, color=color, zorder=9))


def network(ax, lengths, tiles, selected, reference, rotations=None):
    ax.set(xlim=(-3.07, 3.07), ylim=(-3.07, 3.07), aspect="equal")
    ax.axis("off")
    boundary = Rectangle(-lengths / 2, *lengths, facecolor="#f8fafc", edgecolor="none")
    ax.add_patch(boundary)
    if rotations is not None:
        ax.add_patch(Rectangle(-reference / 2, *reference, fill=False, edgecolor="#8c9cac",
                               linestyle=(0, (2, 1.7)), lw=0.9, zorder=5))
    for index, (polygon, _) in enumerate(tiles):
        if index in selected:
            color = ACCENTS[selected.index(index)]
            fill = np.array(to_rgb(color)) * 0.16 + 0.84
            line_width = 1.35
        else:
            color, fill, line_width = "#587289", "#eaf0f5", 1
        for offset in product((-1, 0, 1), repeat=2):
            points = polygon + np.asarray(offset) * lengths
            if np.any(points.max(0) < -lengths / 2) or np.any(points.min(0) > lengths / 2):
                continue
            patch = Polygon(points, facecolor=fill, edgecolor=color,
                            lw=line_width, joinstyle="round", zorder=3)
            ax.add_patch(patch)
            patch.set_clip_path(boundary)
            corners = ax.scatter(*points.T, s=9, color=color, zorder=4, linewidths=0.25,
                                 edgecolors="white")
            corners.set_clip_path(boundary)
        if index in selected and rotations is not None:
            rotation_arrow(ax, polygon.mean(0), rotations[index], color)
    ax.add_patch(Rectangle(-lengths / 2, *lengths, fill=False,
                           edgecolor="#8092a4", lw=0.75, zorder=6))


def peptide(ax):
    _, atoms = snapshot("peptide.dump")
    elements = {1: "C", 2: "C", 3: "O", 5: "N", 6: "C", 7: "C",
                8: "C", 9: "O", 12: "S"}
    atom_ids = [atom_id for atom_id, (kind, _) in atoms.items() if kind in elements]
    points = np.array([atoms[atom_id][1] for atom_id in atom_ids])
    points -= points.mean(0)
    _, _, basis = np.linalg.svd(points, full_matrices=False)
    points = points @ basis.T
    angle = np.deg2rad(18)
    points[:, 1], points[:, 2] = (
        np.cos(angle) * points[:, 1] + np.sin(angle) * points[:, 2],
        -np.sin(angle) * points[:, 1] + np.cos(angle) * points[:, 2],
    )
    points[:, :2] -= (points[:, :2].min(0) + points[:, :2].max(0)) / 2
    points *= 5.1 / max(np.ptp(points[:, :2], axis=0))
    coords = dict(zip(atom_ids, points))
    colors = {atom_id: ELEMENT[elements[atoms[atom_id][0]]] for atom_id in coords}
    bonds = (HERE / "data.peptide").read_text().split("\nBonds", 1)[1].split("\nAngles", 1)[0]
    edges = [tuple(map(int, line.split()[2:4])) for line in bonds.splitlines() if line.strip()]
    shapes = []
    for left, right in edges:
        if left not in coords or right not in coords:
            continue
        a, b = coords[left], coords[right]
        midpoint = (a + b) / 2
        shapes.append(((a[2] + midpoint[2]) / 2, "bond", a, midpoint, colors[left]))
        shapes.append(((b[2] + midpoint[2]) / 2, "bond", b, midpoint, colors[right]))
    for atom_id, point in coords.items():
        shapes.append((point[2], "atom", point, None, colors[atom_id]))
    for index, (_, kind, a, b, color) in enumerate(sorted(shapes, key=lambda shape: shape[0]), start=2):
        if kind == "bond":
            aa, bb = np.array([a, b])[:, :2].T
            ax.plot(aa, bb, color=color, lw=2.6, solid_capstyle="round", zorder=index)
        else:
            ax.add_patch(Circle(a[:2], 0.112, facecolor=color, edgecolor="#ffffff",
                                linewidth=0.32, zorder=index))
            ax.add_patch(Circle(a[:2] + [-0.028, 0.035], 0.036, facecolor="white",
                                edgecolor="none", alpha=0.45, zorder=index + 0.1))
    ax.set(xlim=(-3.07, 3.07), ylim=(-3.07, 3.07), aspect="equal")
    ax.axis("off")


def panel_label(ax, letter, title):
    ax.text(0.005, 1.045, letter, transform=ax.transAxes, fontsize=12,
            fontweight="bold", color=INK, va="center")
    ax.text(0.145, 1.045, title, transform=ax.transAxes, fontsize=11,
            fontweight="bold", color=INK, va="center")


bonds = json.loads((HERE / "square-bonds.json").read_text())
motifs = []
for start in range(0, len(bonds), 6):
    tile_bonds = bonds[start:start + 6]
    nodes = sorted({bond[key] for bond in tile_bonds for key in ("i", "j")})
    assert len(nodes) == 4 and sum(bond["type"] == 1 for bond in tile_bonds) == 4
    motifs.append(nodes)

reference, before = cells(*snapshot("relaxed.dump"), motifs)
lengths, after = cells(*snapshot("compressed.dump"), motifs)
strains = lengths / reference - 1
assert np.isclose(strains[0], -0.15, atol=1e-6)
assert np.isclose(strains[1], -0.15, atol=0.001)
print("Measured horizontal and transverse strains:", strains)
centers = np.array([tile.mean(0) for tile, vector in before])
selected = [int(np.argmin(np.linalg.norm(centers - point, axis=1)))
            for point in ([0, 0], [reference[0] / 4, 0])]
rotations = []
for (_, a), (_, b) in zip(before, after):
    rotations.append(np.arctan2(a[0] * b[1] - a[1] * b[0], np.dot(a, b)))
assert rotations[selected[0]] * rotations[selected[1]] < 0, (centers, np.rad2deg(rotations), selected)
print("Selected square rotations (degrees):", np.rad2deg(np.array(rotations)[selected]))

fig, axes = plt.subplots(1, 3, figsize=(7.4, 2.67))
fig.subplots_adjust(left=0.017, right=0.984, bottom=0.06, top=0.85, wspace=0.13)
for ax, letter, title in zip(axes, "abc", ("Relaxed network", "15% compression", "Solvated peptide")):
    panel_label(ax, letter, title)
network(axes[0], reference, before, selected, reference)
network(axes[1], lengths, after, selected, reference, rotations)
peptide(axes[2])
for symbol, placement in zip(("C", "N", "O", "S"), (0.24, 0.43, 0.62, 0.81)):
    axes[2].scatter([placement - 0.064], [-0.02], s=22, color=ELEMENT[symbol],
                    transform=axes[2].transAxes, clip_on=False)
    axes[2].text(placement - 0.025, -0.02, symbol, fontsize=9, color=MUTED,
                 transform=axes[2].transAxes, va="center", ha="left")

fig.savefig(HERE / "simulation-examples.png", dpi=450, facecolor="white")
