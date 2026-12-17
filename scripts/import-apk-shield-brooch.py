#!/usr/bin/env python3
"""Follow the Royal Champion's Shield Brooch through its ability, spell and UI export."""
import argparse
import hashlib
from io import BytesIO
import json
from zipfile import ZipFile

from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, inherited_levels, records
from native_art.static_icon import IconTextures, static_pose
from native_art.ui_atlas import render


def sparse(rows, fields):
    previous = {}
    for row in rows:
        values = {k: row[k] for k in fields.split()}
        yield {k: v for k, v in values.items() if previous.get(k) != v}
        previous = values


def shield_dome(archive, pins, meta, ability):
    # Each pose uses the same mask twice, first normal and then additive.
    sheet = attachment_source(archive, 'sc/vfx_character.sc')[1]
    pins['sc/vfx_character.sc'] = digest(sheet)
    scene = SC6(sheet)
    textures = IconTextures(archive, scene, meta)
    stages = []
    for i, effect in enumerate(ability['AbsorbChargeEffect'].split(';'), 1):
        name = f'vfx_rc_baaariershield_shielddome_{i:02d}'
        clip = scene.clip(scene.exports[name])
        require(effect.endswith(f'stage_{i:02d}') and clip['blending'] == [0, 8]
                and len(clip['frames']) == 60 and clip['fps'] == 30, 'Review shield timeline')
        colors, alpha = [], []
        for layer in range(2):
            opacity, tints = [], set()
            for frame in clip['frames']:
                slot, mat, tint = frame[layer]
                require(slot == layer and clip['children'][slot] == 1266 and mat == 3474,
                        'Review shield mask')
                mul, add = scene.color(clip['bank'], tint)
                require(not any(mul[:3]), 'Review shield tint')
                tints.add(int.from_bytes(bytes(round(x*255) for x in add[:3]), 'big'))
                opacity.append(round(mul[3]*255))
            color, = tints
            colors.append(color)
            alpha.append(opacity)
        if not stages:
            timeline = alpha
        require(timeline == alpha, 'Review shield pulse')
        stages.append(dict(effect=effect, export=name, colors=colors))
    require(len(stages) == 3, 'Review shield charge levels')
    mask = render(list(scene.draw_list(1266, 0, scene.matrix(clip['bank'], 3474))), textures)
    white = Image.new('RGBA', mask.size, 'white')
    white.putalpha(mask.getchannel('A'))
    data = BytesIO()
    white.save(data, 'PNG')
    path = 'assets/hud-native/v19/shield-brooch-dome.png'
    return dict(stages=stages, alpha=timeline, fps=clip['fps'], path=path, size=mask.size,
                sha256=digest(data.getvalue())), data.getvalue()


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

    items = table('character_items')
    name = 'Shield Brooch'
    index = list(items).index(name)
    original = json.loads((ROOT/'reference/army-codes/index.json').read_bytes())['items']
    require(index >= len(original) and all(
        old == new or (old, new) == ('Piercing Arrow', 'Giant Arrow')
        for old, new in zip(original, items)), 'Review equipment code indices')
    levels = inherited_levels(items[name])
    item = levels[0]
    ability = item['MainAbilities']
    shields = inherited_levels(table('special_abilities')[ability])
    spell = shields[0]['CastSpell']
    bursts = inherited_levels(table('spells')[spell])
    require(len(levels) == len(shields) == len(bursts) == 27, 'Review level count')
    for i, (gear, shield, burst) in enumerate(zip(levels, shields, bursts), 1):
        require(gear['AllowedCharacters'].rstrip(';') == 'Royal Champion' and
                gear['Claimable'] == 'TRUE' and gear.get('Deprecated') != 'TRUE' and
                gear['Rarity'] == 'EPIC' and gear['MainAbilities'] == ability and
                shield['CastSpell'] == spell and shield['CastSpellOnDeactivation'] == 'TRUE' and
                shield['ShieldProtectionPercent'] == '100' and
                shield['ActiveAfterPlayerInput'] == shield['SimulatePlayerInputOnDeath'] == 'TRUE' and
                shield['MaxActivations'] == burst['NumberOfHits'] == '1' and
                str(i) == gear['Level'] == gear['MainAbilityLevels'] == shield['Level'] ==
                shield['CastSpellLevel'] == burst['Level'], 'Review shield level ' + str(i))

    data = archive.read('assets/localization/texts.csv')
    pins['localization/texts.csv'] = digest(data)
    labels = {row[0]: row[1] for row in decoded_rows(data) if len(row) > 1}
    sheet = attachment_source(archive, item['IconSWF'])[1]
    pins[item['IconSWF']] = digest(sheet)
    scene = SC6(sheet)
    meta = dict(textures={})
    textures = IconTextures(archive, scene, meta)
    export = item['IconExportName']
    pose, _ = static_pose(scene, export, textures, 144)
    png = BytesIO()
    pose.save(png, format='PNG')
    dome, mask = shield_dome(archive, pins, meta, shields[0])
    yield 'public/' + dome['path'], mask
    pins.update({'sc/'+file: value for file, value in meta['textures'].items()})
    path = 'assets/catalog-native/roster/equipment-shield-brooch.png'
    yield 'public/' + path, png.getvalue()
    profile = dict(version=fingerprint['version'], sources=pins, index=index, dome=dome,
                   title=labels[item['TID']], info=labels[item['InfoTID']],
                   statBars=item['StatBars'].split(';'),
                   icon=dict(path=path, export=export, clip=scene.exports[export], sha256=digest(png.getvalue())),
                   items={name: list(sparse(levels, 'AllowedCharacters Rarity RequiredBlacksmithLevel '
                                            'UpgradeResources UpgradeCosts MainAbilities MainAbilityLevels HitPoints DPS'))},
                   abilities={ability: list(sparse(shields, 'ActiveAfterPlayerInput AbsorbChargeMax '
                                                  'PreDeactivationDelayTime BarrierRadius AbsorbBurstRadiusMin '
                                                  'ShieldProtectionPercent CastSpell CastSpellLevel'))},
                   spells={spell: list(sparse(bursts, 'Damage Radius NumberOfHits'))})
    yield 'reference/equipment/shield-brooch-19.json', (json.dumps(profile, indent=2)+'\n').encode()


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
                (ROOT / path).write_bytes(data)
            print(path, len(data))
