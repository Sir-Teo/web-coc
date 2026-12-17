import { expandedLevel, expandedPortrait, portraitMode, homeLevels, homeFamilies, homeCombat } from './home-expansion';
import { currentTroops, revisedCharacter, type TroopRules } from './troop-balance';
import { EXTRA_TROOPS, EXTRA_TROOP_KINDS, type ExtraTroopKind } from './extra-troops';
import { timeGems } from './gem-costs';
import { multiGearAsset, multiGearTexture } from './multi-gear-art';
import type { GearMode } from './native-defense-stats';
import {
  combatUnitStats,
  TROOP_SOURCE,
  HERO_TROOPS,
  PET_TROOPS,
  SPAWN_TROOPS,
  type HeroUnitKey,
  type PetUnitKey,
  type SpawnKind,
} from './native-units';
import { EXTRA_BUILDINGS, type ExtraBuildingKind } from './extra-buildings';
import nativeProgressionSource from './home-progression';
/** Every family shares one row shape, so one index signature serves the whole table. */
const nativeProgression = nativeProgressionSource as unknown as {
  buildings: Record<string, (typeof nativeProgressionSource.buildings)['townhall']>;
  troops: Record<string, unknown[]>;
  troopDefs: Record<string, { Name: string }>;
};
import { darkDrillStats, MAX_DARK_DRILL_LEVEL } from './dark-drill-stats';
import { hasLateArt, lateAsset, lateTexture } from './late-campaign-art';
import drillPortraits from '../../reference/dark-drill/portraits.json' with { type: 'json' };
import { infernoStats, type InfernoMode } from './inferno-weapon';
import { infernoAsset, infernoTexture } from './inferno-art';
import { cannonAsset, cannonTexture } from './cannon-art';
import { CASTLE_ART, CASTLE_LEVELS, castleAsset, castleTexture, castleStats } from './castle-art';
import { DARK_STORAGE_LEVELS, darkStorageStats } from './dark-storage-stats';
import { darkStorageAsset, darkStorageTexture } from './dark-storage-art';
import { TESLA_ART, TESLA_ART_LEVELS, teslaTexture, teslaAsset } from './tesla-art';
import { XBOW, XBOW_LEVELS, xbowDamage, type XbowMode } from './xbow-stats';
import { xbowAsset, xbowTexture } from './xbow-art';
import { BOMB_TOWER_ART, bombTowerTexture, bombTowerAsset } from './bomb-tower-art';
import { WIZARD_TOWER_ART, wizardTowerTexture, wizardTowerAsset } from './wizard-tower-art';
import { skeletonTrapTexture, skeletonTrapAsset } from './skeleton-art';
import type { SkeletonMode } from './skeleton-stats';
import { sweeperTexture, sweeperAsset } from './air-control-art';
import { seekingMineTexture, seekingMineAsset } from './seeking-mine-art';
import { SEEKING_MINE, SWEEPER, SWEEPER_LEVELS, sweeperStats } from './air-control-stats';
import { SEEKING_MINE_LEVELS } from './seeking-mine-stats';
import { campArt, campAsset, campTexture } from './camp-art';
import { CAMP_LEVELS, campProgression } from './camp-stats';
import { defenseProgression, DEFENSE_PROGRESSION, DEFENSE_WEAPONS } from './defense-progression';
import { MAX_ARCHER_TOWER_LEVEL } from './archer-tower-stats';
import { wallAsset, wallTexture } from './wall-art';
import { mortarAsset, mortarTexture } from './mortar-art';
import { TRAP_LEVELS, trapProgression } from './trap-stats';
import { WALL_LEVELS } from './wall-stats';
import { BUILDING_COUNTS, BUILDING_LEVELS, MAX_TOWNHALL } from './tiers';
import {
  MAX_TROOP_LEVEL as SOURCE_MAX_TROOP_LEVEL,
  maxTroopLevelFor,
  troopProgression,
} from './troop-progression';
import {
  spellProgression,
  spellFactory,
  SPELL_SOURCE,
  HEAL_PULSES,
  SPELL_PULSE_INTERVAL,
  RAGE_PULSES,
  FREEZE_RADIUS,
  freezeSeconds,
  INVISIBILITY_RADIUS,
  invisibilitySeconds,
  JUMP_RADIUS,
  jumpSeconds,
  CLONE_RADIUS,
  CLONE_LIFETIME,
  cloneHousing,
  RECALL_RADIUS,
  recallHousing,
  REVIVE_RADIUS,
  reviveFraction,
} from './spell-progression';
import { nativeRow, spellRow, type SpellRules, num, seconds as nativeSeconds, tiles as nativeTiles } from './native-data';
import { FACILITY_LEVELS, facilityProgression } from './facility-progression';
import { sourceLevel, sourceLevels } from './townhall-catalog';
import { construction, WORKER_GEMS } from './construction';
export { upgradeCost, upgradeSeconds } from './construction';
import { SKELETON_TRAP_LEVELS } from './skeleton-stats';
import { BUILDER_HUT_LEVELS } from './builder-hut-stats';
import { builderHutAsset, builderHutTexture } from './builder-hut-art';
import { CRAFTING_STATION, craftedArt, type CraftedKind } from './crafted-defenses';
import { BLACKSMITH_MAX_LEVEL } from './equipment';
/** Original row counts for the buildings whose ceiling is simply the end of their table. */
const SOURCE_ROWS = {
  goldmine: sourceLevels('goldmine')!.length,
  collector: sourceLevels('collector')!.length,
  goldstorage: homeLevels.goldstorage.level,
  elixirstorage: homeLevels.elixirstorage.level,
  herohall: homeLevels.herohall.level,
};
export type BuildingKind = LegacyBuildingKind | ExtraBuildingKind;
export type LegacyBuildingKind =
  | 'craftingstation'
  | 'eagleartillery'
  | 'scattershot'
  | 'monolith'
  | 'spelltower'
  | 'tornadotrap'
  | 'inferno'
  | 'clancastle'
  | 'xbow'
  | 'blacksmith'
  | 'helperhut'
  | 'guardianshrine'
  | 'firecrackertower'
  | 'squadbarracks'
  | 'spikytower'
  | 'herohall'
  | 'darkdrill'
  | 'darkstorage'
  | 'townhall'
  | 'goldmine'
  | 'collector'
  | 'goldstorage'
  | 'elixirstorage'
  | 'barracks'
  | 'cannon'
  | 'archertower'
  | 'camp'
  | 'builder'
  | 'mortar'
  | 'airdefense'
  | 'airsweeper'
  | 'tesla'
  | 'bombtower'
  | 'skeletontrap'
  | 'seekingairmine'
  | 'laboratory'
  | 'spellfactory'
  | 'wizardtower'
  | 'bomb'
  | 'giantbomb'
  | 'airbomb'
  | 'springtrap'
  | 'wall';
export type TroopKind = LegacyTroopKind | ExtraTroopKind;
/** Every battle unit: trainable troops, spawned units, heroes and pets. */
export type UnitKind = TroopKind | SpawnKind | HeroUnitKey | PetUnitKey;
export type LegacyTroopKind =
  | 'swordsman'
  | 'archer'
  | 'giant'
  | 'wizard'
  | 'balloon'
  | 'goblin'
  | 'wallbreaker'
  | 'healer'
  | 'dragon'
  | 'pekka';
export type LegacySpellKind = 'rage' | 'heal' | 'lightning';
/**
 * Appended, never reordered: an archived battle's spell book is hashed with its keys in this
 * order, so every spell a released version carried keeps the place it had. The last nine
 * arrived with the native roster in version 51.
 */
export type SpellKind =
  | LegacySpellKind
  | 'freeze'
  | 'invisibility'
  | 'jump'
  | 'clone'
  | 'recall'
  | 'revive'
  | 'totem'
  | 'poison'
  | 'earthquake'
  | 'haste'
  | 'skeleton'
  | 'bat'
  | 'overgrowth'
  | 'iceblock'
  | 'angry';
