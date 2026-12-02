"""Render the Home Info demonstration using the pinned platforms, Archer and projectile exports."""
import argparse
import json
import runpy
from io import BytesIO

import numpy as np
from PIL import Image

from native_art.bundle import ROOT, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, records

mesh = runpy.run_path(str(ROOT / 'scripts/import-native-village-ui.py'))['preview_mesh']
folder = ROOT / 'reference/archer-tower'
out = ROOT / 'public/assets/archer-tower-native/demo'


def generate(check):
    def save(path, data):
        if check:
            require(path.read_bytes() == data, f'Demonstration differs: {path}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)

    def image(name, frames):
        buf = BytesIO()
        w, h = frames[0].size
        strip = Image.new('RGBA', (w * len(frames), h))
        for i, frame in enumerate(frames):
            strip.paste(frame, (i * w, 0))
        strip.save(buf, 'WEBP', lossless=True, method=6)
        save(out / (name + '.webp'), buf.getvalue())

    def scene(filename):
        graph = json.loads((folder / filename).read_text())
        return graph, *mesh(graph)

    buildings, platform, paint_platform = scene('buildings-runtime.json')
    residents, actor, paint_actor = scene('defenders-runtime.json')
    arrows, arrow, paint_arrow = scene('characters-runtime.json')
    definitions = json.loads((folder / 'native.json').read_text())
    animations = json.loads((folder / 'defenders-source.json').read_text())['animations']
    center = np.array([[1, 0, 104], [0, 1, 98], [0, 0, 1]])
    for row in definitions['levels']:
        level = int(row['BuildingLevel'])
        attack = next(r for r in animations[row['DefenderCharacter']]['rows'] if r['Name'] == 'attack')
        name = attack['ExportName'] + '_3'
        clip = residents['clips'][str(residents['exports'][name])]
        require(clip['fps'] == 24 and int(attack['ActionFrame']) == 5, 'Changed Archer release')
        for mode in (('long', 'fast') if level >= 10 else ('long',)):
            fast = mode == 'fast'
            body = row['AlternateExportName' if fast else 'ExportName']
            stage = paint_platform(platform(buildings, row['ExportNameBase'], root=center)
                                   + platform(buildings, body, root=center), 220)
            root = center.copy().astype(float)
            root[1, 2] += 60 - float(row['AltDefenderZ' if fast else 'DefenderZ']) * .5
            ms = int(row['AltAttackSpeed' if fast else 'AttackSpeed'])
            count = round(ms * clip['fps'] / 1000)
            require(count in (6, 12), 'Changed Archer fire interval')
            frames = []
            for frame in range(count):
                archer = paint_actor(actor(residents, name, frame, root=root), 220)
                combined = Image.alpha_composite(stage, archer)
                left, top, right, bottom = combined.getbbox()
                require(0 < left < right < 220 and 0 < top < bottom < 220, 'Clipped Archer Tower')
                frames.append(combined)
            image(f'{level}-{mode}', frames)

    for name in sorted({rows[0]['ExportName'] for rows in definitions['projectiles'].values()}):
        frame = paint_arrow(arrow(arrows, name, root=center), 220)
        image(name, [frame.crop(frame.getbbox())])
    balloon = json.loads((ROOT / 'public/assets/troops-native/balloon/graph.json').read_text())
    move = balloon['levels'][0]['states']['walk']
    graph = balloon['scenes'][move['scene']]
    poses, paint = mesh(graph)
    balloon_root = np.array([[1, 0, 256], [0, 1, 256], [0, 0, 1]])
    frame = paint(poses(graph, move['exports'][0], root=balloon_root), 512)
    image('balloon', [frame.crop(frame.getbbox())])

    path = 'csv/preview_scenarios.csv'
    pins = {path: '020e38b78843a9a118e56dff3c4383fa3b61928bcb18e382e5f46513911d0dbd'}
    rows = records(decoded_rows(source(path, pins)))
    scenarios = {}
    for name in sorted({r[k] for r in definitions['levels'] for k in ('PreviewScenario', 'AltPreviewScenario')}):
        entries = rows[name]
        require([r['Character'] for r in entries] == ['Barbarian', 'Balloon'], 'Changed preview opponents')
        first = entries[0]
        scenarios[name] = dict(building=[int(first['BuildingX']), int(first['BuildingY'])],
                               troops=[dict(character=r['Character'], tile=[int(r['CharacterX']), int(r['CharacterY'])],
                                           timeMs=int(r['CharacterTimeMS'])) for r in entries])
    save(folder / 'demonstrations.json', (json.dumps(dict(sources=pins, scenarios=scenarios), indent=2) + '\n').encode())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    generate(parser.parse_args().check)
