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

import numpy as np

from native_art.apk import attachment_source
from native_art.layout import placements
from native_art.ui_atlas import extent, pixel_bounds, placed_layer, ui_renderer
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, inherited_levels, records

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


def equipment_profile(archive, items, comparison, original, abilities, ability_sha):
    """Export only the reviewed balance fields. Keep the old rows for saved replays."""
    globals_blob = archive.read('assets/logic/globals.csv')
    globals_table = records(decoded_rows(globals_blob))

    def ore_price(name):
        row, = globals_table[name]
        value = int(row['NumberValue'])
        require(value > 0, 'Invalid ' + name)
        return value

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
        abilityTableSha256=ability_sha,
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


def compare_queen_arrows(archive, items, comparison, original, abilities):
    """Follow actual item and ability links on both sides of the projectile rename."""
    art = json.loads((REFERENCE / 'projectile-art.json').read_bytes())
    sources, arrows = {}, []

    def table(path):
        blob = archive.read('assets/' + path + '.csv')
        sources[path] = sha256(blob).hexdigest()
        return records(decoded_rows(blob))

    missiles = table('logic/projectiles')
    visuals = table('csv/skin_projectile_vis')

    def linked(row):
        return [key.strip() for field in ('MainAbilities', 'ExtraAbilities')
                for key in row.get(field, '').split(';') if key.strip()]

    for name in ('Piercing Arrow', 'Frozen Arrow', 'Monolith Arrow'):
        current = comparison['changedNames'].get(name, name)
        previous = linked(original['items'][name][0])
        active = linked(items[current][0])
        require(len(previous) == len(active), 'Review ability links for ' + current)
        for old, new in zip(previous, active):
            left = inherited_levels(original['abilities'][old])
            right = inherited_levels(abilities[new])
            old_key = left[0].get('ProjectileOnActivation') or left[0]['Projectile']
            direct = 'ProjectileOnActivation' in right[0]
            field = 'ProjectileOnActivation' if direct else 'ProjectileVisOverride'
            new_key = right[0][field]
            require(all(row[field] == new_key for row in right), 'Review projectile tiers for ' + new)
            source, = (missiles if direct else visuals)[new_key]
            pack = art['packs'][art['projectiles'][old_key]]
            graph = (REFERENCE.parents[1] / 'public' / pack['path']).read_bytes()
            require(sha256(graph).hexdigest() == pack['sha256'], 'Stale projectile graph for ' + old)
            shipped = json.loads(graph)['projectiles'][old_key]
            common = sorted(shipped.keys() & source.keys())
            row = dict(item=current, ability=new, webAbility=old, link=field,
                       projectile=new_key, webProjectile=old_key, export=source['ExportName'],
                       sharedFields=common,
                       differences={k: [shipped[k], source[k]] for k in common if shipped[k] != source[k]})
            if direct:
                fields = ('Damage', 'PenetratingRadius', 'PenetratingExtraRange',
                          'PreferedTargetBuildingClass', 'ExtraDamagePercentageAgainstTarget')
                row['abilityFields'] = {k: [r[k] for r in right] for k in fields}
                row['abilityDifferences'] = {k: [r.get(k) for r in left] for k in fields
                                             if [r.get(k) for r in left] != row['abilityFields'][k]}
            arrows.append(row)
    return dict(sources=sources, arrows=arrows)


def compare_icons(icons, items, old):
    """An export can be reused by a deprecated prototype. Exclude those before matching."""
    roster = json.loads((REFERENCE / 'roster.json').read_text())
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