export type ResearchKind = TroopKind | SpellKind;
export type LabKind = ResearchKind | import('./squads').SquadKind;
export type Resource = 'gold' | 'elixir' | 'dark';
/** What a purchase is paid in. Gems buy Builder's Huts and nothing else is priced in them. */
export type Payment = Resource | 'gems';
/** Which layer a defence can shoot at. Troops without `flying` are ground units. */
export type Targets = 'ground' | 'air' | 'both';
export interface BuildingSpec {
  name: string;
  description: string;
  size: number;
  width: number;
  hp: number;
  category: 'Army' | 'Resources' | 'Defenses' | 'Traps';
  /** Highest level this building can ever reach, before the Town Hall gate. */
  maxLevel: number;
  damage?: number;
  range?: number;
  minRange?: number;
  rate?: number;
  targets?: Targets;
  splash?: number;
  /** Traps occupy village tiles but never block movement, deployment or targeting. */
  trap?: {
    trigger: number;
    radius: number;
    delay: number;
    damage: number;
    targets: 'ground' | 'air' | 'both';
    springCapacity?: number;
    minHousing?: number;
    homingSpeed?: number;
  };
  singleArtwork?: boolean;
}
export interface BuildingDef extends BuildingSpec {
  cost: number;
  resource: Resource;
  /** Seconds to build the first level. */
  build: number;
}
export { MAX_TOWNHALL, BUILDING_COUNTS, unlockTownHall } from './tiers';
/** Progression key of a family the client names differently from its building kind. */
const SOURCE_KIND: Partial<Record<BuildingKind, string>> = { eagleartillery: 'eagle' };
/** Progression and artwork key of a family whose client name differs from its building kind. */
export const sourceKind = (kind: string) => SOURCE_KIND[kind as BuildingKind] ?? kind;
export const extendedBuildingStats = (kind: BuildingKind, level: number) => {
  const family = nativeProgression.buildings[SOURCE_KIND[kind] ?? kind];
  const row = family?.levels[level - 1];
  return row && (row.townhall > 8 || (kind === 'townhall' && level > 8)) ? row : undefined;
};
/**
 * The roster's highest level of all. The ten original troops keep the ceilings released
 * recordings were validated against; the native families use their own client tables.
 */
export const MAX_TROOP_LEVEL = Math.max(
  SOURCE_MAX_TROOP_LEVEL,
  ...Object.values(nativeProgression.troops).map((rows) => rows.length),
);
export const maxTroopLevel = (kind: TroopKind) =>
  (PRE_EXPANSION_TROOP_KEYS as readonly string[]).includes(kind)
    ? maxTroopLevelFor(kind as LegacyTroopKind)
    : nativeProgression.troops[kind].length;
const rocketRows = homeCombat.families['Firecracker Tower'];
const rocketTower = rocketRows[0];
const firecrackerHit = (level: number) =>
  Number(rocketRows[level - 1].DPS) * Number(rocketTower.AttackSpeed) / 1000;

