#!/usr/bin/env python3
"""Read the Home Village obstacles, regrowth rules and Gem Box from the supplied APK."""
import argparse
import importlib.util
import io
import json
import re
from zipfile import ZipFile
from native_art.bundle import ROOT
from native_art.sc6 import require
from native_art.village_source import VillageSource

TARGET = ROOT / 'reference/obstacles/catalog.json'
ART = 'assets/obstacles-native'
REGROW = ['Pine Tree', 'Square Bush', 'Square Tree', 'Square Tree 2', 'Tree Trunk 1',
          'Tree Trunk 2', 'Mushrooms', 'Fallen Tree']
STONES = ['Small Stone 1', 'Small Stone 2', 'Small Stone 3', 'Small Stone 4', 'Large Stone',
          'Large Stone2', 'Stone Pillar 1', 'Sharp Stone 1', 'Sharp Stone 2', 'Sharp Stone 3',
          'Sharp Stone 4', 'Sharp Stone 5']
GEMBOX = 'Bonus Gembox'
RESOURCES = {'Gold': 'gold', 'Elixir': 'elixir', 'DarkElixir': 'dark', 'Diamonds': 'gems'}


def compositor():
    """Load the same compositor as the building portraits."""
    spec = importlib.util.spec_from_file_location('full_catalog', ROOT / 'scripts/native-full-catalog.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def build(source):
    from native_art.source_csv import decoded_rows, records
    rows = records(decoded_rows(source.read('logic/obstacles.csv')))
    texts = {r[0]: r[1] for r in decoded_rows(source.read('localization/texts.csv'))[2:] if len(r) > 1}
    renderer = compositor()
    obstacles, files = [], {}
    for name in [*REGROW, *STONES, GEMBOX]:
        require(name in rows, f'Missing obstacle row: {name}')
        row = rows[name][0]
        require(row.get('VillageType', '') in ('', '0'), f'{name} is not a Home Village obstacle')
        slug = re.sub('[^a-z0-9]+', '-', name.lower()).strip('-')
        # One frame each; the Gem Box's rainbow is part of its idle art.
        image, registration = renderer.render([(row['SWF'], row['ExportName'])], source=source)
        path = f'{ART}/{slug}.png'
        buffer = io.BytesIO()
        image.save(buffer, format='PNG', optimize=True)
        files[ROOT / 'public' / path] = buffer.getvalue()
        loot = RESOURCES.get(row.get('LootResource', ''))
        record = dict(
            id=slug, name=texts.get(row.get('TID', ''), name), export=row['ExportName'],
            size=int(row['Width']), resource=RESOURCES[row['ClearResource']],
            cost=int(row['ClearCost']), seconds=int(row['ClearTimeSeconds']),
            regrowWeight=int(row.get('RespawnWeight') or 0),
        )
        if loot:
            record['loot'] = loot
        if row.get('LootCount'):
            record['lootCount'] = int(row['LootCount'])
        if row.get('AppearancePeriodHours'):
            record['appearanceHours'] = int(row['AppearancePeriodHours'])
            record['minRespawnHours'] = int(row.get('MinRespawnTimeHours') or 0)
        record['art'] = dict(path=path, **{k: registration[k] for k in
                                           ['width', 'height', 'originX', 'originY', 'rgbaSha256']})
        obstacles.append(record)
    catalog = dict(clientVersion=source.version, bundle=source.bundle,
                   sources=dict(sorted(source.pins.items())), obstacles=obstacles)
    files[TARGET] = (json.dumps(catalog, indent=2) + '\n').encode()
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        files = build(VillageSource(archive))
    for path, data in files.items():
        if args.check:
            require(path.exists() and path.read_bytes() == data, f'{path.relative_to(ROOT)} differs')
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
    print('Obstacles reproduce the client.' if args.check else f'Wrote {TARGET.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
