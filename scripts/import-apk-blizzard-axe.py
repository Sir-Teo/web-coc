#!/usr/bin/env python3
"""Import the Legendary axe, including its linked aura, activation gates and icon."""
from io import BytesIO
import json

import numpy as np
from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import digest
from native_art.multiply_scene import compose, nodes
from native_art.scene_graph import capture_graph
from native_art.static_icon import IconTextures

from native_art.catalog_entry import inventory_art, run, sparse
from native_art.equipment import equipment
from native_art.sc6 import SC6, require
from native_art.source_csv import inherited_levels


def storm(archive, profile, meta):
    path = 'sc/vfx_character.sc'
    blob = attachment_source(archive, path)[1]
    profile['sources'][path] = digest(blob)
    scene = SC6(blob)
    textures = IconTextures(archive, scene, meta)
    clips = ('vfx_chr_bk_blizzardaxe_Surface', 'vfx_chr_bk_BlizzardAxe_WindA',
             'vfx_chr_bk_BlizzardAxe_WindB')
    graph = capture_graph(scene, {k: scene.exports[k] for k in clips}, allowed_blends=(0, 8))
    cell = 144
    sheet = Image.new('RGBA', (cell * 8, cell * 6))
    layers = []
    for index, (export, span) in enumerate(zip(clips, (232, 432, 432))):
        clip = scene.exports[export]
        parent = scene.clip(clip)
        child = scene.clip(parent['children'][0])
        require(parent['fps'] == child['fps'] == 24 and len(child['frames']) == 16 and
                len(parent['frames']) == (16, 32, 32)[index] and
                all(frame == parent['frames'][0] for frame in parent['frames']),
                'Review Blizzard Axe loop')
        # Retain registration through the entire cycle. The wind clips repeat their children twice.
        matrix = np.array([[cell/span, 0, cell/2], [0, cell/span, cell/2], [0, 0, 1]])
        if index == 2:
            matrix[1, 2] += cell * 0.25
        layers.append(dict(export=export, clip=clip, start=index * 16, span=span))
        for frame in range(16):
            rgba = compose(nodes(graph, clip, frame, matrix), textures, cell)
            alpha = rgba[:, :, 3:4]
            rgb = np.divide(rgba[:, :, :3], alpha, out=np.zeros_like(rgba[:, :, :3]), where=alpha > 0)
            pixels = np.concatenate([np.minimum(1, rgb), alpha], axis=2)
            image = Image.fromarray(np.round(pixels*255).astype('uint8'))
            sheet.paste(image, (frame % 8 * cell, (index * 2 + frame // 8) * cell))
    out = BytesIO()
    sheet.save(out, format='PNG')
    profile['storm'] = dict(path='assets/hud-native/v19/blizzard-axe.png',
                            frameWidth=cell, frameHeight=cell, frames=16, fps=24,
                            layers=layers, sha256=digest(out.getvalue()))
    return out.getvalue()


def generate(archive):
    name = 'Blizzard Axe'
    levels, ability, tiers, table, profile = equipment(archive, name)
    spell = tiers[0]['AuraSpell']
    pulses = inherited_levels(table('spells')[spell])
    require(len(levels) == 33 and len(tiers) == len(pulses) == 12 and
            ability == 'BarbarianKingBlizzardAxe' and spell == 'Blizzard Axe Aura',
            'Review axe progression')
    require(all(row['AllowedCharacters'].rstrip(';') == 'Barbarian King' and
                row['Rarity'] == 'LEGENDARY' for row in levels), 'Review axe owner')
    flags = ('ActiveAfterPlayerInput ActivationCanOverrideActiveAbility SimulatePlayerInputOnDeath '
             'TriggerCooldownOnDeactivation BlockActivationWhileActive')
    for i, row in enumerate(tiers, 1):
        require(row['AuraSpell'] == spell and int(row['Level']) == int(row['AuraSpellLevel']) == i
                and row['MaxActivations'] == '3' and all(row[k] == 'TRUE' for k in flags.split()),
                'Review axe activation')
    for i, row in enumerate(pulses, 1):
        require(int(row['Level']) == i and row['ImmunityWalls'] == row['DoesNotAffectOwner'] == 'TRUE'
                and len({row[f'TornadoForce{mode}{n}'] for mode in ('', 'Air') for n in range(1, 6)}) == 1
                and row['DeployEffect2'] == 'ps_chr_bk_blizzardAxe_loop'
                and row['DeployEffect2Delay'] == pulses[0]['DeployEffect2Delay']
                and row['FreezeTimeMS'] == row['FreezeOuterTimeMS'], 'Review axe aura')
    fields, png, meta = inventory_art(archive, profile, levels[0], 'blizzard-axe', pose_label='idle')
    field = storm(archive, profile, meta)
    profile['storm'].update(effect=pulses[0]['DeployEffect2'], delayMS=int(pulses[0]['DeployEffect2Delay']))
    yield 'public/' + profile['storm']['path'], field
    profile['sources'].update({'sc/'+file: value for file, value in meta['textures'].items()})
    yield 'public/' + fields['icon']['path'], png
    profile.update(**fields,
        items={name: list(sparse(levels, 'AllowedCharacters Rarity Claimable RequiredBlacksmithLevel '
                                 'UpgradeResources UpgradeCosts MainAbilities MainAbilityLevels HitPoints DPS'))},
        abilities={ability: list(sparse(tiers, flags + ' AuraSpell AuraSpellLevel DeactivateAfterTime '
                                       'ActivationCooldown MaxActivations'))},
        spells={spell: list(sparse(pulses, 'HitTimeMS TimeBetweenHitsMS NumberOfHits Radius MinRadius '
                                   'Damage MinDamage FreezeTimeMS FreezeOuterTimeMS FreezePercent '
                                   'MinFreezePercent ImmunityWalls DoesNotAffectOwner TornadoForce1 '
                                   'TornadoRotationSpeed TornadoSpeedTowardsCenter TornadoInnerRadius '
                                   'TornadoInnerForcePercent TornadoOuterForcePercent'))})
    yield 'reference/equipment/blizzard-axe-19.json', (json.dumps(profile, indent=2)+'\n').encode()


if __name__ == '__main__':
    run(__doc__, generate)
