#!/usr/bin/env python3
"""Bake four walk phases and a resting pose for each distinct camp troop tier."""
import argparse
from concurrent.futures import ProcessPoolExecutor
import json
import runpy
from zipfile import ZipFile

from native_art.bundle import ROOT, digest
from native_art.camp_sheet import bake, bounds, cell_for
from native_art.scene_graph import graph_for
from native_art.sc6 import require
from native_art.source_csv import animation_blocks, decoded_rows, inherited_levels, records
from native_art.village_source import VillageSource


def sample(source, event, count):
    path = event['SWF']
    scene = source.scene(path)
    name = event['ExportName']
    if event.get('HasDirections') == 'TRUE':
        directions = sorted(n for n in scene.exports if n.startswith(name + '_') and n[len(name)+1:].isdigit())
        name = directions[len(directions)//2]
    graph = graph_for(scene, [name])
    root = scene.exports[name]
    clip = graph['clips'][str(root)]
    length = len(clip['timeline'])
    frames = [i * length // count for i in range(min(count, length))]
    scale = float(event.get('Scale') or 100) / 100
    textures = {t: source.texture(path, t) for shape in graph['shapes'].values() for t, _ in shape}
    poses = [(graph, root, frame, scale, textures) for frame in frames]
    return poses, dict(scene=path, export=name, scale=scale, frames=frames, length=length, fps=clip['fps'])


def tier(source, events):
    """The poses of one tier: up to four phases of the walk, then the resting pose."""
    walk, motion = sample(source, next(e for e in events if e['Name'] == 'walk'), 4)
    idle, rest = sample(source, next(e for e in events if e['Name'] == 'idle'), 1)
    art = tuple((m['scene'], m['export'], tuple(m['frames'])) for m in (motion, rest))
    return walk + idle, motion, rest, (*art, round(rest['scale'] / motion['scale'], 6))


def render_family(job):
    archive, kind, tiers = job
    result = []
    with ZipFile(archive) as apk:
        source = VillageSource(apk)
        ready, widths = [], {}
        for level, animation, events in tiers:
            try:
                poses, walk, idle, art = tier(source, events)
                # Tiers of the same art share a sheet, sized for the largest of them.
                widths[art] = max(widths.get(art, 0), bounds(poses)[2])
            except Exception as exc:
                raise ValueError(f'{kind} level {level}: {animation}') from exc
            ready.append((level, animation, poses, walk, idle, art))
        for level, animation, poses, walk, idle, art in ready:
            data, metrics = bake(poses, cell_for(widths[art]))
            metrics['frameMs'] = round(250 * walk['length'] / walk['fps'], 2)
            result.append((level, animation, data, metrics, dict(walk=walk, idle=idle)))
        print(kind, len(result), flush=True)
        return kind, result, source.pins


def generate(source):
    names = runpy.run_path(str(ROOT/'scripts/import-native-progression.py'))['TROOPS'].copy()
    names['skywagon'] = 'Air Troop Launcher'
    chars = records(decoded_rows(source.read('logic/characters.csv')))
    clips = {kind: [level['Animation'] for level in inherited_levels(chars[name])]
             for kind, name in names.items()}
    wanted = {name for levels in clips.values() for name in levels}
    selected, active = [], False
    for row in decoded_rows(source.read('csv/animations.csv')):
        if row and row[0]:
            active = row[0] in wanted
        if active:
            selected.append(row)
    blocks = animation_blocks(selected)
    jobs = []
    for kind, levels in clips.items():
        tiers = [(i+1, name, blocks[name]['rows']) for i, name in enumerate(levels)
                 if not i or name != levels[i-1]]
        jobs.append((source.archive.filename, kind, tiers))
    files, metrics, profile, levels = {}, {}, {}, {}
    # Keep each family on one worker so its levels share decoded scene textures.
    with ProcessPoolExecutor(max_workers=5) as pool:
        for kind, results, pins in pool.map(render_family, jobs):
            source.pins.update(pins)
            seen = {}
            levels[kind] = []
            for level, animation, data, info, meta in results:
                sha = digest(data)
                # Identical pixels can have different authored scales (PEKKA).
                key = kind if level == 1 else f'{kind}-{level}'
                texture = seen.setdefault(sha, key)
                files[f'public/assets/camp-troops/{texture}.webp'] = data
                metrics[key] = dict(texture=texture, **info)
                levels[kind].append([level, key])
                profile[animation] = dict(key=key, sha256=sha, **meta)
    require(len(levels) == 58 and len(profile) == 365, 'Unexpected camp troop roster')
    files['reference/troops/camp-poses-19.json'] = (json.dumps(dict(version=source.version,
        sources=dict(sorted(source.pins.items())), animations=profile, clips=clips), indent=2) + '\n').encode()
    files['reference/troops/camp-metrics-19.json'] = (json.dumps(dict(troops=metrics, levels=levels), indent=2) + '\n').encode()
    return files


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(VillageSource(archive)).items():
            target = ROOT/path
            if args.check:
                require(target.read_bytes() == data, 'Changed ' + path)
            else:
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(data)
