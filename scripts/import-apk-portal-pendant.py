#!/usr/bin/env python3
"""Read the Minion Prince's Portal Pendant and its ten linked recall tiers."""
from io import BytesIO
import json

import numpy as np
from PIL import Image

from native_art.apk import attachment_source
from native_art.bundle import digest
from native_art.static_icon import IconTextures

from native_art.catalog_entry import inventory_art, run, sparse
from native_art.equipment import equipment
from native_art.sc6 import SC6, rasterize, require


def portal_ring(archive, pins, meta):
    source = 'sc/vfx_character.sc'
    blob = attachment_source(archive, source)[1]
    pins[source] = digest(blob)
    scene = SC6(blob)
    textures = IconTextures(archive, scene, meta)
    export = 'vfx_chr_mp_cosmicportal_portalring_01'
    clip = scene.exports[export]
    parent = scene.clip(clip)
    child, = parent['children']
    poses = scene.clip(child)
    require(len(parent['frames']) == len(poses['frames']) == 30 and
            parent['fps'] == poses['fps'] == 24 and set(poses['blending']) == {0, 8},
            'Review portal timeline')
    # The child repeats each drawing twice. Preserve the parent transforms and
    # white flashes separately so no scaled copies are needed in the sheet.
    width, height, scale = 112, 132, 0.25
    sheet = Image.new('RGBA', (width * 5, height * 3))
    timeline = []
    for frame in range(len(parent['frames'])):
        pose, = scene.instances(clip, frame)
        m, (mul, add) = pose['matrix'], pose['color']
        require(m[0, 1] == m[1, 0] == 0 and np.allclose(mul[:3], 1-add[0]) and
                np.allclose(add[:3], add[0]) and mul[3] == 1 and add[3] == 0,
                'Review portal transform')
        timeline.append([round(float(x), 5) for x in
                         (m[0, 0], m[1, 1], m[0, 2], m[1, 2], add[0])])
        index = frame // 2
        if frame % 2:
            require(poses['frames'][frame] == poses['frames'][frame-1], 'Review portal cadence')
            continue
        canvas = np.zeros((height, width, 4))
        for layer in scene.instances(child, frame):
            transform = np.diag([scale, scale, 1.]) @ layer['matrix']
            draws = list(scene.draw_list(layer['id'], 0, transform, layer['color']))
            rgba = np.asarray(rasterize(draws, textures, (-width//2, -height//2, width//2, height//2))) / 255.
            alpha = rgba[:, :, 3:]
            if layer['blend'] == 0:
                canvas *= 1-alpha
                canvas[:, :, 3:] += alpha
            canvas[:, :, :3] += rgba[:, :, :3] * alpha
        # Bake the additive highlights against black, keeping enough alpha to
        # represent the result in one straight-alpha sprite on the web.
        rgb = np.minimum(1, canvas[:, :, :3])
        alpha = np.maximum(canvas[:, :, 3:], rgb.max(axis=2, keepdims=True))
        canvas[:, :, :3] = rgb / np.maximum(1/255, alpha)
        canvas[:, :, 3:] = alpha
        sheet.paste(Image.fromarray(np.rint(canvas*255).astype('uint8')),
                    (index % 5 * width, index // 5 * height))
    png = BytesIO()
    sheet.save(png, format='PNG')
    ring = dict(path='assets/hud-native/v19/portal-pendant.png', export=export, clip=clip,
                child=child, fps=parent['fps'], frameWidth=width, frameHeight=height,
                scale=scale, timeline=timeline, sha256=digest(png.getvalue()))
    return ring, png.getvalue()


def generate(archive):
    name = 'Cosmic Portal'
    levels, ability, tiers, _, profile = equipment(archive, name)
    require(len(levels) == 27 and len(tiers) == 10 and ability == 'MPCosmicPortal',
            'Review portal progression')
    require(all(row['AllowedCharacters'].rstrip(';') == 'Minion Prince' and row['Rarity'] == 'EPIC'
                for row in levels), 'Review Portal Pendant owner')
    for i, row in enumerate(tiers, 1):
        require(int(row['Level']) == i and row['MaxActivations'] == '1' and
                row['ShieldProtectionPercent'] == '100' and
                row['PreActivationDelayTime'] == row['DeactivateAfterTime'] and
                all(row[key] == 'TRUE' for key in ('ActiveAfterPlayerInput', 'Untargetable',
                    'IsInvisible', 'ImmuneToFriendlySpells', 'SimulatePlayerInputOnDeath')),
                'Review Portal Pendant activation')
    fields, png, meta = inventory_art(archive, profile, levels[0], 'cosmic-portal')
    ring, sheet = portal_ring(archive, profile['sources'], meta)
    yield 'public/' + ring['path'], sheet
    profile['sources'].update({'sc/'+file: value for file, value in meta['textures'].items()})
    yield 'public/' + fields['icon']['path'], png
    profile.update(**fields, ring=ring,
        items={name: list(sparse(levels, 'AllowedCharacters Rarity RequiredBlacksmithLevel '
                                  'UpgradeResources UpgradeCosts MainAbilities MainAbilityLevels '
                                  'HitPoints HealOnActivation'))},
        abilities={ability: list(sparse(tiers, 'ActiveAfterPlayerInput PreActivationDelayTime '
                                       'DeactivateAfterTime ShieldProtectionPercent IsInvisible '
                                       'Untargetable ImmuneToFriendlySpells RecallHealPercent '
                                       'RecallHousing RecallTroopsRadius RecallSpeedBoost '
                                       'RecallSpeedBoostTimeMS'))})
    yield 'reference/equipment/portal-pendant-19.json', (json.dumps(profile, indent=2)+'\n').encode()


if __name__ == '__main__':
    run(__doc__, generate)
