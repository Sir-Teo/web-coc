#!/usr/bin/env python3
"""Compile Home Village progression, construction and resource production from a supplied APK."""
import argparse
import hashlib
import json
from zipfile import ZipFile

from native_art.bundle import ROOT, digest
from native_art.home_families import home_families
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, inherited_levels, records

RESOURCES = {'Gold': 'gold', 'Elixir': 'elixir', 'DarkElixir': 'dark'}


def verify_storage(buildings, families):
    # The wallet combines the older tier tables with the current expansion.
    # Check that composition directly instead of shipping another copy of it.
    catalog = json.loads((ROOT / 'reference/townhall/catalog.json').read_bytes())['levels']
    dark = json.loads((ROOT / 'reference/dark-storage/levels.json').read_bytes())
    shared = None
    for kind, keys in [('townhall', ('Gold', 'Elixir', 'DarkElixir')),
                       ('goldstorage', ('Gold',)), ('elixirstorage', ('Elixir',)),
                       ('darkstorage', ('DarkElixir',))]:
        family = families[kind]
        name = family['name']
        source = inherited_levels(buildings[name])
        archived = ([dict(storedDark=row['capacity']) for row in dark]
                    if kind == 'darkstorage' else catalog[name])
        rows = archived + [family['levels'][-1]]
        require(len(rows) == len(family['levels']) == len(source), 'Review storage levels for ' + name)
        for key in keys:
            field = 'storedDark' if key == 'DarkElixir' else 'stored' + key
            amounts = [int(row.get('MaxStored' + key, 0)) for row in source]
            require(amounts == [row.get(field, 0) for row in rows], 'Review ' + name + ' ' + field)
            if kind == 'goldstorage':
                shared = amounts
            if kind == 'elixirstorage':
                require(amounts == shared, 'Gold and Elixir need separate storage curves')


