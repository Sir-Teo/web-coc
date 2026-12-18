#!/usr/bin/env python3
"""Export the named Special Ability panels used by the playable roster."""
import argparse
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.deployment_layout import crop
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, inherited_levels, records
from native_art.ui_atlas import frame_layers, ui_renderer


def ability_text(row, labels):
    note = labels[row['InfoTID']]
    for i, token in enumerate(['<num>', '<num2>', '<num3>'], 1):
        if token in note:
            key = 'InfoScreenAttribute' + str(i)
            value = int(row[key]) / int(row.get(key + 'Divider', 1))
            note = note.replace(token, f'{value:g}')
    require('<' not in note, 'Review ability formatting: ' + note)
    return dict(name=labels[row['TID']], description=note)


def generate(archive):
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                sources={}, textures={}, assets={})

    def table(path):
        data = archive.read('assets/' + path + '.csv')
        meta['sources'][path] = digest(data)
        return decoded_rows(data)

    labels = {r[0]: r[1] for r in table('localization/texts')[2:] if len(r) > 1}
    abilities = records(table('logic/special_abilities'))
    characters = records(table('logic/characters'))
    guardians = records(table('logic/guardians'))
    roster = json.loads((ROOT / 'reference/hud/roster-info-19.json').read_bytes())
    units = json.loads((ROOT / 'reference/hud/unit-info-19.json').read_bytes())['pictures']
    entries = {}

    def add(name, levels, family):
        for key in levels[0].get('SpecialAbilities', '').split(';'):
            if not key or not abilities[key][0].get('InfoTID'):
                continue
            variations = [ability_text(row, labels) for row in inherited_levels(abilities[key])]
            require(all(v == variations[0] for v in variations), 'Review level text for ' + key)
            require(name not in entries, 'Review multiple abilities for ' + name)
            entries[name] = dict(family=family, **variations[0])

    for name in units:
        if name in characters:
            add(name, characters[name], 'troop')
    for group in ['heroes', 'pets']:
        for name, levels in records(table('logic/' + group)).items():
            if name in roster:
                add(name, levels, 'pet' if group == 'pets' else 'hero')
    for rows in guardians.values():
        row = rows[0]
        if row.get('Deprecated') != 'TRUE':
            add(labels[row['TID']], characters[row['CharacterDatas']], 'guardian')
    for family, expected in [('troop', 19), ('pet', 12), ('hero', 1), ('guardian', 2)]:
        require(sum(e['family'] == family for e in entries.values()) == expected, 'Review ' + family)

    _, display = attachment_source(archive, 'sc/ui.sc')
    meta['sources']['ui'] = digest(display)
    ui = SC6(display)
    clip = placements(ui, ui.exports['troop_info'])['ability_unlocked']['id']
    fields = placements(ui, clip)
    icons = placements(ui, fields['icon']['id'])['ability_icons']['id']
    meta.update(clip=clip, fields=fields, title=labels['TID_RESEARCH2_ABILITY_TITLE'])
    draw, asset = ui_renderer(archive, ui, meta, 'ability-info')
    background = [15449, 15450, 15450] * 2 + [11961]
    layers = frame_layers(ui, 'ability', clip, background)
    meta['bounds'] = crop(layers)
    yield asset('panel', draw(layers), [clip, *background])
    # The four named icon slots overlap. Select one family on the shared base.
    for family, slot in [('troop', 'troop'), ('pet', 'pet'), ('guardian', 'defense')]:
        child = placements(ui, icons)[slot + '_ability_icon']['id']
        layers = frame_layers(ui, family, icons, [15868, child])
        yield asset(family, draw(layers), [icons, 15868, child])
    meta['abilities'] = entries
    yield ROOT/'reference/hud/unit-abilities-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, 'Review ' + path.name)
            else:
                path.write_bytes(data)
            print(path.name, len(data))