def panel_index(variants):
    """An offline view of each plate and its authored text fields, without runtime mockups."""
    html = """<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Blacksmith · APK frames</title>
<style>
body{margin:0 auto;padding:2rem 4%;max-width:1320px;background:#151820;color:#f2f3f8;
font:16px/1.5 system-ui}h1,h2{line-height:1.2;margin:.6em 0}h2{font:600 1.1rem monospace}
p{max-width:76ch;color:#c6cbd8}a,label{color:#89dee9}label{cursor:pointer}
nav{display:flex;gap:1rem;flex-wrap:wrap}article{margin:2rem 0 3rem;overflow-wrap:anywhere}
figure{position:relative;margin:0}img,svg{width:100%;display:block}
svg{position:absolute;inset:0;height:100%;pointer-events:none}
rect{fill:#0acafe21;stroke:#39e4ff;stroke-width:2;vector-effect:non-scaling-stroke}
text{font:600 16px monospace;fill:white;stroke:#132032;stroke-width:4;paint-order:stroke}
input:not(:checked)~article svg{display:none}small{color:#93c8d2}
</style>
<h1>Blacksmith · Frame 0</h1>
<p>Three exports in the supplied APK’s sc/ui.sc. These are static layers.
Hero models, item states and live text are absent. Numbered frames show the three-counter
branch. The active layout and device scale are unknown.</p>
<nav><a href="#v03">Six positions</a><a href="#v02">Four positions</a>
<a href="#v01">Unnumbered</a><a href="panels.json">Coordinates, omitted layers and hashes</a></nav>
<br><input id="fields" type="checkbox"><label for="fields"> Show authored field bounds</label>
"""
    for i, (name, row) in reversed(list(enumerate(variants.items(), 1))):
        x, y, right, bottom = row['staticPanel']['crop']
        width, height = right-x, bottom-y
        html += f"""<article id="v{i:02}"><h2>{name}</h2>
<small>Clip {row['id']} · {width} × {height} · {len(row['counters'])} counters</small>
<figure style="max-width:{width}px"><img src="{name}.png" alt="{name} static layers">
<svg aria-hidden="true" viewBox="{x} {y} {width} {height}">"""
        for field in ('TID_TITLE_HERO_GEAR', 'TID_GEAR_POPUP_DRAG_INFO', 'scroll_area'):
            if field in row['controls']:
                l, t, r, b = row['controls'][field]['bounds']
                html += f"""<rect x="{l}" y="{t}" width="{r-l}" height="{b-t}"/>
<text x="{l+6}" y="{t+min(22, (b-t)/2+5)}">{field} · {r-l:g} × {b-t:g}</text>"""
        html += '</svg></figure></article>\n'
    return html + '</html>\n'


def charge_controls(ui, items, abilities):
    """Report slot timelines separately from activation limits. Neither table binds the two."""
    def timeline(export, path):
        clip = ui.exports[export]
        slots = []
        for name in path:
            slot = placements(ui, clip)[name]
            slots.append(dict(name=name, **slot))
            clip = slot['id']
        data = ui.clip(clip)
        return dict(export=export, slots=slots, frames=len(data['frames']),
                    labels={label: i for i, label in enumerate(data['labels']) if label})

    limits = []
    for item, rows in items.items():
        if rows[0].get('Deprecated', '').lower() == 'true':
            continue
        for field in ('MainAbilities', 'ExtraAbilities'):
            names = {name for row in rows for name in row.get(field, '').split(';') if name}
            for name in sorted(names):
                values = sorted({int(r['MaxActivations']) for r in abilities[name] if 'MaxActivations' in r})
                if values and values[-1] > 1:
                    limits.append(dict(item=item, field=field, ability=name, maxActivations=values))
    return dict(hero=timeline('hero_slot', ['hero_ability_charges']),
                gear=timeline('gear_deployment_slot', ['bars_charges', 'ability_charges']),
                repeatedAbilities=limits)


def inspect(archive, panels=None, *, profile_only=False):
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
            layers = list(panel_layers(ui, row['id'], omitted))
            crop = list(map(int, pixel_bounds(np.array([extent(layer) for layer in layers]))))
            image = draw(layers)
            image.save(panels / (name + '.png'))
            row['staticPanel'] = dict(frame=0, size=image.size, crop=crop, omitted=omitted)
        variants[name] = row
    if panels:
        (panels / 'index.html').write_text(panel_index(variants), encoding='utf-8')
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
    original = json.loads((REFERENCE / 'combat.json').read_bytes())
    ability_blob = archive.read('assets/logic/special_abilities.csv')
    abilities = records(decoded_rows(ability_blob))
    comparison = compare_icons(icons, items, original['items'])
    profile = equipment_profile(archive, items, comparison, original, abilities,
                                sha256(ability_blob).hexdigest())
    if not profile_only:
        comparison['queenArrows'] = compare_queen_arrows(archive, items, comparison, original, abilities)
    return dict(fingerprintVersion=json.loads(archive.read('assets/fingerprint.json'))['version'],
                attachment=key, uiSha256=sha256(blob).hexdigest(), variants=variants,
                itemControls=tile, detail=detail, dragHint=tip, comparison=comparison,
                profile=profile,
                chargeControls=None if profile_only else charge_controls(ui, items, abilities),
                iconExports=icons)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--panels', type=Path, metavar='DIRECTORY',
                        help='Write a local viewer, static frames and field coordinates')
    parser.add_argument('--profile', action='store_true', help='Emit the web equipment profile only')
    args = parser.parse_args()
    with ZipFile(args.apk) as source:
        report = inspect(source, args.panels, profile_only=args.profile)
        print(json.dumps(report['profile'] if args.profile else report, indent=2, ensure_ascii=False))
