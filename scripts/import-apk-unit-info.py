#!/usr/bin/env python3
"""Read troop_info and the playable roster's BigPicture exports from a supplied APK."""
import argparse
from io import BytesIO
import json
import re
from zipfile import ZipFile

from PIL import Image
from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.layout import placements
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records
from native_art.ui_atlas import frame_layers, portrait, ui_renderer


def generate(archive):
    _, display = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(display)
    root = ui.exports['troop_info']
    fields = ui.exports['troop_info_field']
    slots = placements(ui, root)
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                displaySha256=digest(display), textures={}, assets={}, tables={}, pictures={},
                clip=root, slots=slots, field=placements(ui, fields))
    draw, asset = ui_renderer(archive, ui, meta, 'unit')
    for name, clip, layers in [
        ('panel', root, [15684, 610, 610, 610]),
        ('super', root, [12210]),
        ('field', fields, [15683]),
        ('back', slots['back_button']['id'], [14669]),
        ('barracks', slots['button_barracks']['id'], [18872]),
        ('upgrade', slots['upgrade_button']['id'], [15264]),
    ]:
        draws = frame_layers(ui, name, clip, layers)
        if name == 'back':
            # Snap the three adjoining strips together on the local sprite grid.
            draws = [(idx, vertices, matrix.copy(), color) for idx, vertices, matrix, color in draws]
            for _, _, matrix, _ in draws:
                matrix[:2, 2] += .5
        yield asset(name, draw(draws), dict(clip=clip, layers=layers))
    for suffix in ['skeleton', 'poison_damage', 'hp_percentage', 'burst_amount', 'spawntroops', 'heal_hero', 'capacity_siege', 'damage', 'hp', 'heal_troop', 'capacity_housing', 'range', 'targets',
                   'damage_radius', 'attack_speed', 'unitSpeed', 'stun_duration', 'capacity_spell']:
        export = 'info_icon_' + suffix
        clip = ui.exports[export]
        yield asset(suffix, draw(list(ui.draw_list(clip, 0))), dict(clip=clip, export=export))

    catalog = json.loads((ROOT / 'reference/troops/catalog.json').read_bytes())
    heroic = json.loads((ROOT/'reference/troops/heroic-19.json').read_bytes())
    catalog['spellRoster'].update(heroic['spellRoster'])
    localization = archive.read('assets/localization/texts.csv')
    texts = {r[0]: r[1] for r in decoded_rows(localization)[2:] if len(r) > 1}
    meta['tables']['texts'] = digest(localization)
    descriptions = {}
    bars = {}
    for table, group, count in [('characters', 'roster', 58), ('spells', 'spellRoster', 19)]:
        data = archive.read('assets/logic/' + table + '.csv')
        meta['tables'][table] = digest(data)
        chosen = {}
        for name, rows in records(decoded_rows(data)).items():
            row = rows[0]
            if name not in catalog[group] or not row.get('ProductionBuilding') or row.get('VillageType'):
                continue
            if any(row.get(flag) == 'TRUE' for flag in ['Disabled', 'EnabledByCalendar', 'DisableProduction']):
                continue
            if name == 'UnusedSiegePrototype':
                continue  # No corresponding playable kind in the web simulation.
            chosen[name] = row
        require(len(chosen) == count, 'Review roster for ' + table)
        for name, row in chosen.items():
            slug = re.sub('[^a-z0-9]+', '-', name.lower()).strip('-')
            description = texts[row['InfoTID']].replace('\\n', '\n').strip()
            require(description and '<' not in description and name not in descriptions,
                    'Review unit description for ' + name)
            descriptions[name] = description
            if row.get('StatBars'):
                bars[name] = row['StatBars'].split(';')
            export = row['BigPicture']
            if table == 'spells':
                require(export == row['IconExportName'] and export in ui.exports, 'Review ' + name)
                path = 'assets/catalog-native/roster/spell-' + slug + '.png'
                require((ROOT/'public'/path).is_file(), 'Missing ' + name)
                meta['pictures'][name] = dict(export=export, path=path)
                continue
            source = row['BigPictureSWF']
            _, payload = attachment_source(archive, source)
            scene = SC6(payload)
            image = portrait(scene, scene.exports[export])
            if name in ('Wizard', 'Archer'):
                path = 'assets/hud-native/v19/result-' + slug + '.png'
                encoded = (ROOT/'public'/path).read_bytes()
                with Image.open(BytesIO(encoded)) as old:
                    require(old.size == image.size and old.tobytes() == image.tobytes(), 'Check ' + path)
            else:
                path = 'assets/hud-native/v19/units/' + slug + '.webp'
                buf = BytesIO()
                image.save(buf, 'WEBP', quality=92, method=4)
                encoded = buf.getvalue()
                yield ROOT/'public'/path, encoded
            meta['pictures'][name] = dict(source=source, sourceSha256=digest(payload),
                                          export=export, path=path, size=image.size, sha256=digest(encoded))
    yield ROOT/'reference/hud/unit-descriptions-19.json', (json.dumps(descriptions, indent=2)+'\n').encode()
    yield ROOT/'reference/hud/unit-stat-bars-19.json', (json.dumps(bars, indent=2)+'\n').encode()
    yield ROOT/'reference/hud/unit-info-19.json', (json.dumps(meta, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Unit info differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data))
