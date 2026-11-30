"""Import Home collector icons, their fill thresholds and grouped-collection setting."""
import argparse
from io import BytesIO
import json

from PIL import Image
from native_art.bundle import BUNDLE, ROOT, digest, source
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, records
from native_art.ui_artwork import Artwork

ART = 'assets/environment/collection-bubbles.webp'
CATALOG = ROOT / 'reference/hud/collection-bubbles.json'
BUILDINGS = {'goldmine': 'Gold Mine', 'collector': 'Elixir Collector', 'darkdrill': 'Dark Elixir Drill'}


def build():
    manifest = json.loads((ROOT / 'reference/full-client/manifest.json').read_text())
    files = {'sc/ui.sc', 'logic/buildings.csv', 'logic/resources.csv', 'logic/globals.csv'}
    pins = {r['path']: r['sha256'] for r in manifest['files'] if r['path'] in files}
    buildings, resources, globals_ = [
        records(decoded_rows(source('logic/' + name + '.csv', pins)))
        for name in ['buildings', 'resources', 'globals']
    ]
    art = Artwork('sc/ui.sc', pins)
    size = (56, 66)
    sheet = Image.new('RGBA', (size[0] * len(BUILDINGS), size[1] * 2))
    kinds = {}
    for col, (kind, name) in enumerate(BUILDINGS.items()):
        levels = buildings[name]
        resource = levels[0]['ProducesResource']
        base = resources[resource][0]['ResourceIconExportName']
        kinds[kind] = dict(icon=base, column=col, limits=[int(l['ResourceIconLimit']) for l in levels])
        for full, export in enumerate([base, base + '_full']):
            draws = list(art.scene.draw_list(art.scene.exports[export], 0))
            icon = art.sprite(draws)
            require(icon.size == size, 'Unexpected resource icon bounds')
            sheet.paste(icon, (col * size[0], full * size[1]))
    out = BytesIO()
    sheet.save(out, format='WEBP', lossless=True, method=6)
    grouped = globals_['COLLECT_ALL_RESOURCES_AT_ONCE'][0]['BooleanValue'] == 'TRUE'
    require(grouped, 'Unexpected collector behavior')
    record = dict(bundle=BUNDLE, sources=pins, collectAll=grouped, kinds=kinds,
                  path='/' + ART, frameSize=list(size), sha256=digest(out.getvalue()))
    return {ROOT / 'public' / ART: out.getvalue(), CATALOG: (json.dumps(record, indent=2) + '\n').encode()}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for path, data in build().items():
        if args.check:
            require(path.is_file() and path.read_bytes() == data, f'Outdated {path}')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        print(path.relative_to(ROOT))
