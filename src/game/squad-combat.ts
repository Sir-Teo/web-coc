import type { Battle, Unit } from './model';
import { squadAbility, type SquadKind } from './squads';

/** One serializable identity per command, including members still waiting to spawn. */
export interface SquadCommand {
  id: number;
  splash?: number;
  trap?: number;
  invisibleUntil?: number;
  shieldUntil?: number;
  focus?: true;
  rage?: { radius: number; damage: number; attack: number };
}

export function squadCommand(battle: Battle, kind: SquadKind): SquadCommand | undefined {
  const ability = squadAbility(kind, battle.squadLevels?.[kind] ?? 1);
  if (!ability) return;
  const id = battle.squadSerial = (battle.squadSerial ?? 0) + 1;
  const { mode, value } = ability;
  switch (mode) {
    case 'splash': return { id, splash: value };
    case 'trap': return { id, trap: value / 100 };
    case 'invisible': return { id, invisibleUntil: battle.elapsed + value };
    case 'shield': return { id, shieldUntil: battle.elapsed + value };
    case 'focus': return { id, focus: true };
    case 'rage':
      if ('radius' in ability && typeof ability.radius === 'number' &&
          'attack' in ability && typeof ability.attack === 'number')
        return { id, rage: { radius: ability.radius, attack: ability.attack / 100, damage: value / 100 } };
  }
  throw new Error('Unsupported squad ability ' + mode);
}

const unrestricted = (_unit: Unit) => true;
/** Create once per blast. The selected victim gets the first spot, then simulation order wins ties. */
export function splashFilter(battle: Battle, primary?: Unit) {
  if (!battle.squadSerial) return unrestricted;
  let hits: Map<number, number> | undefined;
  return (unit: Unit) => {
    const command = unit.squad;
    if (!command?.splash || primary?.id === unit.id) return true;
    const count = hits?.get(command.id) ?? (command.id === primary?.squad?.id ? 1 : 0);
    if (count >= command.splash) return false;
    (hits ??= new Map()).set(command.id, count + 1);
    return true;
  };
}

/** Both targeting engines follow an existing live squadmate's building when it remains valid. */
export function squadTarget(battle: Battle, unit: Unit) {
  if (!unit.squad?.focus) return;
  return battle.units.find(other =>
    other.squad?.id === unit.squad!.id && other.id !== unit.id && other.hp > 0 &&
    !other.native?.recalled && !other.ejected && other.target != null,
  )?.target;
}
