import { squadAbility, type SquadKind } from '../game/squads';

export function squadAbilityText(kind: SquadKind, level: number) {
  const ability = squadAbility(kind, level);
  if (!ability) return 'Locked';
  const { mode, value } = ability;
  switch (mode) {
    case 'splash': return `${value} per blast`;
    case 'trap': return `−${value}% trap damage`;
    case 'shield': return `${value}s invulnerable`;
    case 'invisible': return `${value}s invisible`;
    case 'focus': return 'One shared target';
    case 'rage':
      if ('attack' in ability && 'radius' in ability)
        return `+${value}% damage, +${ability.attack}% attack speed · ${ability.radius} tiles from other air troops`;
      throw new Error('Missing squad rage stats');
    default: throw new Error('Unknown squad ability ' + mode);
  }
}