const specs: Record<BuildingKind, BuildingSpec> = {
  // These campaign defenses run their own weapon logic outside the ordinary defense loop.
  eagleartillery: {
    name: 'Eagle Artillery',
    description:
      'Has nearly unlimited range and targets tough enemies with exploding shells, but only activates after many troops are deployed.',
    size: 4,
    width: 200,
    hp: 4000,
    category: 'Defenses',
    maxLevel: 7,
    range: 50,
    minRange: 7,
    rate: 10,
    targets: 'both',
    singleArtwork: true,
  },
  scattershot: {
    name: 'Scattershot',
    description:
      'Heaves heavy objects at the closest attacker. The projectile breaks apart on impact and damages troops behind the target.',
    size: 3,
    width: 180,
    hp: 3600,
    category: 'Defenses',
    maxLevel: 7,
    range: 10,
    minRange: 3,
    rate: 3.228,
    targets: 'both',
    singleArtwork: true,
  },
  monolith: {
    name: 'Monolith',
    description: 'The stronger its target, the more damage the Monolith deals.',
    size: 3,
    width: 160,
    hp: 4747,
    category: 'Defenses',
    maxLevel: 5,
    range: 11,
    rate: 1.5,
    targets: 'both',
    singleArtwork: true,
  },
  spelltower: {
    name: 'Spell Tower',
    description:
      'Casts Rage, Poison, Invisibility or Earthquake to help defenses and hinder attackers.',
    size: 2,
    width: 120,
    hp: 2500,
    category: 'Defenses',
    maxLevel: 4,
    range: 9,
    targets: 'both',
    singleArtwork: true,
  },
  tornadotrap: {
    name: 'Tornado Trap',
    description: 'Releases a vortex that draws attacking troops in and hinders their charge.',
    size: 1,
    width: 52,
    hp: 1,
    category: 'Traps',
    maxLevel: 3,
    singleArtwork: true,
    trap: { trigger: 3, radius: 3, delay: 0, damage: 0, targets: 'ground' },
  },
  inferno: {
    name: 'Inferno Tower',
    description: 'Locks onto one target with increasing heat, or attacks several targets at once.',
    size: 2,
    width: 180,
    hp: infernoStats(1).hp,
    category: 'Defenses',
    maxLevel: 12,
    damage: infernoStats(1).weapon.dps[0] * 0.128,
    range: 9,
    rate: 0.128,
    targets: 'both',
    singleArtwork: true,
  },
  clancastle: {
    name: 'Clan Castle',
    description:
      'Houses defending reinforcements and the village Treasury, which stores bonus loot separately from your main storages.',
    size: 3,
    width: CASTLE_ART.width,
    hp: CASTLE_LEVELS[0].hp,
    category: 'Army',
    maxLevel: homeLevels.clancastle.level,
    // Enemy support first. Home repair and donations require their own complete flow.
    singleArtwork: true,
  },
  xbow: {
    name: 'X-Bow',
    description:
      'Fires a rapid stream of bolts. Choose long-range ground targeting or a shorter range that covers ground and air.',
    size: 3,
    width: 240,
    hp: XBOW_LEVELS[0].hp,
    category: 'Defenses',
    maxLevel: XBOW_LEVELS.length,
    damage: xbowDamage(1),
    range: XBOW.groundRange,
    rate: XBOW.interval,
    targets: 'ground',
    singleArtwork: true,
  },
  squadbarracks: {
    name: homeFamilies.squadbarracks.title,
    description: homeFamilies.squadbarracks.description,
    size: homeFamilies.squadbarracks.levels[0].size,
    width: 180,
    hp: homeFamilies.squadbarracks.levels[0].hp,
    maxLevel: homeFamilies.squadbarracks.levels.length,
    category: 'Army',
    singleArtwork: true,
  },
  spikytower: {
    name: homeFamilies.spikytower.title,
    description: 'Fires Smart Spikes back at attackers based on their maximum hitpoints. Freeze and invisibility do not stop the counterattack.',
    size: homeFamilies.spikytower.levels[0].size,
    width: 180,
    hp: homeFamilies.spikytower.levels[0].hp,
    maxLevel: homeFamilies.spikytower.levels.length,
    category: 'Defenses',
    targets: 'both',
    singleArtwork: true,
  },
  firecrackertower: {
    name: homeFamilies.firecrackertower.title,
    description: 'Merge an Archer Tower and a Scattershot to fire rockets that scatter fragments behind their target.',
    size: homeFamilies.firecrackertower.levels[0].size,
    width: 180,
    hp: homeFamilies.firecrackertower.levels[0].hp,
    maxLevel: homeFamilies.firecrackertower.levels.length,
    category: 'Defenses',
    damage: firecrackerHit(1),
    range: Number(rocketTower.AttackRange) / 100,
    rate: Number(rocketTower.AttackSpeed) / 1000,
    targets: 'both',
    singleArtwork: true,
  },
  guardianshrine: {
    name: homeLevels.guardianshrine.title,
    description: homeLevels.guardianshrine.description,
    size: homeLevels.guardianshrine.size,
    width: 162,
    hp: homeLevels.guardianshrine.hp,
    maxLevel: 1,
    category: 'Army',
    singleArtwork: true,
  },
  craftingstation: {
    name: 'Crafting Station',
    description:
      'Choose one Crafted Defense to stand on it, switch whenever you like, and upgrade each defense’s three modules.',
    size: CRAFTING_STATION.size,
    width: 162,
    hp: CRAFTING_STATION.hp,
    category: 'Defenses',
    maxLevel: 1,
    singleArtwork: true,
  },
  // logic/buildings.csv `Helper Hut`: Town Hall 9, one level, built instantly. Its helpers
  // level up on their own (see helpers.ts).
  helperhut: {
    name: 'Helper Hut',
    description:
      'Assign helpers to speed up construction and research or convert resources. Each helper has its own upgrades and cooldown.',
    size: 3,
    width: 134,
    hp: 500,
    category: 'Resources',
    maxLevel: 1,
    singleArtwork: true,
  },
  blacksmith: {
    name: 'Blacksmith',
    description:
      'Spend ore to improve hero equipment. Higher Blacksmith levels unlock equipment and raise its upgrade limits.',
    size: 3,
    width: 162,
    hp: 700,
    category: 'Army',
    maxLevel: BLACKSMITH_MAX_LEVEL,
    singleArtwork: true,
  },
  skeletontrap: {
    name: 'Skeleton Trap',
    description:
      'Releases defending Skeletons to distract attackers. Switch between ground and air mode before battle.',
    size: 1,
    width: 54,
    hp: 1,
    category: 'Traps',
    maxLevel: SKELETON_TRAP_LEVELS,
    singleArtwork: true,
    trap: { trigger: 5, radius: 0, delay: 0.6, damage: 0, targets: 'ground', minHousing: 1 },
  },
  herohall: {
    name: 'Hero Hall',
    description:
      'Unlock heroes and increase the number you can take into battle. Higher Hero Hall and Town Hall levels raise hero upgrade limits.',
    size: 4,
    width: 187,
    hp: 1500,
    category: 'Army',
    maxLevel: SOURCE_ROWS.herohall,
    singleArtwork: true,
  },
  darkdrill: {
    name: 'Dark Elixir Drill',
    description:
      'Extracts dark elixir to upgrade your heroes. Collect regularly to keep the drill working.',
    size: 3,
    width: 110,
    hp: darkDrillStats(1).hp,
    category: 'Resources',
    // Source levels 4-6 arrive together at Town Hall 9; level 7 belongs to Town Hall 10.
    maxLevel: MAX_DARK_DRILL_LEVEL,
    singleArtwork: true,
  },
  darkstorage: {
    name: 'Dark Elixir Storage',
    description:
      'Protects Dark Elixir for hero upgrades. Upgrade to increase its capacity and durability.',
    size: 3,
    width: 240,
    hp: DARK_STORAGE_LEVELS[0].hp,
    category: 'Resources',
    maxLevel: homeLevels.darkstorage.level,
    singleArtwork: true,
  },
  townhall: {
    name: 'Town Hall',
    description:
      'The heart of your village. Its level caps every other building and unlocks new ones.',
    size: 4,
    width: 174,
    hp: 2100,
    category: 'Resources',
    maxLevel: MAX_TOWNHALL,
  },
  goldmine: {
    name: 'Gold Mine',
    description: 'Your miners turn the riches of the mountain into gold. Collect regularly.',
    size: 3,
    width: 122,
    hp: 650,
    category: 'Resources',
    maxLevel: SOURCE_ROWS.goldmine,
  },
  collector: {
    name: 'Elixir Collector',
    description: 'Draws magical elixir from deep underground for upgrades and research.',
    size: 3,
    width: 115,
    hp: 650,
    category: 'Resources',
    maxLevel: SOURCE_ROWS.collector,
  },
  goldstorage: {
    name: 'Gold Storage',
    description: 'A well-guarded treasury. Each level expands your gold capacity.',
    size: 3,
    width: 115,
    hp: 1200,
    category: 'Resources',
    maxLevel: SOURCE_ROWS.goldstorage,
  },
  elixirstorage: {
    name: 'Elixir Storage',
    description: 'Keep your elixir safe in this reinforced magical reservoir.',
    size: 3,
    width: 114,
    hp: 1200,
    category: 'Resources',
    maxLevel: SOURCE_ROWS.elixirstorage,
  },
  barracks: {
    name: 'Barracks',
    description: 'Train your troops here. Prepare troops instantly, ready for your next attack.',
    size: 3,
    width: 134,
    hp: FACILITY_LEVELS.barracks[0].hp,
    category: 'Army',
    maxLevel: FACILITY_LEVELS.barracks.length,
  },
  cannon: {
    name: 'Cannon',
    description: 'A dependable defense with a powerful punch. Ground troops only.',
    size: 3,
    width: 94,
    hp: DEFENSE_PROGRESSION.cannon[0].hp,
    category: 'Defenses',
    maxLevel: DEFENSE_PROGRESSION.cannon.length,
    damage: 5.6,
    ...DEFENSE_WEAPONS.cannon,
    targets: 'ground',
  },
  archertower: {
    name: 'Archer Tower',
    description: 'A high vantage point and a long reach. Fires at ground and air.',
    size: 3,
    width: 90,
    hp: DEFENSE_PROGRESSION.archertower[0].hp,
    category: 'Defenses',
    maxLevel: MAX_ARCHER_TOWER_LEVEL,
    damage: 5.5,
    ...DEFENSE_WEAPONS.archertower,
    targets: 'both',
  },
  camp: {
    name: 'Army Camp',
    description:
      'Houses your prepared troops. Upgrade to increase capacity; camps keep working during upgrades.',
    size: 4,
    width: campArt(1).width,
    hp: CAMP_LEVELS[0].hp,
    category: 'Army',
    maxLevel: CAMP_LEVELS.length,
  },
  builder: {
    name: 'Builder’s Hut',
    description: 'A home for your tireless builders. Adds one simultaneous construction slot.',
    size: 2,
    width: 92,
    hp: 500,
    category: 'Army',
    maxLevel: BUILDER_HUT_LEVELS.length,
  },
  mortar: {
    name: 'Mortar',
    description:
      'Lobs shells at groups of ground attackers. Rush inside its 4-tile blind spot to avoid its fire.',
    size: 3,
    width: 104,
    hp: DEFENSE_PROGRESSION.mortar[0].hp,
    category: 'Defenses',
    maxLevel: DEFENSE_PROGRESSION.mortar.length,
    damage: 20,
    ...DEFENSE_WEAPONS.mortar,
    targets: 'ground',
  },
  airdefense: {
    name: 'Air Defense',
    description: 'An iron rocket battery. Devastating against balloons — and blind to the ground.',
    size: 3,
    width: 104,
    hp: DEFENSE_PROGRESSION.airdefense[0].hp,
    category: 'Defenses',
    maxLevel: DEFENSE_PROGRESSION.airdefense.length,
    damage: 80,
    ...DEFENSE_WEAPONS.airdefense,
    targets: 'air',
  },
  airsweeper: {
    name: 'Air Sweeper',
    description:
      'Blows flying enemies backward without dealing damage. Rotate its nozzle to cover an approach; troops behind it and inside its blind spot are safe.',
    size: 2,
    width: 94,
    hp: SWEEPER_LEVELS[0].hp,
    category: 'Defenses',
    maxLevel: SWEEPER_LEVELS.length,
    range: SWEEPER.range,
    minRange: SWEEPER.minRange,
    rate: SWEEPER.rate,
    targets: 'air',
    singleArtwork: true,
  },
  bombtower: {
    name: 'Bomb Tower',
    description:
      'Throws bombs at nearby ground troops. When destroyed, a larger bomb explodes after one second, damaging enemies still nearby.',
    size: 3,
    width: BOMB_TOWER_ART.width,
    hp: DEFENSE_PROGRESSION.bombtower[0].hp,
    category: 'Defenses',
    maxLevel: DEFENSE_PROGRESSION.bombtower.length,
    damage: 26.4,
    ...DEFENSE_WEAPONS.bombtower,
    targets: 'ground',
    singleArtwork: true,
  },
  tesla: {
    name: 'Hidden Tesla',
    description:
      'Stays hidden until an enemy comes within 6 tiles or destruction reaches 51%. Fires rapid electrical bolts at ground and air troops.',
    size: 2,
    width: TESLA_ART.width,
    hp: DEFENSE_PROGRESSION.tesla[0].hp,
    category: 'Defenses',
    maxLevel: TESLA_ART_LEVELS.length,
    damage: 20.4,
    ...DEFENSE_WEAPONS.tesla,
    targets: 'both',
    singleArtwork: true,
  },
  seekingairmine: {
    name: 'Seeking Air Mine',
    description:
      'A hidden homing mine that strikes one air troop for heavy damage. Requires at least 5 housing spaces to trigger, including Balloons, Healers and Dragons.',
    size: 1,
    width: 44,
    hp: 1,
    category: 'Traps',
    maxLevel: SEEKING_MINE_LEVELS.length,
    singleArtwork: true,
    trap: {
      trigger: SEEKING_MINE.trigger,
      radius: SEEKING_MINE.radius,
      delay: SEEKING_MINE.delay,
      damage: SEEKING_MINE_LEVELS[0].damage,
      targets: 'air',
      minHousing: SEEKING_MINE.minHousing,
      homingSpeed: SEEKING_MINE.speed,
    },
  },
  laboratory: {
    name: 'Laboratory',
    description: 'Research permanent troop upgrades. Higher levels unlock stronger troops.',
    size: 3,
    width: 122,
    hp: FACILITY_LEVELS.laboratory[0].hp,
    category: 'Army',
    maxLevel: FACILITY_LEVELS.laboratory.length,
  },
  spellfactory: {
    name: 'Spell Factory',
    description:
      'Prepares spells instantly. Upgrades unlock new spells and increase spell housing.',
    size: 3,
    width: 122,
    hp: FACILITY_LEVELS.spellfactory[0].hp,
    category: 'Army',
    maxLevel: FACILITY_LEVELS.spellfactory.length,
  },
  wizardtower: {
    name: 'Wizard Tower',
    description:
      'A Wizard atop a stone tower. Hits groups of ground or air troops, one layer at a time.',
    size: 3,
    width: WIZARD_TOWER_ART.width,
    hp: DEFENSE_PROGRESSION.wizardtower[0].hp,
    category: 'Defenses',
    maxLevel: DEFENSE_PROGRESSION.wizardtower.length,
    damage: 14.3,
    ...DEFENSE_WEAPONS.wizardtower,
    targets: 'both',
    singleArtwork: true,
  },
  bomb: {
    name: 'Bomb',
    description:
      'Hidden until a ground troop approaches. A short fuse gives fast troops a chance to escape the blast.',
    size: 1,
    width: 39,
    hp: 1,
    category: 'Traps',
    maxLevel: TRAP_LEVELS.bomb.length,
    singleArtwork: true,
    trap: {
      trigger: 1.5,
      radius: 3,
      delay: 1.5,
      damage: TRAP_LEVELS.bomb[0].damage,
      targets: 'ground',
    },
  },
  giantbomb: {
    name: 'Giant Bomb',
    description:
      'A powerful hidden blast for groups of ground troops. Place beside a gap in your walls.',
    size: 2,
    width: 70,
    hp: 1,
    category: 'Traps',
    maxLevel: TRAP_LEVELS.giantbomb.length,
    singleArtwork: true,
    trap: {
      trigger: 2,
      radius: 3,
      delay: 1.5,
      damage: TRAP_LEVELS.giantbomb[0].damage,
      targets: 'ground',
    },
  },
  airbomb: {
    name: 'Air Bomb',
    description:
      'A concealed balloon bomb that aims where an air troop triggers it and bursts among nearby flyers. Ground troops never trigger it.',
    size: 1,
    width: 44,
    hp: 1,
    category: 'Traps',
    maxLevel: TRAP_LEVELS.airbomb.length,
    singleArtwork: true,
    trap: {
      trigger: 4,
      radius: 3,
      delay: 0.9,
      damage: TRAP_LEVELS.airbomb[0].damage,
      targets: 'air',
    },
  },
  springtrap: {
    name: 'Spring Trap',
    description:
      'Springs the largest ground troop in range out of battle. Oversized troops are tossed upward and stunned; upgraded springs also damage them.',
    size: 1,
    width: 44,
    hp: 1,
    category: 'Traps',
    maxLevel: TRAP_LEVELS.springtrap.length,
    singleArtwork: true,
    trap: {
      trigger: 1,
      radius: 1,
      delay: 0,
      damage: TRAP_LEVELS.springtrap[0].damage,
      targets: 'ground',
      springCapacity: 10,
    },
  },
  wall: {
    name: 'Wall',
    description: 'Slows ground attackers and channels them toward your defenses.',
    size: 1,
    width: 47,
    hp: WALL_LEVELS[0].hp,
    category: 'Defenses',
    maxLevel: WALL_LEVELS.length,
  },
  ...EXTRA_BUILDINGS,
};

