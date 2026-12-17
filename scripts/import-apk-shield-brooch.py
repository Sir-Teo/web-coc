#!/usr/bin/env python3
"""Follow the Royal Champion's Shield Brooch through its ability, spell and UI export."""
from io import BytesIO
import json

from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import digest
from native_art.catalog_entry import inventory_art, run, sparse
from native_art.equipment import equipment
from native_art.sc6 import SC6, require
from native_art.source_csv import inherited_levels
from native_art.static_icon import IconTextures
from native_art.ui_atlas import render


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
    name = 'Shield Brooch'
    levels, ability, shields, table, profile = equipment(archive, name)
    spell = shields[0]['CastSpell']
    bursts = inherited_levels(table('spells')[spell])
    require(len(levels) == len(shields) == len(bursts) == 27, 'Review level count')
    for i, (gear, shield, burst) in enumerate(zip(levels, shields, bursts), 1):
        require(gear['AllowedCharacters'].rstrip(';') == 'Royal Champion' and
                gear['Rarity'] == 'EPIC' and gear['MainAbilities'] == ability and
                shield['CastSpell'] == spell and shield['CastSpellOnDeactivation'] == 'TRUE' and
                shield['ShieldProtectionPercent'] == '100' and
                shield['ActiveAfterPlayerInput'] == shield['SimulatePlayerInputOnDeath'] == 'TRUE' and
                shield['MaxActivations'] == burst['NumberOfHits'] == '1' and
                str(i) == gear['Level'] == gear['MainAbilityLevels'] == shield['Level'] ==
                shield['CastSpellLevel'] == burst['Level'], 'Review shield level ' + str(i))

    pins = profile['sources']
    fields, png, meta = inventory_art(archive, profile, levels[0], 'shield-brooch')
    dome, mask = shield_dome(archive, pins, meta, shields[0])
    yield 'public/' + dome['path'], mask
    pins.update({'sc/'+file: value for file, value in meta['textures'].items()})
    yield 'public/' + fields['icon']['path'], png
    profile.update(dome=dome, **fields,
                   items={name: list(sparse(levels, 'AllowedCharacters Rarity RequiredBlacksmithLevel '
                                            'UpgradeResources UpgradeCosts MainAbilities MainAbilityLevels HitPoints DPS'))},
                   abilities={ability: list(sparse(shields, 'ActiveAfterPlayerInput AbsorbChargeMax '
                                                  'PreDeactivationDelayTime BarrierRadius AbsorbBurstRadiusMin '
                                                  'ShieldProtectionPercent CastSpell CastSpellLevel'))},
                   spells={spell: list(sparse(bursts, 'Damage Radius NumberOfHits'))})
    yield 'reference/equipment/shield-brooch-19.json', (json.dumps(profile, indent=2)+'\n').encode()


if __name__ == '__main__':
    run(__doc__, generate)
