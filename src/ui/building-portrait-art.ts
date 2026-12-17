import { asset } from '../game/data';
import { craftedArt, craftedArtTier } from '../game/crafted-defenses';
import type { Building, Layout } from '../game/model';
import { archerTowerPortrait } from './archer-tower-portrait';
import { cannonIconAsset } from '../game/cannon-art';
import { portraitMode, expandedPortrait } from '../game/home-expansion';
import { worldPortrait } from '../game/world-portraits';

/** Menu icons retain expansion variants and use full wall portraits even at low levels. */
export function buildingPortrait(kind: string, level: number, mode?: string) {
  if (kind === 'archertower') return archerTowerPortrait(level);
  if (kind === 'cannon') return cannonIconAsset(level);
  const current = expandedPortrait(kind, level, mode);
  if (current) return current;
  if (kind === 'wall') return `/assets/catalog-native/wall/level-${level}.png`;
  return worldPortrait(kind, level);
}

// A layout remembers modes and positions. Levels and crafted modules belong
// to the current building, even for a slot saved before its last upgrade.
export function ownedPortrait(b: Building, mode: Layout['slots'][number] = b) {
  if (b.crafted)
    return craftedArt(b.crafted, craftedArtTier(b.crafted, b.craftedModules?.[b.crafted]));
  const { skeletonMode, xbowMode, gearMode, infernoMode, spellMode, spellTowerWeapon } = mode;
  return (
    buildingPortrait(b.kind, b.level, portraitMode(b.kind, skeletonMode, xbowMode, gearMode)) ??
    asset(
      b.kind,
      b.level,
      skeletonMode,
      xbowMode,
      infernoMode,
      spellMode ?? spellTowerWeapon,
      gearMode,
    )
  );
}