// Join by the catalog key once. A definition cannot quote another family's prices.
export const BUILDING_KEYS = Object.keys(specs) as BuildingKind[];
export const BUILDINGS = Object.fromEntries(
  BUILDING_KEYS.map((kind) => [kind, { ...specs[kind], ...construction(kind) }]),
) as Record<BuildingKind, BuildingDef>;

export interface TroopDef {
  name: string;
  role: string;
  description: string;
  hp: number;
  damage: number;
  speed: number;
  range: number;
  rate: number;
  /** Radius of attack splash; death blasts are specified separately. */
  splash?: number;
  cost: number;
  space: number;
  time: number;
  width: number;
  /** Seconds for the first laboratory research. Each upgrade uses its explicit level record. */
  research: number;
  /** Flying troops ignore walls and pathing, and only air-capable defences hit them. */
  flying?: true;
  /** Prefers defensive buildings, the way giants and balloons do in Clash of Clans. */
  prefersDefenses?: true;
  prefersResources?: true;
  wallBreaker?: true;
  /** Damage dealt to nearby buildings when this troop is destroyed. */
  deathDamage?: number;
  deathRadius?: number;
  /** Friendly ground support; never attacks buildings. */
  wallJumper?: boolean;
  healer?: boolean;
  heal?: number;
}
const BASE_TROOPS: Record<LegacyTroopKind, TroopDef> = {
  swordsman: {
    name: 'Barbarian',
    role: 'MELEE',
    description: 'Fearless frontline fighters. Best deployed in a group.',
    hp: troopProgression('swordsman', 1)!.hp,
    damage: troopProgression('swordsman', 1)!.dps,
    speed: 2.2,
    range: 0.4,
    rate: 1,
    cost: 0,
    space: 1,
    time: 0,
    width: 29,
    research: troopProgression('swordsman', 2)!.seconds,
  },
  archer: {
    name: 'Archer',
    role: 'RANGED',
    description: 'Picks off buildings from behind your frontline.',
    hp: troopProgression('archer', 1)!.hp,
    damage: troopProgression('archer', 1)!.dps,
    speed: 3,
    range: 3.5,
    rate: 1,
    cost: 0,
    space: 1,
    time: 0,
    width: 26,
    research: troopProgression('archer', 2)!.seconds,
  },
  giant: {
    name: 'Giant',
    role: 'TANK',
    description: 'Soaks up damage and targets defensive buildings first.',
    hp: troopProgression('giant', 1)!.hp,
    damage: troopProgression('giant', 1)!.dps * 2,
    speed: 1.5,
    range: 1,
    rate: 2,
    cost: 0,
    space: 5,
    time: 0,
    width: 45,
    research: troopProgression('giant', 2)!.seconds,
    prefersDefenses: true,
  },
  wizard: {
    name: 'Wizard',
    role: 'SPLASH',
    description: 'Hurls concentrated fireballs with a small splash radius.',
    hp: troopProgression('wizard', 1)!.hp,
    damage: troopProgression('wizard', 1)!.dps * 1.5,
    speed: 2,
    range: 3,
    rate: 1.5,
    splash: 0.3,
    cost: 0,
    space: 4,
    time: 0,
    width: 30,
    research: troopProgression('wizard', 2)!.seconds,
  },
  balloon: {
    name: 'Balloon',
    role: 'AIR',
    description:
      'Drifts over walls and drops bombs that blast nearby buildings. Only air-targeting defenses can reach it.',
    hp: troopProgression('balloon', 1)!.hp,
    damage: troopProgression('balloon', 1)!.dps * 3,
    speed: 1.25,
    range: 0.5,
    rate: 3,
    splash: 1.2,
    cost: 0,
    space: 5,
    time: 0,
    width: 50,
    research: troopProgression('balloon', 2)!.seconds,
    flying: true,
    prefersDefenses: true,
    deathDamage: troopProgression('balloon', 1)!.deathDamage,
    deathRadius: 1.2,
  },
  goblin: {
    name: 'Goblin',
    role: 'LOOT',
    description:
      'Sprints for mines, collectors, drills, storages and the Town Hall. Deals double damage to resources.',
    hp: troopProgression('goblin', 1)!.hp,
    damage: troopProgression('goblin', 1)!.dps,
    speed: 4,
    range: 0.4,
    rate: 1,
    cost: 0,
    space: 1,
    time: 0,
    width: 28,
    research: troopProgression('goblin', 2)!.seconds,
    prefersResources: true,
  },
  wallbreaker: {
    name: 'Wall Breaker',
    role: 'BREACH',
    description:
      'Runs at walls protecting buildings and sacrifices itself in a blast. Its attack and death blast both deal 40× damage to walls.',
    hp: troopProgression('wallbreaker', 1)!.hp,
    damage: troopProgression('wallbreaker', 1)!.dps,
    speed: 3,
    range: 1,
    rate: 1,
    cost: 0,
    space: 2,
    time: 0,
    width: 28,
    research: troopProgression('wallbreaker', 2)!.seconds,
    wallBreaker: true,
    deathDamage: troopProgression('wallbreaker', 1)!.deathDamage,
    deathRadius: 2,
  },
  healer: {
    name: 'Healer',
    role: 'SUPPORT',
    description:
      'Flies behind ground troops and restores health to their group. Protect her from air defenses.',
    hp: troopProgression('healer', 1)!.hp,
    damage: 0,
    heal: troopProgression('healer', 1)!.heal! * 0.7,
    speed: 2,
    range: 4.5,
    rate: 0.7,
    splash: 1.5,
    cost: 0,
    space: 14,
    time: 0,
    width: 42,
    research: troopProgression('healer', 2)!.seconds,
    flying: true,
    healer: true,
  },
  dragon: {
    name: 'Dragon',
    role: 'AIR SPLASH',
    description:
      'Flies over walls and breathes fire onto nearby buildings. A powerful attacker that needs protection from air defenses.',
    hp: troopProgression('dragon', 1)!.hp,
    damage: troopProgression('dragon', 1)!.dps * 1.25,
    speed: 2,
    range: 2.5,
    rate: 1.25,
    splash: 0.3,
    cost: 0,
    space: 20,
    time: 0,
    width: 64,
    research: troopProgression('dragon', 2)!.seconds,
    flying: true,
  },
  pekka: {
    name: 'P.E.K.K.A',
    role: 'HEAVY MELEE',
    description:
      'A heavily armored warrior with devastating sword strikes. Clear a path through walls to keep her moving.',
    hp: troopProgression('pekka', 1)!.hp,
    damage: troopProgression('pekka', 1)!.dps * 1.8,
    speed: 2,
    range: 0.8,
    rate: 1.8,
    cost: 0,
    space: 25,
    time: 0,
    width: 44,
    research: troopProgression('pekka', 2)!.seconds,
  },
};
/**
 * Keys the battle camera pans with (always active, lowercase). Every other binding must avoid
 * them, as must H (hero) and the zoom keys; the cards' shortcut hints read the lists below.
 */
