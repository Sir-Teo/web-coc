#!/usr/bin/env python3
"""Export Spell Factory 10's Heroic Spell, research destinations and cast rows."""
from io import BytesIO
import json

from PIL import Image
from native_art.apk import attachment_source
from native_art.bundle import digest
from native_art.static_icon import IconTextures, static_pose

from native_art.army_levels import spell_levels
from native_art.catalog_entry import inventory_art, run, sparse, verified_tables
from native_art.sc6 import SC6, require
from native_art.source_csv import inherited_levels


def field_art(archive, profile, meta):
    source = 'sc/vfx_spells.sc'
    blob = attachment_source(archive, source)[1]
    profile['sources'][source] = digest(blob)
    scene = SC6(blob)
    textures = IconTextures(archive, scene, meta)
    size = 192
    sheet = Image.new('RGBA', (size * 2, size * 2))
    frames = {}
    for i, suffix in enumerate(('radiusmarker', 'groundglow_02', 'floorglow_01', 'impactflash_01')):
        name = 'vfx_spell_heroic_' + suffix
        pose, _ = static_pose(scene, name, textures, size)
        sheet.paste(pose, (i % 2 * size, i // 2 * size))
        frames[suffix] = dict(export=name, clip=scene.exports[name], frame=i)
    out = BytesIO()
    sheet.save(out, format='PNG')
    profile['field'] = dict(path='assets/hud-native/v19/heroic-spell.png',
                            frameWidth=size, frameHeight=size, frames=frames,
                            sha256=digest(out.getvalue()))
    return out.getvalue()


def generate(archive):
    table, profile = verified_tables(archive)
    name = 'Heroic Spell'
    rows = inherited_levels(table('spells')[name])
    first = rows[0]
    require(len(rows) == 4 and all(
        r['ProductionBuilding'] == 'Spell Factory' and r['SpellForgeLevel'] == '10' and
        r['GlobalID'] == '26000153' and r['ShieldTime'] == r['BoostTimeMS'] and
        all(r[k] == 'TRUE' for k in ('ImmunityWalls', 'ImmunitySiegeMachines',
                                     'ImmunityTotems', 'NoClipping')) for r in rows),
        'Review Heroic Spell targeting, boost and shield')
    fields, png, meta = inventory_art(archive, profile, first, 'heroic-spell', 'spell')
    field = field_art(archive, profile, meta)
    yield 'public/' + profile['field']['path'], field
    profile['sources'].update({'sc/'+file: value for file, value in meta['textures'].items()})
    profile.update(fields, id=int(first['GlobalID']) - 26000000,
                   spellRoster={name: dict(building=first['ProductionBuilding'],
                       preferredTarget='', immune=['siegeMachines', 'walls', 'totems'],
                       forge=int(first['SpellForgeLevel']), levels=spell_levels(name, rows))},
                   spells={name: list(sparse(rows, 'Level SpellForgeLevel LaboratoryLevel '
                       'HousingSpace DeployTimeMS ChargingTimeMS HitTimeMS BoostTimeMS '
                       'SpeedBoost SpeedBoost2 Radius NumberOfHits TimeBetweenHitsMS '
                       'ProductionBuilding TargetInfoString ShieldTime ShieldProtectionPercent '
                       'ImmunitySiegeMachines ImmunityWalls ImmunityTotems NoClipping'))})
    yield 'public/' + fields['icon']['path'], png
    yield 'reference/troops/heroic-19.json', (json.dumps(profile, indent=2)+'\n').encode()


if __name__ == '__main__':
    run(__doc__, generate)
