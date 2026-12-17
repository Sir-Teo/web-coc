"""Map inherited character and spell rows to the research level format."""
RESOURCES = {'Elixir': 'elixir', 'DarkElixir': 'dark', 'Gold': 'gold'}


def require(condition, message):
    if not condition:
        raise SystemExit(f'Troop import: {message}')


def number(row, column, default=0):
    value = row.get(column)
    return int(value) if value not in (None, '') else default


def paid(table, level):
    """Price and duration of reaching `level`, which sit on the row below it."""
    if level < 2:
        return dict(cost=0, seconds=0, resource='elixir')
    row = table[level - 2]
    resource = row.get('UpgradeResource', 'Elixir')
    require(resource in RESOURCES, f'Unknown upgrade resource: {resource}')
    return dict(cost=number(row, 'UpgradeCost'),
                seconds=number(row, 'UpgradeTimeH') * 3600 + number(row, 'UpgradeTimeM') * 60,
                resource=RESOURCES[resource])


def troop_levels(name, table):
    """Every row of one character record, in table order."""
    rows = []
    for index, row in enumerate(table):
        dps = number(row, 'DPS')
        record = dict(
            # A Super troop's rows begin at the level of the troop it upgrades, so the
            # displayed level is the row's own `VisualLevel`, not its position.
            level=number(row, 'VisualLevel', index + 1),
            hp=number(row, 'Hitpoints'),
            # The Healer carries its healing as a negative damage rate.
            dps=max(0, dps),
            housing=number(row, 'HousingSpace'),
            # Level one is the troop as trained, so no research reaches it.
            laboratory=0 if index == 0 else number(row, 'LaboratoryLevel'),
            **paid(table, index + 1),
        )
        if dps < 0:
            record['heal'] = -dps
        if number(row, 'DieDamage'):
            record['deathDamage'] = number(row, 'DieDamage')
        rows.append(record)
    for previous, row in zip(rows, rows[1:]):
        require(row['hp'] >= previous['hp'], f'{name} hitpoints fall at level {row["level"]}')
        require(row['laboratory'] >= previous['laboratory'],
                f'{name} Laboratory requirement falls at level {row["level"]}')
        require(row['level'] == previous['level'] + 1, f'{name} levels skip at {row["level"]}')
    return rows


# Mechanical columns a spell may carry, with the divisor that converts source units. Radii
# and speeds are hundredths of a tile, durations are milliseconds, and permil damage is a
# thousandth of the target's maximum hitpoints. A spell records only the columns it has, so
# a reader can tell "this spell does not freeze" from "this spell freezes for zero seconds".
MECHANICS = (
    ('Radius', 'radius', 100),
    ('NumberOfHits', 'pulses', 1),
    ('TimeBetweenHitsMS', 'interval', 1000),
    ('DeployTimeMS', 'deploy', 1000),
    ('BuildingDamagePermil', 'buildingDamage', 1000),
    ('TroopDamagePermil', 'troopDamage', 1000),
    ('PreferredTargetDamageMod', 'preferredDamage', 1),
    ('FreezeTimeMS', 'freeze', 1000),
    ('FreezeOuterTimeMS', 'freezeOuter', 1000),
    ('BoostTimeMS', 'boost', 1000),
    ('SpeedBoost', 'speedBoost', 1),
    ('SpeedBoost2', 'speedBoost2', 1),
    ('AttackSpeedBoost', 'attackSpeedBoost', 1),
    ('DamageBoostPercent', 'damageBoost', 1),
    ('PoisonDPS', 'poisonDps', 1),
    ('InvisibilityTime', 'invisibility', 1000),
    ('JumpBoostMS', 'jump', 1000),
    ('DuplicateHousing', 'duplicateHousing', 1),
    ('DuplicateLifetime', 'duplicateLifetime', 1000),
    ('RecallHousing', 'recallHousing', 1),
    ('ResurrectHitpointPercentage', 'resurrect', 100),
    ('TargetingRadius', 'targeting', 100),
    ('StunTimeMS', 'stun', 1000),
)
# Flags that say what a spell cannot touch, kept so immunity is read rather than assumed.
IMMUNITIES = (
    ('ImmunityStorages', 'storages'),
    ('ImmunityWalls', 'walls'),
    ('ImmunityTH_CC', 'townHallAndCastle'),
    ('ImmunityOtherBuildings', 'otherBuildings'),
    ('ImmunitySiegeMachines', 'siegeMachines'),
    ('ImmunityTotems', 'totems'),
)


def spell_levels(name, table):
    rows = []
    for index, row in enumerate(table):
        require(number(row, 'Level') == index + 1, f'Unexpected {name} level order')
        # The Healing spell carries its healing as a negative damage rate, as the Healer
        # does; every other spell leaves the healing column at zero.
        damage = number(row, 'Damage')
        record = dict(level=index + 1, housing=number(row, 'HousingSpace'),
                      laboratory=0 if index == 0 else number(row, 'LaboratoryLevel'),
                      damage=max(0, damage),
                      heal=max(0, -damage),
                      damageBoost=number(row, 'DamageBoostPercent'),
                      speedBoost=number(row, 'SpeedBoost'),
                      **paid(table, index + 1))
        mechanics = {}
        for column, key, divisor in MECHANICS:
            if row.get(column) not in (None, ''):
                value = int(row[column]) / divisor
                mechanics[key] = value if divisor != 1 else int(row[column])
        if mechanics:
            record['mechanics'] = mechanics
        rows.append(record)
    return rows
