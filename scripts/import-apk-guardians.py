#!/usr/bin/env python3
"""Check Town Hall and Shrine Guardians, export menu banners and retain version 19 balance changes."""
import argparse
from io import BytesIO
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.layout import placements
from native_art.bundle import ROOT, digest
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, inherited_levels, records
from native_art.ui_atlas import frame_layers, ui_renderer


def guide(ui, draw, asset, texts, meta):
    key = 'guardians_info'
    root = ui.exports[key]
    clip = ui.clip(root)
    stop = clip['labels'].index('anim_stop')
    layout = placements(ui, root, stop)
    starts = {name: next(i for i, frame in enumerate(clip['frames'])
                         if any(s == slot for s, _, _ in frame))
              for slot, name in enumerate(clip['names'])}
    meta['guide'] = dict(id=root, fps=clip['fps'], frame=stop, layout=layout, starts=starts,
                         title=texts['TID_GUARDIANS_INFO_SCREEN_TITLE'],
                         action=texts['TID_CONTINUE'], items=[])
    for name, control, layers in [('title', 'title', [9357, 9359]),
                                  ('continue', 'button_continue', [4073]),
                                  ('panel', 'info_item1', [11026])]:
        child = layout[control]['id']
        yield asset(name, draw(frame_layers(ui, key, child, layers)), layers)
    for index in range(1, 4):
        name = 'info_item' + str(index)
        child = layout[name]['id']
        plate, glow, art, _ = ui.clip(child)['children']
        require((plate, glow) == (11026, 11028), 'Review Guardian info background')
        # Keep the additive glow independent of the solid artwork.
        if index == 1:
            slot, transform, tint = ui.clip(child)['frames'][0][1]
            pulse = ui.clip(glow)
            require(pulse['blending'] == [8] and pulse['children'] == [168], 'Review glow')
            bank = ui.clip(child)['bank']
            matrix = ui.matrix(bank, transform) @ ui.matrix(pulse['bank'], pulse['frames'][0][0][1])
            yield asset('glow', draw(list(ui.draw_list(168, 0, matrix, ui.color(bank, tint)))), glow)
        field, = placements(ui, child).values()
        meta['guide']['items'].append(dict(control=name, label=field['bounds'],
                                           text=meta['instructions'][index-1]))
        yield asset(name, draw(frame_layers(ui, key, child, [art])), art)


