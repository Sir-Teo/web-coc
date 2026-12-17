import { expandedPortrait } from '../game/home-expansion';
import { worldPortrait } from '../game/world-portraits';

/** Menu icons retain expansion variants and use full wall portraits even at low levels. */
export function buildingPortrait(kind: string, level: number, mode?: string) {
  const current = expandedPortrait(kind, level, mode);
  if (current) return current;
  if (kind === 'wall') return `/assets/catalog-native/wall/level-${level}.png`;
  return worldPortrait(kind, level);
}
