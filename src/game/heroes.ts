import {
  heroLevelCap as rosterLevelCap,
  heroMaxLevel,
  heroRow,
  heroTownHallScale as rosterScale,
  heroUpgradeQuote,
} from './native-hero-data';
import { num } from './native-data';
import { heroAbilityHeal } from './native-heroes';
import { equipmentBonuses, type KingEquipment } from './equipment';

/** Hero state is independent of army housing and survives defeat. */
export interface HeroProgress {
  level: number;
  upgradeEnd?: number;
  upgradeStart?: number;
}
export interface BattleHero {
  level: number;
  townhall: number;
  equipment?: KingEquipment;
  unitId: number | null;
  abilityUsed: boolean;
  rageUntil: number;
  abilityAt?: number;
  summonsSpawned?: number;
  /** Health kept by a Recall Spell until the hero is deployed again. */
  recalledHp?: number;
}
// Earlier recordings keep a single King and the original equipment format.
export const HERO_MAX_LEVEL = heroMaxLevel('king');
export const heroLevelCap = (townhall: number, hall: number) =>
  rosterLevelCap('king', townhall, hall);
export const heroNextRequirement = (level: number) => {
  if (level >= HERO_MAX_LEVEL) return undefined;
  const row = heroRow('king', level + 1);
  return { townhall: num(row, 'RequiredTownHallLevel'), hall: num(row, 'RequiredHeroTavernLevel') };
};
export const heroUpgradeCost = (level: number) => heroUpgradeQuote('king', level)?.cost ?? 0;
export const heroUpgradeSeconds = (level: number) => heroUpgradeQuote('king', level)?.seconds ?? 0;
export const heroTownHallScale = (townhall: number) => rosterScale('king', townhall);
export function heroStats(level: number, townhall: number, equipment?: KingEquipment) {
  const native = heroRow('king', level),
    scale = heroTownHallScale(townhall),
    gear = equipmentBonuses(equipment);
  const hp = (num(native, 'Hitpoints') + gear.hp) * scale;
  const dps = (num(native, 'DPS') + gear.dps) * scale;
  return {
    hp,
    dps,
    damage: dps * 1.2,
    speed: 2,
    range: 1,
    rate: 1.2,
  };
}
export const heroRecovery = (level: number, townhall: number, equipment?: KingEquipment) =>
  heroAbilityHeal({ kind: 'king', level, items: [] }, townhall) +
  equipmentBonuses(equipment).recovery * heroTownHallScale(townhall);
export const HERO_ABILITY = {
  duration: 10,
  damage: 2.2,
  speedBoost: 2.25,
  summons: 8,
  spawnBatch: 5,
  spawnInterval: 0.5,
  summonDuration: 20,
  summonDamage: 2,
  summonSpeedBoost: 1.2,
} as const;