def generate(archive):
    meta = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                sources={}, textures={}, pictures={}, assets={})
    base = json.loads((ROOT/'reference/full-client/combat.json').read_bytes())

    def table(path):
        data = archive.read('assets/'+path+'.csv')
        meta['sources'][path] = digest(data)
        return decoded_rows(data)

    texts = {r[0]: r[1] for r in table('localization/texts')[2:] if len(r)>1}
    guardians = records(table('logic/guardians'))
    characters = records(table('logic/characters'))
    prices = records(table('logic/upgrade_data'))
    abilities = records(table('logic/special_abilities'))
    spells = records(table('logic/spells'))
    scenarios = records(table('csv/preview_scenarios'))
    previews = dict(levels={}, scenes={})
    source = attachment_source(archive, 'sc/ui.sc')[1]
    meta['sources']['sc/ui.sc'] = digest(source)
    ui = SC6(source)
    draw, asset = ui_renderer(archive, ui, meta, 'guardian')
    result = dict(title=texts['TID_BUTTON_GUARDIANS_MENU'],
                  cycle=texts['TID_BUTTON_GUARDIANS_CYCLE_BUTTON'],
                  busy=texts['TID_GUARDIAN_MENU_STATUS_UPGRADING'],
                  select=texts['TID_GUARDIAN_MENU_SELECT_ACTIVATE'],
                  active=texts['TID_GUARDIAN_MENU_SELECT_ACTIVE'],
                  upgrading=texts['TID_GUARDIAN_MENU_SELECT_UPGRADING'], guardians={})
    meta['instructions'] = [texts['TID_GUARDIANS_INFO_SCREEN_ITEM_'+str(i)] for i in range(1, 5)]
    yield from guide(ui, draw, asset, texts, meta)
    active = {key for key, rows in guardians.items() if rows[0].get('Deprecated') != 'TRUE'}
    require(active == set(base['guardians']), 'Review Guardian roster')
    # The Shrine separates the Smasher's home from its enrage trigger.
    rage = abilities['MeleeGuardianOnHomeDeath'][0]
    require(rage['ActivateAfterTownHallDies'] == 'TRUE' and
            all(rage[k] == base['abilities']['MeleeGuardianOnHomeDeath'][0][k]
                for k in ['SpeedBoost', 'BoostDamagePercentage']), 'Review Smasher rage')
    extra = result['combat'] = {}

    def extend(group, name, rows, fields):
        old = inherited_levels(base[group][name])
        current = inherited_levels(rows)
        require(all(all(row.get(k) == current[i].get(k) for k in fields)
                    for i, row in enumerate(old)), 'Review earlier levels of ' + name)
        extra[group] = {name: [
            {k: current[i][k] for k in fields if current[i].get(k) != current[i-1].get(k)}
            for i in range(len(old), len(current))]}

    death = 'MeleeGuardianOnDeath'
    area = abilities[death][0]['SelfSpell']
    extend('abilities', death, abilities[death], ['Level', 'SelfSpellLevel'])
    extend('spells', area, spells[area], sorted(inherited_levels(base['spells'][area])[-1]))
    for key in base['guardians']:
        row = guardians[key][0]
        name = texts[row['TID']]
        levels = len(guardians[key])
        prior = len(base['guardians'][key])
        if levels != prior:
            require(row['CharacterDatas'] == 'Smasher' and levels == 10, 'Review Guardian levels')
            extend('guardians', key, guardians[key], ['Level', 'CharacterLevels', 'Strength'])
            extend('characters', 'Smasher', characters['Smasher'],
                   ['Hitpoints', 'DPS', 'SpecialAbilitiesLevel'])
            require(characters['Smasher'][-1]['SpecialAbilitiesLevel'] == '2;1' and
                    abilities[death][-1]['SelfSpellLevel'] == '2' and len(spells[area]) == 2,
                    'Review Smasher death spell')
        scenes = [r['PreviewScenario'] for r in inherited_levels(guardians[key])[:levels]]
        require(len(scenes) == levels, 'Review Guardian previews')
        previews['levels'][key] = scenes
        for scene in dict.fromkeys(scenes):
            rows = scenarios[scene]
            structures = [dict(name=r['Buildings'], x=int(r['BuildingX']), y=int(r['BuildingY']))
                          for r in rows if r.get('Buildings')]
            expected = ['Town Hall', 'Gold Storage']
            if scene == 'GuardianSmasherTH19':
                expected.append('Guardian Building')
            require([b['name'] for b in structures] == expected,
                    'Review preview buildings')
            entries = [dict(name=r['Character'], ms=int(r['CharacterTimeMS']),
                            x=int(r['CharacterX']), y=int(r['CharacterY'])) for r in rows]
            require(entries == sorted(entries, key=lambda e: e['ms']) and
                    all(not r.get('CharacterDefense') and not r.get('Spell') for r in rows),
                    'Review preview waves')
            camera = [int(rows[0]['Camera'+name]) for name in ('Scale', 'OffsetX', 'OffsetY')]
            previews['scenes'][scene] = dict(buildings=structures, entries=entries, camera=camera)
        character = row['CharacterDatas']
        before = inherited_levels(base['characters'][character])
        current = inherited_levels(characters[character])
        for prev, now in zip(before, current):
            changed = {k for k in prev if now.get(k) != prev[k]}
            require(changed <= {'UpgradeCost', 'UpgradeTimeH', 'Pushback'}, 'Review combat for '+key)
        upgrades = []
        for q in inherited_levels(prices[row['UpgradeData']]):
            require(int(q['UpgradeLevel']) == len(upgrades)+1 and
                    int(q['RequiredTownHallLevel']) == (18 if len(upgrades)+1 < prior else 19),
                    'Review Guardian upgrade gate')
            require(q['UpgradeResource'] == 'Elixir', 'Review currency')
            seconds = sum(int(q['UpgradeTime'+unit])*scale for unit, scale in
                          [('Days',86400), ('Hours',3600), ('Minutes',60), ('Seconds',1)])
            upgrades.append([int(q['UpgradeCost']), seconds])
        require(len(upgrades) == levels-1 and len(current) >= levels, 'Review Guardian levels')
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
        result['guardians'][key] = dict(name=name, short=texts[row['ShortInfoTID']],
                                       description=texts[row['InfoTID']].replace('\\n',' ').strip(),
                                       path=path, upgrades=upgrades, hallLevels=prior)
        if key == 'Logger':
            push = {int(r['Pushback']) for r in current[:levels]}
            require(len(push)==1, 'Review pushback at each level')
            result['loggerPushback'] = push.pop()/100
        yield ROOT/'public'/path, data
    for name, value in [('guardians-19', result), ('guardian-sources-19', meta),
                        ('guardian-previews-19', previews)]:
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
