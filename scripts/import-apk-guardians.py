#!/usr/bin/env python3
"""Check TH18 Guardians, export menu banners and retain version 19 balance changes."""
import argparse
from io import BytesIO
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, inherited_levels, records
from native_art.ui_atlas import frame_layers, ui_renderer


def generate(archive):
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                sources={}, textures={}, pictures={})
    base = json.loads((ROOT/'reference/full-client/combat.json').read_bytes())

    def table(path):
        data = archive.read('assets/'+path+'.csv')
        meta['sources'][path] = digest(data)
        return decoded_rows(data)

    texts = {r[0]: r[1] for r in table('localization/texts')[2:] if len(r)>1}
    guardians = records(table('logic/guardians'))
    characters = records(table('logic/characters'))
    prices = records(table('logic/upgrade_data'))
    source = attachment_source(archive, 'sc/ui.sc')[1]
    meta['sources']['sc/ui.sc'] = digest(source)
    ui = SC6(source)
    draw, _ = ui_renderer(archive, ui, meta, 'guardian')
    result = dict(select=texts['TID_GUARDIAN_MENU_SELECT_ACTIVATE'],
                  active=texts['TID_GUARDIAN_MENU_SELECT_ACTIVE'],
                  upgrading=texts['TID_GUARDIAN_MENU_SELECT_UPGRADING'], guardians={})
    meta['instructions'] = [texts['TID_GUARDIANS_INFO_SCREEN_ITEM_'+str(i)] for i in range(1, 5)]
    active = {key for key, rows in guardians.items() if rows[0].get('Deprecated') != 'TRUE'}
    require(active == set(base['guardians']), 'Review Guardian roster')
    for key in base['guardians']:
        row = guardians[key][0]
        name = texts[row['TID']]
        levels = len(base['guardians'][key])
        character = row['CharacterDatas']
        before = inherited_levels(base['characters'][character])
        current = inherited_levels(characters[character])
        for prev, now in zip(before, current):
            changed = {k for k in prev if now.get(k) != prev[k]}
            require(changed <= {'UpgradeCost', 'UpgradeTimeH', 'Pushback'}, 'Review combat for '+key)
        upgrades = []
        for q in inherited_levels(prices[row['UpgradeData']]):
            if int(q['RequiredTownHallLevel']) > 18:
                continue
            require(q['UpgradeResource'] == 'Elixir', 'Review currency')
            seconds = sum(int(q['UpgradeTime'+unit])*scale for unit, scale in
                          [('Days',86400), ('Hours',3600), ('Minutes',60), ('Seconds',1)])
            upgrades.append([int(q['UpgradeCost']), seconds])
        require(len(upgrades) == levels-1 and len(current) >= levels, 'Review TH18 levels')
        export = row['BannerExportName']
        clip = ui.exports[export]
        require(ui.clip(clip)['names'] == ['', 'bounds'], 'Review banner mask')
        image = draw(frame_layers(ui, export, clip, ui.clip(clip)['children'][:1]))
        buf = BytesIO()
        image.save(buf, 'WEBP', quality=92, method=4)
        data = buf.getvalue()
        path = 'assets/hud-native/v19/roster/'+name.lower()+'.webp'
        meta['pictures'][name] = dict(export=export, clip=clip, path=path, size=image.size,
                                     sha256=digest(data), upgrades=row['UpgradeData'])
        result['guardians'][key] = dict(name=name, description=texts[row['InfoTID']].replace('\\n',' ').strip(),
                                       path=path, upgrades=upgrades)
        if key == 'Logger':
            push = {int(r['Pushback']) for r in current[:levels]}
            require(len(push)==1, 'Review pushback at each level')
            result['loggerPushback'] = push.pop()/100
        yield ROOT/'public'/path, data
    for name, value in [('guardians-19', result), ('guardian-sources-19', meta)]:
        yield ROOT/'reference/hud'/(name+'.json'), (json.dumps(value, indent=2)+'\n').encode()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        for path, data in generate(archive):
            if args.check:
                require(path.read_bytes() == data, f'Guardian data differs: {path}')
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(data)
            print(path.name, len(data))