export const CAMERA_KEYS = ['w', 'a', 's', 'd'] as const;
/** Map cursor (see VillageScene.keyCursor) and the accessible building list. */
export const MAP_CURSOR_KEY = 'm';
export const BUILDING_LIST_KEY = 'b';
export const RESERVED_KEYS = [
  ...CAMERA_KEYS,
  'h',
  '+',
  '=',
  '-',
  MAP_CURSOR_KEY,
  BUILDING_LIST_KEY,
];
/** Stable keyboard assignments shared by the cards and keyboard handler. */
export const TROOP_HOTKEYS = ['1', '2', '3', '4', '5', '6', '7', 'q', 'e', 'z'];
// The two lists share one keyboard and are compared lowercase, so no key may appear in both.
export const SPELL_HOTKEYS = [
  '8',
  '9',
  '0',
  'r',
  't',
  'y',
  'u',
  'i',
  'o',
  // The native roster's spells take the free letters, avoiding WASD panning and H for home.
  'p',
  'f',
  'g',
  'j',
  'k',
  'l',
  'x',
  'c',
  'v',
];
export const isResourceBuilding = (kind: BuildingKind) =>
  [
    'clancastle',
    'townhall',
    'goldmine',
    'collector',
    'goldstorage',
    'elixirstorage',
    'darkdrill',
    'darkstorage',
  ].includes(kind);
/** Which resource a building accumulates over time, if any. */
export const producedResource = (kind: BuildingKind): Resource | null =>
  kind === 'goldmine'
    ? 'gold'
    : kind === 'collector'
      ? 'elixir'
      : kind === 'darkdrill'
        ? 'dark'
        : null;
