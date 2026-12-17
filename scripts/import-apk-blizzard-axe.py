#!/usr/bin/env python3
"""Import the Legendary axe, including its linked aura, activation gates and icon."""
import json

from native_art.catalog_entry import inventory_art, run, sparse
from native_art.equipment import equipment
from native_art.sc6 import require
from native_art.source_csv import inherited_levels


def generate(archive):
    name = 'Blizzard Axe'
    levels, ability, tiers, table, profile = equipment(archive, name)
    spell = tiers[0]['AuraSpell']
    pulses = inherited_levels(table('spells')[spell])
    require(len(levels) == 33 and len(tiers) == len(pulses) == 12 and
            ability == 'BarbarianKingBlizzardAxe' and spell == 'Blizzard Axe Aura',
            'Review axe progression')
    require(all(row['AllowedCharacters'].rstrip(';') == 'Barbarian King' and
                row['Rarity'] == 'LEGENDARY' for row in levels), 'Review axe owner')
    flags = ('ActiveAfterPlayerInput ActivationCanOverrideActiveAbility SimulatePlayerInputOnDeath '
             'TriggerCooldownOnDeactivation BlockActivationWhileActive')
    for i, row in enumerate(tiers, 1):
        require(row['AuraSpell'] == spell and int(row['Level']) == int(row['AuraSpellLevel']) == i
                and row['MaxActivations'] == '3' and all(row[k] == 'TRUE' for k in flags.split()),
                'Review axe activation')
    for i, row in enumerate(pulses, 1):
        require(int(row['Level']) == i and row['ImmunityWalls'] == row['DoesNotAffectOwner'] == 'TRUE'
                and len({row[f'TornadoForce{mode}{n}'] for mode in ('', 'Air') for n in range(1, 6)}) == 1
                and row['FreezeTimeMS'] == row['FreezeOuterTimeMS'], 'Review axe aura')
    fields, png, meta = inventory_art(archive, profile, levels[0], 'blizzard-axe', pose_label='idle')
    profile['sources'].update({'sc/'+file: value for file, value in meta['textures'].items()})
    yield 'public/' + fields['icon']['path'], png
    profile.update(**fields,
        items={name: list(sparse(levels, 'AllowedCharacters Rarity Claimable RequiredBlacksmithLevel '
                                 'UpgradeResources UpgradeCosts MainAbilities MainAbilityLevels HitPoints DPS'))},
        abilities={ability: list(sparse(tiers, flags + ' AuraSpell AuraSpellLevel DeactivateAfterTime '
                                       'ActivationCooldown MaxActivations'))},
        spells={spell: list(sparse(pulses, 'HitTimeMS TimeBetweenHitsMS NumberOfHits Radius MinRadius '
                                   'Damage MinDamage FreezeTimeMS FreezeOuterTimeMS FreezePercent '
                                   'MinFreezePercent ImmunityWalls DoesNotAffectOwner TornadoForce1 '
                                   'TornadoRotationSpeed TornadoSpeedTowardsCenter TornadoInnerRadius '
                                   'TornadoInnerForcePercent TornadoOuterForcePercent'))})
    yield 'reference/equipment/blizzard-axe-19.json', (json.dumps(profile, indent=2)+'\n').encode()


if __name__ == '__main__':
    run(__doc__, generate)
