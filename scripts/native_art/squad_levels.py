"""Resolve the two adjacent character rows and the ability rank named by each formation."""
from .source_csv import inherited_levels
from .sc6 import require


def research(current, target):
    resource = {'Elixir': 'elixir', 'DarkElixir': 'dark'}[current['UpgradeResource']]
    seconds = int(current['UpgradeTimeH']) * 3600 + int(current.get('UpgradeTimeM', 0)) * 60
    cost = int(current['UpgradeCost'])
    lab = int(target['LaboratoryLevel'])
    require(cost > 0 and seconds > 0 and lab > 0, 'Review squad research quote')
    return dict(resource=resource, cost=cost, seconds=seconds, laboratory=lab)


def ability_row(row, abilities):
    name = row.get('SquadSpecialAbilities')
    if not name:
        return None
    level = row['SquadSpecialAbilitiesLevel']
    return next(a for a in inherited_levels(abilities[name]) if a['Level'] == level)


def squad_ability(row, abilities, labels):
    ability = ability_row(row, abilities)
    if not ability:
        return None
    if 'SquadSplashDamageCap' in ability:
        mode, value = 'splash', int(ability['SquadSplashDamageCap'])
    elif 'TrapShieldProtectionPercent' in ability:
        mode, value = 'trap', int(ability['TrapShieldProtectionPercent'])
    elif ability.get('ActiveAfterPlaceCommand') == 'TRUE':
        require(ability.get('MaxActivations') == '1', 'Review squad protection')
        if ability.get('IsInvisible') == 'TRUE':
            mode = 'invisible'
        else:
            require(ability.get('ShieldProtectionPercent') == '100', 'Review squad shield')
            mode = 'shield'
        value = int(ability['DeactivateAfterTime']) / 1000
    elif ability.get('SquadSharedTargeting') == 'TRUE':
        mode, value = 'focus', 1
    elif ability.get('ProximityIgnoreSquadMembers') == 'TRUE':
        require(ability['ProximityAltitude'] == 'SameAsSelf'
                and ability['ProximityActivateOnAbsence'] == 'TRUE', 'Review squad rage')
        mode, value = 'rage', int(ability['BoostDamagePercentage'])
    else:
        raise ValueError('Review squad ability ' + row['SquadSpecialAbilities'])
    result = dict(name=labels[ability['TID']], rank=int(ability['Level']), mode=mode, value=value)
    if mode == 'rage':
        result.update(radius=int(ability['ProximityRadius']) / 100,
                      attack=int(ability['BoostAttackSpeedPercentage']))
    return result
