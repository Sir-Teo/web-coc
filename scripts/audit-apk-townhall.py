#!/usr/bin/env python3
"""Build a local, self-contained comparison for a Home Village tier."""
import argparse
import hashlib
from collections import defaultdict
from base64 import b64encode
from html import escape
from io import BytesIO
import json
from zipfile import ZipFile

from native_art.apk import attachment_source
from native_art.bundle import ROOT, digest
from native_art.home_families import home_families
from native_art.sc6 import SC6, require
from native_art.source_csv import decoded_rows, inherited_levels, records
from native_art.static_icon import IconTextures, static_pose


# Balance fields only. Export names, costs and build times have their own controls.
# Keep package units visible so special effects are never mistaken for ordinary DPS.
STATS = [
    ('Hitpoints', 'Hitpoints'), ('AmountCanBeUpgraded', 'Upgrade limit'),
    ('MaxStoredGold', 'Gold capacity'), ('MaxStoredElixir', 'Elixir capacity'),
    ('MaxStoredDarkElixir', 'Dark elixir capacity'), ('HousingSpace', 'Housing'),
    ('UnitProduction', 'Unit production'),
    ('HousingSpaceAlt', 'Alternate housing'), ('HousingSpaceSiege', 'Siege housing'),
    ('DPS', 'DPS'), ('AltDPS', 'Alternate DPS'), ('Damage', 'Damage'),
    ('ReflectsDamage', 'Reflects damage'), ('SpikeCooldownMS', 'Spike cooldown (ms)'),
    ('SpikeDamagePermilHp', 'Spike damage (‰ HP)'), ('NumMultiTargets', 'Targets per volley'),
    ('AttackSpeed', 'Attack timer (ms)'), ('AltAttackSpeed', 'Alt. attack timer (ms)'),
    ('BurstCount', 'Shots per burst'), ('BurstDelay', 'Shot delay (ms)'),
    ('AltBurstCount', 'Alt. shots per burst'), ('AltBurstDelay', 'Alt. shot delay (ms)'),
    ('AttackRange', 'Range (tiles)'),
    ('AltAttackRange', 'Alternate range (tiles)'), ('DamageRadius', 'Blast radius (tiles)'),
    ('TriggerRadius', 'Trigger radius (tiles)'), ('EjectHousingLimit', 'Ejection limit'),
    ('NumSpawns', 'Spawn count'), ('SpawnLvl', 'Spawn level'),
    ('TimeBetweenSpawnsMs', 'Spawn interval (ms)'),
]


def stat_comparison(previous, row, level):
    def cell(source, field):
        value = source.get(field)
        if field == 'ReflectsDamage':
            return 'Yes' if value == 'TRUE' else '—'
        if not value or (field == 'AmountCanBeUpgraded' and value == '0'):
            return '—'
        if not value.isdecimal():
            return escape(value)
        if field in ('AttackRange', 'AltAttackRange', 'DamageRadius', 'TriggerRadius'):
            return f'{int(value) / 100:g}'
        return f'{int(value):,}'

    body = []
    for field, label in STATS:
        old, new = cell(previous, field), cell(row, field)
        if new in ('—', '0') and old in ('—', '0'):
            continue
        change = ' class="changed"' if level > 1 and old != new else ''
        before = f'<td>{old}</td>' if level > 1 else ''
        body.append(f'<tr{change}><th scope="row" title="{field}">{label}</th>{before}<td>{new}</td></tr>')
    if not body:
        return ''
    before = f'<th>Lv {level-1}</th>' if level > 1 else ''
    return (f'<details><summary>Package stats</summary><table><thead><tr><th>Stat</th>{before}'
            f'<th>Lv {level}</th></tr></thead><tbody>{"".join(body)}</tbody></table></details>')


def training_requirements(archive, fingerprint, labels):
    # Unit progression is separate from construction. Group consecutive levels
    # by their actual requirement, ignoring summons and defensive copies.
    hashes = {entry['file']: entry['sha'] for entry in fingerprint['files']}

    def logic_table(table):
        path = f'logic/{table}.csv'
        data = archive.read('assets/' + path)
        require(hashlib.sha1(data).hexdigest() == hashes[path], 'Bad fingerprint for ' + path)
        return records(decoded_rows(data))

    grouped = defaultdict(lambda: defaultdict(list))
    characters = logic_table('characters')
    for table in ('heroes', 'characters', 'spells'):
        units = characters if table == 'characters' else logic_table(table)
        for name, rows in units.items():
            for level, row in enumerate(inherited_levels(rows), 1):
                if row.get('DisableProduction') == 'TRUE':
                    continue
                source = row.get('ProductionBuilding')
                gates = []
                if table == 'heroes':
                    gates.append(('Hero Hall', row.get('RequiredHeroTavernLevel')))
                elif source:
                    if row.get('UpgradeResource'):
                        gates.append(('Laboratory', row.get('LaboratoryLevel')))
                    if source == 'Squad Barracks':
                        gates.append((source, row.get('BarrackLevel')))
                for building, gate in gates:
                    if gate:
                        label = labels.get(row.get('TID'), name)
                        grouped[building, int(gate)][source or 'Heroes', label, name].append(level)
    return grouped, (characters, logic_table('squads'), logic_table('special_abilities'))


