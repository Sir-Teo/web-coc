"""Compare Laboratory prices and character mechanics with the supplied package."""
import argparse
import json
from zipfile import ZipFile

from native_art.army_levels import troop_levels, spell_levels
from native_art.projectile_columns import PROJECTILE_COLUMNS
from native_art.bundle import ROOT, digest
from native_art.sc6 import require
from native_art.source_csv import decoded_rows, inherited_levels, records

BASE = ROOT / 'reference/troops/catalog.json'
OUTPUT = BASE.with_name('research-19.json')
LAB = BASE.with_name('laboratory-17.json')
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
    proximity = archive.read('assets/logic/special_abilities.csv')
    result['sources']['specialAbilities'] = digest(proximity)
    abilities = records(decoded_rows(proximity))
    result['rageProximity'] = {}
    for name in ('BabyDragonRageWhenAlone', 'DragonDukeRageWhenAlone', 'SquadBabyDragonRageAbility'):
        rows = inherited_levels(abilities[name])
        first = rows[0]
        for row in rows:
            require(row['ProximityTeam'] == 'Ally' and row['ProximityAltitude'] == 'SameAsSelf'
                    and row['ProximityRadius'] == row['ProximityDeactivateRadius'] == first['ProximityRadius']
                    and all(row['Proximity' + key] == 'TRUE' for key in
                            ('ActivateOnAbsence', 'DetectsUntargetable', 'DetectsInvisible', 'DetectsDashing'))
                    and (row.get('ProximityIgnoreSquadMembers') == 'TRUE') == name.startswith('Squad'),
                    'Review friendly proximity for ' + name)
        if name in pinned['abilities']:
            old = pinned['abilities'][name][0]
            require(first['ProximityRadius'] == old['ActiveWhileAloneRadius'],
                    'Review rage radius for ' + name)
        result['rageProximity'][name] = {k: v for k, v in first.items() if k.startswith('Proximity')}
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


# Follow new levels into their summons, defensive variants, secondary spells and shots.
LINKED = {
    'characters': ['Meteormite', 'Defensive Meteor Golem', 'Golemite', 'Defensive Lava Hound',
                   'Bear', 'Ruin Knight', 'Ruin Witch_DEF', 'Defensive Super Minion',
                   'Defensive Ice Hound', 'Defensive Meteormite', 'Spell Bat', 'Totem',
                   'Yetimite', 'Electromite', 'Super Hog', 'Super Rider'],
    'abilities': ['ElectroDragonOnDeath', 'YetiSpawnYetiMites', 'HeadhunterPoison',
                  'SuperYetiSpawnYetiMites', 'SuperHogRiderSummonRider',
                  'SuperHogRiderSummonHog', 'IceHoundOnDeath'],
    'spells': ['Electro Titan Aura', 'TotemSummon', 'ElectroDragonDie',
               'SuperHogRiderSummonHog', 'IceHoundFreeze', 'FireSpiritExplosion',
               'SuperHogRiderSummonRider'],
}


def laboratory(archive, gaps):
    base = json.loads(COMBAT.read_bytes())
    catalog = json.loads(BASE.read_bytes())
    combat = dict(projectiles={})
    result = dict(version=gaps['version'], sources={'combat': gaps['sources']['combat']},
                  roster={}, spellRoster={}, combat=combat)
    shots = set()
    for table, related in LINKED.items():
        filename = 'special_abilities' if table == 'abilities' else table
        data = archive.read('assets/logic/' + filename + '.csv')
        result['sources'][filename] = digest(data)
        source = records(decoded_rows(data))
        dest = combat[table] = {}
        direct = gaps['extraLevels'].get(table, {})
        for name in [*direct, *related]:
            old = inherited_levels(base[table][name])
            current = inherited_levels(source[name])
            require(len(current) == len(old)+1, 'Review additional level for ' + name)
            # Compare the fully inherited new row to the *archived* maximum.
            # Existing rows still have their own replay-versioned balance overlays.
            last = current[-1]
            # The current release uses the same damage threshold across all
            # nine ability tiers. Keep the archived rows for older recordings.
            if table == 'abilities' and name in ('YetiSpawnYetiMites', 'SuperYetiSpawnYetiMites'):
                field = 'SpawnnedTroopsPerDamage'
                require(all(row[field] == last[field] for row in current) and int(last[field]) > 0,
                        'Review per-level damage thresholds for ' + name)
            delta = {}
            for k, value in old[-1].items():
                if k.startswith('UpgradeTime') or k == 'UpgradeCost':
                    continue
                if k not in last:
                    require(k in ('LoseHpPerTick', 'LoseHpInterval'), 'Review missing ' + name + '.' + k)
                if value != last.get(k):
                    delta[k] = last.get(k, '0')
            dest[name] = delta
            for k in ('Projectile', 'ProjectileOnActivation'):
                if k in delta and delta[k] not in base['projectiles']:
                    shots.add(delta[k])
            if name not in direct:
                continue
            group, convert = ('roster', troop_levels) if table == 'characters' else ('spellRoster', spell_levels)
            declared = catalog[group][name]['levels']
            require(len(declared) == len(old), 'Review archived progression for ' + name)
            new = convert(name, current)[-1]
            quote, = direct[name]
            require(new['level'] == declared[-1]['level'] + 1, 'Review display offset for ' + name)
            if quote.get('derived'):
                require(new['cost'] == new['seconds'] == 0, 'Unexpected Super price for ' + name)
            else:
                require(quote['townHall'] == 19 and quote['laboratory'] == 17 and
                        all(new[k] == quote[k] for k in ['level', 'laboratory', 'seconds', 'cost']),
                        'Review Laboratory 17 price for ' + name)
            result[group][name] = new
    # The six new casts reuse the preceding field effects, including BatSpell Summon8.
    fields = json.loads((ROOT/'reference/field-spells/effects.json').read_bytes())['spells']
    spells = records(decoded_rows(archive.read('assets/logic/spells.csv')))
    for name, destination in result['spellRoster'].items():
        profile = fields[name]['levels'][-1]
        row = inherited_levels(spells[name])[-1]
        effects = {k: v for k, v in row.items() if k.endswith('Effect') or k == 'DeployEffect2'}
        require(profile['level'] + 1 == destination['level'] and effects and
                all(profile.get(k) == v for k, v in effects.items()), 'Review new field art for ' + name)
    data = archive.read('assets/logic/projectiles.csv')
    result['sources']['projectiles'] = digest(data)
    projectiles = records(decoded_rows(data))
    for name in sorted(shots):
        shot, = projectiles[name]
        combat['projectiles'][name] = [{k: v for k, v in shot.items() if k in PROJECTILE_COLUMNS}]
        if 'HitSpell' in shot:
            spell = shot['HitSpell']
            require(int(shot['HitSpellLevel']) == len(base['spells'][spell])+1 and
                    spell in combat['spells'], 'Review new projectile effect for ' + name)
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
        lab = laboratory(archive, gaps)
    for path, payload in [(OUTPUT, result), (AUDIT, gaps), (LAB, lab)]:
        data = (json.dumps(payload, indent=2) + '\n').encode()
        if args.check:
            require(path.read_bytes() == data, f'Laboratory research differs: {path}')
        else:
            path.write_bytes(data)
    print(len(gaps['changes']), 'units with combat differences')
    for group in ('roster', 'spellRoster'):
        print(group, sum(map(len, result[group].values())), 'updated levels')
