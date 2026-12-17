"""Compare Laboratory prices and character mechanics with the supplied package."""
import argparse
import json
from zipfile import ZipFile

from native_art.bundle import ROOT, digest
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, inherited_levels, records

BASE = ROOT / 'reference/troops/catalog.json'
OUTPUT = BASE.with_name('research-19.json')
AUDIT = BASE.with_name('research-gaps-19.json')
COMBAT = ROOT / 'reference/full-client/combat.json'
WAGON = COMBAT.with_name('sky-wagon-19.json')


def audit(archive, research):
    # Keep simulation differences out of the runtime price overlay. Old replays
    # need their original HP, damage and movement even after new rules ship.
    pinned = json.loads(COMBAT.read_bytes())
    wagon = json.loads(WAGON.read_bytes())
    roster = pinned['roster']
    units = roster['troops'] + roster['super'] + roster['siege'] + [wagon['sourceName']]
    characters = {**pinned['characters'], **wagon['characters']}
    buildings = archive.read('assets/logic/buildings.csv')
    labs = inherited_levels(records(decoded_rows(buildings))['Laboratory'])
    cols = ['Hitpoints', 'DPS', 'Speed', 'HousingSpace', 'AttackSpeed', 'AttackRange',
            'DamageRadius', 'CoolDownOverride', 'HeroDamageMultiplier',
            'SummonLimit', 'SummonLifetimeLimit', 'LoseHpPerTick', 'LoseHpInterval']
    spell_cols = ['UnitsToSpawn', 'SpawnFirstGroupSize', 'SpawnUpgradeLevel', 'SpawnDuration',
                  'HitTimeMS', 'ChargingTimeMS', 'DeployTimeMS', 'NumberOfHits', 'TimeBetweenHitsMS',
                  'Radius', 'Damage', 'FreezeTimeMS', 'SpeedBoost', 'DamageBoostPercent', 'PoisonDPS',
                  'BuildingDamagePermil', 'TroopDamagePermil', 'DuplicateHousing', 'RecallHousing',
                  'JumpBoostMS']
    result = dict(version=research['version'], sources=dict(
        **research['sources'], buildings=digest(buildings), combat=digest(COMBAT.read_bytes()),
        wagon=digest(WAGON.read_bytes())), comparedColumns=cols, changes={},
        comparedSpellColumns=spell_cols, spellChanges={}, removedSpawnLevels={}, extraLevels={})
    for table, names, baseline in [('characters', characters, characters),
                                   ('spells', roster['spells'], pinned['spells'])]:
        rows = records(decoded_rows(archive.read(f'assets/logic/{table}.csv')))
        for name in names:
            old, current = inherited_levels(baseline[name]), inherited_levels(rows[name])
            if len(current) < len(old):
                require(table == 'characters' and name not in units, 'Removed levels for ' + name)
                result['removedSpawnLevels'][name] = list(range(len(current)+1, len(old)+1))
            fields, output = (cols, 'changes') if table == 'characters' else (spell_cols, 'spellChanges')
            for level, (before, after) in enumerate(zip(old, current), 1):
                changes = {k: [int(before.get(k, 0)), int(after.get(k, 0))] for k in fields
                           if int(before.get(k, 0)) != int(after.get(k, 0))}
                if changes:
                    result[output].setdefault(name, {})[level] = changes
            # Only the training roster consumes a Laboratory level. The other
            # characters have their own level rules, including visual offsets.
            if table == 'characters' and name not in units:
                continue
            for i in range(len(old), len(current)):
                row, price = current[i], current[i-1]
                entry = dict(level=i+1)
                if name not in roster['super']:
                    lab = int(row['LaboratoryLevel'])
                    require(0 < lab <= len(labs), 'Review new gate for ' + name)
                    entry.update(laboratory=lab, townHall=int(labs[lab-1]['TownHallLevel']),
                                 currency=price.get('UpgradeResource', 'Elixir'),
                                 cost=int(price['UpgradeCost']),
                                 seconds=int(price.get('UpgradeTimeH', 0))*3600 +
                                 int(price.get('UpgradeTimeM', 0))*60)
                else:
                    entry.update(derived=True)
                result['extraLevels'].setdefault(table, {}).setdefault(name, []).append(entry)
    return result


def generate(archive):
    catalog = json.loads(BASE.read_bytes())
    result = dict(version=json.loads(archive.read('assets/fingerprint.json'))['version'],
                  base=catalog['clientVersion'], sources={})
    for table, group in [('characters', 'roster'), ('spells', 'spellRoster')]:
        source = archive.read(f'assets/logic/{table}.csv')
        result['sources'][table] = digest(source)
        rows = records(decoded_rows(source))
        changes = result[group] = {}
        for name, entry in catalog[group].items():
            if entry.get('superTroop'):
                continue
            current = inherited_levels(rows[name])
            levels = entry['levels']
            require(len(current) >= len(levels), f'Missing {name} levels')
            for index, level in enumerate(levels[1:], 1):
                # The current row sells the next level. Its gate is on the destination row.
                price = current[index - 1]
                target = current[index]
                resource = {'Elixir': 'elixir', 'DarkElixir': 'dark', 'Gold': 'gold'}[
                    price.get('UpgradeResource', 'Elixir')]
                require(level['level'] == index + 1 and level['resource'] == resource and
                        level['laboratory'] == int(target.get('LaboratoryLevel', 0)),
                        f'Review {name} level {index + 1} gate or currency')
                cost = int(price.get('UpgradeCost', 0))
                seconds = int(price.get('UpgradeTimeH', 0))*3600 + int(price.get('UpgradeTimeM', 0))*60
                if (level['cost'], level['seconds']) != (cost, seconds):
                    changes.setdefault(name, {})[index + 1] = dict(cost=cost, seconds=seconds)
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    with ZipFile(args.apk) as archive:
        result = generate(archive)
        gaps = audit(archive, result)
    for path, payload in [(OUTPUT, result), (AUDIT, gaps)]:
        data = (json.dumps(payload, indent=2) + '\n').encode()
        if args.check:
            require(path.read_bytes() == data, f'Laboratory research differs: {path}')
        else:
            path.write_bytes(data)
    print(len(gaps['changes']), 'units with combat differences')
    for group in ('roster', 'spellRoster'):
        print(group, sum(map(len, result[group].values())), 'updated levels')
