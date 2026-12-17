#!/usr/bin/env python3
"""Resolve the supplied roster's inherited scenario links and ordered deployment lanes."""
import argparse
import json
from zipfile import ZipFile

from native_art.bundle import ROOT, digest
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, records


def generate(apk):
    directory = ROOT / 'reference/hud'
    sources = {}

    def table(key):
        raw = apk.read('assets/' + key + '.csv')
        sources[key] = digest(raw)
        return records(decoded_rows(raw))

    inputs = table('csv/preview_scenarios')
    groups = {name: table('logic/' + name) for name in ['characters', 'spells', 'heroes', 'pets']}
    used = set()
    links = {}
    for file, candidates in [('unit-info-19', ['characters', 'spells']),
                              ('roster-sources-19', ['heroes', 'pets'])]:
        pictures = json.loads((directory / (file + '.json')).read_bytes())['pictures']
        for name in pictures:
            group, = [key for key in candidates if name in groups[key]]
            changes = [[level, row['PreviewScenario']]
                       for level, row in enumerate(groups[group][name], 1)
                       if row.get('PreviewScenario')]
            require(changes and changes[0][0] == 1, 'Missing scenario for ' + name)
            links[name] = changes
            used.update(key for _, key in changes)
    require(len(links) == 94, 'Review supported roster')
    squads = json.loads((ROOT / 'reference/full-client/squads-19.json').read_bytes())
    for squad in squads['squads'].values():
        name = squad['source']
        character = groups['characters'][name][0]
        require(int(character['GlobalID']) == squad['id'] and character['Squad'] == name,
                'Review squad scenario ' + name)
        links[name] = [[level, row['PreviewScenario']]
                       for level, row in enumerate(groups['characters'][name], 1)
                       if row.get('PreviewScenario')]
        require(links[name][0][0] == 1, 'Missing squad demonstration ' + name)
        used.update(key for _, key in links[name])
    scenes = {}
    for key in sorted(used):
        buildings, actors, spells, passengers, camera = [], [], [], [], []
        for row in inputs[key]:
            if row.get('Buildings'):
                buildings.append([row['Buildings'], int(row['BuildingX']), int(row['BuildingY']),
                                  row.get('BuildingAltMode') == 'TRUE',
                                  int(row.get('BuildingLevelOffset', 0))])
            if row.get('Character'):
                if 'CharacterX' not in row:
                    require(row.get('CharacterMaster'), 'Missing position in ' + key)
                    passengers.append([row['CharacterMaster'], row['Character']])
                else:
                    actors.append([row['Character'], int(row.get('CharacterTimeMS', 0)),
                                   int(row['CharacterX']), int(row['CharacterY']),
                                   row.get('CharacterDefense') == 'TRUE', row.get('CharacterMaster', '')])
            if row.get('Spell'):
                spells.append([row['Spell'], int(row['SpellTimeMS']),
                               int(row['SpellX']), int(row['SpellY'])])
            if row.get('CameraScale'):
                camera.append([int(row['Camera' + field]) for field in ['Scale', 'OffsetX', 'OffsetY']])
            require(not any(row.get(k) for k in ('BuildingAnimOverride', 'CharacterItem',
                                                  'CharacterAbilityTimeMS', 'ShouldRestart')),
                    'Review scripting in ' + key)
        require(buildings and (actors or spells), 'Empty scenario ' + key)
        scenes[key] = dict(buildings=buildings, actors=actors, spells=spells,
                           passengers=passengers, camera=camera)
    version = json.loads(apk.read('assets/fingerprint.json'))['version']
    data = dict(version=version, sources=sources, levels=links, scenes=scenes)
    # Keep each scenario on its own line to make the repeated wall segments compact.
    lines = json.dumps(data, indent=2).split('  "scenes": {', 1)[0]
    lines += '  "scenes": {\n' + ',\n'.join(
        '    ' + json.dumps(name) + ': ' + json.dumps(value, separators=(',', ':'))
        for name, value in scenes.items()) + '\n  }\n}\n'
    return directory / 'unit-previews-19.json', lines.encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        path, data = generate(archive)
    if args.check:
        require(path.read_bytes() == data, 'Unit preview manifest differs')
    else:
        path.write_bytes(data)
    meta = json.loads(data)
    print(len(meta['levels']), 'entries,', len(meta['scenes']), 'scenarios,', len(data), 'bytes')
