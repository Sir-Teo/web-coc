#!/usr/bin/env python3
"""Report static equipment layout metadata in a supplied APK, without installing it.

Use scripts/native_art/requirements.txt and run
python3 scripts/inspect-apk-equipment.py /path/to/game.apk > equipment-layout.json
The variants are authoring coordinates. They do not identify the runtime variant.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.layout import placements
from native_art.ui_atlas import placed_layer, ui_renderer
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, records

REFERENCE = Path(__file__).resolve().parents[1] / 'reference/full-client'


def compare_levels(old, current, matches):
    """Apply the same per-item inheritance as nativeLevels in src/game/native-data.ts."""
    fields = ('Level', 'Rarity', 'RequiredBlacksmithLevel', 'RequiredCharacterLevel',
              'UpgradeResources', 'UpgradeCosts', 'MainAbilities', 'MainAbilityLevels',
              'ExtraAbilities', 'ExtraAbilityLevels', 'HitPoints', 'DPS', 'HealOnActivation',
              'AttackSpeedPercentage')
    counts, changes = {}, {}
    total = 0
    for name, key in matches.items():
        web, apk = old[name], current[key]
        if len(web) != len(apk):
            counts[name] = dict(web=len(web), apk=len(apk))
        left, right = {}, {}
        for level, (a, b) in enumerate(zip(web, apk), start=1):
            total += 1
            left.update(a)
            right.update(b)
            for field in fields:
                if left.get(field) != right.get(field):
                    changes.setdefault(name, {}).setdefault(field, []).append(level)
    return dict(compared=total, fields=fields, differentLevelCounts=counts,
                changedLevels=changes)


def equipment_profile(archive, items, comparison):
    """Export only the reviewed balance fields. Keep the old rows for saved replays."""
    globals_blob = archive.read('assets/logic/globals.csv')
    globals_table = records(decoded_rows(globals_blob))

    def ore_price(name):
        row, = globals_table[name]
        value = int(row['NumberValue'])
        require(value > 0, 'Invalid ' + name)
        return value

    ability_blob = archive.read('assets/logic/special_abilities.csv')
    abilities = records(decoded_rows(ability_blob))
    original = json.loads((REFERENCE / 'combat.json').read_text())

    def columns(table, base, selected):
        result = {}
        for name, fields in selected.items():
            require(len(table[name]) == len(base[name]), f'Level count changed for {name}')
            inherited = {}
            result[name] = {field: [] for field in fields}
            for level, row in enumerate(table[name], 1):
                inherited.update(row)
                require(int(row['Level']) == level, f'Invalid level for {name}')
                for field in fields:
                    # Numeric columns absent from the entire record contribute zero.
                    result[name][field].append(int(inherited.get(field, 0)))
        return result

    active = set(items) - set(comparison['onlyInArchive'])
    return dict(
        version=json.loads(archive.read('assets/fingerprint.json'))['version'],
        itemTableSha256=sha256(archive.read('assets/logic/character_items.csv')).hexdigest(),
        abilityTableSha256=sha256(ability_blob).hexdigest(),
        globalsSha256=sha256(globals_blob).hexdigest(),
        orePrices=dict(
            shiny=[[n, ore_price(f'COMMON_ORE_DIAMOND_COST_{n}')] for n in (1, 10, 100)],
            glowy=ore_price('RARE_ORE_DIAMOND_COST'),
            starry=ore_price('EPIC_ORE_DIAMOND_COST'),
        ),
        items=columns(items, original['items'], {
            'Frozen Arrow': ['DPS'], 'Frost Charm': ['DPS'], 'Fire Heart': ['HitPoints', 'DPS'],
        }),
        abilities=columns(abilities, original['abilities'], {
            'ArcherQueenAttackFreeze': ['FrostOnHitPercent'],
            'DragonCrownRegeneration': ['Regeneration'],
            'DragonDukeDeadlyDashMapCenter': ['PreActivationDelayTime'],
        }),
        statBars={name: rows[0]['StatBars'].split(';') for name, rows in items.items()
                  if name in active and rows[0].get('StatBars')
                  and rows[0].get('Deprecated', '').lower() != 'true'},
    )


def compare_icons(icons, items):
    """An export can be reused by a deprecated prototype. Exclude those before matching."""
    roster = json.loads((REFERENCE / 'roster.json').read_text())
    old = json.loads((REFERENCE / 'combat.json').read_text())['items']
    art = {r['name']: r for r in roster['portraits'] if r['category'] == 'equipment'}
    active = {k: v for k, v in icons.items() if not v['deprecated']}
    matches, missing = {}, []
    for name, levels in old.items():
        item = levels[0]
        if item.get('Deprecated', '').lower() == 'true':
            continue
        candidates = [k for k, v in active.items()
                      if v['export'] in art[name]['exports'] and
                      v['hero'] == item['AllowedCharacters'].rstrip(';')]
        if len(candidates) == 1:
            matches[name] = candidates[0]
        else:
            missing.append(name)
    return dict(webVersion=roster['clientVersion'], matched=len(matches),
                changedNames={a: b for a, b in matches.items() if a != b},
                unmatchedWebItems=missing,
                onlyInArchive=sorted(set(active) - set(matches.values())),
                levels=compare_levels(old, items, matches))


def panel_layers(ui, root, omitted, path=()):
    """Frame zero in display order. Leave runtime text, items and hero slots unfilled."""
    require(len(path) < 8, 'Unexpected panel nesting')
    clip = ui.clip(root)
    for slot, transform, tint in clip['frames'][0]:
        name, child = clip['names'][slot], clip['children'][slot]
        key = (*path, name or str(child))
        if child in ui.textfields or name in ('slot1', 'slot2', 'warning', 'resources_1', 'resources_2'):
            omitted['/'.join(key)] = child
            continue
        require(not clip['blending'][slot], 'Unsupported panel blend')
        matrix = ui.matrix(clip['bank'], transform)
        color = ui.color(clip['bank'], tint)
        if name in ('', 'slot_bg'):
            yield from placed_layer(ui, child, matrix, color)
        else:
            require(child in ui.clips and tint == 65535, 'Review ' + '/'.join(key))
            for idx, vertices, local, rgba in panel_layers(ui, child, omitted, key):
                yield idx, vertices, matrix @ local, rgba


def inspect(archive, panels=None):
    key, blob = attachment_source(archive, 'sc/ui.sc')
    ui = SC6(blob, max_decompressed_bytes=512 * 1024 ** 2)
    variants = {}
    if panels:
        panels.mkdir(parents=True, exist_ok=True)
        sources = dict(textures={})
        draw, _ = ui_renderer(archive, ui, sources, 'smith')
    for suffix in ('', '_02', '_03'):
        name = 'blacksmith_inventory_popup' + suffix
        root = placements(ui, ui.exports[name])
        row = dict(id=ui.exports[name], controls=root)
        if 'hero_window' in root:
            heroes = placements(ui, root['hero_window']['id'])
            row['heroes'] = heroes
            row['assignment'] = placements(ui, heroes['hero1']['id'])
        resources = root.get('resources_3') or root['resources']
        row['counters'] = placements(ui, resources['id'])
        if panels:
            omitted = {}
            image = draw(list(panel_layers(ui, row['id'], omitted)))
            image.save(panels / (name + '.png'))
            row['staticPanel'] = dict(frame=0, size=image.size, omitted=omitted)
        variants[name] = row
    if panels:
        (panels / 'panels.json').write_text(json.dumps(dict(
            attachment=key, uiSha256=sha256(blob).hexdigest(), textures=sources['textures'],
            variants=variants), indent=2) + '\n')
    tile = placements(ui, ui.exports['gear_selection_item'])
    _, gear_blob = attachment_source(archive, 'sc/hero_gear.sc')
    gear = SC6(gear_blob)
    selection = placements(gear, gear.exports['popup_gear_select_02'])
    detail = dict(sha256=sha256(gear_blob).hexdigest(), controls=selection,
                  preview=placements(gear, selection['item_preview']['id']),
                  stat=placements(gear, gear.exports['info_stat_bar_half']),
                  statWithProgress=placements(ui, ui.exports['info_stat_bar_half']))
    texts = decoded_rows(archive.read('assets/localization/texts.csv'))
    tip = next(r[1] for r in texts if r and r[0] == 'TID_GEAR_POPUP_DRAG_INFO')
    items = records(decoded_rows(archive.read('assets/logic/character_items.csv')))
    icons = {}
    for name, rows in items.items():
        first = rows[0]
        export = first['IconExportName']
        icons[name] = dict(export=export, id=ui.exports[export], rarity=first.get('Rarity'),
                           deprecated=first.get('Deprecated', '').lower() == 'true',
                           hero=first.get('AllowedCharacters', '').rstrip(';'))
    comparison = compare_icons(icons, items)
    return dict(fingerprintVersion=json.loads(archive.read('assets/fingerprint.json'))['version'],
                attachment=key, uiSha256=sha256(blob).hexdigest(), variants=variants,
                itemControls=tile, detail=detail, dragHint=tip, comparison=comparison,
                profile=equipment_profile(archive, items, comparison),
                iconExports=icons)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--panels', type=Path, metavar='DIRECTORY',
                        help='Render the three static window frames with empty controls')
    parser.add_argument('--profile', action='store_true', help='Emit the web equipment profile only')
    args = parser.parse_args()
    with ZipFile(args.apk) as source:
        report = inspect(source, args.panels)
        print(json.dumps(report['profile'] if args.profile else report, indent=2, ensure_ascii=False))
