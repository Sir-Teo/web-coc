import { squadAbility, type SquadKind } from '../game/squads';

export function squadAbilityText(kind: SquadKind, level: number) {
  const ability = squadAbility(kind, level);
  if (!ability) return 'Locked';
  const { mode, value } = ability;
  switch (mode) {
    case 'splash': return `Up to ${value} troops per blast`;
    case 'trap': return `−${value}% trap damage`;
    case 'shield': return `${value}s invulnerable`;
    case 'invisible': return `${value}s invisible`;
    case 'focus': return 'One shared target';
    case 'rage': return `+${value}% damage away from other air troops`;
    default: throw new Error('Unknown squad ability ' + mode);
  }
}
