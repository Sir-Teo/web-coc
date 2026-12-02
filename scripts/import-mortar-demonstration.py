"""Render the pinned DefenseMortar preview at the same registration for both weapons."""
import argparse
import json
import runpy
from io import BytesIO

import numpy as np
from PIL import Image
from native_art.bundle import ROOT, source
from native_art.sc6 import require
from native_art.source_csv import records, decoded_rows

m = runpy.run_path(str(ROOT / 'scripts/import-native-mortar.py'))
sampler = runpy.run_path(str(ROOT / 'scripts/native-tesla-gpu-fixtures.py'))
folder = ROOT / 'public/assets/hud-native/mortar-info'
preview_csv = 'csv/preview_scenarios.csv'
pins = {preview_csv: '020e38b78843a9a118e56dff3c4383fa3b61928bcb18e382e5f46513911d0dbd',
        'sc/buildings_68.sctx': 'ba24538bee15ab16a4908bce2186ce16c8489834592856a21dfe4d0e353366f5'}
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--check', action='store_true')
check = parser.parse_args().check

def write(path, data):
    if check:
        require(path.read_bytes() == data, f'Mortar preview differs: {path}')
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)

def render(graph, name, textures, root, controls=None):
    parts = (m['poses'](graph, name, root=root, controls=controls) if controls else
             sampler['nodes'](graph, graph['exports'][name], 0, root))
    rgba = sampler['compose'](parts, textures, 512)
    rgba[:, :, :3] /= np.where(rgba[:, :, 3:4] > 0, rgba[:, :, 3:4], 1)
    return Image.fromarray(np.round(rgba.clip(0, 1) * 255).astype('uint8'))

def image(name, frame):
    buf = BytesIO()
    frame.save(buf, 'WEBP', lossless=True, method=6)
    write(folder / (name + '.webp'), buf.getvalue())

native = json.loads((ROOT / 'reference/mortar/native.json').read_text())
rows = records(decoded_rows(source(preview_csv, pins)))['DefenseMortar']
building = [int(rows[0]['BuildingX']), int(rows[0]['BuildingY'])]
walls = {(int(r['BuildingX']), int(r['BuildingY'])) for r in rows if r.get('Buildings') == 'Wall'}
units = [dict(name=r['Character'], tile=[int(r['CharacterX']), int(r['CharacterY'])],
              ms=int(r['CharacterTimeMS'])) for r in rows if r.get('Character')]
require(len(walls) == 24 and len(units) == 4, 'DefenseMortar scenario changed')
center = [256, 155]
scale = .85
scene = dict(sources=pins, name='DefenseMortar', building=building, walls=sorted(walls), troops=units,
             camera={k: int(rows[0]['Camera'+k]) for k in ('Scale','OffsetX','OffsetY')},
             projection=dict(center=center, halfTile=[28*scale,21*scale], size=512))
write(ROOT/'reference/mortar/demonstration.json', (json.dumps(scene, indent=2)+'\n').encode())

def root_at(x, y, anchor_y):
    dx, dy = x - building[0] - 1.5, y - building[1] - 1.5
    return np.array([[scale, 0, center[0] + scale * (dx-dy)*28],
                     [0, scale, center[1] + scale * ((dx+dy)*21-anchor_y)], [0, 0, 1]])

sc = m['SC6'](source('sc/buildings.sc', m['PINS']))
wall_names = ['defense_wall_lvl1' + suffix for suffix in ('', '_1', '_2', '_3')]
wall_graph = m['capture_graph'](sc, {n: sc.exports[n] for n in wall_names})
textures = {68: np.asarray(m['decode_sctx'](source('sc/buildings_68.sctx', pins))) / 255}
for front in (False, True):
    frame = Image.new('RGBA', (512, 512))
    for x, y in sorted(walls, key=lambda xy: (sum(xy), xy)):
        if ((x == 28 or y == 28) != front): continue
        idx = int((x-1, y) in walls) + 2*int((x, y-1) in walls)
        frame.alpha_composite(render(wall_graph, wall_names[idx], textures, root_at(x+.5, y+.5, 26)))
    image('walls-' + ('front' if front else 'back'), frame)
graph = native['world']['graph']
textures = {i: np.asarray(m['decode_sctx'](source('sc/' + sc.textures[i]['external'], m['PINS']))) / 255 for i in (8,25,36,39,66)}
root = root_at(building[0]+1.5, building[1]+1.5, 80)
base = render(graph, 'mortar_base', textures, root)
for row in native['buildings']['Mortar']:
    level = int(row['BuildingLevel'])
    for mode in (('normal','equipped','burst') if level >= 8 else ('normal',)):
        body = row['AlternateExportName' if mode == 'burst' else 'ExportName']
        turret = render(graph, body, textures, root, {'turret': 45, 'gearup': False if mode == 'normal' else 0})
        image(f'{level}-{mode}', Image.alpha_composite(base, turret))
projectile_exports = {rows[0]['ExportName'] for rows in native['projectiles'].values()}
effect_exports = {native['particles'][name][0]['ParticleExportName'] for name in ('Ring','Explosion_1_small','bomb_crater_small')}
for export in sorted(projectile_exports | effect_exports):
    frame = render(graph, export, textures, np.array([[1,0,256],[0,1,256],[0,0,1]]))
    image(export, frame.crop(frame.getbbox()))
