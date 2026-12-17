#!/usr/bin/env python3
"""Resolve the supplied roster's inherited scenario links and ordered deployment lanes."""
import argparse
import json
from zipfile import ZipFile

from native_art.bundle import ROOT, digest
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, records


def equipment_links(items, inputs):
    links = {}
    for name, levels in items.items():
        if levels[0].get('Deprecated', '').upper() == 'TRUE':
            continue
        owner = levels[0]['AllowedCharacters'].rstrip(';')
        changes = []
        for level, row in enumerate(levels, 1):
            require(int(row['Level']) == level, 'Missing item level for ' + name)
            if 'PreviewScenario' not in row:
                continue
            key = row['PreviewScenario']
            holders = [(a['Character'], a['CharacterItem']) for a in inputs[key] if 'CharacterItem' in a]
            require(holders == [(owner, name)], 'Review featured hero for ' + key)
            changes.append([level, key])
        require(changes and changes[0][0] == 1, 'Missing preview for ' + name)
        # Retain the internal save key, including the Queen's renamed Giant Arrow.
        links['Piercing Arrow' if name == 'Giant Arrow' else name] = changes
    require(len(links) == 45, 'Review equipment roster')
    return links


def unit_links(table, directory):
    groups = {name: table('logic/' + name) for name in ['characters', 'spells', 'heroes', 'pets']}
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
    require(len(links) == 95, 'Review supported roster')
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
    return links


def generate(apk, equipment=False):
    directory = ROOT / 'reference/hud'
    sources = {}

    def table(key):
        raw = apk.read('assets/' + key + '.csv')
        sources[key] = digest(raw)
        return records(decoded_rows(raw))

    inputs = table('csv/preview_scenarios')
    if equipment:
        links = equipment_links(table('logic/character_items'), inputs)
    else:
        links = unit_links(table, directory)
    used = {key for changes in links.values() for _, key in changes}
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
                    if equipment:
                        timing = row.get('CharacterAbilityTimeMS')
                        actors[-1].extend([row.get('CharacterItem', ''),
                                           int(timing) if timing else None])
            if row.get('Spell'):
                spells.append([row['Spell'], int(row['SpellTimeMS']),
                               int(row['SpellX']), int(row['SpellY'])])
            if row.get('CameraScale'):
                camera.append([int(row['Camera' + field]) for field in ['Scale', 'OffsetX', 'OffsetY']])
            require(not any(row.get(k) for k in ('BuildingAnimOverride', 'ShouldRestart', 'VillagersCount')),
                    'Review scripting in ' + key)
            if equipment:
                require('RemoveDefaultCharacterItem' not in row and not row.get('CharacterMaster')
                        and (row.get('CharacterDefense') != 'TRUE' or
                             row['Character'] in ('Giant', 'Wizard', 'Valkyrie')),
                        'Review actor setup in ' + key)
            if 'CharacterItem' in row or 'CharacterAbilityTimeMS' in row:
                require(equipment and 'CharacterX' in row, 'Review equipment in ' + key)
        if equipment:
            require(len(camera) == 1 and not spells, 'Review equipment camera or casts in ' + key)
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
    filename = 'equipment-previews-19.json' if equipment else 'unit-previews-19.json'
    return directory / filename, lines.encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--equipment', action='store_true', help='Import Blacksmith demonstrations')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        path, data = generate(archive, args.equipment)
    if args.check:
        require(path.read_bytes() == data, f'Preview manifest differs: {path}')
    else:
        path.write_bytes(data)
    meta = json.loads(data)
    print(len(meta['levels']), 'entries,', len(meta['scenes']), 'scenarios,', len(data), 'bytes')