export interface SpellDef {
  name: string;
  role: string;
  description: string;
  cost: number;
  space: number;
  time: number;
  radius: number;
  /** Seconds the aura lasts. Zero means the spell resolves the instant it lands. */
  duration: number;
  effect: string;
}
/** Client-described spells beyond the three audited originals; stats come from their level rows. */
const NATIVE_SPELL_TEXT: Record<Exclude<SpellKind, LegacySpellKind>, [string, string, string]> = {
  jump: ['Jump Spell', 'PATHING', 'Ground troops hop over the walls inside its ring.'],
  freeze: [
    'Freeze Spell',
    'CONTROL',
    'Freezes defenses and defending units in place for a few seconds.',
  ],
  clone: [
    'Clone Spell',
    'SUPPORT',
    'Copies troops that enter the ring, up to its housing capacity. Copies last 30 seconds.',
  ],
  invisibility: [
    'Invisibility Spell',
    'SUPPORT',
    'Everything inside the ring becomes invisible and cannot be targeted.',
  ],
  recall: [
    'Recall Spell',
    'UTILITY',
    'Returns troops inside the ring to your deployment bar so you can place them again.',
  ],
  revive: [
    'Revive Spell',
    'HEROES',
    'Brings the nearest knocked-out hero back into the fight with part of their health.',
  ],
  totem: [
    'Totem Spell',
    'CONTROL',
    'Stuns nearby defenses and plants a Totem that draws their fire.',
  ],
  poison: [
    'Poison Spell',
    'DIRECT',
    'A toxic cloud that damages and slows defending troops and heroes.',
  ],
  earthquake: [
    'Earthquake Spell',
    'DIRECT',
    'Shakes buildings for a share of their maximum hitpoints. Repeated quakes weaken; walls crack.',
  ],
  haste: ['Haste Spell', 'BOOST', 'Speeds up troops in the ring without raising their damage.'],
  skeleton: ['Skeleton Spell', 'SUMMON', 'Summons a squad of shielded Skeletons where it lands.'],
  bat: ['Bat Spell', 'SUMMON', 'Summons a swarm of Bats that hunt defenses.'],
  overgrowth: [
    'Overgrowth Spell',
    'CONTROL',
    'Wraps buildings in roots: defenses stop firing and nothing inside can be damaged.',
  ],
  iceblock: [
    'Ice Block Spell',
    'SUPPORT',
    'Encases your troops in ice; they pause but block most incoming damage.',
  ],
  angry: [
    'Angry Spell',
    'CONTROL',
    'Enraged troops switch to attacking defenses for several seconds.',
  ],
};
function nativeSpellDef(kind: Exclude<SpellKind, LegacySpellKind>): SpellDef {
  const row = nativeRow('spells', SPELL_SOURCE[kind], 1);
  const [name, role, description] = NATIVE_SPELL_TEXT[kind];
  const hits = Math.max(1, num(row, 'NumberOfHits', 1));
  return {
    name,
    role,
    description,
    cost: 0,
    space: num(row, 'HousingSpace', 1),
    time: 0,
    radius: nativeTiles(row, 'Radius') || nativeTiles(row, 'TargetingRadius'),
    duration: hits > 1 ? (hits - 1) * nativeSeconds(row, 'TimeBetweenHitsMS') : 0,
    effect: '',
  };
}
export const SPELLS: Record<SpellKind, SpellDef> = {
  ...(Object.fromEntries(
    (Object.keys(NATIVE_SPELL_TEXT) as Exclude<SpellKind, LegacySpellKind>[]).map((kind) => [
      kind,
      nativeSpellDef(kind),
    ]),
  ) as Record<Exclude<SpellKind, LegacySpellKind>, SpellDef>),
  rage: {
    name: 'Rage Spell',
    role: 'BOOST',
    description: 'Troops inside the cloud hit harder and move faster.',
    cost: 0,
    space: 2,
    time: 0,
    radius: 5,
    duration: RAGE_PULSES * SPELL_PULSE_INTERVAL,
    effect: '+130% damage · +2.5 tiles/s',
  },
  heal: {
    name: 'Healing Spell',
    role: 'SUPPORT',
    description: 'A ring of restoring light that mends your troops where they stand.',
    cost: 0,
    space: 2,
    time: 0,
    radius: 5,
    duration: HEAL_PULSES * SPELL_PULSE_INTERVAL,
    effect: '615 total healing',
  },
  lightning: {
    name: 'Lightning Spell',
    role: 'DIRECT',
    description:
      'A focused bolt damages and briefly stuns enemies. Town Halls and resource storages are immune.',
    cost: 0,
    space: 1,
    time: 0,
    radius: 2,
    duration: 0,
    effect: '150 damage · 0.1s stun',
  },
  // Appended, not inserted: SPELL_KEYS follows this object's own order, and an archived
  // battle's spell book is hashed with its keys in that order.
  freeze: {
    name: 'Freeze Spell',
    role: 'CONTROL',
    description:
      'A burst of cold that stops defences and defending troops where they stand. It deals no damage.',
    cost: 0,
    space: 1,
    radius: FREEZE_RADIUS,
    time: 0,
    duration: 0,
    effect: '2.5s freeze',
  },
  invisibility: {
    name: 'Invisibility Spell',
    role: 'SUPPORT',
    description:
      'A veil that hides your troops. Nothing can shoot what it cannot see, though the walls and traps are still there.',
    cost: 0,
    space: 1,
    radius: INVISIBILITY_RADIUS,
    time: 0,
    duration: invisibilitySeconds(1),
    effect: '3.5s hidden',
  },
  jump: {
    name: 'Jump Spell',
    role: 'SUPPORT',
    description:
      'A ramp of earth that lets your ground troops walk straight over the walls beneath it.',
    cost: 0,
    space: 2,
    radius: JUMP_RADIUS,
    time: 0,
    duration: jumpSeconds(1),
    effect: '20.3s open',
  },
  clone: {
    name: 'Clone Spell',
    role: 'SUPPORT',
    description:
      'A ring that copies the troops standing in it. The copies fight for half a minute and then fade.',
    cost: 0,
    space: 3,
    radius: CLONE_RADIUS,
    time: 0,
    duration: CLONE_LIFETIME,
    effect: '22 housing copied',
  },
  recall: {
    name: 'Recall Spell',
    role: 'SUPPORT',
    description:
      'Calls your troops back out of the village and into your hand, ready to be sent somewhere better.',
    cost: 0,
    space: 2,
    radius: RECALL_RADIUS,
    time: 0,
    duration: 0,
    effect: '83 housing recalled',
  },
  revive: {
    name: 'Revive Spell',
    role: 'SUPPORT',
    description: 'Brings your fallen hero back to the fight, part way healed.',
    cost: 0,
    space: 2,
    radius: REVIVE_RADIUS,
    time: 0,
    duration: 0,
    effect: '60% hero health',
  },
};
export function spellStatsAt(kind: SpellKind, level = 1, battle?: SpellRules | null) {
  const stats = spellProgression(kind, level) ?? spellProgression(kind, 1);
  return {
    ...SPELLS[kind],
    ...stats,
    // The released spells keep the radius they shipped with; the native ones read the client row.
    ...(RELEASED_SPELL_KEYS.includes(kind) ? {} : { radius: nativeSpellRadius(kind, level) }),
    effect: spellEffectText(kind, level, stats, battle),
  };
}
const nativeSpellRadius = (kind: SpellKind, level: number) => {
  const row = nativeRow('spells', SPELL_SOURCE[kind], level);
  return nativeTiles(row, 'Radius') || nativeTiles(row, 'TargetingRadius');
};
function spellEffectText(
  kind: SpellKind,
  level: number,
  stats: { damage: number; heal: number; damageBoost: number; speedBoost: number },
  battle?: SpellRules | null,
) {
  const row = spellRow(SPELL_SOURCE[kind], level, battle);
  const hits = Math.max(1, num(row, 'NumberOfHits', 1));
  const span = ((hits - 1) * num(row, 'TimeBetweenHitsMS')) / 1000;
  switch (kind) {
    case 'lightning':
      return `${stats.damage} damage · 0.1s stun`;
    case 'heal':
      return `${stats.heal * HEAL_PULSES} total healing`;
    case 'rage':
      return `+${stats.damageBoost}% damage · +${stats.speedBoost / 8} tiles/s`;
    case 'jump':
      return `${jumpSeconds(level)}s open`;
    case 'freeze':
      return `${freezeSeconds(level)}s freeze`;
    case 'clone':
      return `${cloneHousing(level)} housing copied`;
    case 'invisibility':
      return `${invisibilitySeconds(level)}s hidden`;
    case 'recall':
      return `${recallHousing(level)} housing recalled`;
    case 'revive':
      return `${Math.round(reviveFraction(level) * 100)}% hero health`;
    case 'totem': {
      const totem = nativeRow('characters', 'Totem', level);
      return `${num(totem, 'Hitpoints').toLocaleString()} HP Totem · 0.2s stun`;
    }
    case 'poison':
      return `Up to ${num(row, 'PoisonDPS')} DPS · ${-num(row, 'SpeedBoost')}% slower`;
    case 'earthquake':
      return `${(num(row, 'BuildingDamagePermil') * hits) / 10}% building damage`;
    case 'haste':
      return `+${num(row, 'SpeedBoost') / 8} tiles/s for ${Math.round(span)}s`;
    case 'skeleton':
    case 'bat':
      return `${num(row, 'UnitsToSpawn')} ${kind === 'bat' ? 'Bats' : 'Skeletons'}`;
    case 'overgrowth':
      return `${num(row, 'FreezeTimeMS') / 1000}s of roots`;
    case 'iceblock': {
      const block = nativeRow('abilities', 'IceBlockSpell', level);
      return `${num(row, 'FreezeTimeMS') / 1000}s · ${num(block, 'ShieldProtectionPercent')}% damage blocked`;
    }
    case 'angry': {
      const anger = nativeRow('abilities', 'AngrySpellAnger', level);
      return `Targets defenses for ${num(anger, 'DeactivateAfterTime') / 1000}s`;
    }
  }
}
export const TROOPS: Record<UnitKind, TroopDef> = {
  ...BASE_TROOPS,
  ...EXTRA_TROOPS,
  ...SPAWN_TROOPS,
  ...HERO_TROOPS,
  ...PET_TROOPS,
};
export const PRE_EXPANSION_TROOP_KEYS = Object.keys(BASE_TROOPS) as LegacyTroopKind[];
/** Trainable army keys only; spawned units never enter armies, research or saves. */
export const TROOP_KEYS = [...PRE_EXPANSION_TROOP_KEYS, ...EXTRA_TROOP_KINDS] as TroopKind[];
export const LATE_TROOP_KEYS = ['healer', 'dragon', 'pekka'] as const;
export const LEGACY_TROOP_KEYS = PRE_EXPANSION_TROOP_KEYS.filter(
  (k) => !LATE_TROOP_KEYS.includes(k as (typeof LATE_TROOP_KEYS)[number]),
);
/** The spells released before the native roster; version 50 and older recordings carry these. */
export const RELEASED_SPELL_KEYS: readonly SpellKind[] = [
  'rage',
  'heal',
  'lightning',
  'freeze',
  'invisibility',
  'jump',
  'clone',
  'recall',
  'revive',
];
/**
 * Appended, never reordered. An archived battle's spell book is hashed with its keys in this
 * order, so every released spell keeps the place its own recordings gave it.
 */
export const SPELL_KEYS: SpellKind[] = [
  ...RELEASED_SPELL_KEYS,
  'totem',
  'poison',
  'earthquake',
  'haste',
  'skeleton',
  'bat',
  'overgrowth',
  'iceblock',
  'angry',
];
export { spellFactory };
export const isSpellKind = (kind: unknown): kind is SpellKind =>
  typeof kind === 'string' && Object.hasOwn(SPELLS, kind);
