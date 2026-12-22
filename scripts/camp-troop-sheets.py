#!/usr/bin/env python3
"""Bake the camp troop sheets from the troop packs this repository ships.

import-apk-camp-troops.py reads the client package and records which poses each level uses. The
packs under public/assets/troops-native hold the same scenes and pixels, so the sheets can be
baked again, at another size for example, without the package.

    python3 scripts/camp-troop-sheets.py [--check] [kind ...]
"""
import argparse
from concurrent.futures import ProcessPoolExecutor
from io import BytesIO
import json

import numpy as np
from PIL import Image
from native_art.bundle import ROOT, digest
from native_art.camp_sheet import bake, bounds, cell_for
from native_art.sc6 import require

POSES = ROOT/'reference/troops/camp-poses-19.json'
METRICS = ROOT/'reference/troops/camp-metrics-19.json'
SHEETS = ROOT/'public/assets/camp-troops'


class Page:
    """A texture page kept as bytes: some hold sixteen million texels."""
    def __init__(self, path):
        self.pixels = np.array(Image.open(path).convert('RGBA'))
        self.shape = self.pixels.shape

    def __getitem__(self, index):
        return self.pixels[index] / 255


def load_scenes(kind):
    """The scenes of a troop. The levels of a later Laboratory are in a pack of their own."""
    root = ROOT/'public/assets/troops-native'/kind
    scenes = [scene for path in [root/'graph.json', *sorted(root.glob('*/graph.json'))]
              for scene in json.loads(path.read_text())['scenes'].items()]
    pages = {}
    for _, graph in scenes:
        # The rasterizer reads texture coordinates in the client's 16-bit units.
        for shape in graph['shapes'].values():
            for command in shape:
                vertices = np.array(command[1], dtype=float).reshape(-1, 4)
                vertices[:, 2:] *= 65535
                command[1] = vertices.reshape(-1).tolist()
        for texture in graph['textures'].values():
            path = texture['path']
            if path not in pages:
                pages[path] = Page(ROOT/'public'/path)
        graph['pages'] = {int(id_): pages[t['path']] for id_, t in graph['textures'].items()}
    return scenes


def poses_of(scenes, row):
    poses = []
    for part in ('walk', 'idle'):
        motion = row[part]
        scene = motion['scene'].removeprefix('sc/').removesuffix('.sc')
        graph = next((g for name, g in scenes if name == scene and motion['export'] in g['exports']), None)
        require(graph, f"No pack holds {motion['export']}")
        poses += [(graph, graph['exports'][motion['export']], frame, motion['scale'], graph['pages'])
                  for frame in motion['frames']]
    return poses


def art_of(row):
    """What a sheet shows, apart from its overall scale: tiers that agree share one sheet."""
    walk, idle = row['walk'], row['idle']
    return json.dumps([walk['scene'], walk['export'], walk['frames'], idle['scene'], idle['export'],
                       idle['frames'], round(idle['scale'] / walk['scale'], 6)])


def bake_family(job):
    kind, rows = job
    scenes = load_scenes(kind)
    ready = [(row, poses_of(scenes, row)) for row in rows]
    # The largest tier that shares a sheet decides how large it is.
    widths = {}
    for row, poses in ready:
        widths[art_of(row)] = max(widths.get(art_of(row), 0), bounds(poses)[2])
    return [(row['key'], *bake(poses, cell_for(widths[art_of(row)]))) for row, poses in ready]


def generate(kinds):
    profile, metrics = json.loads(POSES.read_text()), json.loads(METRICS.read_text())
    rows = {row['key']: row for row in profile['animations'].values()}
    jobs = [(kind, [rows[key] for _, key in levels]) for kind, levels in metrics['levels'].items()
            if not kinds or kind in kinds]
    files = {}
    with ProcessPoolExecutor(max_workers=4) as pool:
        for baked in pool.map(bake_family, jobs):
            seen = {}
            for key, data, info in baked:
                rows[key]['sha256'] = sha = digest(data)
                texture = seen.setdefault(sha, key)
                files[SHEETS/f'{texture}.webp'] = data
                metrics['troops'][key] = dict(texture=texture, **info,
                                              frameMs=metrics['troops'][key]['frameMs'])
    return files, profile, metrics


def same_sheet(stored, baked):
    """Encoders differ between library versions, so compare what players see."""
    a, b = (np.array(Image.open(BytesIO(data)).convert('RGBA')).astype(float) for data in (stored, baked))
    if a.shape != b.shape:
        return False
    for image in (a, b):
        image[:, :, :3] *= image[:, :, 3:] / 255
    return np.abs(a - b).mean() < 1


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('kinds', nargs='*', help='only these troops, such as "balloon"')
    args = parser.parse_args()
    files, profile, metrics = generate(args.kinds)
    if args.check:
        stored = json.loads(METRICS.read_text())
        changed = [path.name for path, data in files.items() if not same_sheet(path.read_bytes(), data)]
        changed += [key for key, row in metrics['troops'].items() if row != stored['troops'][key]]
        if changed:
            raise SystemExit('Changed camp sheets: ' + ', '.join(changed))
    else:
        for path, data in files.items():
            path.write_bytes(data)
        POSES.write_text(json.dumps(profile, indent=2) + '\n')
        METRICS.write_text(json.dumps(metrics, indent=2) + '\n')
    print(f"{len(files)} sheets {'checked' if args.check else 'baked'}")
