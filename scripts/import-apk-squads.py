#!/usr/bin/env python3
"""Read Home Village squads, keeping the deployment group distinct from its combat units."""
import argparse
import hashlib
from io import BytesIO
import json
from zipfile import ZipFile

from native_art.squad_levels import ability_row, research, squad_ability
from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, inherited_levels, records
from native_art.ui_atlas import portrait as info_picture
from native_art.static_icon import IconTextures, static_pose


def generate(archive):
    fingerprint = json.loads(archive.read('assets/fingerprint.json'))
    hashes = {entry['file']: entry['sha'] for entry in fingerprint['files']}
    pins = {}

    def table(name):
        path = 'logic/' + name + '.csv'
        data = archive.read('assets/' + path)
        require(hashlib.sha1(data).hexdigest() == hashes[path], 'Bad fingerprint for ' + path)
        pins[path] = digest(data)
        return records(decoded_rows(data))

    squads, characters = table('squads'), table('characters')
    abilities = table('special_abilities')
    texts = archive.read('assets/localization/texts.csv')
    pins['localization/texts.csv'] = digest(texts)
    labels = {r[0]: r[1] for r in decoded_rows(texts)[2:] if len(r) > 1}
    sheet = attachment_source(archive, 'sc/ui.sc')[1]
    pins['sc/ui.sc'] = digest(sheet)
    scene = SC6(sheet)
    meta = dict(textures={})
    textures = IconTextures(archive, scene, meta)
    entries = {}
    info = {}
    for name, levels in characters.items():
        unit = levels[0]
        if unit.get('ProductionBuilding') != 'Squad Barracks':
            continue
        rows = inherited_levels(squads[unit['Squad']])
        first = rows[0]
        fields = ['Characters', 'Counts', 'SpawnDelays', 'SpawnPatterns', 'Distances']
        require(len(rows) == len(levels) == 3 and first['UseAvatarLevels'] == 'TRUE'
                and first.get('FrontDirection', 'PlayAreaCenter') == 'PlayAreaCenter'
                and all(row.get(k) == first.get(k) for row in rows for k in fields),
                'Review squad levels and formation for ' + name)
        columns = [first.get(k, '').split(';') for k in fields]
        require(len(set(map(len, columns))) == 1, 'Review members of ' + name)
        groups = []
        for member, count, delay, pattern, distance in zip(*columns):
            count = int(count)
            times = list(map(int, (delay or '0').split(':')))
            require(member in characters and len(times) in (1, count) and min(times) >= 0,
                    'Review placement of ' + member)
            groups.append(dict(member=member, count=count, delays=times,
                               pattern=pattern, distance=int(distance)/100))
        key = name.replace(' ', '').lower()
        path = 'assets/home-19/squadbarracks/' + key + '.png'
        require(unit['IconSWF'] == 'sc/ui.sc' and unit['DisableDonate'] == 'TRUE'
                and key not in entries, 'Review squad card ' + name)
        pose, _ = static_pose(scene, unit['IconExportName'], textures, 144, omit_glows=True)
        image = BytesIO()
        pose.save(image, format='PNG')
        yield 'public/' + path, image.getvalue()
        picture = unit['BigPictureSWF']
        blob = attachment_source(archive, picture)[1]
        pins[picture] = digest(blob)
        art = SC6(blob)
        portrait = 'assets/home-19/squadbarracks/' + key + '-info.webp'
        image = BytesIO()
        info_picture(art, art.exports[unit['BigPicture']]).save(image, 'WEBP', quality=92, method=4)
        yield 'public/' + portrait, image.getvalue()
        levels = inherited_levels(levels)
        ranks = [squad_ability(r, abilities, labels) for r in rows]
        require(not ranks[0] and all(ranks[1:]), 'Review ability gates for ' + key)
        help_text = set()
        for row in rows[1:]:
            ability = ability_row(row, abilities)
            text = labels[ability['InfoTID']]
            if '<num>' in text:
                number, remainder = divmod(int(ability['InfoScreenAttribute1']),
                                           int(ability['InfoScreenAttribute1Divider']))
                require(not remainder, 'Review squad ability formatting')
                text = text.replace('<num>', str(number))
            help_text.add(text)
        require(len(help_text) == 1, 'Review squad ability help for ' + key)
        tid = unit['InfoTID']
        info[key] = dict(description=labels[tid].replace('\\n', '\n'),
                         short=labels[tid + '_SHORT'], ability=help_text.pop())
        require(all(t and '<' not in t for t in info[key].values()), 'Review squad text for ' + key)
        entries[key] = dict(name=labels[unit['TID']], source=name, id=int(unit['GlobalID']),
                            portrait=portrait,
                            unlock=int(unit['BarrackLevel']), icon=path, groups=groups,
                            housing=[int(row['HousingSpace']) for row in levels],
                            research=[research(a, b) for a, b in zip(levels, levels[1:])],
                            abilities=ranks[1:])
    require(sorted(e['unlock'] for e in entries.values()) == list(range(1, 13)),
            'Review Squad Barracks gates')
    # Shared army codes subtract the character table base. A collision here
    # would change the meaning of existing links before a village can preview them.
    codes = [entry['id'] - 4000000 for entry in entries.values()]
    original = json.loads((ROOT/'reference/army-codes/index.json').read_bytes())['troops']
    require(len(set(codes)) == len(entries) and
            all(0 <= code < 1000000 and str(code) not in original for code in codes),
            'Review squad army code IDs')
    pins.update({'sc/'+name: value for name, value in meta['textures'].items()})
    profile = dict(version=fingerprint['version'], sources=pins, title=labels['TID_ARMY_DRAWER_SECTION_SQUADS'],
                   stats=labels['TID_INFO_SQUAD_STATS'], troops=labels['TID_INFO_SQUAD_TROOP_STATS'],
                   help=labels['TID_INFO_SCREEN_SQUAD_INFO_TEXT'], squads=entries)
    yield 'reference/hud/squad-info-19.json', (json.dumps(info, indent=2)+'\n').encode()
    yield 'reference/full-client/squads-19.json', (json.dumps(profile, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require((ROOT / path).read_bytes() == data, 'Changed ' + path)
            else:
                (ROOT / path).parent.mkdir(parents=True, exist_ok=True)
                (ROOT / path).write_bytes(data)
            print(path, len(data))