export const isDefense = (kind: BuildingKind) =>
  !!BUILDINGS[kind].damage ||
  kind === 'airsweeper' ||
  kind === 'spikytower' ||
  kind === 'eagleartillery' ||
  kind === 'scattershot' ||
  kind === 'monolith' ||
  kind === 'spelltower' ||
  // An empty Crafting Station already counts as a defense for defense-targeting troops.
  kind === 'craftingstation';
export const isTrap = (kind: BuildingKind) => !!BUILDINGS[kind].trap;
/**
 * Traps, Builder's Huts (sold for gems, built instantly), the free, instant Crafting Station and
 * the instant Helper Hut are placed without a free builder. Rebuilding the Clan Castle also
 * takes no builder.
 */
export const needsBuilder = (kind: BuildingKind) =>
  !isTrap(kind) && kind !== 'builder' && kind !== 'craftingstation' && kind !== 'helperhut' && kind !== 'guardianshrine' && kind !== 'clancastle';
export const trapDamage = (kind: BuildingKind, level: number) =>
  trapProgression(kind, level)?.damage ?? 0;
export const springCapacity = (level: number) =>
  TRAP_LEVELS.springtrap[Math.min(TRAP_LEVELS.springtrap.length, Math.max(1, level)) - 1]
    .capacity ?? 0;
export const trapStats = (kind: BuildingKind, level: number) => {
  const base = BUILDINGS[kind].trap;
  if (!base) return undefined;
  const stats = trapProgression(kind, level);
  return {
    ...base,
    damage: trapDamage(kind, level),
    radius: stats && 'radius' in stats && stats.radius !== undefined ? stats.radius : base.radius,
    springCapacity: base.springCapacity ? springCapacity(level) : undefined,
  };
};
/** Level at which a structure switches to its distinct late-game artwork. */
export const TIER3_LEVEL = 5;
/** Shared by placed buildings and placement previews, including legacy art fallbacks. */
export const buildingTexture = (
  kind: BuildingKind,
  level = 1,
  direction = 0,
  xbowMode: XbowMode = 'ground',
  infernoMode: InfernoMode = 'single',
  spellTowerWeapon?: string,
  gearMode: GearMode = 'long',
) => {
  if (kind === 'multigeartower') return multiGearTexture(level, gearMode);
  if (kind === 'builder' && level >= 5) return builderHutTexture(level);
  if (hasLateArt(kind)) return lateTexture(kind, level, spellTowerWeapon);
  if (kind === 'inferno') return infernoTexture(level, infernoMode);
  if (kind === 'clancastle') return castleTexture(level);
  if (kind === 'darkstorage') return darkStorageTexture(level);
  if (kind === 'xbow') return xbowTexture(level, xbowMode);
  if (kind === 'skeletontrap') return skeletonTrapTexture('ground', level);
  if (kind === 'bombtower') return bombTowerTexture(level);
  if (kind === 'wizardtower') return wizardTowerTexture(level);
  if (kind === 'tesla') return teslaTexture(level);
  if (kind === 'airsweeper') return sweeperTexture(level, direction);
  if (kind === 'seekingairmine') return seekingMineTexture(level);
  if (kind === 'wall') return wallTexture(level);
  if (kind === 'cannon') return cannonTexture(level);
  if (kind === 'mortar') return mortarTexture(level);
  if (kind === 'camp') return campTexture(level);
  return level >= TIER3_LEVEL && !BUILDINGS[kind].singleArtwork ? `${kind}-tier3` : kind;
};
const ENVIRONMENT = new Set(['wall', 'trees', 'rocks', 'flag']);
const ORIGINAL_ART = new Set(['airdefense', 'spellfactory', 'balloon']);
// Keep the persisted swordsman key in armies, research, presets and replay actions.
const artName = (kind: string) =>
  kind === 'swordsman' ? 'barbarian-v1' : `${kind}${ORIGINAL_ART.has(kind) ? '-v2' : ''}`;
