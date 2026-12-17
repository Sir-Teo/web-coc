#!/usr/bin/env python3
"""Read the Minion Prince's Portal Pendant and its ten linked recall tiers."""
import json

from native_art.equipment import equipment, inventory_art, run, sparse
from native_art.sc6 import require


def generate(archive):
    name = 'Cosmic Portal'
    levels, ability, tiers, _, profile = equipment(archive, name)
    require(len(levels) == 27 and len(tiers) == 10 and ability == 'MPCosmicPortal',
            'Review portal progression')
    require(all(row['AllowedCharacters'].rstrip(';') == 'Minion Prince' and row['Rarity'] == 'EPIC'
                for row in levels), 'Review Portal Pendant owner')
    for i, row in enumerate(tiers, 1):
        require(int(row['Level']) == i and row['MaxActivations'] == '1' and
                row['ShieldProtectionPercent'] == '100' and
                row['PreActivationDelayTime'] == row['DeactivateAfterTime'] and
                all(row[key] == 'TRUE' for key in ('ActiveAfterPlayerInput', 'Untargetable',
                    'IsInvisible', 'ImmuneToFriendlySpells', 'SimulatePlayerInputOnDeath')),
                'Review Portal Pendant activation')
    fields, png, meta = inventory_art(archive, profile, levels[0], 'cosmic-portal')
    profile['sources'].update({'sc/'+file: value for file, value in meta['textures'].items()})
    yield 'public/' + fields['icon']['path'], png
    profile.update(**fields,
        items={name: list(sparse(levels, 'AllowedCharacters Rarity RequiredBlacksmithLevel '
                                  'UpgradeResources UpgradeCosts MainAbilities MainAbilityLevels '
                                  'HitPoints HealOnActivation'))},
        abilities={ability: list(sparse(tiers, 'ActiveAfterPlayerInput PreActivationDelayTime '
                                       'DeactivateAfterTime ShieldProtectionPercent IsInvisible '
                                       'Untargetable ImmuneToFriendlySpells RecallHealPercent '
                                       'RecallHousing RecallTroopsRadius RecallSpeedBoost '
                                       'RecallSpeedBoostTimeMS'))})
    yield 'reference/equipment/portal-pendant-19.json', (json.dumps(profile, indent=2)+'\n').encode()


if __name__ == '__main__':
    run(__doc__, generate)