def squad_ability(row, abilities, labels):
    name = row.get('SquadSpecialAbilities')
    if not name:
        return '—'
    level = row['SquadSpecialAbilitiesLevel']
    ability = next(a for a in inherited_levels(abilities[name]) if a['Level'] == level)
    title = labels[ability['TID']]
    if 'SquadSplashDamageCap' in ability:
        value = 'max ' + ability['SquadSplashDamageCap'] + ' hit per blast'
    elif 'TrapShieldProtectionPercent' in ability:
        value = ability['TrapShieldProtectionPercent'] + '% protection'
    elif 'DeactivateAfterTime' in ability:
        value = f"{int(ability['DeactivateAfterTime'])/1000:g} s"
    elif ability.get('SquadSharedTargeting') == 'TRUE':
        value = 'one target'
    elif ability.get('ProximityIgnoreSquadMembers') == 'TRUE':
        value = '+' + ability['BoostDamagePercentage'] + '% damage · ignores squadmates'
    else:
        raise ValueError('Review squad ability ' + name)
    return f'{escape(title)} {int(level)}<br>{escape(value)}'


def squad_research(current, target, level):
    # Upgrade fields quote the transition out of the current level. The
    # laboratory requirement belongs to the level the player will reach.
    resource = {'Elixir': 'elixir', 'DarkElixir': 'dark elixir'}[current['UpgradeResource']]
    cost = int(current['UpgradeCost'])
    days, hours = divmod(int(current['UpgradeTimeH']), 24)
    minutes = int(current.get('UpgradeTimeM', 0))
    duration = ' '.join(f'{n}{unit}' for n, unit in [(days, 'd'), (hours, 'h'), (minutes, 'm')] if n)
    lab = int(target['LaboratoryLevel'])
    require(cost > 0 and duration and lab > 0, 'Review squad research quote')
    return (f'<p class="research">Level {level} · Laboratory {lab}<br>'
            f'{cost:,} {resource} · {duration}</p>')


def squad_table(characters, squads, abilities, labels, gate):
    """Show squads available up to this barracks level, retaining individual delays."""
    entries = []
    for rows in characters.values():
        unit = rows[0]
        if unit.get('ProductionBuilding') != 'Squad Barracks' or int(unit['BarrackLevel']) > gate:
            continue
        key = unit['Squad']
        formation = inherited_levels(squads[key])
        first = formation[0]
        fields = ('Characters', 'Counts', 'Distances', 'SpawnPatterns', 'SpawnDelays',
                  'FrontDirection', 'UseAvatarLevels')
        require(first['UseAvatarLevels'] == 'TRUE' and len(rows) == len(formation) and
                all(row.get(k) == first.get(k) for row in formation for k in fields),
                'Review changing formation for ' + key)
        columns = [first.get(k, '').split(';') for k in
                   ('Characters', 'Counts', 'SpawnDelays', 'SpawnPatterns')]
        require(len(set(map(len, columns))) == 1, 'Review squad members for ' + key)
        waves = []
        for member, count, delays, pattern in zip(*columns):
            delay = list(map(int, delays.split(':'))) if delays else []
            require(len(delay) in (0, 1, int(count)), 'Review member delays for ' + key)
            label = labels[characters[member][0]['TID']]
            timing = ', '.join(map(str, delay)) + ' ms' if delay else 'No delay listed'
            shape = f' · {escape(pattern)}' if pattern else ''
            waves.append((delay or [0], f'<li>{int(count)} × {escape(label)}{shape}<br>{timing}</li>'))
        lines = ''.join(line for _, line in sorted(waves))
        body = []
        levels = inherited_levels(rows)
        research = ''.join(squad_research(previous, target, number)
                           for number, (previous, target) in enumerate(zip(levels, levels[1:]), 2))
        for number, (character, squad) in enumerate(zip(levels, formation), 1):
            ability = squad_ability(squad, abilities, labels)
            body.append(f'<tr><th scope="row">{number}</th><td>{int(character["HousingSpace"])}</td>'
                        f'<td>{ability}</td></tr>')
        level = int(unit['BarrackLevel'])
        title = escape(labels[unit['TID']])
        entries.append((level, f'<section title="{escape(key)}"><b>Barracks {level} · {title}</b>'
                        f'<ul>{lines}</ul><table><thead><tr><th>Lv</th><th>Housing</th>'
                        f'<th>Ability</th></tr></thead><tbody>{"".join(body)}</tbody></table>{research}</section>'))
    content = ''.join(entry for _, entry in sorted(entries, reverse=True))
    return (f'<details class="squads"><summary>Squad formations · {len(entries)}</summary>'
            f'<p>Deployment delays and abilities from the APK. Squad members use your troop levels. '
            'Research costs and timers show the package values for reaching each level.</p>'
            f'{content}</details>')