export const walkAsset = (kind: string) => `/assets/characters/walk/${artName(kind)}.webp`;
export const asset = (
  kind: string,
  level = 1,
  skeletonMode: SkeletonMode = 'ground',
  xbowMode: XbowMode = 'ground',
  infernoMode: InfernoMode = 'single',
  spellTowerWeapon?: string,
  gearMode: GearMode = 'long',
) => {
  const portrait = expandedPortrait(kind, level, portraitMode(kind, skeletonMode, xbowMode, gearMode));
  if (portrait) return portrait;
  if (kind === 'multigeartower') return multiGearAsset(level, gearMode);
  if (kind === 'builder' && level >= 5) return builderHutAsset(level);
  // The empty platform and tiered Crafted Defenses use original source portraits.
  if (kind === 'craftingstation') return '/assets/catalog-native/crafting-station/level-1.png';
  if (kind === 'helperhut') return '/assets/catalog-native/helper-hut/level-1.png';
  if (kind.startsWith('crafted-'))
    return craftedArt(kind.slice('crafted-'.length) as CraftedKind, level);
  // The late campaign families keep the artwork they shipped with.
  if (hasLateArt(kind)) return lateAsset(kind, level, spellTowerWeapon);
  if (kind in EXTRA_TROOPS)
    return `/assets/catalog-native/roster/troop-${nativeProgression.troopDefs[kind as ExtraTroopKind].Name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  if (
    kind in EXTRA_BUILDINGS ||
    (level > 8 &&
      [
        'townhall',
        'goldmine',
        'collector',
        'goldstorage',
        'elixirstorage',
        'barracks',
        'laboratory',
        'spellfactory',
        'herohall',
        'blacksmith',
        'builder',
        'camp',
        'airdefense',
        'bomb',
        'giantbomb',
        'airbomb',
        'springtrap',
        'wall',
      ].includes(kind))
  )
    return `/assets/catalog-native/${nativeProgression.buildings[SOURCE_KIND[kind as BuildingKind] ?? kind].name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}/level-${level}.png`;
  if (kind === 'darkdrill') {
    const portrait = drillPortraits.portraits.find((row) => row.level === level);
    if (!portrait) throw new Error(`Unsupported Dark Elixir Drill portrait: ${level}`);
    return '/' + portrait.path;
  }
  if (kind === 'inferno') return infernoAsset(level, infernoMode);
  if (kind === 'clancastle') return castleAsset(level);
  if (kind === 'darkstorage') return darkStorageAsset(level);
  if (kind === 'xbow') return xbowAsset(level, xbowMode);
  if (kind === 'skeletontrap') return skeletonTrapAsset(skeletonMode, level);
  if (kind === 'bombtower') return bombTowerAsset(level);
  if (kind === 'wizardtower') return wizardTowerAsset(level);
  if (kind === 'tesla') return teslaAsset(level);
  if (kind === 'airsweeper') return sweeperAsset(level);
  if (kind === 'seekingairmine') return seekingMineAsset();
  if (kind === 'wall') return wallAsset(level);
  if (kind === 'cannon') return cannonAsset(level);
  if (kind === 'mortar') return mortarAsset(level);
  if (kind === 'camp') return campAsset(level);
  if (kind === 'king') return '/assets/characters/king-v1/portrait.webp';
  if (LATE_TROOP_KEYS.includes(kind as (typeof LATE_TROOP_KEYS)[number]))
    return `/assets/characters/${kind}-v1.webp`;
  if (kind === 'rage' || kind === 'heal' || kind === 'lightning')
    return `/assets/spells/${kind}-v2.webp`;
  if (kind in SPELLS)
    return `/assets/catalog-native/roster/spell-${SPELL_SOURCE[kind as SpellKind].toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  if (kind in BUILDINGS && buildingTexture(kind as BuildingKind, level).endsWith('-tier3'))
    return `/assets/buildings/tier3/${artName(kind)}.webp`;
  const folder =
    kind in TROOPS ? 'characters' : ENVIRONMENT.has(kind) ? 'environment' : 'buildings';
  return `/assets/${folder}/${artName(kind)}.webp`;
};
/** The second hut is free. Later worker purchases have increasing gem prices. */
export const buildPrice = (
  kind: BuildingKind,
  owned: number,
): { resource: Payment; cost: number } =>
  kind === 'builder'
    ? { resource: 'gems', cost: WORKER_GEMS[Math.min(WORKER_GEMS.length, Math.max(1, owned)) - 1] }
    : { resource: BUILDINGS[kind].resource, cost: BUILDINGS[kind].cost };
/** Explicit catalog ceilings; old villages retain existing buildings above them. */
export const maxLevelFor = (kind: BuildingKind, townhall: number) =>
  Math.min(
    BUILDINGS[kind].maxLevel,
    BUILDING_LEVELS[kind][Math.min(MAX_TOWNHALL, Math.max(1, townhall)) - 1],
  );
export const maxCountFor = (kind: BuildingKind, townhall: number) =>
  BUILDING_COUNTS[kind][Math.min(MAX_TOWNHALL, Math.max(1, townhall)) - 1];
/** One store's original allowance. Gold and Elixir Storage share a table level for level. */
export const storageCapacity = (level: number) =>
  sourceLevel('goldstorage', Math.max(1, level))?.storedGold ?? homeLevels.goldstorage.storedGold;
/** The Town Hall's own store, which the original counts toward every resource cap. */
export const townHallCapacity = (level: number, resource: Resource) => {
  const tier = Math.min(MAX_TOWNHALL, Math.max(1, level));
  const row = tier === homeLevels.townhall.level ? homeLevels.townhall : sourceLevel('townhall', tier);
  if (!row) return 0;
  return (
    (resource === 'gold'
      ? row.storedGold
      : resource === 'elixir'
        ? row.storedElixir
        : row.storedDark) ?? 0
  );
};
/** Hitpoints shared by construction, upgrades, restored villages and the Info panel. */
export const buildingHp = (kind: BuildingKind, level: number) =>
  expandedLevel(kind, level)?.hp ??
  extendedBuildingStats(kind, level)?.hp ??
  (kind === 'darkdrill' ? darkDrillStats(level).hp : undefined) ??
  (kind === 'inferno' ? infernoStats(level).hp : undefined) ??
  (kind === 'clancastle' ? castleStats(level)?.hp : undefined) ??
  (kind === 'seekingairmine' ? 1 : undefined) ??
  (kind === 'darkstorage' ? darkStorageStats(level)?.hp : undefined) ??
  (kind === 'airsweeper' ? sweeperStats(level).hp : undefined) ??
  facilityProgression(kind, level)?.hp ??
  campProgression(kind, level)?.hp ??
  defenseProgression(kind, level)?.hp ??
  (kind === 'wall'
    ? WALL_LEVELS[Math.min(WALL_LEVELS.length, Math.max(1, level)) - 1].hp
    : // Every remaining home building takes its original hitpoints. The local curve it
      // replaces only still covers a level no original table reaches.
      (sourceLevel(kind, level)?.hp ?? BUILDINGS[kind].hp * (1 + (level - 1) * 0.25)));
type UnitSpace = { kind: UnitKind; housing?: number; hero?: string };
/** Spawned units may have a different housing cost in earlier recordings. */
export const unitSpace = (unit: UnitSpace) => unit.housing ?? TROOPS[unit.kind].space;
export const combatHousing = (unit: UnitSpace) => unit.hero ? 25 : unitSpace(unit);

/** Shared native current/preview stats for every supported troop level. */
export const troopStatsAt = (kind: TroopKind, level: number, battle?: TroopRules | null) => {
  const safeLevel = Math.min(maxTroopLevel(kind), Math.max(1, Math.floor(level) || 1));
  const d = TROOPS[kind];
  const audited = troopProgression(kind, safeLevel)!;
  const source = currentTroops(battle) && revisedCharacter(TROOP_SOURCE[kind])
    ? combatUnitStats(kind, safeLevel, battle) : undefined;
  return {
    ...d,
    hp: source?.hp ?? audited.hp,
    speed: source?.speed ?? d.speed,
    damage: (source?.dps ?? audited.dps) * d.rate,
    heal: audited.heal === undefined ? undefined : audited.heal * d.rate,
    deathDamage: audited.deathDamage,
  };
};
/** Requirements/cost/duration to move from the current level to the next. */
export const researchLaboratory = (kind: TroopKind, level: number) =>
  troopProgression(kind, level + 1)?.laboratory ?? Infinity;
export const researchLevelForLab = (kind: TroopKind, laboratory: number) => {
  let level = 1;
  while (level < maxTroopLevel(kind) && researchLaboratory(kind, level) <= laboratory) level++;
  return level;
};
export const researchSeconds = (kind: TroopKind, level: number) =>
  troopProgression(kind, level + 1)?.seconds ?? 0;
/** Audited normal-mode damage per hit; other defenses retain their prototype scaling. */
export const defenseDamage = (kind: BuildingKind, level: number) => {
  if (kind === 'firecrackertower') return firecrackerHit(level);
  if (expandedLevel(kind, level) && kind in EXTRA_BUILDINGS) {
    const name = homeLevels[kind as keyof typeof homeLevels].name;
    const row = homeCombat.buildings[name as keyof typeof homeCombat.buildings];
    if ('Damage' in row) return Number(row.Damage);
    if ('DPS' in row) return Number(row.DPS) * Number(row.AttackSpeed) / 1000;
  }
  const native = extendedBuildingStats(kind, level);
  if (
    native &&
    ((kind === 'airdefense' && level > 10) || kind in EXTRA_BUILDINGS) &&
    native.dps > 0
  )
    return native.dps * (native.rate || BUILDINGS[kind].rate || 1);
  if (kind === 'inferno') return infernoStats(level).weapon.dps[0] * 0.128;
  if (kind === 'xbow') return xbowDamage(level);
  const audited = defenseProgression(kind, level);
  return audited
    ? Math.round(audited.dps * BUILDINGS[kind].rate! * 10) / 10
    : (BUILDINGS[kind].damage ?? 0) * (1 + (level - 1) * 0.12);
};
export const defenseDps = (kind: BuildingKind, level: number) =>
  (kind === 'airdefense' && level > 10 ? extendedBuildingStats(kind, level)?.dps : undefined) ??
  defenseProgression(kind, level)?.dps ??
  (BUILDINGS[kind].rate ? defenseDamage(kind, level) / BUILDINGS[kind].rate! : 0);
export const researchCost = (kind: TroopKind, level: number) =>
  troopProgression(kind, level + 1)?.cost ?? 0;
/** Gems to finish a timer now, from the client's speed-up prices (gem-costs.ts). */
export const gemCost = timeGems;
export const CAMPAIGN = [
  {
    name: 'Goblin Outpost',
    subtitle: 'A foothold in the valley',
    gold: 8500,
    elixir: 6500,
    difficulty: 'Easy',
  },
  {
    name: 'Timber Crossing',
    subtitle: 'Beyond the old river',
    gold: 12000,
    elixir: 10000,
    difficulty: 'Easy',
  },
  {
    name: 'Stonewatch',
    subtitle: 'Break through the defenses',
    gold: 16000,
    elixir: 14000,
    difficulty: 'Normal',
  },
  {
    name: 'The Copper Hills',
    subtitle: 'Riches behind the walls',
    gold: 20000,
    elixir: 18000,
    difficulty: 'Normal',
  },
  {
    name: 'Raven’s Nest',
    subtitle: 'Archers on the high ground',
    gold: 26000,
    elixir: 22000,
    difficulty: 'Normal',
  },
  {
    name: 'Ember Keep',
    subtitle: 'A fortress forged in fire',
    gold: 32000,
    elixir: 28000,
    difficulty: 'Hard',
  },
  {
    name: 'Moonwell',
    subtitle: 'The source of the elixir',
    gold: 38000,
    elixir: 35000,
    difficulty: 'Hard',
  },
  {
    name: 'Ironclad Valley',
    subtitle: 'Leave no wall standing',
    gold: 45000,
    elixir: 42000,
    difficulty: 'Hard',
  },
  {
    name: 'The Last Stronghold',
    subtitle: 'One final stand',
    gold: 60000,
    elixir: 55000,
    difficulty: 'Expert',
  },
  {
    name: 'Crown of the Valley',
    subtitle: 'Write your own legend',
    gold: 80000,
    elixir: 75000,
    difficulty: 'Expert',
  },
  {
    name: 'Ancient Citadel',
    subtitle: 'A forgotten kingdom awakens',
    gold: 95000,
    elixir: 90000,
    difficulty: 'Expert',
  },
  {
    name: 'King’s End',
    subtitle: 'The valley is yours to claim',
    gold: 120000,
    elixir: 110000,
    difficulty: 'Expert',
  },
];