def compile_profile(archive):
    fingerprint = json.loads(archive.read('assets/fingerprint.json'))
    index = {entry['file']: entry['sha'] for entry in fingerprint['files']}
    pins = {}

    def table(name):
        path = 'logic/' + name + '.csv'
        blob = archive.read('assets/' + path)
        require(hashlib.sha1(blob).hexdigest() == index[path], f'Fingerprint mismatch: {path}')
        pins[path] = digest(blob)
        return records(decoded_rows(blob))

    buildings, traps, globals_, tiers = map(table, ('buildings', 'traps', 'globals', 'townhall_levels'))
    mini_levels = table('mini_levels')
    # The live weapon is a single free row even where old recordings have
    # several paid levels. Pin the equivalent combat row for the replay format.
    weapons = table('weapons')
    combat = json.loads((ROOT / 'reference/full-client/combat.json').read_bytes())
    hall_weapons = {}
    for row in buildings['Town Hall']:
        name = row.get('Weapon')
        if not name:
            continue
        tier = row['BuildingLevel']
        live, = weapons[name]
        require(live['Level'] == '1' and int(live['BuildCost']) == 0, 'Review weapon offers')
        archived = inherited_levels(combat['weapons'][name])
        require(combat['buildings']['Town Hall'][int(tier)-1]['Weapon'] == name,
                'Town Hall weapon changed')
        # Only the combat fields participate in a match. Build times and
        # prices belong to the archived job and can differ from the live row.
        def equivalent(old):
            return all(live.get(k) == v for k, v in old.items()
                       if k != 'Level' and not k.startswith('Build'))
        match, = [old for old in archived if equivalent(old)]
        hall_weapons[tier] = dict(name=name, dps=int(live['DPS']), combatLevel=int(match['Level']))
    charges = {}
    # Limit live quotes to the levels the game can place, draw, save and replay.
    families = home_families(pins)
    verify_storage(buildings, families)
    playable = len(families['townhall']['levels'])
    halls = inherited_levels([tiers[str(i)][0] for i in range(1, len(tiers)+1)])
    require(len(halls) >= playable, 'Missing Town Hall tiers')
    starting = {res: int(globals_['STARTING_' + key][0]['NumberValue'])
                for res, key in [('gold', 'GOLD'), ('elixir', 'ELIXIR'), ('gems', 'DIAMONDS')]}
    production = {}
    kinds = {family['name']: k for k, family in families.items()}
    workers = [int(globals_['WORKER_COST_' + suffix][0]['NumberValue'])
               for suffix in ('2ND', '3RD', '4TH', '5TH')]
    catalog, gear, merges, hall_merges, later = {}, {}, {}, {}, {}
    hp_changes = {}
    for kind, family in families.items():
        name = family['name']
        raw = (traps if name in traps else buildings)[name]
        levels = inherited_levels(raw)
        count = len(family['levels'])
        require(len(levels) >= count, 'Missing levels for ' + name)
        if len(levels) > count:
            later[kind] = [dict(level=i, townhall=int(row['TownHallLevel']))
                           for i, row in enumerate(levels[count:], count+1)]
        # Older recipes may remain in mini_levels after a new base level ships.
        # Only a live link on the final building row enables a new supercharge.
        mini = levels[-1].get('MiniLevels')
        if mini and count == len(levels):
            linked = inherited_levels(mini_levels[mini])
            for i, stage in enumerate(linked, 1):
                require(stage['TargetBuilding'] == name and int(stage['Level']) == i,
                        'Mismatched supercharge for ' + name)
                require(stage['BuildResource'] in RESOURCES and int(stage['BuildCost']) >= 0,
                        'Invalid supercharge cost for ' + name)
            charges[kind] = linked
        # The hut purchase uses a worker price. Its upgrades use gold.
        resource = levels[1 if kind == 'builder' else 0]['BuildResource']
        # A row can exist before the village has a slot for it (traps, Crafting Station).
        # Conversely, the Clan Castle has a slot before it can be rebuilt.
        slots = [1 if kind == 'townhall' else int(hall.get(name, 0)) for hall in halls]
        require(any(slots) and min(slots) >= 0, 'Missing placement count for ' + name)
        first = next(i for i, limit in enumerate(slots, 1) if limit)
        quotes, gates = [], []
        if kind in ('goldmine', 'collector', 'darkdrill'):
            production[kind] = []

        for i, row in enumerate(levels[:count]):
            require(int(row.get('BuildingLevel', row.get('Level'))) == i+1, 'Level mismatch: ' + name)
            th = max(1, int(row['TownHallLevel']))
            require(th == family['levels'][i]['townhall'], f'Check the gate for {name} {i+1}')
            gates.append(max(first, th))
            # Existing levels can be rebalanced even when the APK adds a new tier.
            archived_hp = family['levels'][i].get('hp')
            if name in buildings and archived_hp is not None and int(row['Hitpoints']) != archived_hp:
                hp_changes.setdefault(kind, {})[i+1] = int(row['Hitpoints'])
            if kind in production:
                rate = int(row['ResourcePer100Hours'])
                capacity = int(row['ResourceMax'])
                threshold = int(row['ResourceIconLimit'])
                require(rate > 0 and 0 < threshold <= capacity, 'Invalid production for ' + name)
                production[kind].append([rate, capacity, threshold])
            expected = 'Diamonds' if kind == 'builder' and not i else resource
            require(row['BuildResource'] == expected, f'Check the resource for {name} {i+1}')
            cost = int(row['BuildCost'])
            seconds = sum(int(row.get('BuildTime'+unit, 0))*scale
                          for unit, scale in zip('DHMS', (86400, 3600, 60, 1)))
            require(cost >= 0 and seconds >= 0, 'Negative construction quote')
            quotes.append([cost, seconds])
            # MergeRequirement is local to one row. TH18 does not consume a second Eagle.
            if 'MergeRequirement' in raw[i]:
                inputs = []
                for item in raw[i]['MergeRequirement'].split(';'):
                    source, level, geared = item.split(':')
                    require(0 < int(level) <= len(families[kinds[source]]['levels'])
                            and geared in ('0', '1'), 'Invalid merge input ' + item)
                    inputs.append(dict(kind=kinds[source], level=int(level), geared=geared == '1'))
                if kind == 'townhall':
                    hall_merges[str(i+1)] = inputs
                else:
                    require(i == 0 and len(inputs) == 2, 'Unexpected merge: ' + name)
                    merges[kind] = inputs
            if kind not in gear and int(row.get('GearUpCost', 0)):
                gear[kind] = dict(level=i+1, cost=int(row['GearUpCost']),
                                  seconds=int(row['GearUpTime'])*60,
                                  resource=RESOURCES[row['GearUpResource']],
                                  limit=int(tiers['1'][0][name+'_gearup']),
                                  builderBase=row['GearUpBuilding'])
        require(gates == sorted(gates), 'Unexpected gate order for ' + name)
        counts = [limit if i >= gates[0] else 0 for i, limit in enumerate(slots[:playable], 1)]
        catalog[kind] = dict(resource=RESOURCES[resource], gates=gates, counts=counts, quotes=quotes)
    profile = dict(version=fingerprint['version'], sources=pins, starting=starting,
                   workers=workers, production=production, supercharges=charges,
                   gear=gear, merges=merges, townHallMerges=hall_merges,
                   townHallWeapons=hall_weapons, hpChanges=hp_changes, buildings=catalog)
    return profile, later


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        profile, later = compile_profile(archive)
    path = ROOT / 'reference/shop/construction-19.json'
    # Keep each family on one line so an APK change shows the affected families in the diff.
    def compact(obj):
        return json.dumps(obj, separators=(',', ':'))

    lines = []
    for key, value in profile.items():
        if isinstance(value, dict):
            rows = [f'    {compact(k)}: {compact(v)}' for k, v in value.items()]
            encoded = '{\n' + ',\n'.join(rows) + '\n  }'
        else:
            encoded = compact(value)
        lines.append(f'  {compact(key)}: {encoded}')
    output = '{\n' + ',\n'.join(lines) + '\n}\n'
    if args.check:
        require(path.read_text() == output, 'Construction profile differs')
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(output)
    print(profile['version'], len(profile['buildings']), 'families,',
          sum(len(row['quotes']) for row in profile['buildings'].values()), 'playable levels')
    print('Additional source levels outside the playable roster:', json.dumps(later))