def training_table(groups):
    if not groups:
        return ''
    body = []
    last = None
    for (source, label, name), levels in sorted(groups.items()):
        if source != last:
            body.append(f'<tr><th colspan="2"><b>{escape(source)}</b></th></tr>')
            last = source
        start, end = levels[0], levels[-1]
        if levels == list(range(start, end+1)):
            span = str(start) if start == end else f'{start}–{end}'
        else:
            span = ', '.join(map(str, levels))
        body.append(f'<tr><th scope="row" title="{escape(name)}">{escape(label)}</th><td>{span}</td></tr>')
    return (f'<details class="training"><summary>Package requirements · {len(groups)}</summary>'
            '<table><thead><tr><th>Unit or spell</th><th>Levels</th></tr></thead>'
            f'<tbody>{"".join(body)}</tbody></table></details>')


def report(archive, tier):
    profile = json.loads((ROOT/'reference/shop/construction-19.json').read_bytes())
    families = home_families(profile['sources'])
    catalog = {family['name']: profile['buildings'][key] for key, family in families.items()}

    def table(name):
        path = 'logic/' + name + '.csv'
        data = archive.read('assets/' + path)
        require(digest(data) == profile['sources'][path], 'Construction profile is stale for ' + path)
        return records(decoded_rows(data))

    halls = table('townhall_levels')
    current = tier - 1
    require(1 <= current < len(halls), 'Expected an available tier above Town Hall 1')
    before, after = inherited_levels([halls[str(i)][0] for i in range(1, tier+1)])[-2:]
    buildings = {**table('buildings'), **table('traps')}
    labels = {r[0]: r[1] for r in decoded_rows(archive.read('assets/localization/texts.csv'))[2:]
              if len(r) > 1}
    fingerprint = json.loads(archive.read('assets/fingerprint.json'))
    version = fingerprint['version']
    training, squad_sources = training_requirements(archive, fingerprint, labels)
    sheet = 'sc/buildings.sc'
    scene = SC6(attachment_source(archive, sheet)[1])
    textures = IconTextures(archive, scene, dict(textures={}))
    cards = []
    matched = 0
    def slots(row, key):
        return 1 if key == 'Town Hall' else int(row.get(key, 0))

    for key, rows in buildings.items():
        old, new = slots(before, key), slots(after, key)
        if not new:
            continue
        levels = inherited_levels(rows)
        for i, row in enumerate(levels, 1):
            if key == 'Town Hall':
                if i != tier:
                    continue
            elif int(row['TownHallLevel']) != tier and not (old == 0 and i == 1):
                continue
            export = row['ExportName']
            require(row['SWF'] == sheet, 'Review scene for ' + key)
            # Composite additive highlights against the final white card.
            # Their black source pixels otherwise obscure the page behind a PNG.
            image, _ = static_pose(scene, export, textures, 144, background=1)
            png = BytesIO()
            image.save(png, format='PNG')
            src = 'data:image/png;base64,' + b64encode(png.getvalue()).decode()
            title = escape(labels[row['TID']])
            cost = int(row['BuildCost'])
            price = f"{cost:,} {row['BuildResource'].replace('DarkElixir', 'Dark Elixir')}" if cost else 'Free'
            time = ' '.join(f"{row['BuildTime'+u]}{u.lower()}" for u in 'DHMS'
                            if int(row.get('BuildTime'+u, 0))) or 'Instant'
            # Merge inputs and weapon links do not carry into later rows.
            merge = rows[i-1].get('MergeRequirement', '')
            inputs = ' + '.join(
                f'{name} L{level}' + (' (geared)' if geared == '1' else '')
                for name, level, geared in (part.split(':') for part in merge.split(';') if part)
            )
            note = f'<b>Merge {escape(inputs)}</b>' if inputs else ''
            if row.get('HousesGuardians') == 'TRUE':
                note += '<b>Houses Guardians</b>'
            count = (f'{old} → ' if old != new else '') + f'{new} slot' + ('s' if new != 1 else '')
            group = 0 if key == 'Town Hall' else 1 if not old else 2 if old != new else 3
            family = catalog.get(key)
            same = False
            if not family:
                status = 'No web building'
            elif len(family['quotes']) < i:
                status = f"Web limit · Level {len(family['quotes'])}"
            elif len(family['counts']) < tier or not family['counts'][tier-1] or family['gates'][i-1] > tier:
                status = 'Locked in web game'
            else:
                seconds = sum(int(row.get('BuildTime'+u, 0))*scale
                              for u, scale in zip('DHMS', (86400, 3600, 60, 1)))
                resource = {'Gold': 'gold', 'Elixir': 'elixir', 'DarkElixir': 'dark'}.get(row['BuildResource'])
                same = (family['quotes'][i-1] == [cost, seconds]
                        and family['resource'] == resource and family['counts'][tier-1] == new)
                status = 'In web catalog' if same else 'Review quote or slots'
                matched += int(same)
            state = 'included' if same else 'missing'
            comparison = stat_comparison(levels[i-2] if i > 1 else {}, row, i)
            comparison += training_table(training.get((key, i)))
            if key == 'Squad Barracks':
                comparison += squad_table(*squad_sources, labels, i)
            cards.append((group, title, i, f"""
<article class="{state}"><img alt="" src="{src}"><div><small>Level {i} · {count}</small>
<h2>{title}</h2><strong>{price}</strong><p>{time}</p>{note}</div>
<footer>{comparison}<code>{escape(export)}</code><strong>{status}</strong></footer></article>"""))
    content = ''.join(card for *_, card in sorted(cards))
    remaining = len(cards) - matched
    review = (f'<label><input type="checkbox"> Show only the {remaining} records that need work</label>'
              if remaining else '')
    return f"""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Town Hall {tier} · APK {escape(version)}</title>
<style>
body{{margin:3vw auto;padding:0 3vw;max-width:1200px;background:#f5f2ea;color:#26251e;font:16px/1.4 system-ui}}
main{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(335px,100%),1fr));gap:14px}}
article{{border:1px solid #dfd8ca;border-radius:14px;background:white;padding:16px;display:grid;
grid-template-columns:31% minmax(0,1fr);align-items:center;gap:10px;align-self:start}}
summary{{cursor:pointer;color:#23596c;font-weight:700;padding-block:6px}}
table{{border-collapse:collapse;width:100%;font-size:.9rem;font-variant-numeric:tabular-nums}}
th,td{{padding:5px 3px;text-align:right;border-top:1px solid #eee}}
th:first-child{{text-align:left}}tbody th{{font-weight:400}}
.changed td:last-child{{background:#e5f1ef;font-weight:700}}
.squads{{overflow-wrap:anywhere;font-size:.95rem}}
.squads section{{margin-top:12px;padding:10px;background:#f7f6f1;border-radius:8px}}
.squads ul{{padding-left:18px;margin:6px 0}}
.squads td:last-child{{font-size:.82rem}}
.squads .research{{font-size:.85rem;margin:6px 0 0;padding-top:6px;border-top:1px solid #dfd8ca}}
img{{width:100%}}h1,h2,p{{margin:0}}h2{{font-size:1.15rem;margin-bottom:8px}}
strong,small{{color:#23596c}}b{{display:block;color:#8b481b;font-size:.9rem}}
footer{{grid-column:span 2;border-top:1px solid #eee;padding-top:8px;display:grid;gap:6px}}
code{{overflow-wrap:anywhere;color:#6d675a;font-size:12px}}
footer strong{{color:#17623d}}.missing footer strong{{color:#993d0c}}
label{{display:block;margin-bottom:16px;cursor:pointer}}
body:has(input:checked) .included{{display:none}}
header p{{max-width:76ch;margin:10px 0 22px}}
</style><header><small>APK {escape(version)} · HOME VILLAGE</small>
<h1>Town Hall {current} → {tier}</h1>
<p><strong>{matched} of {len(cards)} records match the web construction catalog.</strong>
This checks placement slots, price and duration for new levels and first placements before merges.
Expand a card to compare package stats across levels. Highlighted values changed.
Package requirements list the unit and spell levels that name this building level in the APK.
They do not count toward the construction match or confirm web availability.
Attack timers are raw package values. A full burst also includes shot delays and combat timing steps.
The catalog check excludes combat and animation. Artwork shows the first pose from {sheet}.</p>
{review}
</header><main>{content}</main></html>"""


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--tier', type=int, default=19)
    args = parser.parse_args()
    target = ROOT/'output/menu-evidence'/f'townhall-{args.tier}-source.html'
    target.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(args.apk) as archive:
        target.write_text(report(archive, args.tier), encoding='utf8')
    print(target)
