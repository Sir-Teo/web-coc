import { buildingRange } from './building-range';
import { buildingLootWeight, campaignAmount, type CampaignResource } from './campaign-loot';
import { BUILDINGS } from './data';
import { DEFENDING_BUILDER_REPAIR_RADIUS } from './defending-builder';
import { garrisonStats } from './garrison-kinds';
import type { Battle, Building } from './model';
import { nativeWeapon, usesGearedWeapon } from './native-defense-stats';
import { NPC_BUILDINGS } from './npc-buildings';

export interface TacticalTarget {
  building: Building;
  name: string;
  detail: string;
  configuration?: string;
  range?: number;
  minRange?: number;
}

const resources: Partial<Record<Building['kind'], CampaignResource>> = {
  goldstorage: 'gold', goldmine: 'gold', elixirstorage: 'elixir', collector: 'elixir',
  darkstorage: 'dark', darkdrill: 'dark',
};
const resourceNames = { gold: 'Gold', elixir: 'Elixir', dark: 'Dark Elixir' };

function configuration(battle: Battle, b: Building) {
  if (b.kind === 'inferno') return b.infernoMode === 'multi' ? 'Multi Target' : 'Single Target';
  if (b.kind === 'xbow') return b.xbowMode === 'both' ? 'Ground & Air' : 'Ground';
  if (b.kind === 'spelltower') {
    const spell = b.spellMode ?? b.spellTowerWeapon ?? 'rage';
    return spell[0].toUpperCase() + spell.slice(1);
  }
  if (b.kind === 'multigeartower') return b.gearMode === 'fast' ? 'Fast Attack' : 'Long Range';
  if (usesGearedWeapon(b)) return b.kind === 'archertower' ? 'Fast Attack' : 'Burst';
  if (b.kind === 'clancastle') {
    const reserve = battle.garrisons?.find(g => g.castleId === b.id);
    const housing = reserve?.mode === 'guard' ? reserve.troops.reduce(
      (n, troop) => n + troop.count * garrisonStats(troop.kind, troop.level).housing, 0) : 0;
    return `${housing} housing space`;
  }
}

/** Capture details once per selection. The village, tower modes and loot shares are fixed before deployment. */
export function tacticalOverview(battle: Battle, hit: Building, visible: (b: Building) => boolean): TacticalTarget[] {
  const resource = resources[hit.kind];
  const total = resource && battle.availableLoot ? campaignAmount(battle.availableLoot, resource) : 0;
  const shares = total && resource ? battle.buildings.reduce(
    (n, b) => n + buildingLootWeight(b.kind, resource, battle.catalog), 0) : 0;
  const targets: TacticalTarget[] = [];
  for (const building of battle.buildings) {
    if (building.kind !== hit.kind || building.npc !== hit.npc || building.hp <= 0 || !visible(building)) continue;
    const def = BUILDINGS[building.kind];
    const loot = resource && shares ? Math.floor(total * buildingLootWeight(building.kind, resource, battle.catalog) / shares) : 0;
    const weapon = building.kind === 'townhall' && !building.npc && building.level >= 12
      ? nativeWeapon('townhall', building.level, {weaponLevel: building.weaponLevel}) : null;
    targets.push({
      building, name: building.npc ? NPC_BUILDINGS[building.npc].name : def.name,
      detail: loot && resource ? `${loot.toLocaleString('en-US')} ${resourceNames[resource]}` : `Level ${building.level}`,
      configuration: weapon ? `Weapon Level ${weapon.level}` : configuration(battle, building),
      range: building.kind === 'builder' && building.level > 1 ? DEFENDING_BUILDER_REPAIR_RADIUS :
        weapon?.range ?? buildingRange(building),
      minRange: weapon?.minRange || def.minRange,
    });
  }
  return targets;
}
