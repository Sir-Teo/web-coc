import { finishPushTargeting } from './native-attack-windup';
import { advanceOpening } from './opening-missions';
import {
  SQUADS, SQUAD_KEYS, squadSpace, hasSquads, isSquad, validSquadStock, formationAt,
  type SquadLevels, type SquadKind, type SquadStock, type SquadArrival,
} from './squads';
import { squadCommand, squadTarget, type SquadCommand } from './squad-combat';
import { researchName, researchMaximum } from './laboratory';
import { LIMITED_WALL_LEVEL, remainingWallUpgrades, WALL_UPGRADE_LIMIT } from './wall-stats';
import { townHallWeapon } from './construction';
import { spawnGarrisonDefender } from './garrison-combat';
import { occupancy, validArrangement } from './layout-migration';
import hudSettings from '../../reference/hud/settings-19.json' with { type: 'json' };
import openingRaid from '../../reference/campaign/opening-raid-19.json' with { type: 'json' };
import attackControls from '../../reference/hud/battle-controls-19.json' with { type: 'json' };
import layoutSource from '../../reference/hud/layouts-19.json' with { type: 'json' };
import editorSource from '../../reference/hud/editor-views-19.json' with { type: 'json' };
import { EditorRoster, type EditorStep, EditorBoundary, SHIFT_DIRECTIONS, shiftIssue, VILLAGE_EDGE, type ShiftDirection } from './editor-layout';
import { activateSnack, BAKES, isSnack, rollSnack, SNACKS, winBonus, type SnackState, type Snack, type Pack, type SnackDrop } from './snacks';
import { availableTargets, chargeTargets, hasStashedTarget, takeStashedEffect, type ChargeTarget } from './charge-effects';
import {
  startJellyBrainwash,
  stepJellyAttachments,
  updateJellyAttachment,
} from './native-angry-jelly';
import { findUnitById } from './friendly-unit';
import { stepSpiritFox } from './native-spirit-fox';
import { deployedLevels, discardRaidReplay, type RaidLevels } from './raid-history';
import { prepareSiegeCargo, type SiegeCargoEntry, type SiegeCargoSetup } from './siege-cargo';
import { nativeGlobal, nativeRow, num } from './native-data';
import { workPeriods } from './work-periods';
import { advanceWorkHelper } from './helper-potion-timing';
import { encodeArmy, decodeSharedArmy } from './army-share';
import { siegeSelfDestructAbility } from './native-siege-release';
import type { RollingLogShot } from './native-log-launcher';
import type { OvergrowthRoot } from './native-overgrowth';
import type { ArcherPiercingShot } from './native-super-archer';
import type { SuperWizardBranch, SuperWizardZap } from './native-super-wizard';
import type { ElectroDragonArc, ElectroDragonZap } from './native-electro-dragon';
import type { ElectromiteArc, ElectromiteZap } from './native-electromite';
import { stepDefendingHeroes } from './defending-heroes';
import { ragePetAfterHeroDeath } from './native-pet-rage';
import {
  retireInfernoDragonTransitions,
  type InfernoDragonTransition,
} from './inferno-dragon-transitions';
import { currentCancellation, type UpgradeCancellation, type UpgradePayment } from './building-job';
import { defaultChief, type ChiefIdentity } from './chief-name';
import { chiefProgress, completionXp, finishTimerNow } from './experience';
import {
  ACHIEVEMENTS,
  LOOT_RESOURCES,
  SLAIN_KINDS,
  achievementById,
  achievementValue,
  destroyCounts,
  emptyAchievements,
  type AchievementDef,
  type AchievementState,
} from './achievements';
import { ladderOpponent, ladderTrophies, type LadderMatch } from './ladder';
import {
  JOURNEY_ALL_OWNED_STARRY,
  JOURNEY_QUEST_MS,
  JOURNEY_QUEST_STARS,
  JOURNEY_TIERS,
  JOURNEY_TOWN_HALL,
  journeyMagicItem,
  nextJourneyEpic,
  journeyChestContents,
  questTarget,
  type JourneyState,
} from './heroes-journey';
import {
  TRADER_GEM_TOWN_HALL,
  TRADER_TOWN_HALL,
  traderWeek,
  weeklyDeals,
  type TraderOffer,
  type TraderState,
} from './trader';
import {
  MAGIC_ITEMS,
  MAGIC_ITEM_KINDS,
  MORSEL,
  MORSEL_RULES,
  type MorselState,
  advanceBoost,
  boostItem,
  wallRings,
  type BoostKind,
  type BoostTimer,
  type Boosts,
  type MagicItemKind,
  type MagicItems,
  type MagicTarget,
} from './magic-items';
import { decodeLayout, encodeLayout, fitLayout, type SharedLayout } from './layout-share';
import {
  challengeBuilding,
  challengeUnavailable,
  emptyStarter,
  eventProgress,
  STARTER_CHALLENGES,
  STARTER_END_TOWN_HALL,
  STARTER_FIRST_TOWN_HALL,
  STARTER_TIERS,
  STARTER_TIMED_STARS_SECONDS,
  type StarterChallenge,
  type StarterEvent,
  type StarterGrant,
  type StarterState,
} from './starter-challenges';
import {
  HELPER_COOLDOWN_SECONDS,
  HELPER_KINDS,
  advanceHelper,
  alchemistCap,
  alchemistOutput,
  helperLevel,
  helperName,
  helperReady,
  helperWorking,
  startHelperJob,
  type ConvertResource,
  type HelperKind,
  type HelperTarget,
  type HelperTimer,
  type Helpers,
} from './helpers';
import {
  craftedModules,
  craftedName,
  moduleUpgrade,
  validCraftedKind,
  type CraftedKind,
  type ModuleLevels,
} from './crafted-defenses';
import {
  isSiege,
  superLicence,
  superOriginal,
  superMinimum,
  superLevelOffset,
} from './special-troops';
import { troopFacility } from './army-unlocks';
import nativeProgression from '../../reference/full-client/progression.json' with { type: 'json' };
import {
  stepArcherTower,
  recordArcherTowerShot,
  type ArcherTowerWindup,
} from './archer-tower-attack';
import {
  BuildingListSnapshot,
  PATH_MEMO_LIMIT,
  beginSubtileStep,
  endSubtileStep,
  findSubtilePath,
  notifySubtileBuildingsChanged,
  subtileReachability,
  gridReachability,
  resetSubtileGrids,
  subtileCellGrid,
} from './subtile-path';
import {
  lateActivatedDefense,
  lateBuildingDestroyed,
  lateBuildingHidden,
  lateCampaignPending,
  lateDefenseBoost,
  lateLightningStrike,
  lateLootHitpoints,
  lateUnitHeld,
  lateUnitRooted,
  lateUnitMoveScale,
  lateUnitTimeScale,
  stepLateCampaign,
  type LateBattleState,
  type LatePhase,
  type LateUnitState,
  type SpellTowerWeapon,
} from './late-campaign';
import { validInfernoMode, type InfernoMode } from './inferno-weapon';
import { stepInfernos, type InfernoBattleState } from './inferno-battle';
import { recordCannonShot, recordCannonDestroyed, type CannonAttackState } from './cannon-attack';
import {
  launchMortarShell,
  stepMortarShells,
  recordMortarDestroyed,
  type MortarAttackState,
} from './mortar-attack';
import { distance2D } from './distance';
import { stepGarrisonReleases, type GarrisonState } from './garrison-release';
import { garrisonUnitScales } from './garrison-status';
import { editPracticeDefense, practiceGarrisons, type PracticeDefense } from './practice-defense';
import { campaignGarrisonSetup } from './garrison-campaign';
import {
  recordWizardTowerShot,
  recordWizardTowerDestroyed,
  type WizardTowerAttackState,
} from './wizard-tower-attack';
import {
  recordBombTowerShot,
  recordBombTowerDestroyed,
  type BombTowerAttackState,
} from './bomb-tower-attack';
import { recordTeslaShot, type TeslaAttackState } from './tesla-attack';
import { darkStorageCapacity } from './dark-storage-stats';
import {
  emptyStarBonus,
  emptyTreasury,
  leagueFor,
  STAR_BONUS_COOLDOWN,
  STAR_BONUS_STARS,
  townHallStarBonus,
  SMALL_PACK_STARS,
  TOWN_HALL_BOOST_MULTIPLIER,
  townHallBoostHours,
  townHallBoosts,
  TREASURY_RESOURCES,
  treasuryOutcome,
  treasuryCapacity,
  treasuryTransfer,
  type StarBonus,
  type StarBonusReward,
  type StarBonusDeposit,
  type StarBonusReview,
  type Treasury,
} from './leagues';
import { SOURCE_NAME, STARTING_GRANT } from './townhall-catalog';
import {
  campaignStage,
  campaignStages,
  validCampaignCatalog,
  type CampaignCatalog,
} from './campaign-catalog';
import {
  NATIVE_CAMPAIGN,
  freshNativeCampaign,
  goblinMap,
  nativeBuildings,
  nativeCampaignIssues,
  nativeDefendingHeroes,
  nativeScenery,
  nativeUnlocked,
  type NativeCampaignProgress,
  type CampaignScenery,
} from './native-campaign';
import {
  NPC_BUILDINGS,
  TUTORIAL_CANNON_DAMAGE,
  validNpcBuilding,
  type NpcBuildingKind,
} from './npc-buildings';
import {
  freshCampaignLoot,
  campaignAmount,
  campaignResourceKeys,
  campaignResources,
  type CampaignLoot,
  type CampaignResources,
} from './campaign-loot';
import { concealedTesla, presentBuilding, targetableBuilding, revealTeslas } from './hidden-tesla';
import {
  emptyOres,
  oreCapacity,
  equipmentBonuses,
  validEquipmentKind,
  EQUIPMENT_LEVELS,
  EQUIPMENT_KEYS,
  ORE_KEYS,
  ORES,
  oreQuote,
  type KingEquipment,
  type Ores,
  type EquipmentKind,
} from './equipment';
import { startKingQuake, stepKingQuakes, type KingQuake } from './king-quake';
import { validDirection } from './air-control-stats';
import { validSkeletonMode, SKELETON_COFFIN_SECONDS, type SkeletonMode } from './skeleton-stats';
import { validXbowMode, type XbowMode, type XbowState } from './xbow-stats';
import { stepXbow } from './xbow';
import {
  stepDefenders,
  stepAttackerVsDefenders,
  hasDefenderCandidates,
  type DefenderFightTraits,
  type DefenderRoute,
  damageDefenders,
  preferredResource,
  type Defender,
} from './defenders';
import { primeDeathBomb, stepDeathBombs, bombTowerDeathDamage, type DeathBomb } from './bomb-tower';
import { wizardTowerProjectileTier } from './wizard-tower-stats';
import {
  stepSweepers,
  stepAirPush,
  recordSweeperDestroyed,
  type SweeperHistory,
  type AirGust,
  type SweeperState,
  type AirPush,
} from './air-sweeper';
import { isDefense } from './data';
import { BUILDING_COUNTS } from './tiers';
/** Weapon order for the home Spell Tower selector. */
const SPELL_TOWER_CYCLE = ['rage', 'poison', 'invisibility'] as const;
import { campCapacity } from './camp-stats';
import { spellFactoryCapacity, facilityProgression } from './facility-progression';
import {
  maxSpellLevelFor,
  spellProgression,
  LIGHTNING_STUN,
  freezeSeconds,
  cloneHousing,
  CLONE_LIFETIME,
  recallHousing,
  reviveFraction,
  REVIVE_RADIUS,
  RAGE_HERO_MULTIPLIER,
  SPELL_SPEED_SCALE,
} from './spell-progression';
import {
  startSpellAura,
  stepSpellAuras,
  untargetable,
  openBreaches,
  type AuraSpell,
} from './spell-effects';
import { prepareHealerTargets, stepHealer } from './healing';
import {
  MAP_SIZE,
  FULL_MAP_SIZE,
  battleMapSize,
  spellTargetInBounds,
  DEPLOY_MARGIN,
  BUILD_MIN,
  BUILD_MAX,
  type BattleMapSize,
} from './grid';
import { wallDestinations, wallMoveIssue, type WallMove } from './wall-movement';
import { wallRow, matchingWalls, type WallAxis, type WallResource } from './wall-selection';
import {
  OBSTACLES,
  OBSTACLE_GEMS,
  SHOVEL_LIMIT,
  SHOVEL_FULL,
  type StashedObstacle,
  GEM_BOX_PERIOD,
  initialObstacles,
  overlapsObstacle,
  initialObstacleGrowth,
  advanceObstacles,
  type ObstacleGrowth,
  type Obstacle,
} from './obstacles';
import { TROOP_UNLOCK, SPELL_UNLOCK, facilityLevel, spellFactory } from './army-unlocks';
import {
  PLACED_OBJECTS,
  bannerKey,
  BANNER_SIZE,
  type HeroBanner,
  DECORATION_TEXTS,
  decorationFootprints,
  insideMap,
  overlapsDecoration,
  ownedDecorations,
  type Decoration,
  type DecorationKind,
  type StashedDecorations,
} from './decorations';
import { villageObjectFootprints } from './village-objects';
import { SPARKY, awardStones, previousStones } from './sparky-stones';
import {
  GEM_TEXTS,
  isGemResource,
  packAmount,
  resourceGems,
  type GemResource,
  type TreasurePack,
} from './gem-costs';
import {
  REPLAY_VERSION,
  compatibleReplayVersion,
  REPLAY_LIMIT,
  MAX_REPLAY_STEPS,
  MAX_REPLAY_ACTIONS,
  MAX_REPLAY_STEPS_PER_UPDATE,
  MAX_REPLAY_UPDATE_MS,
  replayBattle,
  validateReplay,
  type ReplayData,
  type ReplayAction,
  type ReplayPlayback,
} from './replay';
import {
  HERO_ABILITY,
  heroStats,
  heroRecovery,
  type HeroProgress,
  type BattleHero,
} from './heroes';
import { beginLegacyAttackWindup, stepLegacyAttackWindup } from './native-legacy-attack-windup';
import {
  launchProjectile,
  stepProjectiles,
  type CombatProjectile,
  type Weapon,
} from './projectiles';
import { campaignBlueprint, CAMPAIGN_LAYOUTS } from './campaign';
import {
  armySpace,
  deployedCount,
  castCount,
  unitsThatFit,
  spellSpace,
  emptyArmy,
  emptySpells,
  defaultSpellLevels,
  expandArmyRoster,
  moveSlotEntries,
  type ArmyPreset,
  type PresetHero,
} from './army';
import { ARMY_RECIPE_TEXTS, armyRecipesFor } from './army-recipes';
import {
  PRACTICE_LEVELS,
  practiceLevelAt,
  superTrial,
  practiceUnitName,
  sameUnit,
  type PracticeStep,
  type PracticeUnit,
} from './practice-mode';
import { stepTraps, type TrapState } from './traps';
import { shrinkStepTime, type ShrinkStatus } from './shrink-trap';
import {
  BUILDINGS,
  TROOPS,
  unitSpace,
  SPELLS,
  TROOP_KEYS,
  SPELL_KEYS,
  RELEASED_SPELL_KEYS,
  MAX_TOWNHALL,
  CAMPAIGN,
  isSpellKind,
  spellStatsAt,
  maxTroopLevel,
  researchLevelForLab,
  defenseDamage,
  isResourceBuilding,
  isTrap,
  needsBuilder,
  gemCost,
  maxCountFor,
  maxLevelFor,
  producedResource,
  researchCost,
  researchSeconds,
  researchLaboratory,
  troopStatsAt,
  buildPrice,
  storageCapacity,
  townHallCapacity,
  buildingHp,
  upgradeCost,
  upgradeSeconds,
  type BuildingKind,
  type TroopKind,
  type UnitKind,
  type SpellKind,
  type LabKind,
  type Resource,
} from './data';
import {
  applyDeploymentAbilities,
  initialNativeState,
  nativeBehavior,
  resolveNativeDeath,
  resolveNativeImpact,
  statsFor,
  stepNativeBattle,
  stepNativeUnit,
  temporaryWallPass,
  type NativeUnitState,
  type NativeDeathBlast,
  type NativeChainHop,
  type NativeTroopContext,
  type NativePendingSpawn,
} from './native-troops';
import type { NativeSpellCast } from './native-spells';
import {
  buildingAttackIntervalScale,
  buildingDamageScale,
  buildingImmune,
  hurtUnit,
  unitDamageScale,
  unitEffects,
  unitFrozen,
  unitSpeedBonus,
  unitSpeedScale,
  type BuildingEffects,
} from './native-status';
import { applyDeploymentSpells, jumpWalls, castNativeSpell, nativeSpellCanStillFight } from './native-spells';
import {
  activeAsDefense,
  counterSpike,
  heroWakeSpace,
  nativeDefense,
  noteBuildingDamage,
  recordWakeSpace,
  resolveDefenseImpact,
  spellWakeSpace,
  stepNativeDefense,
  stepPiercingShots,
  troopWakeSpace,
  type NativeDefenseContext,
  type NativeDefenseState,
  type NativePiercingShot,
} from './native-defenses';
import { collectorStatus } from './collector-boost';
import { collectionQuote, storageFullMessage } from './collection';
import { buildingMaxHp, superchargeBonus, superchargeQuote } from './native-supercharge';
import {
  isCollector, produceCollector, productionSeconds,
} from './collector-production';
import {
  MERGED_KINDS,
  consumedByMerges,
  isMergedKind,
  gearUpQuote,
  isGearable,
  mergeInputs,
  mergeQuote,
  townHallMergeInputs,
  type MergedKind,
} from './native-merges';
import {
  isNativeDefenseKind,
  spellTowerModes,
  type GearMode,
  type SpellTowerMode,
} from './native-defense-stats';
import { alwaysVisibleTrap } from './native-traps';
import {
  HERO_KINDS,
  HERO_SOURCE,
  PET_DISPLAY,
  PET_KINDS,
  heroLevelCap as rosterLevelCap,
  heroSlots,
  heroUnlockHall,
  heroUnlockTownHall,
  heroUpgradeQuote,
  itemHero,
  itemLevelCap,
  itemName,
  itemMaxLevel,
  heroDefaultItems,
  itemRarity,
  itemUpgradeCost,
  petLevelCap,
  petMaxLevel,
  petUnlockHouse,
  petUpgradeQuote,
  validItem,
  type HeroKind,
  type PetKind,
} from './native-hero-data';
import petHouseData from '../../reference/hud/pet-house-19.json' with { type: 'json' };
import {
  gearFromLegacy,
  mergeLegacyEquipment,
  LEGACY_ITEM,
  unlockCommonItems,
  type HeroGear,
  type HeroRosterProgress,
  type PetProgress,
} from './native-hero-village';

/** Official wiki: Epic equipment from the Trader costs 1,500 gems. */
export const EPIC_ITEM_GEMS = 1500;
import {
  GUARDIAN_KINDS,
  GUARDIAN_NAMES,
  guardianUpgrade,
  guardianLevelFor,
  moveGuardians,
  trainingGuardian,
  finishGuardianLevel,
  stepGuardians,
  type GuardianKind,
} from './native-guardians';
/** Spells that can still destroy buildings or create attackers keep a version 45 battle open. */
const FIGHTING_SPELLS: readonly SpellKind[] = ['earthquake', 'skeleton', 'bat'];
import { SPELL_SOURCE } from './spell-progression';
import {
  isHeroUnitKind,
  isPetUnitKind,
  isSpawnKind,
  nativeUnitStats,
  spawnStatsAt,
} from './native-units';
import { spawnNativeUnit } from './native-troops';
import {
  isSplitHog,
  type DeployTroopKind,
  type SplitHogKind,
  type RecalledSplitTroop,
} from './recalled-split-troops';
import {
  heroOf,
  heroBattleUnitKind,
  heroAbilityReady,
  heroTroopStats,
  petOwner,
  petTroopStats,
  petUnitKind,
  type HeroSetup,
  type NativeBattleHero,
} from './native-heroes';
import { activateHero, refreshHeroPassives, stepHeroAbilities } from './native-hero-abilities';
import { stepSeekingShieldLaunches } from './native-seeking-shield';
import { initializePhoenix, stepPhoenix, hatchPhoenix, recallPhoenix } from './native-phoenix';
import { portalHaste, recallHealth, recordRecallEvent, type RecallEvent, type RecallStock } from './native-recall';
import { revivableHero, pendingHeroRevive, reviveTargetUnit } from './revive-targets';

/** What a Book finishes: a building's running upgrade, the research, a hero's or the pets'. */
export type BookTarget =
  { building: number } | { research: true } | { hero: HeroKind } | { pet: true };
/** What a Hammer upgrades. */
export type HammerTarget =
  { building: number } | { research: LabKind } | { hero: HeroKind } | { pet: PetKind };
export interface Building {
  /** Campaign-only identity; the kind remains a geometry/targeting archetype. */
  npc?: NpcBuildingKind;
  id: number;
  kind: BuildingKind;
  x: number;
  y: number;
  level: number;
  hp: number;
  maxHp: number;
  upgradeEnd?: number;
  /** Set alongside upgradeEnd so progress bars are exact for any timer length. */
  upgradeStart?: number;
  /** Actual resource debit of the running upgrade, kept across saves and timer boosts. */
  upgradePayment?: UpgradePayment;
  resourceBoostCanceledUntil?: number;
  /** Paid production boost on this producer, active from purchase until this deadline. */
  gemBoostUntil?: number;
  constructing?: boolean;
  stored: number;
  cooldown: number;
  /** Air Sweeper orientation in 45-degree map increments; absent means zero. */
  direction?: number;
  skeletonMode?: SkeletonMode;
  xbowMode?: XbowMode;
  infernoMode?: InfernoMode;
  /** Battle setup ammunition; omitted means full capacity. Not a home inventory. */
  infernoAmmo?: number;
  /** Campaign Spell Tower weapon selected by the source layout. */
  spellTowerWeapon?: SpellTowerWeapon;
  /** Spell Tower spell chosen by the owner; absent means the layout's weapon, then Rage. */
  spellMode?: SpellTowerMode;
  /** Multi-Gear Tower attack mode; absent means Long Range. */
  gearMode?: GearMode;
  /** Town Hall 17 Inferno Artillery weapon level; absent means 1. */
  weaponLevel?: number;
  /** A running builder job that improves the building without raising its level. */
  improving?: 'weapon' | 'gearup' | 'supercharge' | 'guardian' | 'module';
  /** Crafting Station: the Crafted Defense on the platform (absent while it stands empty). */
  crafted?: CraftedKind;
  /** Crafting Station: module levels of each Crafted Defense, kept when switching. */
  craftedModules?: Partial<Record<CraftedKind, ModuleLevels>>;
  /** Crafting Station: the module a running `improving: 'module'` job raises. */
  moduleUpgrade?: { kind: CraftedKind; module: number };
  /** Completed supercharges at the building's maximum level. */
  supercharge?: number;
  /** Selected defender for Town Hall 18 or the Guardian Shrine. */
  guardian?: GuardianKind;
  guardianLevel?: number;
  guardianRoster?: Record<GuardianKind, number>;
  guardianTraining?: GuardianKind;
  /** Geared-up Cannon, Archer Tower or Mortar: permanently uses the client Alt* attack. */
  geared?: true;
}
export interface QueueItem {
  kind: TroopKind;
  end: number;
}
export interface SpellQueueItem {
  kind: SpellKind;
  end: number;
}
export interface Layout {
  name: string;
  /** Finish later keeps modes and last coordinates, but these ids occupy no tiles. */
  unplaced?: readonly number[];
  slots: {
    id: number;
    x: number;
    y: number;
    direction?: number;
    skeletonMode?: SkeletonMode;
    xbowMode?: XbowMode;
    spellTowerWeapon?: SpellTowerWeapon;
    infernoMode?: InfernoMode;
    /** Active Spell Tower spell and Multi-Gear Tower mode (absent in older layouts). */
    spellMode?: SpellTowerMode;
    gearMode?: GearMode;
  }[];
}
export type Army = Record<TroopKind, number> & SquadStock;
export type SpellBook = Record<SpellKind, number>;
export interface BattleResult {
  /** Resources removed from the enemy that could not fit in home storages. */
  lostLoot?: CampaignResources;
  gold: number;
  elixir: number;
  dark?: number;
  trophies: number;
  stars: number;
  destruction: number;
}
/** Local result-screen receipt. The replay's numeric result and saved record schema stay independent. */
export interface BattleReceipt {
  recordId: number;
  at: number;
  trophiesBefore: number;
  trophiesAfter: number;
  xp: number;
  campaign?: { bestBefore: number; bestAfter: number; remaining: CampaignResources };
  leagueReward?: ReturnType<typeof winBonus>;
  drops?: SnackDrop[];
  bonus?: { locked: boolean; before: number; earned: number; after: number; readyAt: number; deposit?: StarBonusDeposit };
}
export interface RaidRecord {
  /** Historical storage receipt only. Older records lack this breakdown. */
  leagueReward?: BattleReceipt['leagueReward'];
  catalog?: CampaignCatalog;
  id: number;
  at: number;
  index: number;
  practice: boolean;
  /** A ladder match: the opponent's trophies and the stake (see ladder.ts). */
  ladder?: LadderMatch;
  duration: number;
  result: BattleResult;
  deployed: Army;
  spells: SpellBook;
  /** The King of a battle before the hero roster (older records of any hero read as the King). */
  hero?: { level: number; abilityUsed: boolean };
  /** Every hero deployed in a roster battle, in lineup order. */
  heroes?: RaidHero[];
  replay?: ReplayData;
  levels?: RaidLevels;
  /** Local Practice cargo remains part of its history even after replay retention expires. */
  practiceCargo?: SiegeCargoSetup;
  replayUnavailable?: 'limit';
}
export interface RaidHero {
  kind: HeroKind;
  level: number;
  abilityUsed: boolean;
}
export interface Save {
  chief?: ChiefIdentity;
  superBoosts?: Partial<Record<TroopKind, number>>;
  nativeCampaign?: NativeCampaignProgress;
  version: 4;
  mapUpgrade?: { moved: number };
  dark: number;
  king?: HeroProgress;
  /** Archer Queen, Minion Prince, Grand Warden, Royal Champion and Dragon Duke progress. */
  heroes?: Partial<Record<Exclude<HeroKind, 'king'>, HeroRosterProgress>>;
  /** Every owned hero item and each hero's two-item loadout (replaces `equipment`). */
  gear?: HeroGear;
  /** Pet levels, hero assignments and the running Pet House upgrade. */
  pets?: PetProgress;
  /** Heroes chosen for attacks, in slot order (limited by Hero Hall slots). */
  heroLineup?: HeroKind[];
  /** Once banners are placed, even an empty defense is independent of the attack roster. */
  bannerDefense?: true;
  equipment?: KingEquipment;
  ores?: Ores;
  /** Stars banked toward the daily Star Bonus, and when it may next be taken. */
  starBonus?: StarBonus;
  /** The Clan Castle's Treasury: Star Bonus loot waiting to be collected. */
  treasury?: Treasury;
  /** Missing only on saves from before the Fancy Shop. */
  sparkyStones?: number;
  gold: number;
  elixir: number;
  gems: number;
  trophies: number;
  xp: number;
  buildings: Building[];
  obstacles?: Obstacle[];
  stashedObstacles?: StashedObstacle[];
  obstacleGemIndex?: number;
  obstacleGrowth?: ObstacleGrowth;
  /** Placed decorations, and the bought ones held in the Shop; see decorations.ts. */
  decorations?: Decoration[];
  stashedDecorations?: StashedDecorations;
  stashedEffects?: Record<string, boolean[]>;
  /** Ladder matches played; seeds the next opponent. */
  ladderSeed?: number;
  /** Hero's Journey: tiers taken and the running Hero Quest. */
  journey?: JourneyState;
  /** Magic items held, by kind. */
  magicItems?: MagicItems;
  morsels?: MorselState;
  snacks?: SnackState;
  /** Running potions; see magic-items.ts. */
  boosts?: Boosts;
  /** This week's Trader purchases; see trader.ts. */
  trader?: TraderState;
  /** Starter Challenge progress and claimed tiers (Town Halls 2 to 6). */
  starter?: StarterState;
  /** Helper Hut helpers bought with gems; see helpers.ts. */
  helpers?: Helpers;
  prospector?: import('./prospector').ProspectorSeason;
  army: Army;
  queue: QueueItem[];
  spells: SpellBook;
  spellQueue: SpellQueueItem[];
  stars: number[];
  campaignLoot?: CampaignLoot;
  lastTick: number;
  /**
   * Storage commit counter, higher on every write. Loading prefers the store holding the higher
   * revision: `lastTick` follows the economy clock and can tie between an old and a new write.
   */
  saveRevision?: number;
  nextId: number;
  tutorial: boolean;
  /** The opening Goblin raid on this village has been watched (or skipped). */
  goblinRaidSeen?: boolean;
  /** New guided villages only. Older villages keep their existing coach and army. */
  openingMissions?: true;
  openingStep?: number;
  /** The package points to the Builder menu after the first Hall upgrade. */
  builderHint?: true;
  starterHint?: 'launcher' | 'rewards';
  openingCredit?: { gold?: number; elixir?: number };
  firstName?: string;
  /** Retired local quests; kept so older saves still load. */
  claimedQuests?: string[];
  achievements?: AchievementState;
  squadLevels?: SquadLevels;
  troopLevels?: Record<TroopKind, number>;
  spellLevels?: Record<SpellKind, number>;
  research?: { kind: LabKind; end: number };
  wardenMode?: 'ground' | 'air';
  lastArmy?: Army;
  lastSpells?: SpellBook;
  layouts?: Layout[];
  /** Break ties between identical slots across reloads. */
  activeLayout?: number;
  /** A named draft writes back to its slot. Other editor sessions edit the village directly. */
  editorSlot?: number;
  /** While editing, buildings hold the draft. Cancel restores these slots only. */
  editorOrigin?: Layout['slots'];
  /** Unplaced buildings retain their last coordinates, which no longer occupy tiles. */
  editorStored?: readonly number[];
  armyPresets?: (ArmyPreset | null)[];
  practiceDefense?: PracticeDefense;
  raidLog?: RaidRecord[];
  settings: {
    sound: boolean;
    music: boolean;
    reducedMotion: boolean;
    /** Disable automatic Hero abilities on lethal damage. Absent means automatic. */
    manualHeroAbilities?: boolean;
    /** Use a second row in the live attack tray. Older saves keep a single row. */
    twoRowDeployment?: boolean;
    /** Live card size as a percentage. Missing means normal size. */
    deploymentSize?: number;
    /** Effects channel volume, 0–1; absent keeps the original full effects mix. */
    effectsVolume?: number;
    /** Music channel volume, 0–1; absent keeps the original half-volume mix. */
    musicVolume?: number;
    /** Live attack speed (1×, 2× or 4×); absent means 1×. Replays keep their own speed. */
    battleSpeed?: BattleSpeed;
    battleFastForward?: boolean;
    screenShake?: boolean;
    hideBattleDecorations?: boolean;
    /** Full motion although the operating system asks to reduce it (an explicit override). */
    fullMotion?: boolean;
    /** Battery saver: 30 FPS in play and at most 2× canvas density; absent means off. */
    batterySaver?: boolean;
    /** Collapse the home roster to its Army button. Deployment keeps the full tray. */
    compactVillage?: boolean;
    /** Vibration on phones that support it; absent means on. */
    haptics?: boolean;
  };
  stats: {
    /** Campaign raids completed, whatever their result. */
    raids: number;
    /** Campaign raids that earned at least one star. */
    wins?: number;
    destroyed: number;
    collected: number;
    built?: number;
    trained?: number;
  };
}
export interface Unit {
  squad?: SquadCommand;
  squadMember?: true;
  id: number;
  kind: UnitKind;
  /** Explicit level for units without an army research entry (spawned units). */
  level?: number;
  /** Native roster state created only by version 45+ battles. */
  native?: NativeUnitState;
  /** Housing override for summons whose source value changed between clients. */
  housing?: number;
  /** Legacy battles mark the King; version 46 battles name the hero kind. */
  hero?: HeroKind;
  summoned?: boolean;
  spawnedAt?: number;
  rageUntil?: number;
  spellRageUntil?: number;
  /** Set only by the Invisibility Spell, so a battle without one is byte-identical. */
  invisibleUntil?: number;
  /** Set only on a Clone Spell copy: the moment it fades, whether or not it has fought. */
  fadesAt?: number;
  healTarget?: number;
  defenderTarget?: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  cooldown: number;
  target: number | null;
  path: { x: number; y: number }[];
  pathAt: number;
  attacking: boolean;
  /** Set once a destroyed troop has resolved its death effect. */
  spent?: boolean;
  /** Simulation time of defeat, retained when reconstructing a battle for display. */
  defeatedAt?: number;
  ejected?: boolean;
  springUntil?: number;
  airPush?: AirPush;
  shrink?: ShrinkStatus;
  /** Status applied by late single-player campaign families. */
  late?: LateUnitState;
}
export interface Aura {
  kind: SpellKind;
  x: number;
  y: number;
  end: number;
  start: number;
  pulses: number;
}
export interface MortarShell {
  sourceId: number;
  fromX: number;
  fromY: number;
  x: number;
  y: number;
  launched: number;
  impact: number;
  damage: number;
  radius: number;
}
export interface Battle {
  /** Set only on a real raid that started with boosted setups. Replays carry levels directly. */
  usesMorsel?: boolean;
  /** Checkpoint settlement and actual settlement must open the same packs. */
  packRolls?: Record<Pack, number>;
  bake?: Snack;
  pancakes?: boolean;
  /** Version 248: the attacking player disabled automatic Hero abilities at entry. */
  manualHeroAbilities?: true;
  /** Version 45+: native troop abilities, spawned units, statuses and delayed death effects. */
  nativeRoster?: true;
  nativeContentExpansion?: true;
  /** Version 57: offensive full freezes also stop the repairing Defending Builder. */
  nativeBuilderFreeze?: true;
  /** Version 58: native Lightning pulses reset Defending Builder repair targets. */
  nativeBuilderLightning?: true;
  /** Version 59: offensive poison clouds slow Defending Builder movement and repairs. */
  nativeBuilderPoison?: true;
  /** Version 60: defending heroes use signed poison slows and source hero damage scaling. */
  nativeDefendingHeroPoison?: true;
  /** Version 61: native poison slows garrison and Skeleton Trap defender action timers. */
  nativeDefenderPoison?: true;
  /** Version 62: overlapping poison clouds share the strongest defender damage cap. */
  nativeDefenderPoisonOverlap?: true;
  /** Version 63: overdue poison pulses cannot rewind the shared damage allowance clock. */
  nativePoisonClock?: true;
  /** Version 64: idle garrison troops leave active offensive poison clouds. */
  nativePoisonAvoidance?: true;
  /** Version 65: idle heroes and Skeleton Trap defenders avoid Poison clouds too. */
  nativeIdlePoisonAvoidance?: true;
  /** Version 66: overdue defensive Poison pulses cannot rewind the shared damage clock. */
  nativeAttackerPoisonClock?: true;
  /** Version 67: native spell Poison movement modifiers use the client hero multiplier. */
  nativeHeroPoisonSpeed?: true;
  /** Version 68: full native freezes carry a distinct visual deadline on defenders. */
  nativeDefenderFreezeCue?: true;
  /** Version 250: a Freeze on a waiting Guardian delays its launch. */
  nativeGuardianActivationFreeze?: true;
  /** Version 308 uses the version 19 Logger displacement. */
  nativeLoggerPushback?: true;
  /** Version 320 keeps the Smasher's enrage trigger on the Town Hall after the move. */
  nativeSmasherTownHall?: true;
  /** Version 309 uses package 19.32.20 character attributes and summons. */
  nativeTroopBalance19?: true;
  /** Version 334 applies the package damage threshold to earlier Yeti tiers too. */
  nativeMiteDamage19?: true;
  /** Version 335 detects active untargetable allies for same-altitude rage. */
  nativeRageProximity?: true;
  /** Version 336 honors PickNewTargetAfterPushback on landing. */
  nativePushRetarget?: true;
  /** Version 337 keeps posted heroes on their attack cadence while idle or returning. */
  nativeHeroGuard?: true;
  /** Version 310 uses the revised Bat Spell counts at levels 6–8. */
  nativeBatSwarm19?: true;
  /** Version 69: penetrating equipment damages each spawned defender directly once. */
  nativeEquipmentDashHits?: true;
  /** Version 69: defending heroes act only for the unfrozen/unstunned part of a step. */
  nativeDefendingHeroStunTime?: true;
  /** Version 70: offensive spell pulses honor defender immunities, hero scaling and spawn time. */
  nativeDefenderSpellRules?: true;
  /** Version 71: native projectiles carry frost-on-hit values, including hero equipment. */
  nativeProjectileFrost?: true;
  /** Version 72: cumulative Monolith Arrow housing, independent of losses and Recall. */
  nativeMonolithHousing?: number;
  /** Version 73: attacking Headhunters prioritize Heroes, multiply their hits and jump walls. */
  nativeHeadhunterHeroRules?: true;
  /** Version 74: Headhunter shots against defenders use their native card and flight speed. */
  nativeHeadhunterCards?: true;
  /** Version 75: visual scatter does not move non-strike spell areas away from their center. */
  nativeSpellAreaCenters?: true;
  /** Version 76: Headhunter and Poison Lizard projectile hits poison defending units. */
  nativeAttackerHitPoison?: true;
  /** Version 77: native ranged frost applies to defending troops, Heroes and Guardians. */
  nativeDefenderFrost?: true;
  /** Version 78: Royal Champion Haste overrides combat intervals with passive speed applied. */
  nativeChampionHaste?: true;
  /** Version 285: Haste Vial retains a valid target on Hidden Tesla reveal. */
  nativeChampionHasteTargetLock?: true;
  /** Version 79: equipped Hero life steal heals once after a completed attack. */
  nativeHeroLifeSteal?: true;
  /** Version 80: Invisibility Vial adds its captured flat bonus to the Queen's ordinary shots. */
  nativeQueenVialDamage?: true;
  /** Version 81: Royal Champion charged spears retain range, damage, splash and hit counts. */
  nativeChampionRocketSpears?: true;
  /** Version 82: Noble Iron grants the Prince's finite charged attacks on first deployment. */
  nativePrinceNobleIron?: true;
  /** Version 82: Recall preserves remaining finite-hit Hero attack effects. */
  nativeChargedHeroRecall?: true;
  /** Version 83: Stick Horse starts on deployment and controls King's attacks and routing. */
  nativeKingStickHorse?: true;
  /** Version 84: passive equipment attack speed preserves Hero damage per hit. */
  nativeHeroPassiveSpeedDamage?: true;
  /** Version 85: Giant Gauntlet melee hits damage nearby ground units and buildings. */
  nativeKingGauntletSplash?: true;
  /** Version 86: all native source jumpers retain wall bypass while chasing defenders. */
  nativeSourceJumperChase?: true;
  /** Version 87: burrowers pursue defenders underground and surface before striking. */
  nativeUndergroundDefenderChase?: true;
  /** Version 88: Heroes use source projectile/direct-hit shapes against defenders. */
  nativeHeroDefenderAttacks?: true;
  /** Version 89: Monolith Arrow captures its target-max-HP bonus against defenders. */
  nativeMonolithDefenderDamage?: true;
  /** Version 90: Diggy stuns a defense on emergence and burrows on leaving building range. */
  nativeDiggySurfaceStun?: true;
  nativeDiggyDefenderStun?: true;
  /** Version 91: Diggy follows its living Hero's eligible target, including Walls. */
  nativeDiggyMasterTarget?: true;
  /** Version 92: Invisibility conceals offensive building targets and defending units. */
  nativeInvisibilityTargets?: true;
  /** Version 93: source Rage coverage, movement, healing and independent boost expiries. */
  nativeRageRules?: true;
  /** Version 275: Haste’s reduced speed column applies to heroes, regardless of troop targeting. */
  nativeHasteTroopSpeed?: true;
  /** Version 94: per-target native troop damage stages against buildings and defenders. */
  nativeTroopDamageRamp?: true;
  /** Version 95: Phoenix waits as an Egg and grants its Hero one temporary revival. */
  nativePhoenixResurrection?: true;
  /** Version 95: pets, including the waiting Egg, cannot be duplicated by Clone. */
  nativePetCloneImmunity?: true;
  /** Version 96: waiting/recalled allies and native healing immunity share eligibility rules. */
  nativeFriendlyEligibility?: true;
  nativeDefenderQuakeFalloff?: true;
  /** Replays before version 305 retain the original equipment balance. */
  equipmentVersion?: import('./equipment-profile').EquipmentVersion;
  /** Version 97: Mighty Yak uses its source BoostSelf once when its own Hero falls. */
  nativeYakMasterRage?: true;
  /** Version 98: Healer pulses capture their source level's Hero healing ratio. */
  nativeHealerHeroScaling?: true;
  /** Version 99: Unicorn binds to its living Hero and uses single-target support rules. */
  nativeUnicornController?: true;
  /** Version 255: Spirit Walk runs on the Fox’s own clock. */
  nativeSpiritFox?: true;
  /** Version 256: Angry Jelly grants its assigned hero temporary defense preference. */
  nativeJellyBrainwash?: true;
  /** Version 257: Jelly rides its hero, shoots defenses and ignores incoming attacks. */
  nativeJellyAttachment?: true;
  /** Version 258: Town Hall death splash also damages concealed attackers. */
  nativeTownHallDeathSplash?: true;
  /** Version 259: the Giga poison clouds use their explicit Hero movement modifier. */
  nativeTownHallHeroPoison?: true;
  /** Version 260: Goblin Freeze Traps respect attacker trap-trigger eligibility. */
  nativeFreezeTrapTriggerRules?: true;
  /** Version 261: legacy Goblin projectiles respect native damage protection. */
  nativeLateProjectileProtection?: true;
  /** Version 262: siege machines route against walls even during a Jump Spell. */
  nativeJumpSiegeImmunity?: true;
  /** Version 263: Wall Breakers choose breaches on routes opened by Jump. */
  nativeJumpWallBreakerTargets?: true;
  /** Version 290: Siege wall bonuses do not make walls preferred movement targets. */
  nativeSiegeWallDamageOnly?: true;
  /** Version 264: campaign Eagle Artillery counts each deployed roster hero once. */
  nativeEagleHeroHousing?: true;
  /** Replay 338 fixes squad stock, defense housing and pending revival. */
  nativeDeploymentAccounting?: true;
  nativeSquadRecall?: true;
  /** Version 265: recalled troops keep their campaign Eagle deployment weight. */
  nativeEagleRecallHousing?: true;
  /** Version 266: a Greedy Raven stays on the field when its Hero is recalled. */
  nativeIndependentRavenRecall?: true;
  /** Version 267: the Grand Warden needs his source group weight before following allies. */
  nativeWardenGroupThreshold?: true;
  /** Version 268: Fired Firespitter projectiles can still strike concealed attackers. */
  nativeFirespitterConcealedImpact?: true;
  /** Version 269: a Healer locks onto the closest eligible ally regardless of HP. */
  nativeHealerNearestTarget?: true;
  independentIceBlockShield?: true;
  overgrowthRevealsTesla?: true;
  angrySpellEligibility?: true;
  /** Version 100: native healing resolves through source projectile travel and chain hops. */
  nativeHealingProjectiles?: true;
  nativeHealingTotem?: true;
  /** Version 278: Invisibility can conceal a summoned Totem. */
  nativeInvisibilityTotem?: true;
  /** Version 279: Warden LavaLoon bomb impacts trigger their source Pup spell. */
  nativeLavaloonBombPups?: true;
  /** Version 280: Action Figure deploys its distinct Giant Giant. */
  nativeActionFigureSummon?: true;
  /** Version 281: Giant Giant rages once after the source damage threshold. */
  nativeGiantGiantRage?: true;
  /** Version 282: Healer Puppet places its summons behind the Queen. */
  nativeHealerPuppetFormation?: true;
  /** Version 283: Magic Mirror rear and Henchmen Puppet forward formations. */
  nativeEquipmentFormation?: true;
  /** Version 284: Magic Mirror summons expire after their granted ability duration. */
  nativeMagicMirrorExpiry?: true;
  nativeTotemTroopHealingImmunity?: true;
  /** Version 101: ground healing units follow allies around buildings, crossing jumpable walls. */
  nativeHealerRoutes?: true;
  /** Version 102: Sneezy spawns without attacking until its Hero falls, and pauses to sneeze. */
  nativeSneezyController?: true;
  /** Version 103: a recalled pet retains the same logical ownership of living/queued summons. */
  nativePetSummonRecall?: true;
  /** Version 104: Frosty summons source Frostmites with a single-use area frost jump. */
  nativeFrostmites?: true;
  /** Version 105: Yetimite and Firemite defender attacks retain their one-use ballistic bodies. */
  nativeSingleUseMiteJumps?: true;
  /** Version 106: activated native weapons count for preferred targets and damage. */
  nativeActivatedPreference?: true;
  /** Version 288: native troop targeting recognizes ready Campaign NPC weapons. */
  nativeLateDefensePreference?: true;
  /** Version 107: source Electromite chain lightning, building damage and one-use cast. */
  nativeElectromites?: true;
  /** Version 108: source Meteor Golem throws split against defenders and retain clone lifetimes. */
  nativeMeteorThrows?: true;
  nativeMeteorThrowAnger?: true;
  nativeMeteorMergeAnger?: true;
  /** Version 109: Electro Dragon source charge, mixed-target lightning and captured effects. */
  nativeElectroDragon?: true;
  /** Version 110: Super Wizard branches once from the primary to nine secondary targets. */
  nativeSuperWizard?: true;
  /** Version 111: source straight arrows hit each crossed enemy once at its arrival time. */
  nativeArcherPiercing?: true;
  /** Version 112: deterministic chain distances and rooted secondary-hop absorption. */
  nativeChainGeometry?: true;
  /** Version 113: captured roots select original grow, deployed and retract presentation. */
  nativeOvergrowthPresentation?: true;
  /** Version 114: original Overgrowth bottle/field and audio survive the live pulse record. */
  nativeOvergrowthCastPresentation?: true;
  nativeOvergrowthCasts?: NativeSpellCast[];
  /** Version 115: original Freeze cast art and audio survive the one-pulse live record. */
  nativeFreezeCastPresentation?: true;
  nativeFreezeCasts?: NativeSpellCast[];
  /** Version 116+: source spell names whose cast presentation is captured in this recording. */
  nativeSpellArt?: readonly string[];
  /** Version 118: static spell particle exports scale their animated descendants. */
  nativeSpellEffectTimelines?: true;
  /** Version 122: primary Recall transitions retain their actual positions for source presentation. */
  nativeRecallPresentation?: true;
  nativeRecallEvents?: RecallEvent[];
  /** Version 123: direct Revive controls retain the selected Hero in portable commands. */
  nativeReviveTargets?: true;
  /** Version 130: Warden Fireball uses its original flight and captured area damage. */
  nativeWardenFireball?: true;
  /** Version 131: Queen Giant Arrow uses source piercing damage and a fixed copied heading. */
  nativeGiantArrow?: true;
  /** Version 132: a live Giant Arrow can sustain an Invisibility Spell Tower trigger. */
  nativeGiantArrowConstructs?: true;
  /** Version 133: source distinct-target Frost Flakes and full on-impact freezes. */
  nativeFrostFlake?: true;
  nativeFrostFlakeCasts?: import('./native-frost-flake').FrostFlakeCast[];
  nativeSpikyBall?: true;
  nativeSpikyBallCasts?: import('./native-spiky-ball').SpikyBallCast[];
  nativeDarkOrb?: true;
  nativeDarkOrbs?: import('./native-dark-orb').DarkOrbShot[];
  nativeSeekingShield?: true;
  nativeSeekingShieldCasts?: import('./native-seeking-shield').SeekingShieldCast[];
  /** Version 137: moving equipment targets retain fixed-step aims for original trail births. */
  nativeEquipmentFlightHistory?: true;
  /** Version 138: Revive and Phoenix restart passive equipment auras on the same body. */
  nativeHeroAuraRevival?: true;
  /** Version 139: passive self-regeneration cannot bank ticks through death or Recall. */
  nativeHeroRegeneration?: true;
  /** Version 140: capture Electro Boots' original passive activation at each aura origin. */
  nativeElectroBootsPresentation?: true;
  nativeElectroBootsActivations?: import('./native-electro-boots').ElectroBootsActivation[];
  /** Version 141: Meteor Staff selects visible defenses, with ordinary-building fallback. */
  nativeMeteorStaffTargeting?: true;
  /** Version 289: the Meteor Staff includes ready Campaign weapons in its Defense pool. */
  nativeMeteorStaffArmedCampaignTargets?: true;
  /** Shared defender damage protections: Castle setups from version 143; Ghost Traps from 147. */
  nativeGarrisonDamage?: true;
  nativeWitchSummonTargetEligibility?: true;
  /** Version 143: Revenge Deck responds to individual direct hits with per-attacker cooldowns. */
  nativeRevengeDeck?: true;
  /** Version 144: Snake Bracelet retains cumulative damage through Recall body replacement. */
  nativeSnakeBraceletRecall?: true;
  /** Version 145: recalled normal/Super Yetis retain damage progress and remaining mite stock. */
  nativeYetiRecall?: true;
  /** Version 146: later garrison defenders play source-bound primary and chain samples. */
  nativeGarrisonSounds?: true;
  /** Version 148: recalled Witch/Super Witch casters retain their summon ownership and cadence. */
  nativeWitchRecall?: true;
  /** Version 253: regular Witch waves include their wind-up within the summon interval. */
  nativeWitchSummonCadence?: true;
  /** Version 149: deployed Furnace, Siege Barracks and Druid age from their actual birth. */
  nativeLifecycleBirth?: true;
  /** Version 150: Furnace's fixed degeneration consumes live life-aura health first. */
  nativeFurnaceAuraDecay?: true;
  /** Version 151: Furnace's finite release directions do not depend on host trig rounding. */
  nativeFurnaceSpawnGeometry?: true;
  /** Version 152: defending PEKKA/Valkyrie use split windup and recovery timing. */
  nativeGarrisonMeleeTiming?: true;
  /** Version 153: split-family retargeting spends each recovery tick only once. */
  nativeGarrisonRecovery?: true;
  /** Version 154: defending Electro Dragons play the original charge sample on active time. */
  nativeGarrisonPreAttack?: true;
  /** Version 155: defending Bowler windups play original throw takes. */
  nativeGarrisonBowlerPreAttack?: true;
  /** Version 156: attacking Bowler windup/recovery starts at engagement and uses active time. */
  nativeBowlerWindup?: true;
  /** Version 157: native defender-targeted boulders and fixed source-radius bounce landings. */
  nativeBowlerBoulders?: true;
  /** Version 158: source bounce/shatter cues retain exact resolved impact clocks. */
  nativeBowlerImpactSounds?: true;
  /** Version 159: original attacking Bowler windups follow active wall time and retain released tails. */
  nativeBowlerPreAttack?: true;
  /** Version 160: defending Bowler boulders bind source bounce/shatter cues to retained impacts. */
  nativeGarrisonBowlerImpacts?: true;
  /** Version 161: source boulder impact phases and retained attacker flights for seeks. */
  nativeBowlerImpactArt?: true;
  /** Version 162: attacking Golem/Golemite use source split windup and recovery. */
  nativeGolemWindup?: true;
  /** Version 163: Bowler defender-pursuit walls use the native windup/boulder release. */
  nativeBowlerWallWindup?: true;
  /** Version 164: legacy-path PEKKA attacks use source split windup/recovery. */
  nativePekkaWindup?: true;
  /** Version 165: Valkyrie family split clocks and self-centered defender sweeps. */
  nativeValkyrieWindup?: true;
  /** Version 166: Witch family source windup on both ground and air targets. */
  nativeWitchWindup?: true;
  /** Version 167: bounded Witch flight snapshots reconstruct original trail tails after seeks. */
  nativeWitchFlightArt?: true;
  nativeWitchFlights?: CombatProjectile[];
  /** Version 168: original Witch launch/impact cues survive seeks, independently of view history. */
  nativeWitchSounds?: true;
  /** Version 169: Hound parents use source attack phases and Lava Hound projectiles. */
  nativeHoundWindup?: true;
  /** Version 170: seeded Hound death positions do not depend on host trigonometry. */
  nativeHoundSpawnGeometry?: true;
  /** Version 171: Giant/Super Giant use source split windup and recovery. */
  nativeGiantWindup?: true;
  /** Version 172: Ice Golem source attack phases and defender frost on direct contact. */
  nativeIceGolemWindup?: true;
  /** Version 173: Root Rider source split attack phases, independent of her wall aura. */
  nativeRootRiderWindup?: true;
  /** Version 174: Electro Titan uses source whip phases against ground and air targets. */
  nativeElectroTitanWindup?: true;
  /** Version 175: Yeti/Super Yeti use source claw windups without changing mite stocks. */
  nativeYetiWindup?: true;
  /** Version 176: Super Hog Rider defeats release the Hog and a source-timed flying Rider. */
  nativeSuperHogSplit?: true;
  nativeSuperHogFlights?: CombatProjectile[];
  /** Version 177: Hog family and Puppet summons use source melee windups. */
  nativeHogWindup?: true;
  /** Version 178: ordinary Miners surface for source windup/recovery before direct hits. */
  nativeMinerWindup?: true;
  /** Version 179: recalled Super Hog halves return as separate raid-only reserves. */
  nativeSplitRecall?: true;
  recalledSplits?: Partial<Record<SplitHogKind, RecalledSplitTroop[]>>;
  /** Version 180: Apprentice Warden source charge and ground/air projectile release. */
  nativeApprenticeWindup?: true;
  /** Version 181: Headhunter source charge, retaining hero priority and native poisoned cards. */
  nativeHeadhunterWindup?: true;
  /** Version 182: Siege Barracks uses the fixed source P.E.K.K.A/Wizard roster at every tier. */
  nativeSiegeBarracksTroops?: true;
  /** Version 183: Thrower honors its explicit source windup/recovery and defender projectile. */
  nativeThrowerWindup?: true;
  /** Version 184: Dragon Rider source charges with native flying defender projectiles. */
  nativeDragonRiderWindup?: true;
  /** Version 185: Rocket Balloon source phases and self-centered ground defender blasts. */
  nativeRocketBalloonWindup?: true;
  /** Version 186: Baby Dragon phases, Tantrum rate and native same-layer defender splash. */
  nativeBabyDragonWindup?: true;
  /** Version 187: Super Minion's eight offensive Long Shots and shared source charges. */
  nativeSuperMinionLongShots?: true;
  /** Version 188: ordinary Minion source charges and native flying defender shots. */
  nativeMinionWindup?: true;
  /** Version 189: ordinary Dragon source charges and immediate same-layer flame splash. */
  nativeDragonWindup?: true;
  /** Version 190: Balloon source phases, self-centered bombing and delayed crash damage. */
  nativeBalloonWindup?: true;
  /** Version 191: ordinary and Puppet Archers share source charges and native arrows. */
  nativeArcherWindup?: true;
  /** Version 192: ordinary and King Puppet Barbarians share the source melee charge. */
  nativeBarbarianWindup?: true;
  /** Version 193: ordinary Goblin source melee charge, preserving resource preference and bonus. */
  nativeGoblinWindup?: true;
  /** The campaign Goblin Castle is an NPC bunker, unlike the Resource-class Clan Castle. */
  nativeGoblinCastleClass?: true;
  /** Version 194: ordinary and Siege Barracks Wizards use source charges and fixed-aim fireballs. */
  nativeWizardWindup?: true;
  /** Version 195: Super Barbarian charges after engagement while its deployment Rage keeps its own clock. */
  nativeSuperBarbarianWindup?: true;
  /** Version 196: Sneaky Goblin charges independently of deployment invisibility. */
  nativeSneakyGoblinWindup?: true;
  nativeSneakyGoblinDeploymentClock?: true;
  nativeRocketBalloonDeploymentClock?: true;
  /** Version 197: carried Angry Spell discards pending troop charges when forcing defense selection. */
  nativeAngryChargeReset?: true;
  /** Version 198: Super Archer charges before releasing its existing piercing arrow. */
  nativeSuperArcherWindup?: true;
  /** Version 199: Super Wizard charges and recovers around its existing Chain Magic cast. */
  nativeSuperWizardWindup?: true;
  /** Version 200: source Super Wizard pre-attack audio follows its shared charge clock. */
  nativeSuperWizardPreAttack?: true;
  /** Version 201: Super Bowler charges before its original three-bounce ground projectile. */
  nativeSuperBowlerWindup?: true;
  /** Version 202: source Super Bowler preparation samples share active charge audio. */
  nativeSuperBowlerPreAttack?: true;
  /** Version 208: Super Miner uses its source quarter-second charge and repeat clock. */
  nativeSuperMinerWindup?: true;
  /** Version 209: preserve source beam cadence remainders across active samples. */
  nativeInfernoDragonCadence?: true;
  /** Version 210: friendly healing casts spend their source charge and recovery. */
  nativeHealerWindup?: true;
  /** Version 211: Druid friendly casts spend their source charge and recovery. */
  nativeDruidWindup?: true;
  /** Version 212: Druid Bears spend their source melee charge after reaching a target. */
  nativeBearWindup?: true;
  /** Version 213: Witch Skeletons and Super Witch Big Boys spend source melee phases. */
  nativeWitchSummonWindup?: true;
  /** Version 214: Hound Pups spend their source charge before releasing a projectile. */
  nativeHoundPupWindup?: true;
  /** Version 215: Sneezy's Boogers spend source charge before direct ground/air hits. */
  nativeBoogerWindup?: true;
  /** Version 216: render physical contact before a phased attack starts its next charge. */
  nativeAttackContactPose?: true;
  /** Version 217: spell-created Bats spend source melee charge and recovery. */
  nativeSpellSummonGarrisonImmunity?: true;
  nativeTotemGarrisonImmunity?: true;
  nativeGarrisonReleaseEligibility?: true;
  nativeSpellBatWindup?: true;
  /** Version 218: both Skeleton Spell bodies spend source melee phases. */
  nativeSpellSkeletonWindup?: true;
  /** Version 219: Ruin Witch Knights charge before direct ground melee hits. */
  nativeRuinKnightWindup?: true;
  /** Version 220: Ruin Witch selects visible rubble reachable without breaking walls. */
  nativeRuinWitchRubbleRoutes?: true;
  /** Version 221: attacking Super Dragons emit source ten-flame bursts. */
  nativeSuperDragonBurst?: true;
  /** Version 222: Stone Slammer attack phases and its secondary ground blast. */
  nativeStoneSlammerAttacks?: true;
  /** Version 223: Troop Launcher reinforces eligible friendly groups. */
  nativeTroopLauncherFriendly?: true;
  /** Version 224: finite, physical rolling logs and the separate nearby blast. */
  nativeLogLauncherPiercing?: true;
  nativeRollingLogs?: RollingLogShot[];
  /** Version 225: Battle Drill surfacing destroys nearby Walls separately from its stun. */
  nativeDrillSurfaceWalls?: true;
  /** Version 226: Flame Flinger burn pulses honor their flat-damage Wall preference. */
  nativeFlameFlingerWallPulse?: true;
  /** Version 227: overlapping Flame Flinger pools share building poison damage. */
  nativeFlameFlingerBurnOverlap?: true;
  nativeFlameFlingerGroundPoison?: true;
  /** Version 228: charged three-projectile Flame Flinger bursts. */
  nativeFlameFlingerBursts?: true;
  /** Version 229: Wall Wrecker source ram windup and recovery. */
  nativeWallWreckerWindup?: true;
  /** Version 230: surfaced Battle Drill attack windup and recovery. */
  nativeBattleDrillWindup?: true;
  /** Version 231: moving-fire siege cooldowns pause during native Freeze/stun. */
  nativeMovingSiegeFreezeClock?: true;
  /** Version 232: a deployed siege can use its source manual self-destruct. */
  nativeSiegeManualRelease?: true;
  /** Version 276: Battle Blimp releases at the Town Hall footprint. */
  nativeBlimpObjectiveRelease?: true;
  /** Version 277: Wall Wrecker releases on reaching the Town Hall footprint. */
  nativeWreckerObjectiveRelease?: true;
  /** Version 237: source Spring Trap pet damage uses the recovered integer percentage. */
  nativeSpringPetDamage?: true;
  /** Version 238: source ejection immunity and siege reduction in native home Spring Traps. */
  nativeSpringEjection?: true;
  exactCampaignDestruction?: true;
  nativeCampaignSpellTowerTotemImmunity?: true;
  nativeSeekingMineAirSieges?: true;
  nativeAirBombFixedAim?: true;
  nativeAirBombSplashEligibility?: true;
  /** Version 251: a Home Bomb can splash ground units that cannot trigger it. */
  nativeBombSplashEligibility?: true;
  /** Version 252: a Home Giant Bomb can splash ground units that cannot trigger it. */
  nativeGiantBombSplashEligibility?: true;
  nativeCampaignBombPushback?: true;
  nativeCampaignGiantBombPushback?: true;
  /** Version239: source Seeking Shield/Spiky Ball bounce stop counters hold movement. */
  nativeProjectileBouncePause?: true;
  /** Version 207: source demolition contact cues reconstruct and cover the death tone. */
  nativeWallBreakerSounds?: true;
  /** Version 206: both Wall Breaker contact splashes include ground defenders. */
  nativeWallBreakerSplash?: true;
  /** Version 206: ordinary Wall Breaker uses source charge, reach and separate blast geometry. */
  nativeWallBreakerWindup?: true;
  /** Version 205: Super Wall Breaker spends its fresh source charge after reaching range. */
  nativeSuperWallBreakerWindup?: true;
  /** Version 204: Super Wall Breaker death blasts resolve after attacks with Wall preference. */
  nativeSuperWallBreakerDeath?: true;
  /** Version 203: source sounds for the two bounces and final Super Bowler landing. */
  nativeSuperBowlerImpactSounds?: true;
  nativeSuperBowlerImpacts?: {
    id: string;
    sourceId: number;
    level: number;
    bounce: number;
    at: number;
  }[];
  nativeWitchShots?: {
    id: string;
    sourceId: number;
    kind: 'witch' | 'superwitch';
    level: number;
    launched: number;
    hitAt?: number;
  }[];
  nativeBowlerFlights?: CombatProjectile[];
  nativeBowlerImpacts?: {
    id: string;
    sourceId: number;
    level: number;
    bounce: number;
    at: number;
  }[];
  nativeGiantArrows?: import('./native-giant-arrow').GiantArrowShot[];
  nativeFireballs?: CombatProjectile[];
  /** Version 119: source graphics-only pulse scatter reconstructs from resolved cast hits. */
  nativeSpellPulsePresentation?: true;
  nativeSpellCastHistory?: NativeSpellCast[];
  nativeOvergrowthRoots?: OvergrowthRoot[];
  nativeArcherShots?: ArcherPiercingShot[];
  nativeSuperWizardBranches?: SuperWizardBranch[];
  nativeSuperWizardZaps?: SuperWizardZap[];
  nativeElectroDragonArcs?: ElectroDragonArc[];
  nativeElectroDragonZaps?: ElectroDragonZap[];
  /** Captured throw packets retained for original art and sound through replay seeks. */
  nativeMeteorFlights?: CombatProjectile[];
  nativeElectromiteArcs?: ElectromiteArc[];
  nativeElectromiteZaps?: ElectromiteZap[];
  /** Recent detached troop stage effects; presentation only, retired deterministically. */
  infernoDragonTransitions?: InfernoDragonTransition[];
  /** Version 53: passive hero auras and Royal Rampage. */
  nativeHeroPassives?: true;
  /** Version 54: crowd separation moves a unit at most SEPARATION_TILES_PER_SECOND. */
  separationCap?: true;
  /**
   * Version 54: once nothing is left to deploy, summoned units alone cannot hold a battle
   * open after STALLED_BATTLE_SECONDS without damage to a building or defender.
   */
  stalledSupportEnds?: true;
  /**
   * Version 54: fallen units and skeletons drop their route waypoints. Nothing reads them, but
   * archived battle-state hashes include them, so older versions keep them.
   */
  dropFallenPaths?: true;
  /** Version 54: last time a structure or defender lost hit points, and their total then. */
  progressAt?: number;
  progressHp?: number;
  /** Practice-only payload, consumed by the casualty pass for its deployed carrier. */
  siegeCargo?: { troops: readonly SiegeCargoEntry[]; carrierId?: number; released?: true };
  siegeDeployed?: boolean;
  nativeSpells?: NativeSpellCast[];
  nativeSpellSequence?: number;
  nativeDeaths?: NativeDeathBlast[];
  nativeChains?: NativeChainHop[];
  buildingEffects?: Record<number, BuildingEffects>;
  /** Scheduled unit arrivals (Ruin Knights, thrown Meteormites). */
  nativePendingSpawns?: NativePendingSpawn[];
  /** Destroyed buildings whose rubble a Ruin Witch has already vacuumed. */
  consumedRubble?: number[];
  /** Active Jump Spell wall set signature; a change forces ground troops to re-route. */
  jumpSignature?: string;
  jumpVersion?: number;
  /** Town Hall 11-18 defense weapon state, keyed by building id. */
  nativeDefenses?: Record<number, NativeDefenseState>;
  /** Cumulative activation housing after each deployment (Eagle Artillery, Builder's Huts). */
  nativeDeployments?: { at: number; space: number }[];
  /** Firespitter balls in flight. */
  nativePiercing?: NativePiercingShot[];
  nativeShotSequence?: number;
  /** Guardian defenders have been placed for this battle. */
  guardiansPlaced?: true;
  /** Version 46+: the complete hero roster with equipment and pets. */
  nativeHeroRoster?: true;
  nativeHeroes?: NativeBattleHero[];
  /** Town Hall level of the attacker, for hero scaling. */
  townhall?: number;
  /** Health of recalled troops waiting in the deployment bar, first recalled first redeployed. */
  recalledHp?: Partial<Record<TroopKind, RecallStock[]>>;
  /** Version 145: counters in the same FIFO order as each troop kind's recalledHp queue. */
  recalledYeti?: Partial<
    Record<'yeti' | 'superyeti', { damageTaken: number; damageSpawns: number }[]>
  >;
  /** Version 148: one caster record per matching recalledHp entry, first recalled first returned. */
  recalledWitches?: Partial<
    Record<
      'witch' | 'superwitch',
      {
        summonerId: number;
        summonAt?: number;
        summoned?: number;
      }[]
    >
  >;
  catalog?: CampaignCatalog;
  /** Explicit battle bounds; absent on historical recordings and home battles. */
  boardSize?: BattleMapSize;
  /** Version 331. Only cast centers can extend past the edge. */
  spellCastMargin?: number;
  /** Version 332. New deployments can receive an ongoing spell between pulses. */
  applyActiveSpellsOnDeploy?: true;
  scenery?: CampaignScenery[];
  heroBanners?: HeroBanner[];
  squadLevels?: SquadLevels;
  troopLevels?: Army;
  spellLevels?: SpellBook;
  index: number;
  practice: boolean;
  tutorialGoblins?: true;
  /** A ladder match against a native layout: timed, trophies at stake, no loot. */
  ladder?: LadderMatch;
  /** A Practice Mode level: fought with the army it provides, not the player's own. */
  fixedArmy?: boolean;
  /** Interactive Playground. Ids are local and never advance the home save. */
  trial?: { kind: TroopKind; lineup: readonly PracticeUnit[]; nextId: number };
  squadSerial?: number;
  squadArrivals?: SquadArrival[];
  carriedArmy: Army;
  buildings: Building[];
  units: Unit[];
  remaining: Army;
  spells: SpellBook;
  /** What the raid started with, so emptied slots stay in place. */
  carried: SpellBook;
  auras: Aura[];
  shells: MortarShell[];
  /** Only version-34 playback uses the original fixed Mortar flight. */
  legacyMortarFlight?: true;
  mortars?: Record<number, MortarAttackState>;
  /** Versions 34–35 retain fixed-deadline normal Cannon shots at the previous speed. */
  legacyCannonFlight?: true;
  cannons?: Record<number, CannonAttackState>;
  /** Version 41+ tower arrows travel at source speed while tracking the original target. */
  nativeArcherTowers?: true;
  archerTowerWindups?: Record<number, ArcherTowerWindup>;
  /** Latest actual release per tower; bounded presentation history for version 41+. */
  archerTowerShots?: Record<number, { at: number; x: number; y: number }>;
  archerTowerDestructions?: Record<number, { at: number; x: number; y: number; level: number }>;
  archerTowerReleases?: { id: number; level: number; at: number }[];
  archerTowerHits?: {
    id: string;
    sourceId: number;
    level: number;
    at: number;
    x: number;
    y: number;
    air: boolean;
  }[];
  projectiles?: CombatProjectile[];
  defenseTargets: Record<number, number>;
  defenseStuns: Record<number, number>;
  traps: Record<number, TrapState>;
  gusts?: AirGust[];
  sweepers?: Record<number, SweeperState>;
  airSweepers?: Record<number, SweeperHistory>;
  xbows?: Record<number, XbowState>;
  infernos?: Record<number, InfernoBattleState>;
  nativeInfernoAmmo?: true;
  nativeIceBlockBuildingImmunity?: true;
  nativeRecallPetCapacity?: true;
  nativeCampaignScattershotConcealment?: true;
  nativeLessonGearedDefenses?: true;
  nativeCampaignInfernoProtection?: true;
  /** Original Drill destruction presentation, enabled by replay version 40. */
  drillDestructions?: Record<number, { at: number; x: number; y: number; level: number }>;
  /** Battle-only timestamp for the Dark Elixir Storage's destruction art. */
  darkStorageDestroyedAt?: Record<number, number>;
  teslas?: Record<number, TeslaAttackState>;
  bombTowers?: Record<number, BombTowerAttackState>;
  wizardTowers?: Record<number, WizardTowerAttackState>;
  /** Reveal time in battle seconds. Never persisted in the home village. */
  revealedTeslas?: Record<number, number>;
  deathBombs?: Record<number, DeathBomb>;
  defenders?: Defender[];
  garrisons?: GarrisonState[];
  /** Late single-player campaign family state (version 44+). */
  late?: LateBattleState;
  /** Version 44+ native campaign battles use the client's sub-tile building collision. */
  nativeSubtiles?: true;
  hero?: BattleHero;
  kingQuakes?: KingQuake[];
  /** Peak live Ladder stars before the Starter Challenge deadline. */
  timedStarterStars?: number;
  elapsed: number;
  /** Practice countdown. Campaign scouting has no deadline. */
  prep: number;
  started: boolean;
  finished: boolean;
  destruction: number;
  stars: number;
  loot: CampaignResources;
  /** Enemy inventory at entry, independent of the home village and future raids. */
  availableLoot?: CampaignResources;
  /** Removed from enemy inventory, including any overflow. */
  lootTaken?: CampaignResources;
  /** Raid-capped storage headroom, preserved in recorded attacks. */
  lootRoom?: CampaignResources;
  result?: BattleResult;
  seed: number;
}
export type FX = {
  type:
    | 'hit'
    | 'destroy'
    | 'projectile'
    | 'impact'
    | 'archertower-pickup'
    | 'archertower-place'
    | 'archertower-cancel'
    | 'darkdrill-pickup'
    | 'darkdrill-place'
    | 'darkdrill-cancel'
    | 'cannon-pickup'
    | 'cannon-place'
    | 'cannon-cancel'
    | 'xbow-pickup'
    | 'xbow-place'
    | 'xbow-cancel'
    | 'xbow-mode'
    | 'mortar-fire'
    | 'mortar-pickup'
    | 'mortar-place'
    | 'mortar-cancel'
    | 'collect'
    | 'spawn'
    | 'recall-unit'
    | 'upgrade'
    | 'spell'
    | 'blast'
    | 'breath'
    | 'trap'
    | 'spring'
    | 'gust'
    | 'airsweeper-pickup'
    | 'airsweeper-place'
    | 'airsweeper-cancel'
    | 'tesla-reveal'
    | 'tesla-zap'
    | 'tesla-pickup'
    | 'tesla-place'
    | 'tesla-cancel'
    | 'bombtower-pickup'
    | 'bombtower-place'
    | 'bombtower-cancel'
    | 'wizardtower-pickup'
    | 'wizardtower-place'
    | 'wizardtower-cancel'
    | 'seekingairmine-pickup'
    | 'seekingairmine-place'
    | 'seekingairmine-cancel'
    | 'spell-native'
    | 'defense-zap'
    | 'quake';
  x: number;
  y: number;
  toX?: number;
  toY?: number;
  color?: number;
  resource?: Resource;
  text?: string;
  spell?: SpellKind;
  radius?: number;
  /** An `upgrade` effect's finished building, or the gems a cleared obstacle paid. */
  building?: BuildingKind;
  gems?: number;
  /** An `upgrade` effect for a finished hero upgrade or research, at its hall or laboratory. */
  finished?: 'hero' | 'research';
  /** Presentation only: weapon identity and the source/target entities. */
  weapon?: Weapon;
  projectileId?: string;
  /** Presentation only: a captured equipment activation can replace authored feedback. */
  abilityCastId?: string;
  /** Version 165: a self-centered Valkyrie sweep also owns one melee attack/impact cue. */
  nativeValkyrieSweep?: true;
  sourceId?: number;
  targetId?: number;
  targetBuilding?: boolean;
  targetDefender?: boolean;
  /** Friendly native healing retains its caster identity through death, Recall and evolution. */
  targetFriendly?: true;
  /** Scheduled source-packet time; older events use the current simulation sample. */
  at?: number;
  sourceKind?: UnitKind;
  sourceLevel?: number;
  projectileBounce?: number;
  sourceDefender?: boolean;
  /** Marks either end of a projectile as airborne so the scene can lift it. */
  fromAir?: boolean;
  toAir?: boolean;
  /** A landmark loss — the Town Hall — worth shaking the screen for. */
  major?: boolean;
};
export const PREP_SECONDS = attackControls.prepSeconds;
export const BATTLE_SECONDS = attackControls.battleSeconds;
// Exact cardinal offsets keep a four-troop burst on the outermost legal
// line. cos(3π/2) can otherwise move x = 1 just outside the battlefield.
const RAPID_OFFSETS = [[0, 0.55], [-0.55, 0], [0, -0.55]] as const;
export const DEPLOYMENT_BOUNDARY_WARNING = attackControls.labels.INVALID_PLACEMENT;
export const SPELL_BOUNDARY_WARNING = `Cast within ${attackControls.spellCastMargin} tiles of the battlefield.`;
/** The opening Goblin raid: how many goblins, and the step its recording advances by. */
export const GOBLIN_RAID_SIZE = openingRaid.count;
const GOBLIN_RAID_TICK = 0.05;
// Portable saves accept both device ranges. Resizing never rewrites the preference.
const { deploymentSize } = hudSettings;
export const DEPLOYMENT_SIZE = {
  ...deploymentSize,
  min: Math.min(deploymentSize.phone.min, deploymentSize.tablet.min),
  max: Math.max(deploymentSize.phone.max, deploymentSize.tablet.max),
  normal: 100,
} as const;

export const BATTLE_SPEEDS = [1, 2, 4] as const;
export type BattleSpeed = (typeof BATTLE_SPEEDS)[number];
export const nextBattleSpeed = (speed: BattleSpeed) =>
  BATTLE_SPEEDS[(BATTLE_SPEEDS.indexOf(speed) + 1) % BATTLE_SPEEDS.length];
/** Practice and ladder matches scout for 30 seconds and fight for three minutes. */
/** The longest a Practice guide waits for a building to fall, in battle seconds. */
const GUIDE_WAIT_LIMIT = 60;
export const timedBattle = (b: { practice: boolean; ladder?: LadderMatch }) =>
  b.practice || !!b.ladder;
/** One refused action, including its original identity and eligibility guard. */
export interface ShortfallRequest {
  resource: GemResource;
  cost: number;
  retry: () => unknown;
  recheck?: () => string | null;
  subject?: string;
}
export interface ShortfallReviewed {
  request: ShortfallRequest;
  missing: number;
  gems: number;
}
// Research and Laboratory tiers are fixed for this client version.
const superTownHalls = new Map<TroopKind, number>();

export class GameModel {
  state: Save;
  battle: Battle | null = null;
  replay: ReplayPlayback | null = null;
  /** True while the replay on screen is the opening Goblin raid. */
  goblinRaid = false;
  private recording: ReplayData | null = null;
  private recordingLimitReached = false;
  private recordBattles = true;
  // Only an isolated, locally generated demonstration can have scripted spawns.
  private demo?: ReplayPlayback['preview'];
  private pendingWave = false;
  /** Keep display receipts outside the deterministic combat object and persisted saves. */
  private battleReceipts = new WeakMap<Battle, BattleReceipt>();
  private battleCargoSetups = new WeakMap<Battle, SiegeCargoSetup>();
  get battleReceipt() {
    return this.battle ? this.battleReceipts.get(this.battle) : undefined;
  }
  private replayRunner: GameModel | null = null;
  private replayData: ReplayData | null = null;
  private replayFirstActionTime: number | null = null;
  get replayFirstDeploymentTime() {
    return this.replayData ? this.replayFirstActionTime : null;
  }
  private replayStep = 0;
  private replayAction = 0;
  private replayBudget = 0;
  private replaySeekPaused = true;
  private replayKeyframes: {
    time: number;
    step: number;
    action: number;
    battle: Battle;
    nextId: number;
    jumpWalls?: ReadonlySet<number>;
  }[] = [];
  private selection: number | null = null;
  private wallGroup: number[] = [];
  wallMove: WallMove | null = null;
  wallAxis: WallAxis | null = null;
  get selected() {
    return this.selection;
  }
  chargeSelection: 'pick' | ChargeTarget | null = null;
  set selected(value: number | null) {
    this.chargeSelection = null;
    this.selection = value;
    this.decorationSelection = null;
    this.wallMove = null;
    this.wallGroup = [];
    this.wallAxis = null;
  }
  placement: BuildingKind | null = null;
  /**
   * A price the village could not pay that the client offers to complete with gems: the
   * resource, the whole price and the action to retry once bought. The HUD asks first.
   */
  shortfall: ShortfallRequest | null = null;
  /** This session's actual final grant, for a pass that was open at Town Hall 7. */
  starterFinalGrants: StarterGrant[] | null = null;
  moving: number | null = null;
  /** The obstacle a Shovel made movable that is being moved, if any. */
  movingObstacle: number | null = null;
  /** The decoration being placed (bought, taken from the stash, or moved), if any. */
  decorationPlacement: DecorationKind | null = null;
  movingDecoration: number | null = null;
  private decorationSelection: number | null = null;
  activeHero = false;
  /** Version 46 battles select which hero the next deployment places. */
  activeHeroKind: HeroKind | null = null;
  private initialTroop: DeployTroopKind = 'swordsman';
  private troopSelection?: DeployTroopKind | SquadKind;
  get activeSquad() {
    return isSquad(this.troopSelection) ? this.troopSelection : undefined;
  }
  selectSquad(kind: SquadKind) {
    if (this.replay || !this.battle || this.battle.finished || !isSquad(kind) || !this.battle.remaining[kind])
      return false;
    this.activeSpell = null;
    this.activeHero = false;
    this.activeHeroKind = null;
    this.troopSelection = kind;
    return true;
  }
  get activeTroop() {
    return this.troopSelection && !isSquad(this.troopSelection) ? this.troopSelection : this.initialTroop;
  }
  set activeTroop(kind: DeployTroopKind) {
    this.troopSelection = kind;
  }
  get troopSelected() {
    return this.troopSelection !== undefined && !this.activeSquad;
  }
  get deploymentSelected() {
    return !!this.activeSquad || this.troopSelected || !!this.activeSpell || !!this.activeHeroKind || this.activeHero;
  }
  /** Cancel selection without committing a raid. A guide owns its required deployment choice. */
  clearScoutingSelection() {
    if (
      !this.battle ||
      this.battle.started ||
      this.battle.finished ||
      this.replay ||
      this.practiceGuide
    )
      return false;
    this.troopSelection = undefined;
    this.activeSpell = null;
    this.activeHero = false;
    this.activeHeroKind = null;
    return true;
  }
  /** When set, tapping the battlefield casts this spell instead of deploying. */
  activeSpell: SpellKind | null = null;
  /**
   * Practice Mode's step-by-step guide for the open battle, on a level's first attempt (see
   * docs/PRACTICE-MODE.md). It lives beside the battle, not in it: a frozen moment is simply not
   * simulated, so the recording holds what was fought.
   */
  practiceGuide: {
    steps: readonly PracticeStep[];
    index: number;
    /** Units of the step's kind deployed during the step. */
    placed: number;
    /** Battle seconds spent in the step. */
    elapsed: number;
    /**
     * Where the step's unit goes: the client's spot, or the deployable tile nearest it (some
     * spots lie past this game's 48-tile board or inside its red boundary).
     */
    spot?: { x: number; y: number };
  } | null = null;
  editing = false;
  private editorView: 'normal' | 'walls' | 'scout' | 'gaps' = 'normal';
  private editorBoundary?: EditorBoundary;
  editPhotoMode = false;
  moveAll: { dx: number; dy: number; buildings: Building[]; issue: string } | null = null;
  get editScoutView() {
    return this.editorView === 'scout' || this.editorView === 'gaps';
  }
  get editWallsOnly() {
    return this.editorView === 'walls';
  }
  get editCheckGaps() {
    return this.editorView === 'gaps';
  }
  get scoutBoundary() {
    return (this.editorBoundary ??= new EditorBoundary()).read(this.buildings);
  }
  private resetEditorViews() {
    this.editErase = false;
    this.editorView = 'normal';
    this.editorBoundary = undefined;
    this.editPhotoMode = false;
    this.moveAll = null;
  }
  private undoStack: EditorStep[] = [];
  private redoStack: EditorStep[] = [];
  /** True after the current drag first moves a building. */
  private dragOpen = false;
  private draggedBuilding: number | null = null;
  private dragGesture = false;
  private dragOrigin: { x: number; y: number; size: number } | null = null;
  private dragBlocked = false;
  dragSwapTarget: number | null = null;
  private dragTarget: {
    id: number;
    x: number;
    y: number;
    size: number;
    issue: 'hud' | 'edge' | 'occupied' | null;
  } | null = null;
  get editDragPreview() {
    return this.dragTarget;
  }
  get editHistory() {
    return { undo: this.undoStack.length, redo: this.redoStack.length };
  }
  get holdingBuildingForEdit() {
    return this.dragGesture;
  }
  get hasBuildingDrag() {
    return this.dragOrigin !== null;
  }
  get activeDragId() {
    return this.draggedBuilding;
  }
  onChange = (_passive = false) => {};
  onEffect = (_fx: FX) => {};
  onToast = (_message: string, _step?: PracticeStep) => {};
  onBattlePlacement: (spell?: SpellKind) => void = () => {};
  revision = 0;
  clock = Date.now();
  constructor(saved?: Save, now = Date.now()) {
    this.state = saved ?? initialSave(now);
    this.initializeVillage(now);
  }
  /** Startup, replacement and undo must all apply the same legacy defaults before ticking. */
  initializeVillage(now = Date.now()) {
    if (this.state.editorOrigin) this.resumeEditor();
    expandArmyRoster(this.state);
    this.migrateLegacyEquipment();
    // Saves from before victories were counted apart from attempts: every village holding a
    // star was won at least once, the closest lower bound the save can support.
    this.state.stats.wins ??= [
      ...this.state.stars,
      ...(this.state.nativeCampaign?.stars ?? []),
    ].filter((stars) => stars > 0).length;
    this.state.dark ??= 0;
    this.tick(now);
    if (this.state.openingStep || this.state.openingCredit) advanceOpening(this);
  }
  /** The operating system asks for reduced motion. Set by the page; never saved. */
  systemReducedMotion = false;
  /**
   * Reduced motion as every presentation layer applies it: the player's own switch, or the
   * system preference unless the player has explicitly asked for full motion.
   */
  get reducedMotion() {
    const s = this.state.settings;
    return s.reducedMotion || (this.systemReducedMotion && !s.fullMotion);
  }
  get screenShake() {
    return this.state.settings.screenShake !== false && !this.reducedMotion;
  }
  get battleFastForward() {
    return this.state.settings.battleFastForward !== false;
  }
  toggleHaptics() {
    this.toggleDefaultOnSetting('haptics');
  }
  /** Keep existing saves and the initial web behavior when a switch is absent. */
  toggleDefaultOnSetting(key: 'haptics' | 'battleFastForward' | 'screenShake' | 'hideBattleDecorations') {
    const s = this.state.settings;
    if (s[key] === false) delete s[key];
    else s[key] = false;
    this.changed();
  }
  /** The Battery saver switch; off is stored as absent. */
  toggleBatterySaver() {
    const s = this.state.settings;
    if (s.batterySaver) delete s.batterySaver;
    else s.batterySaver = true;
    this.changed();
  }
  /** The Reduced motion switch: flips the effective value, overriding the system if needed. */
  toggleReducedMotion() {
    const s = this.state.settings;
    if (this.reducedMotion) {
      s.reducedMotion = false;
      if (this.systemReducedMotion) s.fullMotion = true;
    } else {
      s.reducedMotion = true;
      delete s.fullMotion;
    }
    this.changed();
  }
  /** Slider input already patched its DOM. Include it in autosave without rebuilding the dialog. */
  settingAdjusted() {
    this.structuralRevision++;
    this.changed(true);
  }
  changed(passive = false) {
    if (!passive && this.state.starterHint && this.townhallLevel >= STARTER_END_TOWN_HALL)
      delete this.state.starterHint;
    if (!passive && this.state.builderHint && this.townhallLevel >= openingRaid.builderHint.retireAt)
      delete this.state.builderHint;
    if (!passive && (this.state.openingStep || this.state.openingCredit)) advanceOpening(this);
    this.revision++;
    if (!passive) this.structuralRevision++;
    // A covered magic-item action publishes its final state after consuming the item.
    if (!this.itemCoversCost) this.onChange(passive);
  }
  /**
   * Counts non-passive changes only. Collector ticks bump `revision` every second, which used
   * to drive a full save (stringify plus two storage writes) every five seconds at home; a save
   * made for passive drift buys nothing, since production is recomputed from `lastTick` on load.
   */
  structuralRevision = 0;
  notify(message: string) {
    this.onToast(message);
  }
  /**
   * Refuses a price the village lacks. While the price fits the storages the client offers the
   * missing amount for gems, then retries; otherwise (and for gem prices) it only says so.
   */
  private lacking(
    resource: string,
    cost: number,
    message: string,
    retry: () => unknown,
    recheck?: () => string | null,
    subject?: string,
  ) {
    if (!this.battle && isGemResource(resource) && cost <= this.resourceCap(resource)) {
      this.shortfall = { resource, cost, retry, recheck, subject };
      this.changed();
    } else this.notify(message);
  }
  /** The open offer, priced now: what is still missing and the gems it costs. */
  get shortfallOffer() {
    const s = this.shortfall;
    if (!s) return null;
    const missing = Math.max(0, s.cost - this.state[s.resource]);
    return { resource: s.resource, cost: s.cost, missing, gems: resourceGems(s.resource, missing) };
  }
  /** Non-payment blockers are checked both in the dialog and immediately before retry. */
  get shortfallIssue(): string | null {
    const offer = this.shortfallOffer;
    if (!offer || !this.shortfall) return 'No resource offer is available.';
    if (this.battle) return 'Return to your village to continue.';
    if (offer.missing > 0 && offer.cost > this.resourceCap(offer.resource))
      return 'Your storages cannot hold the full cost anymore.';
    return this.shortfall.recheck?.() ?? null;
  }
  /** Buys only the reviewed shortfall, then retries the original action. */
  buyShortfall(reviewed?: ShortfallReviewed) {
    const offer = this.shortfallOffer,
      pending = this.shortfall;
    if (!offer || !pending) return false;
    if (reviewed && reviewed.request !== pending) {
      this.notify('The original request has changed. Return to review it again.');
      return false;
    }
    const issue = this.shortfallIssue;
    if (issue) {
      this.shortfall = null;
      this.notify(issue);
      this.changed();
      return false;
    }
    if (reviewed && (reviewed.missing !== offer.missing || reviewed.gems !== offer.gems)) {
      this.notify('The resource quote changed. Review the current amount before continuing.');
      return false;
    }
    if (this.state.gems < offer.gems) {
      if (!reviewed) this.shortfall = null;
      this.notify(`${GEM_TEXTS.notEnoughGems}.`);
      this.changed();
      return false;
    }
    this.shortfall = null;
    this.state.gems -= offer.gems;
    this.state[offer.resource] += offer.missing;
    pending.retry();
    this.changed();
    return true;
  }
  /** A Treasure pack priced now: what it adds, its gems and why it cannot be bought, if so. */
  resourcePack(resource: GemResource, share: TreasurePack['share'], capacity = this.resourceCap(resource)) {
    const amount = packAmount(share, this.state[resource], capacity),
      gems = resourceGems(resource, amount);
    const issue = this.battle
      ? 'Return home to buy resources.'
      : !amount
        ? GEM_TEXTS.packLocked
        : this.state.gems < gems
          ? GEM_TEXTS.notEnoughGems
          : null;
    return { amount, gems, issue };
  }
  /** The fixed pack stays locked. A smaller fill requires separate, explicit approval. */
  treasureOffer(resource: GemResource, share: TreasurePack['share'], capacity = this.resourceCap(resource)) {
    const fixed = this.resourcePack(resource, share, capacity);
    const fillInstead = !fixed.amount && share !== 100 && capacity - this.state[resource] >= 1;
    const quote = fillInstead ? this.resourcePack(resource, 100, capacity) : fixed;
    return { quote, capacity, fillInstead };
  }
  /** Buys a Treasure pack with gems. */
  buyResourcePack(
    resource: GemResource,
    share: TreasurePack['share'],
    reviewed?: { amount: number; gems: number; fillInstead?: boolean },
  ) {
    const { quote: pack, fillInstead } = this.treasureOffer(resource, share);
    if (fillInstead !== !!reviewed?.fillInstead) {
      this.notify('The Treasure quote changed. Review the current pack before buying.');
      return false;
    }
    if (pack.issue) {
      this.notify(pack.issue);
      return false;
    }
    if (reviewed && (reviewed.amount !== pack.amount || reviewed.gems !== pack.gems)) {
      this.notify('The Treasure quote changed. Review the current pack before buying.');
      return false;
    }
    this.state.gems -= pack.gems;
    this.state[resource] += pack.amount;
    this.notify(`+${pack.amount.toLocaleString()} ${GEM_TEXTS[resource]}`);
    this.changed();
    return true;
  }
  dismissShortfall() {
    if (!this.shortfall) return;
    this.shortfall = null;
    this.changed();
  }
  get obstacles() {
    return this.state.obstacles ?? [];
  }
  get selectedObstacle() {
    return !this.battle && this.selected !== null && this.selected < 0
      ? this.obstacles.find((o) => o.id === -this.selected!)
      : undefined;
  }
  removeObstacle(id: number) {
    if (this.battle) return false;
    const o = this.obstacles.find((o) => o.id === id);
    if (!o || o.removeEnd) return false;
    const d = OBSTACLES[o.kind];
    if (this.state[d.resource] < d.cost) {
      const movable = o.movable;
      const kind = o.kind;
      this.lacking(
        d.resource,
        d.cost,
        `Not enough ${d.resource}.`,
        () => this.removeObstacle(id),
        () =>
          this.obstacles.find((obstacle) => obstacle.id === id) !== o || o.removeEnd ||
          o.movable !== movable || o.kind !== kind
            ? 'This obstacle is no longer available to clear.'
            : null,
        `Clear ${d.name}`,
      );
      return false;
    }
    this.state[d.resource] -= d.cost;
    o.removeStart = this.clock;
    o.removeEnd = this.clock + d.seconds * 1000;
    this.notify(`Clearing ${d.name.toLowerCase()} — ${formatTime(d.seconds)}.`);
    this.changed();
    return true;
  }
  cancelObstacleRemoval(id: number) {
    if (this.battle) return false;
    const o = this.obstacles.find((o) => o.id === id);
    if (!o?.removeEnd) return false;
    const d = OBSTACLES[o.kind];
    this.state[d.resource] += d.cost;
    delete o.removeEnd;
    delete o.removeStart;
    this.notify(`Removal canceled. ${d.cost.toLocaleString()} ${d.resource} refunded.`);
    this.changed();
    return true;
  }
  finishObstacleRemoval(id: number) {
    if (this.battle) return false;
    const o = this.obstacles.find((o) => o.id === id);
    if (!o?.removeEnd) return false;
    const cost = this.finishCost({ upgradeEnd: o.removeEnd });
    if (this.state.gems < cost) {
      this.notify('Not enough gems.');
      return false;
    }
    this.state.gems -= cost;
    o.removeEnd = this.clock;
    this.tick(this.clock);
    return true;
  }
  // ------------------------------------------------------------------ decorations
  get bannerSlots() {
    return this.townhallLevel >= 7 ? this.heroSlotCount : 0;
  }
  get heroBanners() {
    return this.decorations.filter(d => PLACED_OBJECTS[d.kind].defender);
  }
  canAssignBanner(hero: HeroKind, replace?: number) {
    const posts = this.heroBanners;
    if (this.battle || this.editing || !this.heroUnlocked(hero) || !this.heroProgress(hero))
      return false;
    if (replace !== undefined && !posts.some(d => d.id === replace)) return false;
    return posts.filter(d => d.id !== replace).length < this.bannerSlots &&
      !posts.some(d => d.kind === bannerKey(hero));
  }
  reassignBanner(id: number, hero: HeroKind) {
    const post = this.heroBanners.find(d => d.id === id);
    if (!post || !this.canAssignBanner(hero, id)) return false;
    post.kind = bannerKey(hero);
    this.changed();
    return true;
  }
  get decorations() {
    return this.state.decorations ?? [];
  }
  get stashedDecorations(): StashedDecorations {
    return this.state.stashedDecorations ?? {};
  }
  get selectedDecoration() {
    return this.battle || this.decorationSelection === null
      ? undefined
      : this.decorations.find((d) => d.id === this.decorationSelection);
  }
  selectDecoration(id: number | null) {
    this.selected = null;
    this.decorationSelection = id;
    this.changed();
  }
  beginChargeEffect() {
    if (this.battle || this.editing) return false;
    if (!availableTargets(this).length) {
      this.notify(hasStashedTarget(this.state) ? SPARKY.texts.stashed : SPARKY.texts.empty);
      return false;
    }
    if ((this.state.sparkyStones ?? 0) < SPARKY.effectCost) {
      this.notify(SPARKY.texts.short);
      return false;
    }
    this.cancel();
    this.chargeSelection = 'pick';
    this.changed();
    return true;
  }
  private chargeSelected(key: number) {
    return key > 0 ? this.selectedDecoration?.id === key : this.selected === key;
  }
  reviewChargeEffect(key: number) {
    if (this.battle || this.editing || (this.chargeSelection !== 'pick' && !this.chargeSelected(key)))
      return false;
    const target = availableTargets(this).find(t => t.key === key);
    if (!target) return false;
    if (key > 0) this.selectDecoration(key);
    else this.selected = key;
    this.chargeSelection = target;
    this.changed();
    return true;
  }
  confirmChargeEffect(key: number) {
    const review = this.chargeSelection;
    if (!review || review === 'pick' || review.key !== key || this.battle || this.editing ||
        !this.chargeSelected(key)) return false;
    const target = availableTargets(this).find(t => t.key === key);
    if (!target || target.item !== review.item || target.def !== review.def) return false;
    const balance = this.state.sparkyStones ?? 0;
    if (balance < SPARKY.effectCost) {
      this.notify(SPARKY.texts.short);
      return false;
    }
    this.state.sparkyStones = balance - SPARKY.effectCost;
    target.item.chargeEffect = true;
    this.chargeSelection = null;
    this.changed();
    return true;
  }
  toggleChargeEffect(key: number) {
    if (this.battle || this.editing || !this.chargeSelected(key)) return false;
    const target = chargeTargets(this).find(t => t.key === key);
    if (!target || target.item.chargeEffect === undefined) return false;
    target.item.chargeEffect = !target.item.chargeEffect;
    this.changed();
    return true;
  }
  /** Placed and stashed together, as the Shop counts them. */
  decorationCount(kind: DecorationKind) {
    return ownedDecorations(this.decorations, this.stashedDecorations, kind);
  }
  /** Whether a square of tiles reaches under the Trader's camp or the Super Troop building. */
  overlapsVillageObject(x: number, y: number, size: number) {
    return villageObjectFootprints(this.townhallLevel).some(
      (o) => x < o.x + o.size && x + size > o.x && y < o.y + o.size && y + size > o.y,
    );
  }
  private coversHomeTile(x: number, y: number, size: number) {
    return this.state.editorSlot !== undefined && this.editorTiles.some(
      (b) => x < b.x + b.size && x + size > b.x && y < b.y + b.size && y + size > b.y,
    );
  }
  canPlaceDecoration(kind: DecorationKind, x: number, y: number, ignore?: number) {
    const size = PLACED_OBJECTS[kind].size;
    return (
      insideMap(kind, x, y) &&
      !overlapsObstacle(this.obstacles, x, y, size) &&
      !overlapsDecoration(this.decorations, x, y, size, ignore) &&
      !this.coversHomeTile(x, y, size) &&
      !this.overlapsVillageObject(x, y, size) &&
      !this.state.buildings.some(
        (b) =>
          x < b.x + BUILDINGS[b.kind].size &&
          x + size > b.x &&
          y < b.y + BUILDINGS[b.kind].size &&
          y + size > b.y,
      )
    );
  }
  /** Picks a decoration up from the Shop: a stashed one for free, else a new one to buy. */
  beginDecoration(kind: DecorationKind): void {
    if (this.battle || !Object.hasOwn(PLACED_OBJECTS, kind)) return;
    const d = PLACED_OBJECTS[kind];
    if (d.defender && !this.canAssignBanner(d.defender)) return;
    if (!d.defender && !this.stashedDecorations[kind]) {
      if (this.chiefLevel < d.chiefLevel)
        return this.notify(`Reach experience level ${d.chiefLevel} to buy the ${d.name}.`);
      if (this.decorationCount(kind) >= d.max)
        return this.notify(`Your village already has its maximum number of ${d.name}.`);
      if (d.resource === 'sparkyStones') {
        if ((this.state.sparkyStones ?? 0) < d.cost) return this.notify(SPARKY.texts.short);
      } else if (this.state[d.resource] < d.cost)
        return this.lacking(
          d.resource,
          d.cost,
          `Not enough ${d.resource}.`,
          () => this.beginDecoration(kind),
          () =>
            this.stashedDecorations[kind] ||
            this.chiefLevel < d.chiefLevel ||
            this.decorationCount(kind) >= d.max
              ? 'This decoration offer has changed. Return to the Shop.'
              : null,
          `Place ${d.name}`,
        );
    }
    this.cancelNativeHandling();
    this.selected = null;
    this.placement = null;
    this.moving = null;
    this.movingDecoration = null;
    this.movingObstacle = null;
    this.decorationPlacement = kind;
    this.changed();
  }
  moveDecoration(id: number) {
    const d = this.decorations.find((v) => v.id === id);
    if (this.battle || !d) return;
    this.cancelNativeHandling();
    this.selected = null;
    this.placement = null;
    this.moving = null;
    this.decorationPlacement = d.kind;
    this.movingDecoration = id;
    this.movingObstacle = null;
    this.changed();
  }
  placeDecoration(x: number, y: number) {
    const kind = this.decorationPlacement;
    if (this.battle || !kind) return false;
    const d = PLACED_OBJECTS[kind];
    if (!this.canPlaceDecoration(kind, x, y, this.movingDecoration ?? undefined)) {
      this.notify('Choose a clear space on the map.');
      return false;
    }
    let placed = this.decorations.find((v) => v.id === this.movingDecoration);
    if (this.movingDecoration !== null && placed?.kind !== kind) return false;
    if (placed) {
      placed.x = x;
      placed.y = y;
      this.notify('');
    } else if (d.defender) {
      if (!this.canAssignBanner(d.defender)) return false;
      placed = { id: this.state.nextId++, kind, x, y };
      (this.state.decorations ??= []).push(placed);
      this.state.bannerDefense = true;
      this.notify(`${d.name} placed.`);
    } else {
      const stashed = this.stashedDecorations[kind] ?? 0;
      if (stashed) {
        if (stashed > 1) this.state.stashedDecorations![kind] = stashed - 1;
        else delete this.state.stashedDecorations![kind];
      } else {
        if (
          this.chiefLevel < d.chiefLevel ||
          this.decorationCount(kind) >= d.max ||
          (this.state[d.resource] ?? 0) < d.cost
        ) {
          this.notify('Unable to buy. Check your resources and the Shop limit.');
          return false;
        }
        this.state[d.resource] = (this.state[d.resource] ?? 0) - d.cost;
      }
      placed = { id: this.state.nextId++, kind, x, y };
      const effect = stashed ? takeStashedEffect(this.state, kind) : undefined;
      if (effect !== undefined) placed.chargeEffect = effect;
      (this.state.decorations ??= []).push(placed);
      this.notify(`${d.name} placed.`);
    }
    this.decorationPlacement = null;
    this.movingDecoration = null;
    this.selectDecoration(placed.id);
    return true;
  }
  /** The client's Stash: back into the Shop, to be placed again at no cost. */
  stashDecoration(id: number) {
    const i = this.decorations.findIndex((v) => v.id === id);
    if (this.battle || i < 0) return false;
    const [d] = this.state.decorations!.splice(i, 1);
    const banner = PLACED_OBJECTS[d.kind].defender;
    if (!banner) {
      const stash = (this.state.stashedDecorations ??= {});
      stash[d.kind] = (stash[d.kind] ?? 0) + 1;
    }
    if (d.chargeEffect !== undefined) {
      const effects = (this.state.stashedEffects ??= {});
      (effects[d.kind] ??= []).push(d.chargeEffect);
    }
    if (this.decorationSelection === id) this.decorationSelection = null;
    if (this.movingDecoration === id) {
      this.movingDecoration = null;
      this.decorationPlacement = null;
    }
    this.notify(
      banner ? 'Hero Banner returned to the Hero Hall.' : DECORATION_TEXTS.stashText
        .replace('<item>', PLACED_OBJECTS[d.kind].name)
        .replace('will be', 'was'),
    );
    this.changed();
    return true;
  }
  /** Buildings a layout, undo or redo moved onto decorations send those to the Shop. */
  private stashCoveredDecorations() {
    const covered = this.decorations.filter((d) =>
      this.placedBuildings.some(
        (b) =>
          d.x < b.x + BUILDINGS[b.kind].size &&
          d.x + PLACED_OBJECTS[d.kind].size > b.x &&
          d.y < b.y + BUILDINGS[b.kind].size &&
          d.y + PLACED_OBJECTS[d.kind].size > b.y,
      ),
    );
    for (const d of covered) this.stashDecoration(d.id);
    if (covered.some(d => PLACED_OBJECTS[d.kind].defender))
      this.notify('Objects moved to make room. Replace displaced banners in the Hero Hall.');
    else if (covered.length)
      this.notify(
        `${covered.length === 1 ? PLACED_OBJECTS[covered[0].kind].name : `${covered.length} decorations`} moved to the Shop to make room.`,
      );
    return covered.length;
  }
  get shovelLimitReached() {
    return (this.state.stashedObstacles?.length ?? 0) + this.obstacles.filter(o => o.movable).length >= SHOVEL_LIMIT;
  }
  stashObstacle(id: number) {
    const o = this.selectedObstacle;
    if (!o || o.id !== id || !o.movable || o.removeEnd || this.movingObstacle !== null) return false;
    (this.state.stashedObstacles ??= []).push({
      id, kind: o.kind, movable: true,
      ...(o.chargeEffect !== undefined ? { chargeEffect: o.chargeEffect } : {}),
    });
    this.obstacles.splice(this.obstacles.indexOf(o), 1);
    this.selected = null;
    this.notify(`${OBSTACLES[o.kind].name} stashed. Place it from Edit → Layouts.`);
    this.changed();
    return true;
  }
  /** A preview leaves the saved stash intact until a valid placement commits. */
  previewStashedObstacle(id: number) {
    if (this.battle || !this.editing || this.holdingBuildingForEdit || this.wallMove ||
        !this.state.stashedObstacles?.some(o => o.id === id)) return false;
    this.cancel();
    this.movingObstacle = id;
    this.changed();
    return true;
  }
  get obstaclePreview() {
    const id = this.movingObstacle;
    if (id === null || this.battle) return;
    return this.obstacles.find(o => o.id === id) ??
      (this.editing ? this.state.stashedObstacles?.find(o => o.id === id) : undefined);
  }
  /** Shovel of Obstacles: this obstacle becomes movable, like a decoration, for good. */
  shovelObstacle(id: number) {
    const o = this.obstacles.find((v) => v.id === id);
    if (
      this.battle ||
      !o ||
      o.movable ||
      o.removeEnd ||
      !this.magicItemCount('shovel-of-obstacles')
    )
      return false;
    if (this.shovelLimitReached) {
      this.notify(SHOVEL_FULL);
      return false;
    }
    o.movable = true;
    this.spendItem('shovel-of-obstacles');
    this.notify(`${OBSTACLES[o.kind].name} can now be moved.`);
    this.changed();
    return true;
  }
  /** Picks up a movable obstacle to place it elsewhere. */
  moveObstacle(id: number) {
    const o = this.obstacles.find((v) => v.id === id);
    if (this.battle || !o?.movable || o.removeEnd) return false;
    this.cancelNativeHandling();
    this.selected = null;
    this.placement = null;
    this.moving = null;
    this.decorationPlacement = null;
    this.movingDecoration = null;
    this.movingObstacle = id;
    this.changed();
    return true;
  }
  /** Anywhere on the map clear of buildings, decorations and other obstacles. */
  canPlaceObstacle(id: number, x: number, y: number) {
    const o = this.movingObstacle === id ? this.obstaclePreview : this.obstacles.find(v => v.id === id);
    if (!o || !Number.isInteger(x) || !Number.isInteger(y)) return false;
    const size = OBSTACLES[o.kind].size;
    return (
      x >= 0 &&
      y >= 0 &&
      x + size <= MAP_SIZE &&
      y + size <= MAP_SIZE &&
      !overlapsObstacle(
        this.obstacles.filter((v) => v.id !== id),
        x,
        y,
        size,
      ) &&
      !overlapsDecoration(this.decorations, x, y, size) &&
      !this.coversHomeTile(x, y, size) &&
      !this.overlapsVillageObject(x, y, size) &&
      !this.state.buildings.some(
        (b) =>
          x < b.x + BUILDINGS[b.kind].size &&
          x + size > b.x &&
          y < b.y + BUILDINGS[b.kind].size &&
          y + size > b.y,
      )
    );
  }
  placeObstacle(x: number, y: number) {
    const o = this.obstaclePreview;
    if (!o?.movable || ('removeEnd' in o && o.removeEnd)) return false;
    if (!this.canPlaceObstacle(o.id, x, y)) {
      this.notify('Choose a clear space on the map.');
      return false;
    }
    if ('x' in o) {
      o.x = x;
      o.y = y;
    } else {
      const stash = this.state.stashedObstacles!;
      stash.splice(stash.indexOf(o), 1);
      this.obstacles.push({ ...o, x, y });
    }
    this.movingObstacle = null;
    this.selected = -o.id;
    this.notify('');
    this.changed();
    return true;
  }
  private readonly editorRoster = new EditorRoster();
  private get placedBuildings() {
    return this.state.editorStored
      ? this.editorRoster.read(this.state.buildings, this.state.editorStored).onMap
      : this.state.buildings;
  }
  get editorInventory() {
    return this.editorRoster.read(this.state.buildings, this.state.editorStored).inventory;
  }
  get buildings() {
    return this.battle?.buildings ?? this.moveAll?.buildings ?? this.placedBuildings;
  }
  get townhall() {
    return this.state.buildings.find((b) => b.kind === 'townhall');
  }
  get townhallLevel() {
    return this.townhall?.level ?? 1;
  }
  maxLevel(kind: BuildingKind) {
    return maxLevelFor(kind, this.townhallLevel);
  }
  /** Client counts minus the inputs merged defenses and the Town Hall 17 merge consumed. */
  maxCount(kind: BuildingKind) {
    return Math.max(
      0,
      maxCountFor(kind, this.townhallLevel) -
        consumedByMerges(
          kind,
          this.state.buildings,
          // A running Town Hall upgrade has already merged its inputs.
          this.townhallLevel + (this.townhall?.upgradeEnd && !this.townhall.improving ? 1 : 0),
        ),
    );
  }
  mergeGearMatches(b: Building, geared: boolean) {
    // Legacy villages could gear another input after building Multi-Gear.
    // Only relax the requirement for the last pair of Cannons or the
    // last Archer Tower when no further standard defense can be built.
    if (!!b.geared === geared) return true;
    if (!b.geared || !this.countOf('multigeartower')) return false;
    return (b.kind === 'cannon' && this.maxCount(b.kind) === 2) ||
      (b.kind === 'archertower' && this.maxCount(b.kind) === 1);
  }
  /** Merge inputs available now for a merged defense, or the reason it cannot start. */
  mergeCandidates(result: MergedKind, anchor?: number, reviewed?: readonly number[]) {
    const quote = mergeQuote(result);
    const inputs = mergeInputs(result);
    if (this.townhallLevel < quote.townhall)
      return { issue: `Requires Town Hall ${quote.townhall}` };
    if (this.countOf(result) >= this.maxCount(result)) return { issue: 'All merges built' };
    const chosen: Building[] = [];
    const pool = this.state.buildings
      .filter((b) => !b.upgradeEnd && !b.constructing && (!reviewed || reviewed.includes(b.id)))
      .sort((a, b) => Number(b.id === anchor) - Number(a.id === anchor) || a.id - b.id);
    for (const input of inputs) {
      const match = pool.find(
        (b) =>
          !chosen.includes(b) &&
          b.kind === input.kind &&
          b.level >= input.level &&
          this.mergeGearMatches(b, input.geared),
      );
      if (!match)
        return {
          issue: `Needs ${input.geared ? 'a geared-up ' : ''}${BUILDINGS[input.kind].name} level ${input.level}`,
        };
      chosen.push(match);
    }
    if (
      reviewed &&
      (reviewed.length !== chosen.length || chosen.some((b, i) => b.id !== reviewed[i]))
    )
      return { issue: 'The reviewed merge components have changed.' };
    return { inputs: chosen, quote };
  }
  /** Merge two maxed defenses into one merged defense at the first input's position. */
  merge(result: MergedKind, anchor?: number, reviewed?: readonly number[]) {
    if (this.battle || this.state.editorSlot !== undefined) return false;
    const candidates = this.mergeCandidates(result, anchor, reviewed);
    if (!candidates.inputs) {
      this.notify(candidates.issue!);
      return false;
    }
    const { inputs, quote } = candidates;
    if (this.busy >= this.builders) {
      this.notify('All builders are busy.');
      return false;
    }
    if (this.state[quote.resource] < quote.cost) {
      // A gem confirmation must still pay for the same valid pair. Do not
      // charge for a different pair or for work that became unavailable.
      const lockedInputs = inputs.map((input) => input.id);
      this.lacking(
        quote.resource,
        quote.cost,
        `You need ${quote.cost.toLocaleString()} ${quote.resource}.`,
        () => {
          this.merge(result, anchor, lockedInputs);
        },
        () => {
          const current = this.mergeCandidates(result, anchor, lockedInputs);
          return (
            current.issue ??
            (this.busy >= this.builders
              ? 'All builders are busy.'
              : this.state[quote.resource] < quote.cost &&
                  quote.cost > this.resourceCap(quote.resource)
                ? 'Storage cannot hold the full merge cost.'
                : null)
          );
        },
        `Merge into ${BUILDINGS[result].name}`,
      );
      return false;
    }
    const [first] = inputs;
    if (BUILDINGS[first.kind].size !== BUILDINGS[result].size) return false;
    this.cancelNativeHandling();
    this.state[quote.resource] -= quote.cost;
    const removed = new Set(inputs.map((b) => b.id));
    this.state.buildings = this.state.buildings.filter((b) => !removed.has(b.id));
    const merged = makeBuilding(this.state.nextId++, result, first.x, first.y, 1);
    merged.constructing = true;
    merged.upgradeStart = this.clock;
    merged.upgradeEnd = this.clock + quote.seconds * 1000;
    this.state.buildings.push(merged);
    this.state.stats.built = (this.state.stats.built ?? 0) + 1;
    this.selected = merged.id;
    this.notify(`Merging into ${BUILDINGS[result].name} — ${formatTime(quote.seconds)}.`);
    this.changed();
    return true;
  }
  /** Merged defenses keep their geared inputs even during construction. */
  gearUpCount(kind: BuildingKind) {
    const consumed = mergeInputs('multigeartower').some(input => input.kind === kind && input.geared)
      ? this.countOf('multigeartower') : 0;
    return consumed + this.state.buildings.filter(
      b => b.kind === kind && (b.geared || b.improving === 'gearup'),
    ).length;
  }
  /** Master Builder gear-up. This village has no Builder Base, so its prerequisite is waived. */
  gearUp(id: number) {
    if (this.battle) return false;
    const b = this.state.buildings.find((v) => v.id === id);
    if (!b || !isGearable(b.kind) || b.geared || b.upgradeEnd || b.constructing) return false;
    const quote = gearUpQuote(b.kind);
    if (!quote || b.level < quote.level) return false;
    if (this.gearUpCount(b.kind) >= quote.limit) {
      this.notify(`Only ${quote.limit} ${BUILDINGS[b.kind].name} can be geared up.`);
      return false;
    }
    if (this.busy >= this.builders) {
      this.notify('All builders are busy.');
      return false;
    }
    if (this.state[quote.resource] < quote.cost) {
      this.lacking(
        quote.resource,
        quote.cost,
        `You need ${quote.cost.toLocaleString()} ${quote.resource}.`,
        () => this.gearUp(id),
        () => {
          if (
            this.state.buildings.find((v) => v.id === id) !== b ||
            b.geared ||
            b.upgradeEnd ||
            b.constructing ||
            b.level < quote.level
          )
            return 'This gear-up is no longer available.';
          if (this.gearUpCount(b.kind) >= quote.limit)
            return 'The gear-up limit has been reached.';
          return this.busy >= this.builders ? 'All builders are busy.' : null;
        },
        `Gear up ${BUILDINGS[b.kind].name}`,
      );
      return false;
    }
    this.startBuildingUpgrade(b, quote);
    b.improving = 'gearup';
    this.notify(`Gearing up ${BUILDINGS[b.kind].name} — ${formatTime(quote.seconds)}.`);
    this.changed();
    return true;
  }
  /** Why the Town Hall cannot move to its next level yet (merges), or null. */
  townHallMergeIssue(level = this.townhallLevel) {
    for (const result of MERGED_KINDS) {
      const available = maxCountFor(result, level);
      if (available > 0 && this.countOf(result) < available)
        return `Build all ${available} ${BUILDINGS[result].name} merges first.`;
    }
    for (const input of townHallMergeInputs(level + 1)) {
      const ready = this.state.buildings.some(
        (b) => b.kind === input.kind && b.level >= input.level && !b.upgradeEnd && !b.constructing,
      );
      if (!ready) return `Needs ${BUILDINGS[input.kind].name} level ${input.level} to merge.`;
    }
    return null;
  }
  /** Verified prerequisites tied to a hero unlock. Cap-only Hall tiers are separate. */
  private townHallHeroHallIssue(level: number) {
    const hero = HERO_KINDS.find((kind) => heroUnlockTownHall(kind) === level);
    if (!hero) return null;
    const requiredHall = heroUnlockHall(hero);
    return this.heroHallLevel < requiredHall
      ? `Complete Hero Hall level ${requiredHall} to unlock the ${HERO_SOURCE[hero]} before upgrading the Town Hall.`
      : null;
  }
  countOf(kind: BuildingKind) {
    return this.state.buildings.filter((b) => b.kind === kind).length;
  }
  get capacity() {
    return this.state.buildings
      .filter((b) => b.kind === 'camp' && !b.constructing)
      .reduce((n, b) => n + campCapacity(b.level), 0);
  }
  get spellCapacity() {
    return (
      spellFactoryCapacity(facilityLevel(this.state.buildings, 'spellfactory')) +
      (nativeProgression.buildings.darkspellfactory.levels[
        facilityLevel(this.state.buildings, 'darkspellfactory') - 1
      ]?.capacity ?? 0)
    );
  }
  get laboratory() {
    return this.state.buildings
      .filter((b) => b.kind === 'laboratory' && !b.constructing)
      .reduce<Building | undefined>(
        (best, b) => (!best || b.level > best.level ? b : best),
        undefined,
      );
  }
  get armySize() {
    return armySpace(this.state.army, this.state.squadLevels);
  }
  get siegeCount() {
    return TROOP_KEYS.filter(isSiege).reduce((n, kind) => n + (this.state.army[kind] ?? 0), 0);
  }
  get siegeCapacity() {
    const workshop = facilityLevel(this.state.buildings, 'workshop');
    return workshop ? num(nativeRow('buildings', 'Siege Workshop', workshop), 'HousingSpaceSiege') : 0;
  }
  private siegeCapacityMessage(capacity: number) {
    return `The siege reserve holds ${capacity} machine${capacity === 1 ? '' : 's'}.`;
  }
  get armyReady() {
    return this.armySize > 0 || this.siegeCount > 0 || this.heroReady;
  }
  get queuedSize() {
    return this.state.queue.reduce((n, q) => n + TROOPS[q.kind].space, 0);
  }
  get spellCount() {
    return SPELL_KEYS.reduce((n, k) => n + (this.state.spells[k] ?? 0), 0);
  }
  get spellHousing() {
    return spellSpace(this.state.spells);
  }
  get queuedSpellHousing() {
    return this.state.spellQueue.reduce((n, q) => n + SPELLS[q.kind].space, 0);
  }
  get queuedSpellCount() {
    return this.state.spellQueue.length;
  }
  troopLevel(kind: DeployTroopKind): number {
    if (isSplitHog(kind))
      return this.battle?.recalledSplits?.[kind]?.[0]?.level ?? this.troopLevel('superhogrider');
    const original = superOriginal(kind);
    if (original && !this.battle?.troopLevels?.[kind])
      return Math.max(
        1,
        Math.min(
          maxTroopLevel(kind),
          (this.state.troopLevels?.[original] ?? 1) - superLevelOffset(kind),
        ),
      );
    return this.battle?.troopLevels?.[kind] ?? this.state.troopLevels?.[kind] ?? 1;
  }
  troopDisplayLevel(kind: DeployTroopKind) {
    if (isSplitHog(kind)) return this.troopLevel(kind) + superLevelOffset('superhogrider');
    return this.troopLevel(kind) + (superOriginal(kind) ? superLevelOffset(kind) : 0);
  }
  troopStats(kind: DeployTroopKind, level = this.troopLevel(kind)) {
    if (kind === 'goblin' && this.battle?.tutorialGoblins)
      return { ...troopStatsAt(kind, 1), hp: openingRaid.hp, speed: openingRaid.speed };
    if (kind === 'wallbreaker' && (!this.battle || this.battle.nativeWallBreakerWindup)) {
      const source = nativeUnitStats(kind, level);
      return {
        ...troopStatsAt(kind, level),
        range: source.range,
        splash: source.splash,
        deathRadius: source.deathRadius,
      };
    }
    if (kind === 'balloon' && (!this.battle || this.battle.nativeBalloonWindup)) {
      const source = nativeUnitStats(kind, level);
      return { ...troopStatsAt(kind, level), speed: source.speed, range: source.range };
    }
    return isSplitHog(kind) ? spawnStatsAt(kind, level) : troopStatsAt(kind, level, this.battle);
  }
  troopRemaining(kind: DeployTroopKind) {
    return isSplitHog(kind)
      ? (this.battle?.recalledSplits?.[kind]?.length ?? 0)
      : (this.battle?.remaining[kind] ?? 0);
  }
  /** Battle stats for any unit; spawned units, heroes and pets carry their own level. */
  unitStats(u: Pick<Unit, 'kind' | 'level' | 'id'>) {
    const battle = this.battle;
    if (battle?.nativeHeroes && u.id !== undefined) {
      const hero = heroOf(battle, { id: u.id });
      if (hero)
        return heroTroopStats(
          hero,
          battle.townhall ?? this.townhallLevel,
          !!battle.nativeHeroPassiveSpeedDamage,
          battle.equipmentVersion,
        );
      const owner = petOwner(battle, { id: u.id });
      if (owner?.pet) return petTroopStats(owner.pet);
    }
    if (isHeroUnitKind(u.kind) || isPetUnitKind(u.kind) || isSpawnKind(u.kind))
      return spawnStatsAt(u.kind, u.level ?? 1, battle);
    return this.troopStats(u.kind as TroopKind, u.level ?? this.troopLevel(u.kind as TroopKind));
  }
  spellLevel(kind: SpellKind) {
    return this.battle?.spellLevels?.[kind] ?? this.state.spellLevels?.[kind] ?? 1;
  }
  spellStats(kind: SpellKind, level = this.spellLevel(kind)) {
    return spellStatsAt(kind, level, this.battle);
  }
  squadLevel(kind: SquadKind) {
    const source = this.battle ?? this.state;
    return source.squadLevels?.[kind] ?? 1;
  }
  squadTrainingIssue(kind: SquadKind) {
    const level = SQUADS[kind].unlock;
    if (this.squadBarracksLevel >= level) return null;
    return { label: `Squad Barracks ${level}`, message: `Requires Squad Barracks level ${level}.` };
  }
  researchUnlockIssue(kind: LabKind) {
    if (isSquad(kind)) return this.squadTrainingIssue(kind);
    return isSpellKind(kind) ? this.spellTrainingIssue(kind) : this.troopTrainingIssue(kind);
  }
  private permanentResearchLevel(kind: LabKind) {
    if (isSquad(kind)) return this.state.squadLevels?.[kind] ?? 1;
    return (isSpellKind(kind) ? this.state.spellLevels?.[kind] : this.state.troopLevels?.[kind]) ?? 1;
  }
  researchLevel(kind: LabKind) {
    if (isSquad(kind)) return this.squadLevel(kind);
    return isSpellKind(kind) ? this.spellLevel(kind) : this.troopLevel(kind);
  }
  researchCost(kind: LabKind) {
    if (isSquad(kind)) return SQUADS[kind].research[this.squadLevel(kind) - 1]?.cost ?? 0;
    return isSpellKind(kind)
      ? (spellProgression(kind, this.spellLevel(kind) + 1)?.cost ?? 0)
      : researchCost(kind, this.troopLevel(kind));
  }
  researchResource(kind: LabKind): 'dark' | 'elixir' {
    if (isSquad(kind)) return SQUADS[kind].research[0].resource === 'dark' ? 'dark' : 'elixir';
    const dark = isSpellKind(kind)
      ? spellFactory(kind) === 'darkspellfactory'
      : troopFacility(kind) === 'darkbarracks';
    return dark ? 'dark' : 'elixir';
  }
  researchSeconds(kind: LabKind) {
    if (isSquad(kind)) return SQUADS[kind].research[this.squadLevel(kind) - 1]?.seconds ?? 0;
    return isSpellKind(kind)
      ? (spellProgression(kind, this.spellLevel(kind) + 1)?.seconds ?? 0)
      : researchSeconds(kind, this.troopLevel(kind));
  }
  researchLaboratory(kind: LabKind) {
    if (isSquad(kind)) return SQUADS[kind].research[this.squadLevel(kind) - 1]?.laboratory ?? Infinity;
    return isSpellKind(kind)
      ? (spellProgression(kind, this.spellLevel(kind) + 1)?.laboratory ?? Infinity)
      : researchLaboratory(kind, this.troopLevel(kind));
  }
  researchTroop(kind: TroopKind) {
    this.research(kind);
  }
  /** Why `kind` cannot be researched one level further, apart from the lab being busy. */
  private researchIssue(kind: LabKind): string | null {
    const lab = this.laboratory;
    if (!lab) return 'Complete a laboratory before starting research.';
    const spell = isSpellKind(kind);
    if (!spell && !isSquad(kind) && superOriginal(kind))
      return 'Research the original troop to upgrade its super variant.';
    const unlock = this.researchUnlockIssue(kind);
    if (unlock) return unlock.message;
    if (this.researchLevel(kind) >= researchMaximum(kind))
      return `This ${isSquad(kind) ? 'squad' : spell ? 'spell' : 'troop'} is at its maximum level.`;
    const requiredLab = this.researchLaboratory(kind);
    if (lab.level < requiredLab) return `Upgrade your laboratory to level ${requiredLab}.`;
    return null;
  }
  /** One research level gained, by the lab or a Hammer. */
  private raiseResearch(kind: LabKind) {
    if (isSquad(kind)) {
      const level = Math.min(SQUADS[kind].housing.length, (this.state.squadLevels?.[kind] ?? 1) + 1);
      (this.state.squadLevels ??= {})[kind] = level;
      return { name: SQUADS[kind].name, level };
    }
    if (isSpellKind(kind)) {
      this.state.spellLevels ??= defaultSpellLevels();
      const level = (this.state.spellLevels[kind] = Math.min(
        maxSpellLevelFor(kind),
        this.state.spellLevels[kind] + 1,
      ));
      return { name: SPELLS[kind].name, level };
    }
    this.state.troopLevels ??= Object.fromEntries(TROOP_KEYS.map((k) => [k, 1])) as Record<
      TroopKind,
      number
    >;
    const level = (this.state.troopLevels[kind] = Math.min(
      maxTroopLevel(kind),
      this.state.troopLevels[kind] + 1,
    ));
    return { name: TROOPS[kind].name, level };
  }
  research(kind: LabKind): void {
    if (this.battle) return;
    const issue = this.researchIssue(kind);
    if (issue) return this.notify(issue);
    if (this.state.research) return this.notify('Research is already in progress.');
    const name = researchName(kind);
    const cost = this.researchCost(kind);
    const researchResource = this.researchResource(kind);
    const reviewedLevel = this.researchLevel(kind);
    if (this.state[researchResource] < cost)
      return this.lacking(
        researchResource,
        cost,
        `Not enough ${researchResource === 'dark' ? 'dark elixir' : 'elixir'}.`,
        () => this.research(kind),
        () =>
          this.researchLevel(kind) !== reviewedLevel
            ? 'The research level has changed. Review the next upgrade again.'
            : (this.researchIssue(kind) ??
              (this.state.research ? 'Research is already in progress.' : null)),
        `Research ${name} level ${reviewedLevel + 1}`,
      );
    this.state[researchResource] -= cost;
    this.state.research = {
      kind,
      end: this.clock + this.researchSeconds(kind) * 1000,
    };
    this.starterEvent({ type: 'StartLabUpgradeHome', amount: 1 });
    this.notify(`Researching level ${this.researchLevel(kind) + 1} ${name}.`);
    this.changed();
  }
  finishResearch() {
    if (this.battle) return;
    const r = this.state.research;
    if (!r) return;
    const cost = this.finishCost({ upgradeEnd: r.end });
    if (this.state.gems < cost) return this.notify('Not enough gems.');
    this.state.gems -= cost;
    r.end = this.clock;
    this.tick(this.clock);
  }
  /** The client's Home Village achievements this village can count, with their progress. */
  get achievements() {
    const state = this.state.achievements ?? emptyAchievements();
    const village = {
      counts: state.counts,
      buildingLevel: (kind: BuildingKind) =>
        this.state.buildings
          .filter((b) => b.kind === kind && !b.constructing)
          .reduce((top, b) => Math.max(top, b.level), 0),
      troopUnlocked: (kind: TroopKind) => this.troopUnlocked(kind),
      goblinStars: this.goblinStars,
      trophies: this.state.trophies,
    };
    return ACHIEVEMENTS.map((def) => {
      const claimed = Math.min(state.claimed[def.id] ?? 0, def.tiers.length);
      const next = def.tiers[claimed];
      const value = achievementValue(def, claimed, village);
      return { def, claimed, next, value, ready: !!next && value >= next.count };
    });
  }
  /** Finished tiers waiting to be claimed. */
  get achievementsReady() {
    return this.achievements.filter((a) => a.ready).length;
  }
  /** The Starter Challenges run until the Town Hall reaches 7, when every tier is granted. */
  acknowledgeStarterHint(step: 'launcher' | 'rewards') {
    if (this.state.starterHint !== step || !this.starterActive || this.battle || this.editing) return;
    if (step === 'launcher') this.state.starterHint = 'rewards';
    else delete this.state.starterHint;
    this.changed();
  }
  get starterActive() {
    const level = this.townhallLevel;
    return (
      level >= STARTER_FIRST_TOWN_HALL &&
      level < STARTER_END_TOWN_HALL &&
      !this.state.starter?.ended
    );
  }
  /** A challenge's progress toward its quantity. */
  starterProgress(c: StarterChallenge) {
    if (challengeUnavailable(c)) return 0;
    switch (c.type) {
      case 'UpgradeBuilding': {
        const kind = challengeBuilding(c);
        return this.state.buildings.filter(
          (b) => b.kind === kind && !b.constructing && b.level >= (c.quantity2 ?? 1),
        ).length;
      }
      case 'RepairBuilding':
        return this.clanCastle ? 1 : 0;
      case 'ClaimTotalAchievements':
        return Object.values(this.state.achievements?.claimed ?? {}).reduce((n, v) => n + v, 0);
      case 'GetTotalSinglePlayerStars':
        return this.goblinStars;
      case 'GetTotalPracticeStars':
        return this.practiceStars;
      default:
        return this.state.starter?.counts[c.id] ?? 0;
    }
  }
  /** The challenges the Town Hall has revealed, with their progress. */
  get starterChallenges() {
    const th = this.townhall?.level ?? 1;
    return STARTER_CHALLENGES.filter((c) => c.townhall <= th).map((c) => {
      const progress = Math.min(c.quantity, this.starterProgress(c));
      return {
        def: c,
        progress,
        done: progress >= c.quantity,
        unavailable: challengeUnavailable(c),
      };
    });
  }
  private countStarterPoints(challenges: GameModel['starterChallenges']) {
    return challenges.reduce((n, c) => n + (c.done ? c.def.score : 0), 0);
  }
  get starterPoints() {
    return this.countStarterPoints(this.starterChallenges);
  }
  /** A single panel read shares storage scans. Actual payouts always quote again. */
  private starterReview() {
    const { gold, elixir } = this.resourceCaps();
    return { active: this.starterActive, gold, elixir };
  }
  get starterPassPreview() {
    const challenges = this.starterChallenges;
    const points = this.countStarterPoints(challenges);
    const review = this.starterReview();
    const rewards = STARTER_TIERS.map((tier, index) => ({
      tier,
      index,
      issue: this.starterTierIssueAt(index, points, review),
      grant: this.quoteStarterReward(index, review)!,
    }));
    return { challenges, points, rewards, active: review.active };
  }
  /** Why a tier cannot be claimed now, or null. */
  private starterTierIssueAt(
    index: number,
    points: number,
    review?: ReturnType<GameModel['starterReview']>,
  ) {
    const tier = STARTER_TIERS[index];
    if (!tier || !(review?.active ?? this.starterActive)) return 'Unavailable';
    if (this.state.starter?.claimed.includes(index)) return 'Claimed';
    if (points < tier.score) return `${tier.score.toLocaleString()} points`;
    const { kind, amount } = tier.reward;
    if (
      (kind === 'gold' || kind === 'elixir') &&
      (review?.[kind] ?? this.resourceCap(kind)) - this.state[kind] < amount
    )
      return 'Storage Full';
    return null;
  }
  starterTierIssue(index: number) {
    return this.starterTierIssueAt(index, this.starterPoints);
  }
  get starterTierIssues() {
    const points = this.starterPoints;
    const review = this.starterReview();
    return STARTER_TIERS.map((_, index) => this.starterTierIssueAt(index, points, review));
  }
  get starterClaimable() {
    if (!this.starterActive) return 0;
    const points = this.starterPoints;
    const review = this.starterReview();
    let ready = 0;
    for (let i = 0; i < STARTER_TIERS.length; i++) {
      if (points < STARTER_TIERS[i].score) continue;
      if (this.starterTierIssueAt(i, points, review) === null) ready++;
    }
    return ready;
  }
  /** The whole-unit resource grant, or items kept/sold, at the current destination. */
  starterRewardGrant(index: number): StarterGrant | null {
    return this.quoteStarterReward(index);
  }
  private quoteStarterReward(
    index: number,
    review?: ReturnType<GameModel['starterReview']>,
  ): StarterGrant | null {
    const reward = STARTER_TIERS[index]?.reward;
    if (!reward) return null;
    const { kind, amount, item } = reward;
    if (kind === 'gold' || kind === 'elixir') {
      const held = this.state[kind],
        capacity = review?.[kind] ?? this.resourceCap(kind);
      const kept = Math.min(amount, Math.max(0, Math.floor(capacity - held)));
      return { index, reward, kept, lost: amount - kept, sold: 0, gems: 0, held, capacity };
    }
    if (kind === 'gems')
      return {
        index,
        reward,
        kept: amount,
        lost: 0,
        sold: 0,
        gems: amount,
        held: this.state.gems,
        capacity: null,
      };
    const magic = MAGIC_ITEM_KINDS.find((k) => MAGIC_ITEMS[k].name === item);
    const held = magic ? this.magicItemCount(magic) : 0,
      capacity = magic ? MAGIC_ITEMS[magic].max : 0;
    const kept = Math.min(amount, Math.max(0, capacity - held)),
      sold = amount - kept;
    return {
      index,
      reward,
      kept,
      lost: 0,
      sold,
      gems: sold * (magic ? MAGIC_ITEMS[magic].gemValue : 0),
      held,
      capacity,
    };
  }
  /** Pays precisely the quoted whole units, preserving surplus balances. */
  private payStarterTier(index: number, review?: ReturnType<GameModel['starterReview']>): StarterGrant {
    const grant = this.quoteStarterReward(index, review)!;
    const { kind, amount, item } = grant.reward;
    if (kind === 'gold' || kind === 'elixir') this.state[kind] += grant.kept;
    else if (kind === 'gems') this.state.gems += grant.gems;
    else {
      const magic = MAGIC_ITEM_KINDS.find((k) => MAGIC_ITEMS[k].name === item);
      if (magic) this.addMagicItem(magic, amount);
    }
    (this.state.starter ??= emptyStarter()).claimed.push(index);
    return grant;
  }
  claimStarterTier(index: number, reviewed?: StarterGrant) {
    if (this.battle || this.starterTierIssue(index) !== null) return false;
    const current = this.starterRewardGrant(index)!;
    if (
      reviewed &&
      (reviewed.index !== index ||
        reviewed.kept !== current.kept ||
        reviewed.sold !== current.sold ||
        reviewed.gems !== current.gems)
    ) {
      this.notify('The reward preview changed. Review the current reward before claiming.');
      return false;
    }
    const grant = this.payStarterTier(index);
    const { kind, amount, item } = grant.reward;
    this.notify(
      `Starter reward claimed: ${kind === 'item' ? `${grant.kept}× ${item}${grant.sold ? ` · ${grant.sold} sold for ${grant.gems} gems` : ''}` : `${amount.toLocaleString()} ${kind}`}.`,
    );
    this.changed();
    return true;
  }
  /** Town Hall 7: the Starter Challenges end, and every unclaimed tier is granted. */
  private endStarter() {
    if (this.state.starter?.ended) return;
    const starter = (this.state.starter ??= emptyStarter());
    this.starterFinalGrants = [];
    // Capacity is fixed at completion. Each grant still sees the balance left by the previous one.
    const review = this.starterReview();
    for (let i = 0; i < STARTER_TIERS.length; i++)
      if (!starter.claimed.includes(i)) this.starterFinalGrants.push(this.payStarterTier(i, review));
    starter.ended = true;
    this.notify('The Starter Challenges are complete: every reward is yours!');
  }
  /** Advances the revealed counted challenges an event concerns. */
  private starterEvent(event: StarterEvent) {
    if (!this.starterActive || !(event.amount > 0)) return;
    const th = this.townhall?.level ?? 1;
    for (const c of STARTER_CHALLENGES) {
      if (c.townhall > th) continue;
      const add = eventProgress(c, event);
      if (!add) continue;
      const counts = (this.state.starter ??= emptyStarter()).counts;
      const before = counts[c.id] ?? 0;
      // A best challenge keeps its best single result; the others add up.
      counts[c.id] = Math.min(
        c.quantity,
        c.progress === 'best' ? Math.max(before, add) : before + add,
      );
    }
  }
  /**
   * Campaign and regular battle loot count before storage limits. Local matches
   * also advance the multiplayer tasks.
   */
  private starterBattle(b: Battle, deployed: Army, spells: SpellBook) {
    for (const [subject, key] of [
      ['Gold', 'gold'],
      ['Elixir', 'elixir'],
    ] as const) {
      const looted = b.lootTaken?.[key] ?? 0;
      this.starterEvent({ type: 'LootResources', amount: looted, subject });
    }
    if (!b.ladder) return;
    const ruins = b.buildings.filter((v) => v.hp <= 0 && v.kind !== 'wall' && !isTrap(v.kind));
    this.starterEvent({ type: 'DestroyHomeBuildings', amount: ruins.length });
    for (const kind of new Set(ruins.map((v) => v.kind)))
      this.starterEvent({
        type: 'DestroyBuilding',
        amount: ruins.filter((v) => v.kind === kind).length,
        subject: SOURCE_NAME[kind],
      });
    this.starterEvent({ type: 'GetHomeBattleStars', amount: b.stars });
    this.starterEvent({ type: 'GetHomeStarsUnderTimeLimit', amount: b.timedStarterStars ?? 0 });
    this.starterEvent({ type: 'WinStarsUsingTroop', amount: b.stars, deployed });
    this.starterEvent({
      type: 'DeployTroopHousingSpace',
      amount: TROOP_KEYS.reduce((n, k) => n + deployed[k] * TROOPS[k].space, 0),
    });
    this.starterEvent({
      type: 'DeploySpellHousingSpace',
      amount: SPELL_KEYS.reduce((n, k) => n + spells[k] * SPELLS[k].space, 0),
    });
  }
  /** Stars across Practice Mode's levels, the best of each. */
  get practiceStars() {
    return PRACTICE_LEVELS.reduce(
      (n, level) =>
        n + (level.stage ? (this.state.nativeCampaign?.stars[level.stage - 1] ?? 0) : 0),
      0,
    );
  }
  /** Stars across the Goblin campaign map (the client's Single Player stars). */
  get goblinStars() {
    return NATIVE_CAMPAIGN.reduce(
      (n, stage, i) => n + (goblinMap(stage) ? (this.state.nativeCampaign?.stars[i] ?? 0) : 0),
      0,
    );
  }
  claimAchievement(id: string, expectedClaimed?: number) {
    if (this.battle) return false;
    const entry = this.achievements.find((a) => a.def.id === id);
    if (
      !entry?.ready ||
      !entry.next ||
      (expectedClaimed !== undefined && entry.claimed !== expectedClaimed)
    )
      return false;
    const state = (this.state.achievements ??= emptyAchievements());
    state.claimed[id] = entry.claimed + 1;
    this.state.gems += entry.next.gems;
    // The profile keeps the payout receipt on the row. Level-ups still get their own notice.
    this.gainXp(entry.next.xp);
    this.changed();
    return true;
  }
  /** Add to every counted achievement of an action that `matches`. */
  private countAchievements(action: string, amount: number | ((a: AchievementDef) => number) = 1) {
    for (const def of ACHIEVEMENTS) {
      if (def.action !== action) continue;
      const add = typeof amount === 'number' ? amount : amount(def);
      if (!(add > 0)) continue;
      const counts = (this.state.achievements ??= emptyAchievements()).counts;
      counts[def.id] = Math.min(Number.MAX_SAFE_INTEGER, (counts[def.id] ?? 0) + add);
    }
  }
  get chiefName() {
    return this.state.chief?.name ?? this.state.firstName ?? defaultChief;
  }
  get chiefLevel() {
    return chiefProgress(this.state.xp).level;
  }
  /** The chief level and how far its XP bar has filled, on the client's experience curve. */
  get chiefProgress() {
    return chiefProgress(this.state.xp);
  }
  /** Add experience, announcing each chief level it crosses. */
  private gainXp(amount: number, notices?: string[]) {
    if (!(amount > 0)) return;
    const before = this.chiefLevel;
    this.state.xp += amount;
    const after = this.chiefLevel;
    if (after > before) {
      const message = `Chief level ${after}!`;
      if (notices) notices.push(message);
      else this.notify(message);
    }
  }

  get builders() {
    return this.state.buildings.filter((b) => b.kind === 'builder' && !b.constructing).length;
  }
  /**
   * Timed builder reservations. Resource wall upgrades need a free builder and finish immediately.
   */
  get busy() {
    return (
      this.state.buildings.filter((b) => b.upgradeEnd && b.kind !== 'wall').length +
      Number(!!this.state.king?.upgradeEnd) +
      Object.values(this.state.heroes ?? {}).filter((hero) => hero?.upgradeEnd).length
    );
  }
  /** Current hourly pace, before the next collector fills or a potion expires. */
  productionPerHour(kind: GemResource) {
    const hallBonus = this.townHallBoostEnd('resources');
    let total = 0;
    for (const b of this.state.buildings) {
      if (producedResource(b.kind) === kind)
        total += collectorStatus(this, b, hallBonus)!.rate;
    }
    return total;
  }
  /** One current snapshot for multi-resource reviews. Never persist it across village edits. */
  resourceCaps(): Record<Resource, number> {
    let hall = 1, gold = 0, elixir = 0, dark = 0;
    for (const b of this.state.buildings) {
      if (b.kind === 'townhall') hall = b.level;
      else if (!b.constructing) {
        if (b.kind === 'goldstorage') gold += storageCapacity(b.level);
        else if (b.kind === 'elixirstorage') elixir += storageCapacity(b.level);
        else if (b.kind === 'darkstorage') dark += darkStorageCapacity(b.level);
      }
    }
    return {
      gold: gold + townHallCapacity(hall, 'gold'),
      elixir: elixir + townHallCapacity(hall, 'elixir'),
      dark: dark + townHallCapacity(hall, 'dark'),
    };
  }
  resourceCap(kind: Resource) {
    // The original counts the Town Hall's own store toward every cap, stores on top of it.
    let total = townHallCapacity(this.townhall?.level ?? 1, kind);
    const storage = kind === 'gold' ? 'goldstorage' : kind === 'dark' ? 'darkstorage' : 'elixirstorage';
    const capacity = kind === 'dark' ? darkStorageCapacity : storageCapacity;
    for (const b of this.state.buildings)
      if (b.kind === storage && !b.constructing) total += capacity(b.level);
    return total;
  }
  tick(now: number) {
    // A non-finite time would poison the clock and every timer derived from it, turning a
    // caller's missing timestamp into an upgrade that can never complete.
    if (!Number.isFinite(now)) throw new Error(`Invalid clock time: ${now}`);
    // A local wall-clock correction must not rewind already committed home progress.
    // Keep the saved watermark so returning to the same timestamp cannot earn it again.
    now = Math.max(now, this.state.lastTick);
    this.clock = now;
    // Initialize before offline jobs increment the same achievement counters.
    this.state.sparkyStones ??= previousStones(this.state);
    // Home production accrues during raids but stays silent: the battle HUD
    // shows raid state, and flagging it would resync the whole scene every
    // second mid-raid. Amounts flush on return.
    const inBattle = !!this.battle && !this.battle.finished;
    let changed = false;
    let structural = false;
    const season = this.state.prospector;
    // Refresh the selected hut once when its seasonal badge changes, even
    // when there are no production or upgrade events during this tick.
    if (season && this.state.lastTick < season.expiresAt &&
        (now >= season.expiresAt ||
          (season.readyAt !== undefined && this.state.lastTick < season.readyAt && now >= season.readyAt)))
      structural = changed = true;
    const completed: string[] = [];
    if (
      !this.state.obstacles ||
      !this.state.obstacleGrowth ||
      this.state.obstacleGemIndex === undefined
    ) {
      // Never under a decoration: a save holding both must stay valid.
      this.state.obstacles ??= initialObstacles(this.state.buildings).filter(
        (o) => !overlapsDecoration(this.decorations, o.x, o.y, OBSTACLES[o.kind].size),
      );
      this.state.obstacleGemIndex ??= 0;
      this.state.obstacleGrowth ??= initialObstacleGrowth(this.obstacles, now);
      structural = changed = true;
    }
    // Combine work rates before resolving completions and collector production.
    let helperResults: Map<HelperKind, ReturnType<typeof advanceHelper>> | undefined;
    for (const kind of ['builders', 'laboratory', 'pets'] as const) {
      const boost = this.state.boosts?.[kind];
      const snack = this.state.snacks?.[kind === 'builders' ? 'builder-bite' : 'study-soup'];
      if (!boost && !snack?.end && !(snack && snack.autoAt[0] <= now)) continue;
      const effect = MAGIC_ITEMS[boostItem(kind)].effect as { multiplier: number };
      const periods = workPeriods(kind, boost, effect.multiplier, this.state.snacks, this.state.lastTick, now);
      if (!periods.length) continue;
      const helperKind =
        kind === 'builders' ? 'builder' : kind === 'laboratory' ? 'lab' : undefined;
      const helper = helperKind && this.state.helpers?.[helperKind];
      let sharedTarget: HelperTarget | undefined;
      const target = helper?.job?.target;
      const sameCategory =
        target && (kind === 'builders' ? !('research' in target) : 'research' in target);
      if (sameCategory && helper?.job && this.helperTimer(helper.job.target)) {
        sharedTarget = helper.job.target;
        helperResults ??= new Map();
        helperResults.set(
          helperKind!,
          advanceWorkHelper(helperKind!, helper, periods, now, (target) =>
            this.helperTimer(target),
          ),
        );
      }
      const timers = this.boostTimers(kind, sharedTarget);
      for (const period of periods)
        if (advanceBoost(period, period.multiplier, timers, now)) changed = true;
      if (boost) boost.applied = Math.max(boost.applied, Math.min(now, boost.end));
    }
    // Consume automatic uses only after every affected job has seen the same schedule.
    if (this.advanceSnacks(now)) structural = changed = true;
    // Helpers without shared boosts retain their ordinary work/rest integration.
    for (const kind of HELPER_KINDS) {
      const h = this.state.helpers?.[kind];
      const result = helperResults?.has(kind)
        ? helperResults.get(kind)
        : h && advanceHelper(kind, h, now, (target) => this.helperTimer(target));
      if (result) changed = true;
      if (result === 'state' || result === 'ready') structural = true;
      if (result === 'ready' && !inBattle) this.notify(`${helperName(kind)} is ready to work!`);
    }
    // Resolve the interval once, even when collectors precede the Hall in the save.
    const hall = this.townhall;
    const previousUntil = townHallBoostHours(hall?.level ?? 1) ? this.state.starBonus?.boostUntil ?? 0 : 0;
    const upgrade = hall?.upgradeEnd && hall.upgradeEnd <= now && !hall.improving && !hall.constructing
      ? this.startTownHallBoosts(hall.level + 1, hall.upgradeEnd)
      : undefined;
    if (previousUntil > this.state.lastTick && previousUntil <= now) structural = changed = true;
    // Only the TH7 transition pays the free track. Resolve jobs in deadline order
    // for that tick, counting a store completed at the same instant before payout.
    // The saved order still governs placement and partial collection afterwards.
    const settlingPass = hall?.level === STARTER_END_TOWN_HALL - 1 &&
      hall.upgradeEnd && hall.upgradeEnd <= now && !hall.improving && !hall.constructing;
    const buildings = settlingPass
      ? [...this.state.buildings].sort((a, b) =>
          (a.upgradeEnd ?? Infinity) - (b.upgradeEnd ?? Infinity) || Number(a === hall) - Number(b === hall))
      : this.state.buildings;
    for (const b of buildings) {
      // Audited building health is derived from its level. Preserve the damage fraction
      // when loading prototype saves; recorded battle snapshots remain untouched.
      if (
        (facilityProgression(b.kind, b.level) ||
          [
            'wall',
            'cannon',
            'archertower',
            'mortar',
            'airdefense',
            'wizardtower',
            'airsweeper',
            'camp',
            'darkstorage',
            'darkdrill',
          ].includes(b.kind)) &&
        b.maxHp !== buildingMaxHp(b)
      ) {
        const hp = buildingMaxHp(b);
        b.hp = b.maxHp > 0 ? Math.min(1, b.hp / b.maxHp) * hp : hp;
        b.maxHp = hp;
        structural = changed = true;
      }
      // Each collector stops at its own source capacity, including after a long absence.
      const productiveFrom = Math.max(this.state.lastTick, b.upgradeEnd ?? 0);
      if (b.upgradeEnd && b.upgradeEnd <= now) {
        const xp = completionXp(b.upgradeStart, b.upgradeEnd);
        const training = trainingGuardian(b);
        let stones = 0;
        if (b.improving === 'weapon') b.weaponLevel = (b.weaponLevel ?? 1) + 1;
        else if (b.improving === 'gearup') b.geared = true;
        else if (b.improving === 'supercharge') {
          b.supercharge = (b.supercharge ?? 0) + 1;
          this.countAchievements('supercharge');
          stones = awardStones(this.state, 'supercharge');
        } else if (b.improving === 'guardian') finishGuardianLevel(b);
        else if (b.improving === 'module' && b.moduleUpgrade) {
          const { kind, module } = b.moduleUpgrade;
          const levels = [...(b.craftedModules?.[kind] ?? [1, 1, 1])] as ModuleLevels;
          levels[module]++;
          b.craftedModules = { ...b.craftedModules, [kind]: levels };
          this.countAchievements('seasonal_defense');
          stones = awardStones(this.state, 'module');
        } else if (b.improving !== 'module' && !b.constructing) {
          b.level++;
          delete b.supercharge;
          if (b.kind === 'townhall') {
            // A paid weapon level belonged to the previous Hall only.
            delete b.weaponLevel;
            // Only the step from Town Hall 6 ends the Starter Challenges (with every reward).
            if (b.level === STARTER_END_TOWN_HALL) this.endStarter();
          }
        }
        this.clearBuildingJob(b);
        b.constructing = false;
        b.maxHp = buildingMaxHp(b);
        b.hp = b.maxHp;
        structural = true;
        completed.push(`${training ? GUARDIAN_NAMES[training] : BUILDINGS[b.kind].name} is ready!${xp ? ` +${xp} XP` : ''}${stones ? ` +${stones} ${SPARKY.texts.name}` : ''}`);
        this.gainXp(xp, completed);
        this.finishedAt(b);
        changed = true;
      }
      if (isCollector(b.kind) && !b.upgradeEnd) {
        const before = b.stored;
        b.stored = produceCollector(
          b.kind,
          b.level,
          b.stored,
          productionSeconds(
            // The Gem boost was already running at the last saved tick. Like
            // a previous Hall bonus it covers only the prefix of this interval.
            productiveFrom, now, Math.max(previousUntil, b.gemBoostUntil ?? 0), upgrade,
            this.state.boosts?.resources, b.resourceBoostCanceledUntil,
          ),
          b.supercharge,
        );
        // A second potion can extend beyond an earlier upgrade cancellation.
        // Settle the elapsed interval first, then refresh the selected controls.
        if (b.resourceBoostCanceledUntil !== undefined && b.resourceBoostCanceledUntil <= now) {
          delete b.resourceBoostCanceledUntil;
          structural = changed = true;
        }
        if (b.gemBoostUntil !== undefined && b.gemBoostUntil <= now) {
          delete b.gemBoostUntil;
          structural = changed = true;
        }
        if (Math.floor(before) !== Math.floor(b.stored) && !inBattle) changed = true;
      }
    }
    for (const [kind, boost] of Object.entries(this.state.boosts ?? {}))
      if (boost.end <= now) {
        delete this.state.boosts![kind as BoostKind];
        structural = changed = true;
        if (!inBattle)
          this.notify(`Your ${MAGIC_ITEMS[boostItem(kind as BoostKind)].name} has worn off.`);
      }
    const growth = this.state.obstacleGrowth!;
    // Saves from before the Gem Box schedule their first one a period from now.
    if (growth.gemBoxAt === undefined) {
      growth.gemBoxAt = Math.floor(now) + GEM_BOX_PERIOD;
      changed = true;
    }
    // Footprints are only used when looking for a regrowth site. A removal can
    // postpone a Gem Box opportunity but can never bring one forward.
    const obstacles = this.obstacles;
    const growthDue = growth.nextAt <= now || growth.gemBoxAt <= now;
    if (growthDue || obstacles.some(o => o.removeEnd !== undefined && o.removeEnd <= now)) {
      const nextGrowth = growth.nextAt;
      const nextBox = growth.gemBoxAt;
      const blockers = growthDue
        ? [
            ...decorationFootprints(this.decorations),
            ...villageObjectFootprints(this.townhallLevel),
            ...this.editorTiles,
            ...(this.dragOrigin ? [this.dragOrigin] : []),
          ]
        : [];
      const obstacleEvents = advanceObstacles(
        obstacles, growthDue ? this.placedBuildings : [], growth, now, blockers,
        this.state.stashedObstacles,
      );
      if (growth.nextAt !== nextGrowth || growth.gemBoxAt !== nextBox) changed = true;
      if (obstacleEvents.grown.length) structural = changed = true;
      for (const o of obstacleEvents.removed) {
        if (this.selected === -o.id) this.selected = null;
        // Gems from the reward cycle, or the Gem Box's own 25; Sharp Stones pay nothing.
        const d = OBSTACLES[o.kind];
        let gems = 0;
        if (d.loot === 'gems' && d.lootCount !== undefined) gems = d.lootCount;
        else if (d.loot === 'gems') {
          gems = OBSTACLE_GEMS[this.state.obstacleGemIndex ?? 0];
          this.state.obstacleGemIndex =
            ((this.state.obstacleGemIndex ?? 0) + 1) % OBSTACLE_GEMS.length;
        }
        this.state.gems += gems;
        structural = changed = true;
        this.notify(`${OBSTACLES[o.kind].name} cleared! ${gems ? `+${gems} gems · ` : ''}+3 XP`);
        this.gainXp(3);
        this.countAchievements('clear_obstacles');
        this.starterEvent({ type: 'ClearObstacles', amount: 1 });
        if (!this.battle)
          this.onEffect({ type: 'upgrade', x: o.x + d.size / 2, y: o.y + d.size / 2, gems });
      }
    }
    if (this.heroHall && !this.state.king) {
      this.state.king = { level: 1 };
      structural = changed = true;
      this.notify('The Barbarian King has joined your village!');
    }
    if (this.state.king?.upgradeEnd && this.state.king.upgradeEnd <= now) {
      const xp = completionXp(this.state.king.upgradeStart, this.state.king.upgradeEnd);
      this.state.king.level++;
      delete this.state.king.upgradeEnd;
      delete this.state.king.upgradeStart;
      structural = changed = true;
      this.finishedAt(this.heroHall, 'hero');
      this.notify(
        `Barbarian King reached level ${this.state.king.level}!${xp ? ` +${xp} XP` : ''}`,
      );
      this.gainXp(xp);
    }
    if (this.advanceHeroRoster(now)) structural = changed = true;
    const pending = this.state.morsels?.autoAt;
    if (pending?.length && pending[0] <= now) {
      this.activateMorsels(pending.filter(end => end <= now).length);
      structural = changed = true;
      this.notify('Mighty Morsel activated automatically.');
    }
    const quest = this.state.journey?.quest;
    if (quest && now >= quest.ends) {
      delete this.state.journey!.quest;
      structural = changed = true;
      this.notify('Your Hero Quest ran out of time.');
    }
    // Older saves may still contain paid training queues. Complete those once;
    // new armies are prepared immediately and never create queue entries.
    // Paid queues complete even over cap (tests rely on this); caps apply to new training only.
    while (this.state.queue.length) {
      const q = this.state.queue.shift()!;
      this.state.army[q.kind]++;
      structural = true;
      changed = true;
    }
    while (this.state.spellQueue.length) {
      const q = this.state.spellQueue.shift()!;
      this.state.spells[q.kind]++;
      structural = true;
      changed = true;
    }
    if (this.state.research && this.state.research.end <= now) {
      const { name, level } = this.raiseResearch(this.state.research.kind);
      delete this.state.research;
      completed.push(`${name} upgraded to level ${level}!`);
      this.finishedAt(this.laboratory, 'research');
      structural = true;
      changed = true;
    }
    // A super troop's boost ends on the clock alone: the army cards must lock it again and offer
    // a new boost, so the expiry is a structural change.
    for (const [kind, end] of Object.entries(this.state.superBoosts ?? {}) as [TroopKind, number][])
      if (end <= now) {
        delete this.state.superBoosts![kind];
        structural = changed = true;
        this.notify(`The ${TROOPS[kind].name} boost has ended.`);
      }
    this.state.lastTick = now;
    // One toast slot covers the village, including when notices are deferred on results.
    if (completed.length) this.notify(completed.join(' · '));
    if (changed) this.changed(!structural);
  }
  /** Producer taps collect their resource group. The village shortcut collects all three. */
  collect(id?: number, only?: Resource) {
    if (this.battle) return;
    const source = id === undefined ? undefined : this.state.buildings.find((b) => b.id === id);
    if (id !== undefined) {
      const resource = source && producedResource(source.kind);
      if (!source || !resource || (only && resource !== only)) return;
      if (source.upgradeEnd || source.constructing) {
        this.notify('That building keeps its resources until it is ready.');
        return;
      }
    }
    const { producers, amounts, stored, unfinished, caps } = collectionQuote(this, source, only);
    const { gold, elixir, dark } = amounts;
    const remaining = { ...amounts };
    // Keep the existing save order for splitting a partial payout between producers.
    for (const b of producers) {
      const k = producedResource(b.kind)!;
      const amount = Math.min(Math.floor(b.stored), remaining[k]);
      if (!amount) continue;
      remaining[k] -= amount;
      this.state[k] += amount;
      b.stored -= amount;
      this.onEffect({
        type: 'collect',
        x: b.x + BUILDINGS[b.kind].size / 2,
        y: b.y + BUILDINGS[b.kind].size / 2,
        resource: k,
        text: `+${amount.toLocaleString()}`,
      });
    }
    const needsDarkStorage = stored.dark > 0 && caps.dark === 0;
    const full = (['gold', 'elixir', 'dark'] as const).filter(
      (k) => stored[k] > amounts[k] && !(k === 'dark' && needsDarkStorage),
    );
    const storageNotice = [
      ...full.map(k => storageFullMessage(GEM_TEXTS[k])),
      needsDarkStorage ? 'Build a Dark Elixir Storage to hold what your drills bring up.' : '',
    ].filter(Boolean).join(' ');
    if (gold + elixir + dark) {
      this.state.stats.collected += gold + elixir + dark;
      this.starterEvent({ type: 'CollectResources', amount: gold, subject: 'Gold' });
      this.starterEvent({ type: 'CollectResources', amount: elixir, subject: 'Elixir' });
      const received = (['gold', 'elixir', 'dark'] as const)
        .filter(k => amounts[k] > 0)
        .map(k => `${amounts[k].toLocaleString()} ${GEM_TEXTS[k]}`)
        .join(' · ');
      this.notify(`Collected ${received}${storageNotice ? `. ${storageNotice}` : ''}`);
      this.changed();
    } else if (storageNotice) this.notify(storageNotice);
    else if (unfinished) this.notify('That building keeps its resources until it is ready.');
    else this.notify('Your collectors are working. Come back in a moment.');
  }
  canPlace(kind: BuildingKind, x: number, y: number, ignore?: number) {
    const size = BUILDINGS[kind].size;
    if (
      !Number.isInteger(x) ||
      !Number.isInteger(y) ||
      x < BUILD_MIN ||
      y < BUILD_MIN ||
      x + size > BUILD_MAX ||
      y + size > BUILD_MAX
    )
      return false;
    if (overlapsObstacle(this.obstacles, x, y, size)) return false;
    if (overlapsDecoration(this.decorations, x, y, size)) return false;
    return !this.placedBuildings.some(
      (b) =>
        b.id !== ignore &&
        x < b.x + BUILDINGS[b.kind].size &&
        x + size > b.x &&
        y < b.y + BUILDINGS[b.kind].size &&
        y + size > b.y,
    );
  }
  beginBuild(kind: BuildingKind, offer = true): void {
    if (this.battle || this.state.editorSlot !== undefined) return;
    const d = BUILDINGS[kind];
    if (isMergedKind(kind))
      return this.notify(
        `${d.name} is created by merging defenses. Select a maxed input to merge.`,
      );
    const limit = this.maxCount(kind);
    if (limit === 0)
      return this.notify(`Upgrade your Town Hall to unlock the ${d.name.toLowerCase()}.`);
    if (this.countOf(kind) >= limit)
      return this.notify(
        BUILDING_COUNTS[kind].some((count) => count > limit)
          ? `Town Hall ${this.townhallLevel} allows ${limit} ${d.name.toLowerCase()}. Upgrade it for more.`
          : `Your village already has its maximum number of ${d.name.toLowerCase()}.`,
      );
    if (needsBuilder(kind) && this.busy >= this.builders)
      return this.notify('All builders are busy. Finish an upgrade first.');
    const price = buildPrice(kind, this.countOf(kind));
    if (this.state[price.resource] < price.cost) {
      const message = `Not enough ${price.resource}.`;
      // A drag out of the Shop only says so; a tap offers the missing amount.
      if (!offer) return this.notify(message);
      const reviewedCount = this.countOf(kind);
      return this.lacking(
        price.resource,
        price.cost,
        message,
        () => this.beginBuild(kind),
        () => {
          if (this.countOf(kind) !== reviewedCount || this.countOf(kind) >= this.maxCount(kind))
            return 'The building offer has changed. Return to the Shop.';
          return needsBuilder(kind) && this.busy >= this.builders ? 'All builders are busy.' : null;
        },
        `Place ${d.name}`,
      );
    }
    this.cancelNativeHandling();
    this.selected = null;
    this.moving = null;
    this.decorationPlacement = null;
    this.movingObstacle = null;
    this.movingDecoration = null;
    this.placement = kind;
    this.changed();
  }
  place(x: number, y: number) {
    if (this.battle || !this.placement) return false;
    const kind = this.placement,
      d = BUILDINGS[kind];
    if (!this.canPlace(kind, x, y, this.moving ?? undefined)) {
      this.notify('Choose a clear space inside the village.');
      return false;
    }
    if (this.moving !== null) {
      const b = this.state.buildings.find((b) => b.id === this.moving)!;
      if (this.editing) this.recordPositions();
      b.x = x;
      b.y = y;
      const fromTray = this.state.editorStored?.includes(b.id);
      if (fromTray) this.setInventory(this.state.editorStored!.filter(id => id !== b.id));
      this.selected = fromTray ? null : b.id;
      this.moving = null;
      this.placement = null;
      this.notify('');
      this.nativeBuildingHandling(b, 'place');
      this.changed();
      return true;
    }
    const price = buildPrice(kind, this.countOf(kind));
    if (
      // A merged defense is built by merging its inputs, never bought from the shop.
      isMergedKind(kind) ||
      this.state[price.resource] < price.cost ||
      this.countOf(kind) >= this.maxCount(kind) ||
      (needsBuilder(kind) && this.busy >= this.builders)
    ) {
      this.notify('Unable to build. Check your resources and builders.');
      return false;
    }
    this.state[price.resource] -= price.cost;
    const b = makeBuilding(this.state.nextId++, kind, x, y, 1);
    if (kind === 'guardianshrine') moveGuardians(this.townhall!, b);
    // A home Spell Tower always carries a weapon; the original picks one on placement too.
    if (kind === 'spelltower') b.spellTowerWeapon = 'rage';
    if (d.build > 0) {
      b.constructing = true;
      b.upgradeStart = this.clock;
      b.upgradeEnd = this.clock + d.build * 1000;
    }
    // The coach points to Army after the first construction. Its control is only
    // available while no building is selected.
    const coachNeedsArmy =
      kind !== 'wall' &&
      !this.editing &&
      !this.state.tutorial &&
      (this.state.goblinRaidSeen || this.state.stats.raids > 0) &&
      this.state.stats.collected > 0 &&
      !this.state.stats.built &&
      !this.state.stats.trained;
    this.state.buildings.push(b);
    if (kind !== 'wall') this.state.stats.built = (this.state.stats.built ?? 0) + 1;
    this.placement = null;
    // A selected Cannon's action bar can cover Watch on a short phone.
    const guidedPlacement = this.state.openingStep
      ? openingRaid.missions[this.state.openingStep - 1]?.building === kind
      : kind === 'cannon' && this.state.openingMissions && !this.state.goblinRaidSeen;
    this.selected = coachNeedsArmy || guidedPlacement ? null : b.id;
    // Walls are laid in runs, so the tool stays in hand while another is affordable.
    if (
      kind === 'wall' &&
      this.state[d.resource] >= d.cost &&
      this.countOf(kind) < this.maxCount(kind)
    ) {
      this.placement = 'wall';
      this.selected = null;
    }
    this.changed();
    this.notify(
      d.build === 0 ? `${d.name} placed.` : `Construction started — ${formatTime(d.build)}.`,
    );
    this.nativeBuildingHandling(b, 'place');
    return true;
  }
  get selectedWalls(): Building[] {
    if (this.battle || this.placement || this.wallMove) return [];
    const anchor = this.placedBuildings.find((b) => b.id === this.selected && b.kind === 'wall');
    if (!anchor) return [];
    const ids = new Set(this.wallGroup.length ? this.wallGroup : [anchor.id]);
    return this.placedBuildings.filter((b) => b.kind === 'wall' && ids.has(b.id));
  }
  selectedWallRow(axis: WallAxis) {
    return this.selected === null ? [] : wallRow(this.placedBuildings, this.selected, axis);
  }
  selectWallRow() {
    if (!this.selectedWalls.length) return false;
    const x = this.selectedWallRow('x'),
      y = this.selectedWallRow('y');
    const axis =
      this.wallAxis === 'x' ? 'y' : this.wallAxis === 'y' ? 'x' : x.length >= y.length ? 'x' : 'y';
    const row = axis === 'x' ? x : y;
    if (row.length < 2) return false;
    this.wallAxis = axis;
    this.wallGroup = row.map((b) => b.id);
    this.changed();
    return true;
  }
  selectSingleWall() {
    this.selected = this.selected;
    this.changed();
  }
  canAdjustWallSelection(delta: number) {
    if (this.editing || this.wallAxis || ![-10, -1, 1, 10].includes(delta)) return false;
    const walls = this.selectedWalls;
    const anchor = walls.find((b) => b.id === this.selected);
    if (!anchor) return false;
    const count = walls.length + delta;
    if (count < 1) return false;
    if (delta < 0) return true;
    if (anchor.level >= this.maxLevel('wall')) return false;
    if (anchor.level + 1 === LIMITED_WALL_LEVEL && count > remainingWallUpgrades(this.state.buildings))
      return false;
    const capacity = Math.max(
      this.resourceCap('gold'),
      anchor.level >= 4 ? this.resourceCap('elixir') : 0,
    );
    const cost = this.upgradeCost(anchor);
    return (
      count <= matchingWalls(this.placedBuildings, anchor.id).length &&
      (count * cost <= capacity || count * wallRings(cost) <= this.magicItemCount('wall-ring'))
    );
  }
  adjustWallSelection(delta: number) {
    if (!this.canAdjustWallSelection(delta)) return false;
    const count = this.selectedWalls.length + delta;
    this.wallGroup = matchingWalls(this.placedBuildings, this.selected!)
      .slice(0, count)
      .map((b) => b.id);
    this.changed();
    return true;
  }
  private wallLimitIssue(walls: readonly Building[]) {
    const requested = walls.reduce((n, b) => n + Number(b.level + 1 === LIMITED_WALL_LEVEL), 0);
    if (!requested) return null;
    const remaining = Math.max(0, remainingWallUpgrades(this.state.buildings));
    if (requested <= remaining) return null;
    return remaining
      ? `Only ${remaining} more ${remaining === 1 ? 'wall' : 'walls'} can reach level ${LIMITED_WALL_LEVEL}. Select fewer walls.`
      : `All ${WALL_UPGRADE_LIMIT} level ${LIMITED_WALL_LEVEL} walls are built.`;
  }
  private wallUpgradeTargets(ids: readonly number[]) {
    const selected = ids.map((id) => this.placedBuildings.find((b) => b.id === id));
    if (
      !ids.length ||
      new Set(ids).size !== ids.length ||
      !selected.every((b): b is Building => b?.kind === 'wall')
    )
      return null;
    const cap = this.maxLevel('wall');
    const walls = selected.filter((b) => !b.constructing && !b.upgradeEnd && b.level < cap);
    return { selected, walls, limitIssue: this.wallLimitIssue(walls) };
  }
  // Both buttons describe one selection. Share the total only within this
  // render, since the purchase must recheck eligibility and wallet balances.
  wallUpgradeOffers(ids: readonly number[]) {
    const targets = this.wallUpgradeTargets(ids);
    const gold = this.wallQuote(ids, 'gold', targets);
    const elixir = this.wallQuote(ids, 'elixir', targets, gold.cost);
    return { gold, elixir };
  }
  wallUpgradeQuote(ids: readonly number[], resource: WallResource) {
    const targets =
      resource === 'gold' || resource === 'elixir' ? this.wallUpgradeTargets(ids) : null;
    return this.wallQuote(ids, resource, targets);
  }
  private wallQuote(
    ids: readonly number[],
    resource: WallResource,
    targets: ReturnType<GameModel['wallUpgradeTargets']>,
    cost = targets?.walls.reduce((total, b) => total + this.upgradeCost(b), 0) ?? 0,
  ) {
    const walls = targets?.walls ?? [];
    const issue = this.battle
      ? 'Return home to upgrade walls.'
      : !targets
        ? 'Select walls in your village.'
        : !walls.length
          ? 'These walls are at the maximum for your Town Hall.'
          : targets.limitIssue ?? (resource === 'elixir' && targets.selected.some((b) => b.level < 4)
            ? 'Elixir upgrades start at wall level 4 → 5. Upgrade lower-level walls with gold first.'
            : this.busy >= this.builders
              ? 'A free builder is needed for instant wall upgrades.'
              : this.state[resource] >= cost
                ? null
                : cost > this.resourceCap(resource)
                  ? `This upgrade exceeds your ${resource} storage capacity.`
                  : `You need ${cost.toLocaleString()} ${resource}.`);
    // Only resources are missing, which gems can buy while the price fits the storages.
    const short = !!issue && this.state[resource] < cost && issue.startsWith('You need');
    return { walls, cost, skipped: ids.length - walls.length, issue, short, limitIssue: targets?.limitIssue };
  }
  upgradeWalls(ids: readonly number[], resource: WallResource) {
    const quote = this.wallUpgradeQuote(ids, resource);
    if (quote.short) {
      // The Town Hall can finish upgrading while the offer is open. Keep the
      // quoted pieces rather than adding newly eligible walls on confirmation.
      const quotedIds = quote.walls.map((wall) => wall.id);
      this.lacking(
        resource,
        quote.cost,
        quote.issue!,
        () => this.upgradeWalls(quotedIds, resource),
        () => {
          const current = this.wallUpgradeQuote(quotedIds, resource);
          if (current.issue && !current.short) return current.issue;
          return current.cost === quote.cost && current.walls.length === quotedIds.length
            ? null
            : 'The wall upgrade has changed. Select the walls again.';
        },
        `Upgrade ${quotedIds.length} ${quotedIds.length === 1 ? 'wall' : 'walls'}`,
      );
      return false;
    }
    if (quote.issue) {
      this.notify(quote.issue);
      return false;
    }
    // Validate the whole purchase before charging once; no transient timers or builder reservations.
    this.state[resource] -= quote.cost;
    return this.finishWallUpgrades(quote.walls);
  }
  /** Shared completion after either resources or Wall Rings have been validated and spent. */
  private finishWallUpgrades(walls: readonly Building[]) {
    this.starterEvent({ type: 'WallUpgradeHome', amount: walls.length });
    for (const b of walls) {
      b.level++;
      b.maxHp = buildingHp(b.kind, b.level);
      b.hp = b.maxHp;
    }
    const anchor = walls.find((b) => b.id === this.selected) ?? walls[0];
    this.onEffect({ type: 'upgrade', x: anchor.x + 0.5, y: anchor.y + 0.5 });
    this.notify(`${walls.length === 1 ? 'Wall' : `${walls.length} walls`} upgraded instantly.`);
    this.changed();
    return true;
  }
  beginWallMove() {
    const walls = this.selectedWalls;
    const anchor = walls.find((b) => b.id === this.selected);
    if (!anchor || !this.wallAxis || walls.length < 2) return false;
    this.wallMove = {
      anchorId: anchor.id,
      axis: this.wallAxis,
      source: walls.map(({ id, x, y }) => ({ id, x, y })),
      x: anchor.x,
      y: anchor.y,
      turns: 0,
    };
    this.changed();
    return true;
  }
  get wallPreview() {
    return this.wallMove && !this.battle ? wallDestinations(this.wallMove) : [];
  }
  get wallPlacementIssue() {
    if (this.battle || !this.wallMove) return 'Select a wall row at home.';
    return wallMoveIssue(this.wallMove, this.placedBuildings, this.obstacles, this.decorations);
  }
  previewWallMove(x: number, y: number) {
    if (this.battle || !this.wallMove || !Number.isInteger(x) || !Number.isInteger(y)) return false;
    if (this.wallMove.x === x && this.wallMove.y === y) return true;
    this.wallMove.x = x;
    this.wallMove.y = y;
    this.changed();
    return true;
  }
  rotateWallMove() {
    if (this.battle || !this.wallMove) return false;
    this.wallMove.turns = (this.wallMove.turns + 1) % 4;
    this.changed();
    return true;
  }
  confirmWallMove() {
    const issue = this.wallPlacementIssue;
    if (issue) {
      this.notify(issue);
      return false;
    }
    const move = this.wallMove!,
      target = this.wallPreview;
    const changed = target.some((s, i) => s.x !== move.source[i].x || s.y !== move.source[i].y);
    if (changed && this.editing) this.recordPositions();
    // Every destination was validated against the current village before any coordinate changes.
    for (const slot of target) {
      const b = this.state.buildings.find((b) => b.id === slot.id)!;
      b.x = slot.x;
      b.y = slot.y;
    }
    this.selected = move.anchorId;
    this.wallGroup = target.map((b) => b.id);
    this.wallAxis = move.turns % 2 ? (move.axis === 'x' ? 'y' : 'x') : move.axis;
    this.notify(changed ? `${target.length} walls moved.` : 'Wall row kept in place.');
    this.changed();
    return true;
  }
  private startBuildingUpgrade(b: Building, price: UpgradePayment & { seconds: number }) {
    const { cost, resource, seconds } = price;
    if (!this.itemCoversCost) {
      this.state[resource] -= cost;
      b.upgradePayment = { resource, cost };
    }
    if (isCollector(b.kind)) {
      delete b.gemBoostUntil;
      const potion = this.state.boosts?.resources;
      if (potion && potion.end > this.clock) b.resourceBoostCanceledUntil = potion.end;
    }
    b.upgradeStart = this.clock;
    b.upgradeEnd = this.clock + seconds * 1000;
  }
  private clearBuildingJob(b: Building) {
    delete b.upgradeStart;
    delete b.upgradeEnd;
    delete b.upgradePayment;
    delete b.guardianTraining;
    delete b.improving;
    delete b.moduleUpgrade;
  }
  cancelBuildingUpgrade(review: UpgradeCancellation) {
    if (this.itemCoversCost || !currentCancellation(this, review)) return false;
    const { building, resource, refund } = review;
    this.clearBuildingJob(building);
    const apprentice = this.state.helpers?.builder;
    const target = apprentice?.job?.target;
    if (apprentice && target && 'building' in target && target.building === building.id)
      delete apprentice.job;
    this.state[resource] += refund;
    this.notify(`${review.name} upgrade canceled. ${refund.toLocaleString()} ${GEM_TEXTS[resource]} refunded.`);
    this.changed();
    return true;
  }
  upgradeCost(b: Building) {
    return upgradeCost(b.kind, b.level);
  }
  upgradeSeconds(b: Building) {
    return upgradeSeconds(b.kind, b.level);
  }
  /** Gems to skip whatever is left of this building's timer. */
  finishCost(b: Pick<Building, 'upgradeEnd'>) {
    return b.upgradeEnd && b.upgradeEnd > this.clock ? gemCost((b.upgradeEnd - this.clock) / 1000) : 0;
  }
  /**
   * Why a building cannot start its next level now, in the order `upgrade` checks, or null when
   * it can. A required building gives the card a destination for its shortcut.
   */
  upgradeIssue(
    b: Building,
    busyBuilders?: number | null,
  ): {
    kind: 'running' | 'maximum' | 'townhall' | 'prerequisite' | 'builders' | 'resources';
    reason: string;
    requiredBuilding?: BuildingKind;
  } | null {
    if (b.upgradeEnd) return { kind: 'running', reason: 'Already upgrading.' };
    if (b.level >= BUILDINGS[b.kind].maxLevel)
      return { kind: 'maximum', reason: 'This building is at its maximum level.' };
    if (b.kind === 'wall' && b.level + 1 === LIMITED_WALL_LEVEL) {
      const reason = this.wallLimitIssue([b]);
      if (reason) return { kind: 'maximum', reason };
    }
    if (b.level >= this.maxLevel(b.kind))
      return {
        kind: 'townhall',
        reason: `Upgrade your Town Hall to raise this past level ${b.level}.`,
      };
    if (b.kind === 'townhall') {
      const reason = this.townHallHeroHallIssue(b.level);
      if (reason) return { kind: 'prerequisite', reason, requiredBuilding: 'herohall' };
    }
    if (b.kind !== 'wall') {
      if (busyBuilders === undefined) {
        const total = this.builders;
        busyBuilders = this.busy >= total ? total : null;
      }
      if (busyBuilders !== null)
        return { kind: 'builders', reason: `All ${busyBuilders} builders are busy.` };
    }
    if (b.kind === 'townhall') {
      const issue = this.townHallMergeIssue(b.level);
      if (issue) {
        const merge =
          MERGED_KINDS.find((kind) => issue.includes(BUILDINGS[kind].name)) ??
          townHallMergeInputs(b.level + 1).find((input) =>
            issue.includes(BUILDINGS[input.kind].name),
          )?.kind;
        return {
          kind: 'prerequisite',
          reason: issue,
          ...(merge ? { requiredBuilding: merge } : {}),
        };
      }
    }
    const resource = BUILDINGS[b.kind].resource,
      cost = this.upgradeCost(b);
    if (this.state[resource] < cost)
      return {
        kind: 'resources',
        reason: `Need ${(cost - this.state[resource]).toLocaleString()} more ${resource === 'dark' ? 'dark elixir' : resource}.`,
      };
    return null;
  }
  upgrade(id: number): void {
    if (this.battle) return;
    if (this.state.buildings.find((b) => b.id === id)?.kind === 'wall') {
      this.upgradeWalls([id], 'gold');
      return;
    }
    const b = this.state.buildings.find((b) => b.id === id);
    if (!b || b.upgradeEnd) return;
    if (b.level >= BUILDINGS[b.kind].maxLevel)
      return this.notify('This building is at its maximum level.');
    if (b.level >= this.maxLevel(b.kind))
      return this.notify(`Upgrade your Town Hall to raise this past level ${b.level}.`);
    if (b.kind === 'townhall') {
      if (this.state.editorSlot !== undefined && townHallMergeInputs(b.level + 1).length)
        return this.notify('Finish editing before merging buildings into the Town Hall.');
      const reason = this.townHallHeroHallIssue(b.level);
      if (reason) return this.notify(reason);
    }
    if (b.kind !== 'wall' && this.busy >= this.builders)
      return this.notify('All builders are busy.');
    const d = BUILDINGS[b.kind],
      cost = this.upgradeCost(b);
    if (b.kind === 'townhall') {
      const issue = this.townHallMergeIssue(b.level);
      if (issue) return this.notify(issue);
    }
    const reviewedLevel = b.level;
    if (!this.itemCoversCost && this.state[d.resource] < cost)
      return this.lacking(
        d.resource,
        cost,
        `You need ${cost.toLocaleString()} ${d.resource}.`,
        () => this.upgrade(id),
        () => {
          if (
            this.state.buildings.find((v) => v.id === id) !== b ||
            b.level !== reviewedLevel ||
            this.upgradeCost(b) !== cost
          )
            return 'The building upgrade has changed. Review it again.';
          const issue = this.upgradeIssue(b);
          return issue && issue.kind !== 'resources' ? issue.reason : null;
        },
        `Upgrade ${d.name} to level ${reviewedLevel + 1}`,
      );
    this.startBuildingUpgrade(b, { resource: d.resource, cost, seconds: this.upgradeSeconds(b) });
    if (b.kind === 'townhall') {
      // The Town Hall 17 upgrade merges the level 7 Eagle Artillery into the Inferno Artillery.
      for (const input of townHallMergeInputs(b.level + 1)) {
        const merged = this.state.buildings.find(
          (v) => v.kind === input.kind && v.level >= input.level && !v.upgradeEnd,
        );
        if (merged) this.state.buildings = this.state.buildings.filter((v) => v !== merged);
      }
    }
    this.starterEvent({ type: 'StartUpgradeHome', amount: 1 });
    this.notify(`Upgrading ${d.name} to level ${b.level + 1}.`);
    this.changed();
  }
  get guardianHome() {
    const hall = this.townhall;
    if (hall?.level === 18) return hall;
    if (hall?.level === 19)
      return this.state.buildings.find(b => b.kind === 'guardianshrine' && !b.constructing);
    return undefined;
  }
  selectGuardian(kind: GuardianKind) {
    if (this.battle) return false;
    const th = this.guardianHome;
    if (!th || !GUARDIAN_KINDS.includes(kind)) return false;
    const training = trainingGuardian(th);
    if (training === kind) {
      this.notify(`${GUARDIAN_NAMES[kind]} is upgrading.`);
      return false;
    }
    if (training) th.guardianTraining = training;
    th.guardian = kind;
    th.guardianLevel = guardianLevelFor(th, kind);
    this.notify(`${GUARDIAN_NAMES[kind]} now guards your ${BUILDINGS[th.kind].name}.`);
    this.changed();
    return true;
  }
  /**
   * Crafting Station: put a Crafted Defense on the platform. Switching is free and instant, and
   * each defense keeps its own modules, as in the original.
   */
  chooseCrafted(id: number, kind: CraftedKind) {
    const b = this.state.buildings.find((v) => v.id === id);
    if (this.battle || !b || b.kind !== 'craftingstation' || !validCraftedKind(kind)) return false;
    if (b.crafted === kind) return true;
    b.crafted = kind;
    const hp = buildingMaxHp(b);
    b.hp = b.maxHp > 0 ? Math.min(1, b.hp / b.maxHp) * hp : hp;
    b.maxHp = hp;
    this.notify(`${craftedName(kind)} is on the Crafting Station.`);
    this.changed();
    return true;
  }
  /** Crafting Station: raise one module of one Crafted Defense with a builder. */
  upgradeCraftedModule(id: number, kind: CraftedKind, module: number) {
    const b = this.state.buildings.find((v) => v.id === id);
    if (this.battle || !b || b.kind !== 'craftingstation' || b.upgradeEnd || b.constructing)
      return false;
    if (!validCraftedKind(kind) || !Number.isInteger(module) || module < 0 || module > 2)
      return false;
    const level = b.craftedModules?.[kind]?.[module] ?? 1;
    const next = moduleUpgrade(kind, module, level);
    if (!next) return false;
    if (next.townHall > this.townhallLevel) {
      this.notify(`Requires Town Hall ${next.townHall}.`);
      return false;
    }
    if (this.busy >= this.builders) {
      this.notify('All builders are busy.');
      return false;
    }
    if (this.state[next.resource] < next.cost) {
      this.lacking(
        next.resource,
        next.cost,
        `You need ${next.cost.toLocaleString()} ${next.resource}.`,
        () => {
          this.upgradeCraftedModule(id, kind, module);
        },
        () => {
          const current = this.state.buildings.find((v) => v.id === id);
          if (current !== b || current.kind !== 'craftingstation')
            return 'The Crafting Station is no longer available.';
          if ((current.craftedModules?.[kind]?.[module] ?? 1) !== level)
            return 'This module has changed. Review its upgrade again.';
          if (current.constructing || current.upgradeEnd)
            return 'The Crafting Station already has a builder job.';
          if (next.townHall > this.townhallLevel) return `Requires Town Hall ${next.townHall}.`;
          if (this.busy >= this.builders) return 'All builders are busy.';
          if (this.state[next.resource] < next.cost && this.resourceCap(next.resource) < next.cost)
            return 'Storage cannot hold the cost of this module.';
          return null;
        },
        `Upgrade ${craftedName(kind)} ${craftedModules(kind)[module].name} to level ${next.level}`,
      );
      return false;
    }
    this.startBuildingUpgrade(b, next);
    b.improving = 'module';
    b.moduleUpgrade = { kind, module };
    this.notify(
      `Upgrading ${craftedName(kind)} ${craftedModules(kind)[module].name} to level ${next.level}.`,
    );
    this.changed();
    return true;
  }
  /** A named upgrade leaves the defending Guardian in place. */
  upgradeGuardian(requested?: GuardianKind) {
    if (this.battle) return false;
    const th = this.guardianHome;
    if (!th || th.upgradeEnd || th.constructing) return false;
    const reviewedGuardian = requested ?? th.guardian ?? 'longshot';
    if (!GUARDIAN_KINDS.includes(reviewedGuardian)) return false;
    const reviewedLevel = guardianLevelFor(th, reviewedGuardian);
    const next = guardianUpgrade(reviewedGuardian, reviewedLevel, th);
    if (!next) return false;
    if (this.busy >= this.builders) {
      this.notify('All builders are busy.');
      return false;
    }
    if (this.state[next.resource] < next.cost) {
      this.lacking(
        next.resource,
        next.cost,
        `You need ${next.cost.toLocaleString()} ${next.resource}.`,
        () => this.upgradeGuardian(requested),
        () => {
          if (
            this.guardianHome !== th ||
            th.upgradeEnd ||
            th.constructing ||
            (!requested && (th.guardian ?? 'longshot') !== reviewedGuardian) ||
            guardianLevelFor(th, reviewedGuardian) !== reviewedLevel
          )
            return 'The Guardian upgrade has changed. Review it again.';
          return this.busy >= this.builders ? 'All builders are busy.' : null;
        },
        `Upgrade ${GUARDIAN_NAMES[reviewedGuardian]} to level ${next.level}`,
      );
      return false;
    }
    this.startBuildingUpgrade(th, next);
    th.improving = 'guardian';
    th.guardianTraining = reviewedGuardian;
    this.notify(`Upgrading ${GUARDIAN_NAMES[reviewedGuardian]} to level ${next.level}.`);
    this.changed();
    return true;
  }
  /** A Supercharge improves a fully upgraded building without changing its level. */
  superchargeOffer(b: Building, blocked?: boolean) {
    if (this.battle || b.upgradeEnd || b.constructing || b.level !== BUILDINGS[b.kind].maxLevel)
      return null;
    const quote = superchargeQuote(b.kind, b.supercharge);
    if (!quote) return null;
    const issue = this.townhallLevel < quote.townhall
      ? { kind: 'locked' as const, reason: `Supercharges need Town Hall ${quote.townhall}.` }
      : (blocked ?? this.busy >= this.builders)
        ? { kind: 'busy' as const, reason: 'All builders are busy.' }
        : null;
    return { ...quote, issue };
  }

  supercharge(id: number) {
    const b = this.state.buildings.find((v) => v.id === id);
    if (!b) return false;
    const kind = b.kind;
    const quote = this.superchargeOffer(b);
    if (!quote) return false;
    if (quote.issue) {
      this.notify(quote.issue.reason);
      return false;
    }
    if (this.state[quote.resource] < quote.cost) {
      this.lacking(
        quote.resource,
        quote.cost,
        `You need ${quote.cost.toLocaleString()} ${quote.resource}.`,
        () => this.supercharge(id),
        () => {
          const live = this.superchargeOffer(b);
          if (
            this.state.buildings.find((v) => v.id === id) !== b ||
            b.kind !== kind ||
            !live ||
            live.charge !== quote.charge ||
            live.resource !== quote.resource ||
            live.seconds !== quote.seconds ||
            live.cost !== quote.cost ||
            live.issue?.kind === 'locked'
          )
            return 'The reviewed supercharge is no longer available.';
          return live.issue?.reason ?? null;
        },
        `Supercharge ${BUILDINGS[b.kind].name}`,
      );
      return false;
    }
    this.startBuildingUpgrade(b, quote);
    b.improving = 'supercharge';
    this.notify(`Supercharging ${BUILDINGS[b.kind].name} — ${formatTime(quote.seconds)}.`);
    this.changed();
    return true;
  }
  finish(id: number) {
    if (this.battle) return;
    const b = this.state.buildings.find((b) => b.id === id);
    if (!b?.upgradeEnd) return;
    const cost = this.finishCost(b);
    if (this.state.gems < cost) return this.notify('Not enough gems.');
    this.state.gems -= cost;
    if (b.upgradeEnd > this.clock) finishTimerNow(b, this.clock);
    this.tick(this.clock);
    this.changed();
  }
  move(id: number) {
    if (this.battle || this.moving === id) return;
    const b = this.state.buildings.find((b) => b.id === id);
    if (!b) return;
    this.cancelNativeHandling();
    this.moving = id;
    this.placement = b.kind;
    this.decorationPlacement = null;
    this.movingObstacle = null;
    this.movingDecoration = null;
    this.selected = null;
    this.nativeBuildingHandling(b, 'pickup');
    this.changed();
  }
  private nativeBuildingHandling(b: Building, action: 'pickup' | 'place' | 'cancel') {
    if (
      !this.battle &&
      (b.kind === 'archertower' ||
        b.kind === 'darkdrill' ||
        b.kind === 'tesla' ||
        b.kind === 'bombtower' ||
        b.kind === 'seekingairmine' ||
        b.kind === 'airsweeper' ||
        b.kind === 'mortar' ||
        b.kind === 'cannon' ||
        b.kind === 'xbow' ||
        b.kind === 'wizardtower')
    ) {
      const size = BUILDINGS[b.kind].size;
      this.onEffect({
        type: `${b.kind}-${action}`,
        sourceId: b.id,
        x: b.x + size / 2,
        y: b.y + size / 2,
      });
    }
  }
  private cancelNativeHandling() {
    const b = this.state.buildings.find((b) => b.id === this.moving);
    if (b) this.nativeBuildingHandling(b, 'cancel');
    this.endDrag(true);
  }
  cancel() {
    this.cancelNativeHandling();
    if (this.placement || this.decorationPlacement || this.movingObstacle !== null) this.notify('');
    this.selected = null;
    this.placement = null;
    this.moving = null;
    this.decorationPlacement = null;
    this.movingDecoration = null;
    this.movingObstacle = null;
    this.activeSpell = null;
    this.activeHero = false;
    this.activeHeroKind = null;
    this.changed();
  }

  // ---------------------------------------------------------------- edit mode
  private positions(): Layout['slots'] {
    return this.state.buildings.map((b) => ({
      id: b.id,
      x: b.x,
      y: b.y,
      ...(b.kind === 'airsweeper' || b.kind === 'firespitter'
        ? { direction: b.direction ?? 0 }
        : {}),
      ...(b.kind === 'skeletontrap' ? { skeletonMode: b.skeletonMode ?? 'ground' } : {}),
      ...(b.kind === 'inferno' ? { infernoMode: b.infernoMode ?? 'single' } : {}),
      ...(b.kind === 'xbow' ? { xbowMode: b.xbowMode ?? 'ground' } : {}),
      ...(b.kind === 'spelltower'
        ? { spellTowerWeapon: b.spellTowerWeapon ?? 'rage', spellMode: b.spellMode ?? 'rage' }
        : {}),
      ...(b.kind === 'multigeartower' ? { gearMode: b.gearMode ?? 'long' } : {}),
    }));
  }
  toggleSkeletonMode() {
    if (this.battle || this.placement || this.wallMove) return false;
    const b = this.state.buildings.find((v) => v.id === this.selected);
    if (!b || b.kind !== 'skeletontrap' || b.constructing || !validSkeletonMode(b.skeletonMode))
      return false;
    if (this.editing) this.recordPositions();
    b.skeletonMode = b.skeletonMode === 'air' ? 'ground' : 'air';
    this.changed();
    return true;
  }
  toggleInfernoMode() {
    if (this.battle || this.placement || this.wallMove) return false;
    const b = this.state.buildings.find((v) => v.id === this.selected);
    if (!b || b.kind !== 'inferno' || b.constructing || !validInfernoMode(b.infernoMode))
      return false;
    if (this.editing) this.recordPositions();
    b.infernoMode = b.infernoMode === 'multi' ? 'single' : 'multi';
    this.changed();
    return true;
  }
  toggleXbowMode(mode?: XbowMode) {
    if (this.battle || this.placement || this.wallMove) return false;
    const b = this.state.buildings.find((v) => v.id === this.selected);
    if (!b || b.kind !== 'xbow' || b.constructing || !validXbowMode(b.xbowMode)) return false;
    const current = b.xbowMode ?? 'ground';
    const next = mode ?? (current === 'both' ? 'ground' : 'both');
    if (next === current) return false;
    if (this.editing) this.recordPositions();
    b.xbowMode = next;
    this.onEffect({ type: 'xbow-mode', sourceId: b.id, x: b.x + 1.5, y: b.y + 1.5 });
    this.changed();
    return true;
  }
  /** Spell Tower: cycle through the spells its level has unlocked. */
  cycleSpellTowerMode() {
    if (this.battle || this.placement || this.wallMove) return false;
    const b = this.state.buildings.find((v) => v.id === this.selected);
    if (!b || b.kind !== 'spelltower' || b.constructing) return false;
    const modes = spellTowerModes(b.level);
    if (modes.length < 2) return false;
    if (this.editing) this.recordPositions();
    b.spellMode = modes[(modes.indexOf(b.spellMode ?? 'rage') + 1) % modes.length];
    this.changed();
    return true;
  }
  /** Multi-Gear Tower: Long Range or Fast Attack. */
  toggleGearMode(mode?: GearMode) {
    if (this.battle || this.placement || this.wallMove) return false;
    const b = this.state.buildings.find((v) => v.id === this.selected);
    if (!b || b.kind !== 'multigeartower' || b.constructing) return false;
    const current = b.gearMode ?? 'long';
    const next = mode ?? (current === 'fast' ? 'long' : 'fast');
    if (next === current) return false;
    if (this.editing) this.recordPositions();
    b.gearMode = next;
    this.changed();
    return true;
  }
  /** Cycles the three original Spell Tower weapons, like the X-Bow's targeting mode. */
  cycleSpellTowerWeapon() {
    if (this.battle || this.placement || this.wallMove) return false;
    const b = this.state.buildings.find((v) => v.id === this.selected);
    if (!b || b.kind !== 'spelltower' || b.constructing) return false;
    if (this.editing) this.recordPositions();
    b.spellTowerWeapon =
      SPELL_TOWER_CYCLE[
        (SPELL_TOWER_CYCLE.indexOf(b.spellTowerWeapon ?? 'rage') + 1) % SPELL_TOWER_CYCLE.length
      ];
    this.changed();
    return true;
  }
  rotateSweeper() {
    if (this.battle || this.placement || this.wallMove) return false;
    const b = this.state.buildings.find((v) => v.id === this.selected);
    if (
      !b ||
      (b.kind !== 'airsweeper' && b.kind !== 'firespitter') ||
      b.constructing ||
      !validDirection(b.direction)
    )
      return false;
    if (this.editing) this.recordPositions();
    // The Firespitter turns in 90-degree steps along tile edges (client AimRotateStep 90).
    b.direction =
      b.kind === 'firespitter'
        ? (Math.floor((b.direction ?? 0) / 2) * 2 + 2) % 8
        : ((b.direction ?? 0) + 1) % 8;
    this.changed();
    return true;
  }
  private recordPositions(positions = this.positions()) {
    this.pushEditorStep({ slots: positions, stored: this.state.editorStored });
  }
  private pushEditorStep(step: EditorStep) {
    this.undoStack.push(step);
    if (this.undoStack.length > 60) this.undoStack.shift();
    this.redoStack = [];
  }
  /**
   * Move buildings to `slots`, but only as a whole. A stored arrangement says nothing
   * about buildings raised since it was saved, so applying it blindly can stack two
   * structures on the same tiles — a corruption that survives saving and reloading.
   */
  private layoutPositions(slots: Layout['slots'], stored?: readonly number[]) {
    const held = new Set(stored);
    const moved = new Map(slots.map((s) => [s.id, s]));
    const placed = this.state.buildings.map((b) => {
      const slot = moved.get(b.id);
      return { held: held.has(b.id), kind: b.kind, x: slot?.x ?? b.x, y: slot?.y ?? b.y };
    });
    // Reuse the save validator's tile grid, including for large wall inventories.
    if (!validArrangement(held.size ? placed.filter((b) => !b.held) : placed)) return false;
    return { moved, placed };
  }
  private applyPositions(
    slots: Layout['slots'],
    keepDecorations = false,
    stored?: readonly number[],
  ) {
    const fit = this.layoutPositions(slots, stored);
    if (!fit) return false;
    const { moved, placed } = fit;
    if (
      keepDecorations &&
      placed.some(({ kind, x, y }) =>
        overlapsDecoration(this.decorations, x, y, BUILDINGS[kind].size),
      )
    )
      return false;
    for (const [i, b] of this.state.buildings.entries()) {
      b.x = placed[i].x;
      b.y = placed[i].y;
      if (b.kind === 'airsweeper' || b.kind === 'firespitter')
        b.direction = moved.get(b.id)?.direction ?? b.direction ?? 0;
      if (b.kind === 'skeletontrap')
        b.skeletonMode = moved.get(b.id)?.skeletonMode ?? b.skeletonMode ?? 'ground';
      if (b.kind === 'inferno')
        b.infernoMode = moved.get(b.id)?.infernoMode ?? b.infernoMode ?? 'single';
      if (b.kind === 'xbow') b.xbowMode = moved.get(b.id)?.xbowMode ?? b.xbowMode ?? 'ground';
      if (b.kind === 'spelltower') {
        b.spellTowerWeapon = moved.get(b.id)?.spellTowerWeapon ?? b.spellTowerWeapon ?? 'rage';
        // Older layouts carry no spell; a spell the tower's level has not opened is ignored.
        const spell = moved.get(b.id)?.spellMode;
        if (spell && spellTowerModes(b.level).includes(spell)) b.spellMode = spell;
      }
      if (b.kind === 'multigeartower') {
        const gear = moved.get(b.id)?.gearMode;
        if (gear) b.gearMode = gear;
      }
    }
    this.setInventory(stored);
    return true;
  }
  get canUndo() {
    return this.undoStack.length > 0;
  }
  /** Starts a gesture whose preview is committed as one undo entry on release. */
  beginDrag() {
    this.endDrag(true);
    this.dragGesture = true;
  }
  endDrag(cancelled = false) {
    const b = this.state.buildings.find((b) => b.id === this.draggedBuilding);
    const origin = this.dragOrigin;
    const blocked = this.dragBlocked;
    const swapTargetId = this.dragSwapTarget;
    const wasHeld = this.dragGesture;
    this.draggedBuilding = null;
    this.dragOpen = false;
    this.dragGesture = false;
    this.dragOrigin = null;
    this.dragTarget = null;
    this.dragBlocked = false;
    this.dragSwapTarget = null;
    if (!b) {
      if (wasHeld && blocked && !cancelled)
        this.notify('That spot is blocked. The building stayed in place.');
      if (wasHeld) this.changed();
      return;
    }
    if (!cancelled && swapTargetId !== null) {
      const target = this.state.buildings.find((v) => v.id === swapTargetId);
      if (target && target.id !== b.id && BUILDINGS[target.kind].size === BUILDINGS[b.kind].size) {
        const before = this.positions();
        const bx = origin ? origin.x : b.x;
        const by = origin ? origin.y : b.y;
        const slotB = before.find(({ id }) => id === b.id);
        if (slotB) {
          slotB.x = bx;
          slotB.y = by;
        }
        const tx = target.x,
          ty = target.y;
        b.x = tx;
        b.y = ty;
        target.x = bx;
        target.y = by;
        this.recordPositions(before);
        this.stashCoveredDecorations();
        this.nativeBuildingHandling(b, 'place');
        this.notify(`Swapped ${BUILDINGS[b.kind].name} and ${BUILDINGS[target.kind].name}.`);
        this.changed();
        return;
      }
    }
    const discard = cancelled || (origin !== null && blocked);
    if (origin) {
      if (discard) {
        b.x = origin.x;
        b.y = origin.y;
        if (!cancelled) this.notify('That spot is blocked. The building was returned.');
      } else if (b.x !== origin.x || b.y !== origin.y) {
        const before = this.positions();
        const slot = before.find(({ id }) => id === b.id)!;
        slot.x = origin.x;
        slot.y = origin.y;
        this.recordPositions(before);
      }
    }
    this.nativeBuildingHandling(b, discard ? 'cancel' : 'place');
    if (origin) this.changed();
  }
  get canRedo() {
    return this.redoStack.length > 0;
  }
  // Regrowth must leave room to cancel even after an offline interval.
  private editorTiles: { x: number; y: number; size: number }[] = [];
  private reserveEditorTiles(slots: Layout['slots']) {
    const sizes = new Map(this.state.buildings.map((b) => [b.id, BUILDINGS[b.kind].size]));
    this.editorTiles = slots.flatMap(({ id, x, y }) => {
      const size = sizes.get(id);
      return size ? [{ x, y, size }] : [];
    });
  }
  resumeEditor() {
    this.endDrag(true);
    this.undoStack = [];
    this.redoStack = [];
    this.editing = !!this.state.editorOrigin;
    this.resetEditorViews();
    this.reserveEditorTiles(this.state.editorOrigin ?? []);
  }
  private ensureEditorOrigin() {
    // Buildings added since entry also need a recovery slot before removal.
    const origin = this.state.editorOrigin;
    if (!origin) return false;
    if (origin.length !== this.state.buildings.length) {
      const known = new Set(origin.map((slot) => slot.id));
      const expanded = [...origin, ...this.positions().filter((slot) => !known.has(slot.id))];
      if (!this.layoutPositions(expanded)) return false;
      this.state.editorOrigin = expanded;
      this.reserveEditorTiles(expanded);
    }
    return true;
  }
  private setInventory(ids?: readonly number[]) {
    if (ids?.length) this.state.editorStored = ids;
    else delete this.state.editorStored;
  }
  editErase = false;
  toggleErase() {
    if (!this.editing || this.editorPlacementPending || this.editPhotoMode || this.moveAll) return;
    this.selected = null;
    this.editErase = !this.editErase;
    this.notify(this.editErase ? 'Tap buildings to move them into inventory.' : '');
    this.changed();
  }
  storeBuildings(id?: number) {
    if (
      !this.editing ||
      this.battle ||
      this.editorPlacementPending ||
      this.editPhotoMode ||
      this.moveAll
    )
      return false;
    const placed = this.placedBuildings;
    if (!placed.length || (id !== undefined && !placed.some((b) => b.id === id))) return false;
    if (!this.ensureEditorOrigin()) return false;
    this.recordPositions();
    this.selected = null;
    if (id === undefined) {
      this.setInventory(this.state.buildings.map((b) => b.id));
      this.editorView = 'normal';
      this.editErase = false;
    } else this.setInventory([...(this.state.editorStored ?? []), id]);
    this.changed();
    return true;
  }
  pickStored(id: number) {
    if (
      !this.editing ||
      this.battle ||
      this.editorPlacementPending ||
      this.moveAll ||
      this.editPhotoMode ||
      !this.state.editorStored?.includes(id)
    )
      return false;
    this.editErase = false;
    this.editorView = 'normal';
    this.move(id);
    return this.moving === id;
  }
  beginEdit() {
    if (this.battle || this.editing) return;
    this.state.editorOrigin = this.positions();
    this.reserveEditorTiles(this.state.editorOrigin);
    this.cancelNativeHandling();
    this.editing = true;
    this.resetEditorViews();
    this.dragOpen = false;
    this.dragSwapTarget = null;
    this.selected = null;
    this.placement = null;
    this.moving = null;
    this.decorationPlacement = null;
    this.movingDecoration = null;
    this.movingObstacle = null;
    // A shared layout restored before entering Edit already has an undo entry.
    this.notify('Edit mode — drag buildings to move or drop onto a matching size to swap.');
    this.changed();
  }
  private clearEditor() {
    if (this.editing) {
      this.undoStack = [];
      this.redoStack = [];
    }
    this.editing = false;
    delete this.state.editorOrigin;
    delete this.state.editorSlot;
    this.setInventory();
    this.editorTiles = [];
    this.resetEditorViews();
  }
  get editingInactiveSlot() {
    return this.state.editorSlot !== undefined && this.state.editorSlot !== this.state.activeLayout;
  }
  get canFinishLater() {
    return this.editingInactiveSlot && !!this.state.editorStored;
  }
  private restoreEditorOrigin() {
    const origin = this.state.editorOrigin;
    if (!origin) return false;
    if (this.layoutOverlapsObstacles(origin)) {
      this.notify('Move the obstacle on the original layout before canceling.');
      return false;
    }
    if (!this.applyPositions(origin, true)) {
      this.notify('Clear the original building spaces before canceling.');
      return false;
    }
    return true;
  }
  /** Snapshot the draft before returning to the home grid. Write only after the return succeeds. */
  endEdit(finishLater = false) {
    const { editorSlot, editorStored } = this.state;
    if (editorStored && !(finishLater && this.canFinishLater)) {
      this.notify(
        editorSlot === undefined
          ? editorSource.unfinished
          : layoutSource.labels.TID_EDIT_MODE_CANNOT_SAVE,
      );
      return false;
    }
    if (editorSlot !== undefined) {
      if (this.battle || this.moveAll || this.editorPlacementPending) return false;
      const slots = this.positions();
      if (this.editingInactiveSlot && !this.restoreEditorOrigin()) return false;
      this.writeLayout(editorSlot, slots, editorStored);
      this.notify(
        `${this.layouts[editorSlot].name} saved.${editorStored ? ' Finish placing buildings before activating it.' : ''}`,
      );
    }
    this.closeEditor();
    return true;
  }
  private closeEditor() {
    this.endDrag(true);
    this.wallMove = null;
    this.clearEditor();
    this.changed();
  }
  /** Keep construction progress, inventory, production and rewards earned during editing. */
  discardEdit() {
    if (!this.editing || this.battle || this.moveAll || this.editorPlacementPending) return false;
    if (!this.restoreEditorOrigin()) return false;
    this.cancel();
    this.closeEditor();
    return true;
  }
  get editorPlacementPending() {
    return (
      this.holdingBuildingForEdit ||
      !!this.wallMove ||
      !!this.placement ||
      !!this.decorationPlacement ||
      this.movingObstacle !== null
    );
  }
  toggleEditScoutView() {
    this.toggleEditorView('scout');
  }
  toggleEditorView(view: 'walls' | 'scout' | 'gaps') {
    if (
      !this.editing ||
      this.battle ||
      this.moveAll ||
      this.editPhotoMode ||
      this.editorPlacementPending
    )
      return;
    this.selected = null;
    this.editorView = this.editorView === view ? 'normal' : view;
    if (this.editCheckGaps) {
      const n = this.scoutBoundary.gaps.length;
      this.notify(
        n
          ? `${n} enclosed deployment ${n === 1 ? 'gap' : 'gaps'} highlighted.`
          : 'No enclosed deployment gaps.',
      );
    } else if (this.editWallsOnly) {
      this.notify('View Walls · Only wall segments are shown.');
    } else if (this.editScoutView) {
      this.notify('Scout View — traps hidden & red no-deploy border shown.');
    } else this.notify('');
    this.changed();
  }
  toggleEditPhotoMode() {
    if (!this.editing || this.battle || this.moveAll || this.editorPlacementPending) return;
    this.editPhotoMode = !this.editPhotoMode;
    this.changed();
  }

  beginMoveAll() {
    if (
      !this.editing ||
      this.battle ||
      this.editPhotoMode ||
      this.moveAll ||
      this.editorPlacementPending
    )
      return false;
    this.selected = null;
    this.editorView = 'normal';
    if (!this.placedBuildings.length) return false;
    this.editErase = false;
    this.moveAll = { dx: 0, dy: 0, buildings: this.placedBuildings, issue: '' };
    this.changed();
    return true;
  }
  shiftVillage(direction: ShiftDirection) {
    const preview = this.moveAll;
    if (!preview || !Object.hasOwn(SHIFT_DIRECTIONS, direction)) return false;
    const [x, y] = SHIFT_DIRECTIONS[direction];
    const dx = preview.dx + x,
      dy = preview.dy + y;
    const issue = shiftIssue(this.placedBuildings, dx, dy, this.obstacles, this.decorations);
    if (issue === VILLAGE_EDGE) {
      this.notify('The village cannot move farther in this direction.');
      return false;
    }
    // Only the display list moves. Saves and the history stack keep the
    // original layout even if the app is suspended during a preview.
    const buildings = this.placedBuildings.map((b) => ({ ...b, x: b.x + dx, y: b.y + dy }));
    this.moveAll = { dx, dy, buildings, issue };
    this.changed();
    return true;
  }
  finishMoveAll(confirm: boolean) {
    const preview = this.moveAll;
    if (!preview) return false;
    const { dx, dy } = preview;
    if (confirm) {
      if (!dx && !dy) return false;
      const issue = shiftIssue(this.placedBuildings, dx, dy, this.obstacles, this.decorations);
      if (issue) {
        preview.issue = issue;
        this.notify(issue);
        this.changed();
        return false;
      }
      this.recordPositions();
      for (const b of this.placedBuildings) {
        b.x += dx;
        b.y += dy;
      }
    }
    this.moveAll = null;
    this.notify(confirm ? 'Village moved.' : '');
    this.changed();
    return true;
  }
  /** Finds a single same-size building eligible for Drag-to-Swap at (x, y). */
  private findSwapTarget(b: Building, x: number, y: number): Building | null {
    const size = BUILDINGS[b.kind].size;
    if (x < BUILD_MIN || y < BUILD_MIN || x + size > BUILD_MAX || y + size > BUILD_MAX)
      return null;
    if (overlapsObstacle(this.obstacles, x, y, size)) return null;
    const hits = this.placedBuildings.filter((v) => {
      if (v.id === b.id) return false;
      const vs = BUILDINGS[v.kind].size;
      return x < v.x + vs && x + size > v.x && y < v.y + vs && y + size > v.y;
    });
    if (hits.length !== 1) return null;
    const target = hits[0];
    if (BUILDINGS[target.kind].size !== size) return null;
    const ox = this.dragOrigin ? this.dragOrigin.x : b.x;
    const oy = this.dragOrigin ? this.dragOrigin.y : b.y;
    if (overlapsObstacle(this.obstacles, ox, oy, size)) return null;
    // Target must also clear every third building at the dragged building's origin.
    const originBlocked = this.placedBuildings.some((v) => {
      if (v.id === b.id || v.id === target.id) return false;
      const vs = BUILDINGS[v.kind].size;
      return ox < v.x + vs && ox + size > v.x && oy < v.y + vs && oy + size > v.y;
    });
    return originBlocked ? null : target;
  }
  /** Relocates a building during edit mode. Returns false when the ground is taken. */
  dragTo(id: number, x: number, y: number, overHud = false) {
    const b = this.placedBuildings.find((v) => v.id === id);
    if (!b || !this.editing || this.battle) return false;
    const size = BUILDINGS[b.kind].size;
    const issue = overHud
      ? 'hud'
      : x < BUILD_MIN || y < BUILD_MIN || x + size > BUILD_MAX || y + size > BUILD_MAX
        ? 'edge'
        : !this.canPlace(b.kind, x, y, id)
          ? 'occupied'
          : null;
    const swap = issue === 'occupied' && this.dragGesture ? this.findSwapTarget(b, x, y) : null;
    this.dragSwapTarget = swap?.id ?? null;
    if (swap) {
      if (!this.dragOpen) {
        this.dragOrigin = { x: b.x, y: b.y, size };
        this.dragOpen = true;
        this.draggedBuilding = b.id;
        this.nativeBuildingHandling(b, 'pickup');
      }
      this.dragBlocked = false;
      this.dragTarget = { id, x, y, size, issue: null };
      this.changed();
      return true;
    }
    this.dragBlocked = issue !== null;
    const changed =
      this.dragTarget?.id !== id ||
      this.dragTarget?.x !== x ||
      this.dragTarget?.y !== y ||
      this.dragTarget?.issue !== issue;
    if (this.dragGesture) this.dragTarget = { id, x, y, size, issue };
    if (this.dragBlocked || (b.x === x && b.y === y)) {
      if (this.dragGesture && changed) this.changed(true);
      return !this.dragBlocked;
    }
    if (!this.dragOpen) {
      if (this.dragGesture) this.dragOrigin = { x: b.x, y: b.y, size: BUILDINGS[b.kind].size };
      else this.recordPositions();
      this.dragOpen = true;
      this.draggedBuilding = b.id;
      this.nativeBuildingHandling(b, 'pickup');
    }
    b.x = x;
    b.y = y;
    this.changed();
    return true;
  }
  private layoutOverlapsObstacles(slots: Layout['slots']) {
    if (!this.obstacles.length || !slots.length) return false;
    const buildings = new Map(this.state.buildings.map((b) => [b.id, b]));
    return slots.some((v) => {
      const b = buildings.get(v.id);
      return b && overlapsObstacle(this.obstacles, v.x, v.y, BUILDINGS[b.kind].size);
    });
  }
  private restoreStep(from: EditorStep[], to: EditorStep[], action: 'undo' | 'redo') {
    if (this.moveAll || this.placement || this.wallMove) return;
    if (this.hasBuildingDrag) this.endDrag(action === 'redo');
    const step = from.at(-1);
    if (!step) return this.notify(`Nothing left to ${action}.`);
    const held = new Set(step.stored);
    if (this.layoutOverlapsObstacles(step.slots.filter((s) => !held.has(s.id))))
      return this.notify(`Clear the obstacles beneath this layout before ${action}ing.`);
    const current = { slots: this.positions(), stored: this.state.editorStored };
    if (!this.applyPositions(step.slots, false, step.stored))
      return this.notify(
        `That step cannot be ${action === 'undo' ? 'undone' : 'redone'} around the buildings you have added.`,
      );
    from.pop();
    to.push(current);
    this.selected = this.selected !== null && held.has(this.selected) ? null : this.selected;
    this.stashCoveredDecorations();
    this.changed();
  }
  undo() {
    this.restoreStep(this.undoStack, this.redoStack, 'undo');
  }
  redo() {
    this.restoreStep(this.redoStack, this.undoStack, 'redo');
  }
  get layouts() {
    return this.state.layouts ?? [];
  }
  private writeLayout(slot: number, slots: Layout['slots'], unplaced?: readonly number[]) {
    this.state.layouts ??= [];
    while (this.state.layouts.length < 3)
      this.state.layouts.push({
        name: `Layout ${this.state.layouts.length + 1}`,
        slots: [],
      });
    if (this.state.layouts[slot].slots.length)
      this.overwritten.layouts.set(slot, structuredClone(this.state.layouts[slot]));
    this.state.layouts[slot] = {
      name: this.state.layouts[slot].name,
      slots,
      ...(unplaced?.length ? { unplaced: [...unplaced] } : {}),
    };
  }
  copyLayout(source: number, target: number) {
    if (
      this.battle ||
      !Number.isInteger(target) ||
      target < 0 ||
      target > 2 ||
      this.state.editorSlot !== undefined ||
      this.layouts[source]?.unplaced ||
      source === target ||
      !this.layouts[source]?.slots.length
    )
      return false;
    if (target === this.currentLayoutSlot()) {
      this.notify(layoutSource.labels.TID_LAYOUTS_CANT_REPLACE_ACTIVE);
      return false;
    }
    this.writeLayout(target, structuredClone(this.layouts[source].slots));
    this.notify(`Copied to ${this.layouts[target].name}.`);
    this.changed();
    return true;
  }
  saveLayout(slot: number) {
    if (this.state.editorSlot !== undefined) return;
    if (this.state.editorStored) return this.notify(editorSource.unfinished);
    if (this.battle || !Number.isInteger(slot) || slot < 0 || slot > 2) return;
    this.writeLayout(slot, this.positions());
    this.notify(`Saved to ${this.layouts[slot].name}.`);
    this.changed();
  }
  /**
   * What a save replaced in each filled layout or Quick army slot this session, so the overwrite
   * can be undone from the same card.
   */
  private overwritten = {
    layouts: new Map<number, Layout>(),
    presets: new Map<number, ArmyPreset>(),
  };
  /** A different village (an import) has its own slots: nothing of this one to undo. */
  clearSlotHistory() {
    this.overwritten.layouts.clear();
    this.overwritten.presets.clear();
  }
  canUndoSlot(kind: 'layout' | 'preset', slot: number) {
    return (kind === 'layout' ? this.overwritten.layouts : this.overwritten.presets).has(slot);
  }
  undoSlot(kind: 'layout' | 'preset', slot: number) {
    if (this.battle) return false;
    if (kind === 'layout') {
      if (this.state.editorSlot !== undefined) return false;
      const layout = this.overwritten.layouts.get(slot);
      if (!layout || !this.state.layouts?.[slot]) return false;
      if (layout.unplaced && this.state.activeLayout === slot) delete this.state.activeLayout;
      this.state.layouts[slot] = layout;
      this.overwritten.layouts.delete(slot);
      this.notify(`${layout.name} restored.`);
    } else {
      const preset = this.overwritten.presets.get(slot);
      if (!preset || !this.state.armyPresets) return false;
      this.state.armyPresets[slot] = preset;
      this.overwritten.presets.delete(slot);
      this.notify(`${preset.name} restored.`);
    }
    this.changed();
    return true;
  }
  /**
   * A shareable code for a saved layout slot, or for the village as it stands: every building's
   * place by kind (see layout-share.ts).
   */
  layoutShareCode(slot?: number) {
    if (this.state.editorStored && slot === undefined) return null;
    const saved = slot === undefined ? undefined : this.state.layouts?.[slot];
    if (slot !== undefined && (!saved?.slots.length || saved.unplaced)) return null;
    const at = new Map((saved?.slots ?? this.positions()).map((s) => [s.id, s]));
    const placed = this.state.buildings.flatMap((b) => {
      const slotted = at.get(b.id);
      return b.npc || !slotted ? [] : [{ kind: b.kind, x: slotted.x, y: slotted.y }];
    });
    return encodeLayout(this.townhallLevel, placed);
  }
  /** Read-only preview uses exactly the same fit as copying the link. */
  layoutImportFit(shared: SharedLayout) {
    return fitLayout(
      shared,
      this.state.buildings.filter((b) => !b.npc),
      (x, y, size) =>
        overlapsObstacle(this.obstacles, x, y, size) || this.overlapsVillageObject(x, y, size),
    );
  }
  /**
   * Copies a shared layout into a slot, mapped onto this village's buildings; it is applied with
   * Restore, which can be undone. Returns how many buildings it had no place for, or false.
   */
  importLayout(code: string, slot: number) {
    if (this.state.editorSlot !== undefined) return false;
    if (this.battle || !Number.isInteger(slot) || slot < 0 || slot > 2) return false;
    const shared = decodeLayout(code);
    if (!shared) {
      this.notify('This layout link is damaged.');
      return false;
    }
    const fitted = this.layoutImportFit(shared);
    if (!fitted) {
      this.notify('This layout has no room for every building of your village.');
      return false;
    }
    // Shared codes carry coordinates only. Keep local defense settings.
    const kept = new Map(this.positions().map((p) => [p.id, p]));
    this.writeLayout(slot, fitted.slots.map((s) => ({ ...kept.get(s.id)!, x: s.x, y: s.y })));
    this.notify(
      `Shared layout copied to ${this.layouts[slot].name}${fitted.setAside ? `; ${fitted.setAside} building${fitted.setAside === 1 ? '' : 's'} it had no place for set aside` : ''}. Choose Set as active to use it.`,
    );
    this.changed();
    return fitted.setAside;
  }
  /** Old saves have no active-slot pointer. Match coordinates and defense modes by id. */
  currentLayoutSlot() {
    const preferred = this.state.activeLayout ?? 0;
    if (this.state.editorSlot !== undefined) return this.state.activeLayout ?? -1;
    if (this.state.editorStored || !this.layouts.length) return -1;
    const current = new Map(this.positions().map((p) => [p.id, p]));
    const matches = (layout?: Layout) =>
      layout?.slots.length === current.size &&
      !layout.unplaced &&
      new Set(layout.slots.map((p) => p.id)).size === current.size &&
      layout.slots.every((slot) => {
        const live = current.get(slot.id);
        return (
          live &&
          (Object.keys(slot) as (keyof typeof slot)[]).every(
            (key) => slot[key] === undefined || live[key] === slot[key],
          )
        );
      });
    return matches(this.layouts[preferred]) ? preferred : this.layouts.findIndex(matches);
  }
  /** A draft can hold missing or obstructed buildings. Direct restore stays atomic. */
  layoutEditPlan(slot: number) {
    const saved = new Map(this.layouts[slot]?.slots.map((p) => [p.id, p]));
    const unplaced = new Set(this.layouts[slot]?.unplaced);
    const grid = occupancy();
    const stored: number[] = [];
    let obstacle = false;
    let missing = false;
    const slots: Layout['slots'] = [];
    for (const b of this.state.buildings) {
      const p = saved.get(b.id);
      if (!p) {
        missing = true;
        stored.push(b.id);
        continue;
      }
      const { x, y } = p;
      const size = BUILDINGS[b.kind].size;
      const blocked = !unplaced.has(b.id) && overlapsObstacle(this.obstacles, x, y, size);
      obstacle ||= blocked;
      if (
        unplaced.has(b.id) ||
        blocked ||
        overlapsDecoration(this.decorations, x, y, size) ||
        !grid.free(x, y, size) ||
        ((b.x !== x || b.y !== y) && this.overlapsVillageObject(x, y, size))
      ) {
        stored.push(b.id);
        // Keep a valid fallback coordinate for held buildings and retain saved modes.
        slots.push({ ...p, x: b.x, y: b.y });
      } else {
        grid.occupy(x, y, size);
        slots.push(p);
      }
    }
    return { slots, stored, obstacle, missing };
  }
  editLayout(slot: number) {
    if (
      this.battle ||
      this.editorPlacementPending ||
      this.moveAll ||
      this.state.editorSlot !== undefined ||
      !this.layouts[slot]?.slots.length
    )
      return false;
    if (this.state.editorStored) {
      this.notify(editorSource.unfinished);
      return false;
    }
    const plan = this.layoutEditPlan(slot);
    const active = this.currentLayoutSlot();
    const before = this.positions();
    this.beginEdit();
    if (!this.applyPositions(plan.slots, false, plan.stored)) return false;
    // The active village is the arrangement immediately before entering the named slot.
    this.state.editorOrigin = before;
    this.reserveEditorTiles(before);
    this.state.editorSlot = slot;
    if (active >= 0) this.state.activeLayout = active;
    else delete this.state.activeLayout;
    this.undoStack = [];
    this.pushEditorStep({ slots: before });
    this.selected = null;
    this.resetEditorViews();
    this.notify(
      plan.stored.length
        ? plan.missing
          ? layoutSource.labels.TID_EDIT_MODE_BLOCKED_COPY
          : plan.obstacle
            ? layoutSource.labels.TID_EDIT_MODE_BLOCKED
            : this.layouts[slot].unplaced
              ? layoutSource.labels.TID_LAYOUTS_UNPLACED_BUILDINGS_OR_TRAPS
              : 'Buildings that did not fit have been moved to your inventory.'
        : `Editing ${this.layouts[slot].name}.`,
    );
    this.changed();
    return true;
  }
  /** Check the saved layout against today's village without moving a building. */
  layoutRestoreIssue(slot: number): string | null {
    if (this.state.editorStored) return editorSource.unfinished;
    if (this.battle) return 'Return to your village to restore a layout.';
    const layout = this.state.layouts?.[slot];
    if (!layout?.slots.length) return 'That layout slot is still empty.';
    if (this.state.editorSlot !== undefined) return editorSource.unfinished;
    if (layout.unplaced) return layoutSource.labels.TID_LAYOUTS_INCOMPLETE;
    if (this.layoutOverlapsObstacles(layout.slots))
      return 'Clear the obstacles beneath this layout before restoring it.';
    const buildings = new Map(this.state.buildings.map((b) => [b.id, b]));
    if (layout.slots.some(({ id, x, y }) => {
      const b = buildings.get(id);
      return b && (b.x !== x || b.y !== y) && this.overlapsVillageObject(x, y, BUILDINGS[b.kind].size);
    })) return 'This layout would cover a village feature. Share and reimport it to fit it again.';
    if (!this.layoutPositions(layout.slots))
      return `${layout.name} does not fit your village any more. Save it again to update it.`;
    return null;
  }
  loadLayout(slot: number) {
    const issue = this.layoutRestoreIssue(slot);
    if (issue) return this.notify(issue);
    if (slot === this.currentLayoutSlot())
      return this.notify(layoutSource.labels.TID_LAYOUTS_ALREADY_ACTIVE);
    const layout = this.state.layouts![slot];
    const before = { slots: this.positions(), stored: this.state.editorStored };
    if (!this.applyPositions(layout.slots))
      return this.notify(
        `${layout.name} does not fit your village any more. Save it again to update it.`,
      );
    this.state.activeLayout = slot;
    this.pushEditorStep(before);
    this.notify(`${layout.name} restored.`);
    this.stashCoveredDecorations();
    this.changed();
  }
  // ----------------------------------------------------------------- training
  trainingTime(_kind: TroopKind) {
    return 0;
  }
  superMinimumTownHall(kind: TroopKind) {
    const original = superOriginal(kind);
    if (!original) return 0;
    const cached = superTownHalls.get(kind);
    if (cached !== undefined) return cached;
    const minimum = superMinimum(kind);
    let townHall = 11;
    while (
      townHall < MAX_TOWNHALL &&
      researchLevelForLab(original, maxLevelFor('laboratory', townHall)) < minimum
    ) townHall++;
    superTownHalls.set(kind, townHall);
    return townHall;
  }
  /** Share one scan across an Army render. Spending always reads current slots. */
  superBoostSlots() {
    const limit = nativeGlobal('MAX_ACTIVE_SUPER_LICENCES');
    const active = Object.values(this.state.superBoosts ?? {}).filter((end) => end! > this.clock);
    const prepared = new Set(
      TROOP_KEYS.filter((troop) => this.state.army[troop] > 0 && superOriginal(troop)),
    );
    for (const { kind } of this.state.queue) if (superOriginal(kind)) prepared.add(kind);
    return { limit, active: active.length, prepared };
  }
  superBoostCapacityIssue(kind: TroopKind, slots = this.superBoostSlots()) {
    const { limit, active, prepared } = slots;
    if (active >= limit) return 'Two Super Troop boosts are already active.';
    return prepared.size >= limit && !prepared.has(kind)
      ? 'Use or remove one of your prepared Super Troop types before boosting another.'
      : null;
  }
  superBoostOffer(kind: TroopKind, slots?: ReturnType<GameModel['superBoostSlots']>) {
    const row = superLicence(kind), original = superOriginal(kind);
    if (!row || !original) return;
    const townHall = this.superMinimumTownHall(kind);
    const minimum = superMinimum(kind);
    const eligible = this.townhallLevel >= townHall && this.troopLevel(original) >= minimum;
    const end = this.state.superBoosts?.[kind] ?? 0;
    const active = end > this.clock;
    const issue = !eligible
      ? `Requires Town Hall ${townHall} and ${TROOPS[original].name} level ${minimum}.`
      : active ? 'Already boosted' : this.superBoostCapacityIssue(kind, slots);
    return { kind, original, townHall, minimum, eligible, end, active, issue,
      cost: Number(row.ResourceCost), hours: Number(row.DurationH) };
  }
  boostSuperTroop(kind: TroopKind): void {
    if (this.battle) return;
    const offer = this.superBoostOffer(kind);
    if (!offer) return this.notify('Choose a Super Troop to boost.');
    if (offer.active) return;
    if (offer.issue) return this.notify(offer.issue);
    const { cost, hours } = offer;
    if (!this.itemCoversCost && this.state.dark < cost)
      return this.lacking(
        'dark',
        cost,
        'Not enough dark elixir.',
        () => this.boostSuperTroop(kind),
        () => {
          const latest = this.superBoostOffer(kind);
          return !latest || this.battle || !latest.eligible || latest.active ||
            latest.cost !== cost || latest.hours !== hours
            ? 'The Super Troop boost is no longer available.'
            : latest.issue;
        },
        `Boost ${TROOPS[kind].name}`,
      );
    if (!this.itemCoversCost) this.state.dark -= cost;
    (this.state.superBoosts ??= {})[kind] = this.clock + hours * 3600000;
    this.countAchievements('activate_super_licence');
    this.changed();
  }
  cancelSuperBoost(kind: TroopKind, expectedEnd: number) {
    const boosts = this.state.superBoosts;
    if (
      this.battle ||
      !superOriginal(kind) ||
      !boosts ||
      boosts[kind] !== expectedEnd ||
      expectedEnd <= this.clock
    )
      return false;
    delete boosts[kind];
    this.state.army[kind] = 0;
    this.state.queue = this.state.queue.filter((item) => item.kind !== kind);
    this.notify(`${TROOPS[kind].name} boost canceled.`);
    this.changed();
    return true;
  }
  /** The first missing training requirement, shared by controls and preparation commands. */
  troopTrainingIssue(kind: TroopKind, replacingArmy = false): { label: string; message: string } | null {
    const original = superOriginal(kind),
      name = TROOPS[kind].name;
    if (original) {
      const townHall = this.superMinimumTownHall(kind);
      if (this.townhallLevel < townHall)
        return { label: `TH${townHall} required`, message: `${name} requires Town Hall ${townHall}.` };
      const minimum = superMinimum(kind),
        baseName = TROOPS[original].name;
      if (this.troopLevel(original) < minimum)
        return {
          label: `${baseName} level ${minimum}`,
          message: `${name} requires ${baseName} level ${minimum}.`,
        };
      if ((this.state.superBoosts?.[kind] ?? 0) <= this.clock)
        return { label: 'Boost to train', message: `Activate the ${name} boost before training.` };
      if (!replacingArmy) {
        const { prepared, limit } = this.superBoostSlots();
        if (prepared.size >= limit && !prepared.has(kind))
          return { label: 'Two types prepared', message: 'Use or remove a prepared Super Troop type first.' };
      }
    }
    const facility = troopFacility(kind),
      level = TROOP_UNLOCK[kind];
    if (facilityLevel(this.state.buildings, facility) < level)
      return {
        label: `${BUILDINGS[facility].name} ${level}`,
        message: `${name} requires a completed level ${level} ${BUILDINGS[facility].name}.`,
      };
    return null;
  }
  troopUnlocked(kind: TroopKind) {
    return this.troopTrainingIssue(kind) === null;
  }
  spellTrainingIssue(kind: SpellKind): { label: string; message: string } | null {
    if (this.spellUnlocked(kind)) return null;
    const level = SPELL_UNLOCK[kind];
    const name = BUILDINGS[spellFactory(kind)].name;
    return {
      label: `${name} ${level}`,
      message: `${SPELLS[kind].name} requires a completed level ${level} ${name}.`,
    };
  }
  spellUnlocked(kind: SpellKind) {
    return facilityLevel(this.state.buildings, spellFactory(kind)) >= SPELL_UNLOCK[kind];
  }
  get barracksReady() {
    // Completed production facilities remain usable throughout an upgrade.
    return this.state.buildings.some((b) => b.kind === 'barracks' && !b.constructing);
  }
  get factoryReady() {
    return this.state.buildings.some((b) => b.kind === 'spellfactory' && !b.constructing);
  }
  get squadBarracksLevel() {
    return facilityLevel(this.state.buildings, 'squadbarracks');
  }
  trainSquad(kind: SquadKind, count = 1) {
    if (this.battle || !isSquad(kind) || this.squadTrainingIssue(kind)) return false;
    if (!Number.isInteger(count) || count < 1) return false;
    if (this.armySize + this.queuedSize + squadSpace(kind, this.squadLevel(kind)) * count > this.capacity) {
      this.notify('Army camps are full. Remove troops or upgrade a camp.');
      return false;
    }
    const army = this.state.army;
    army[kind] = (army[kind] ?? 0) + count;
    this.state.stats.trained = (this.state.stats.trained ?? 0) + count;
    this.changed();
    return true;
  }
  removeSquad(kind: SquadKind, all = false) {
    const army = this.state.army;
    if (this.battle || !isSquad(kind) || !army[kind]) return;
    if (all || army[kind] === 1) delete army[kind];
    else army[kind]!--;
    this.changed();
  }
  train(kind: TroopKind, count = 1) {
    if (
      this.battle ||
      !TROOP_KEYS.includes(kind) ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > 5
    )
      return;
    const issue = this.troopTrainingIssue(kind);
    if (issue) return this.notify(issue.message);
    if (isSiege(kind) && this.siegeCount + count > this.siegeCapacity)
      return this.notify(this.siegeCapacityMessage(this.siegeCapacity));
    if (
      !isSiege(kind) &&
      this.armySize + this.queuedSize + TROOPS[kind].space * count > this.capacity
    )
      return this.notify('Army camps are full. Remove troops or upgrade a camp.');
    this.state.army[kind] = (this.state.army[kind] ?? 0) + count;
    this.state.stats.trained = (this.state.stats.trained ?? 0) + count;
    this.changed();
  }
  brew(kind: SpellKind, count = 1) {
    if (
      this.battle ||
      !SPELL_KEYS.includes(kind) ||
      !Number.isInteger(count) ||
      count < 1 ||
      count > 5
    )
      return;
    const issue = this.spellTrainingIssue(kind);
    if (issue) return this.notify(issue.message);
    if (
      this.spellHousing + this.queuedSpellHousing + SPELLS[kind].space * count >
      this.spellCapacity
    )
      return this.notify('Not enough spell housing. Remove a spell or upgrade the factory.');
    this.state.spells[kind] += count;
    this.changed();
  }
  /** Camp housing for troops and formations, Workshop reserve for siege machines. */
  troopRoom(kind: TroopKind | SquadKind) {
    if (this.battle) return 0;
    if (isSquad(kind)) {
      if (this.squadTrainingIssue(kind)) return 0;
      return unitsThatFit(
        this.capacity - this.armySize - this.queuedSize,
        squadSpace(kind, this.squadLevel(kind)),
      );
    }
    if (!TROOP_KEYS.includes(kind) || !this.troopUnlocked(kind)) return 0;
    if (isSiege(kind)) return Math.max(0, this.siegeCapacity - this.siegeCount);
    return unitsThatFit(this.capacity - this.armySize - this.queuedSize, TROOPS[kind].space);
  }
  /** How many more of a spell fit in spell housing. */
  spellRoom(kind: SpellKind) {
    if (this.battle || !SPELL_KEYS.includes(kind) || !this.spellUnlocked(kind)) return 0;
    return unitsThatFit(
      this.spellCapacity - this.spellHousing - this.queuedSpellHousing,
      SPELLS[kind].space,
    );
  }
  /** Adds as many of a troop as the remaining room allows, in one step. */
  fillTroop(kind: TroopKind) {
    if (this.battle || !TROOP_KEYS.includes(kind)) return 0;
    if (!this.troopUnlocked(kind)) {
      this.train(kind);
      return 0;
    }
    const count = this.troopRoom(kind);
    if (!count) {
      this.notify(
        isSiege(kind)
          ? 'The siege reserve holds three machines.'
          : 'Army camps are full. Remove troops or upgrade a camp.',
      );
      return 0;
    }
    this.state.army[kind] = (this.state.army[kind] ?? 0) + count;
    this.state.stats.trained = (this.state.stats.trained ?? 0) + count;
    this.changed();
    return count;
  }
  /** Adds as many of a spell as the remaining spell housing allows. */
  fillSpell(kind: SpellKind) {
    if (this.battle || !SPELL_KEYS.includes(kind)) return 0;
    if (!this.spellUnlocked(kind)) {
      this.brew(kind);
      return 0;
    }
    const count = this.spellRoom(kind);
    if (!count) {
      this.notify('Not enough spell housing. Remove a spell or upgrade the factory.');
      return 0;
    }
    this.state.spells[kind] += count;
    this.changed();
    return count;
  }
  /** Removes `count` of a troop (every one of them when `count` is Infinity). */
  removeTroop(kind: TroopKind, count = 1) {
    if (this.battle || !TROOP_KEYS.includes(kind) || this.state.army[kind] <= 0) return;
    if (!(count >= 1)) return;
    this.state.army[kind] -= Math.min(this.state.army[kind], Math.floor(count));
    this.changed();
  }
  removeSpell(kind: SpellKind, count = 1) {
    if (this.battle || !SPELL_KEYS.includes(kind) || this.state.spells[kind] <= 0) return;
    if (!(count >= 1)) return;
    this.state.spells[kind] -= Math.min(this.state.spells[kind], Math.floor(count));
    this.changed();
  }
  clearArmy(group: 'all' | 'troops' | 'siege' | 'spells' = 'all') {
    if (this.battle) return;
    if (group === 'all') {
      this.state.army = emptyArmy();
      this.state.queue = [];
    } else if (group === 'troops' || group === 'siege') {
      // Siege shares the troop record, including in older saves with paid queues.
      if (group === 'troops') for (const k of SQUAD_KEYS) delete this.state.army[k];
      const belongs = (kind: TroopKind) => isSiege(kind) === (group === 'siege');
      for (const kind of TROOP_KEYS) if (belongs(kind)) this.state.army[kind] = 0;
      this.state.queue = this.state.queue.filter(({ kind }) => !belongs(kind));
    }
    if (group === 'all' || group === 'spells') {
      this.state.spells = emptySpells();
      this.state.spellQueue = [];
    }
    this.changed();
  }
  /** Shared validation for preparation controls and atomic composition changes. */
  armyPreparationIssue(army: Army, spells: SpellBook): string | null {
    if (this.battle) return 'Return home before preparing an army.';
    if (!validSquadStock(army)) return 'Invalid squad count.';
    for (const k of SQUAD_KEYS)
      if ((army[k] ?? 0) > (this.state.army[k] ?? 0) && this.squadTrainingIssue(k))
        return `${SQUADS[k].name} requires Squad Barracks level ${SQUADS[k].unlock}.`;
    const siege = TROOP_KEYS.filter(isSiege);
    const capacity = this.siegeCapacity;
    if (
      siege.reduce((count, kind) => count + (army[kind] ?? 0), 0) > capacity &&
      siege.some((kind) => army[kind] > this.state.army[kind])
    )
      return this.siegeCapacityMessage(capacity);
    const troopHousing = armySpace(army, this.state.squadLevels);
    const spellHousing = spellSpace(spells);
    const troopCapacity = this.capacity;
    const spellCapacity = this.spellCapacity;
    const shortfalls: string[] = [];
    if (troopHousing > troopCapacity)
      shortfalls.push(`Troops need ${troopHousing} spaces, but your camps hold ${troopCapacity}.`);
    if (spellHousing > spellCapacity)
      shortfalls.push(`Spells need ${spellHousing} spaces, but your factories hold ${spellCapacity}.`);
    if (shortfalls.length) return shortfalls.join(' ');
    const supers = TROOP_KEYS.filter(k => army[k] > 0 && superOriginal(k));
    if (supers.length > nativeGlobal('MAX_ACTIVE_SUPER_LICENCES'))
      return 'Prepare at most two Super Troop types.';
    for (const k of TROOP_KEYS) {
      if (army[k] <= this.state.army[k]) continue;
      const issue = this.troopTrainingIssue(k, true);
      if (issue) return issue.message;
    }
    const spell = SPELL_KEYS.find(
      (k) => spells[k] > this.state.spells[k] && !this.spellUnlocked(k),
    );
    if (spell)
      return this.spellTrainingIssue(spell)!.message;
    return null;
  }
  private prepareArmy(army: Army, spells: SpellBook) {
    const issue = this.armyPreparationIssue(army, spells);
    if (issue) {
      this.notify(issue);
      return false;
    }
    const added = [...TROOP_KEYS, ...SQUAD_KEYS].reduce(
      (n, k) => n + Math.max(0, (army[k] ?? 0) - (this.state.army[k] ?? 0)), 0);
    this.state.army = { ...army };
    this.state.spells = { ...spells };
    this.state.queue = [];
    this.state.spellQueue = [];
    this.state.stats.trained = (this.state.stats.trained ?? 0) + added;
    this.changed();
    return true;
  }
  /** Whether the current army has anything a Quick army could hold: troops or siege machines. */
  get canSaveArmyPreset() {
    return this.armySize > 0 || this.siegeCount > 0;
  }
  moveArmyPreset(from: number, to: number) {
    const slots = this.state.armyPresets;
    if (this.battle || !slots || from === to || !Number.isInteger(from) ||
        !Number.isInteger(to) || from < 0 || from >= slots.length || !slots[from] ||
        to < 0 || to > 2) return false;
    while (slots.length < 3) slots.push(null);
    const [moved] = slots.splice(from, 1);
    slots.splice(to, 0, moved);
    moveSlotEntries(this.overwritten.presets, from, to);
    this.changed();
    return true;
  }
  /** Keep a fixed three-slot array, including on older saves with fewer entries. */
  private writeArmyPreset(slot: number, next: ArmyPreset | null, message: string) {
    const slots = (this.state.armyPresets ??= []);
    while (slots.length < 3) slots.push(null);
    const previous = slots[slot];
    if (previous) this.overwritten.presets.set(slot, structuredClone(previous));
    else this.overwritten.presets.delete(slot);
    slots[slot] = next;
    this.notify(message);
    this.changed();
    return true;
  }
  saveArmyPreset(slot: number, name?: string) {
    if (this.battle || !Number.isInteger(slot) || slot < 0 || slot > 2) return;
    if (!this.canSaveArmyPreset) return this.notify('Add troops before saving an army.');
    const title = name?.trim() || this.state.armyPresets?.[slot]?.name || `Army ${slot + 1}`;
    this.writeArmyPreset(slot, this.currentArmyComposition(title), 'Army saved.');
  }
  /** A review applies only to the same recipe that opened it. A replacement,
   * reorder or imported village invalidates a pending destructive action. */
  deleteArmyPreset(slot: number, source: ArmyPreset) {
    if (this.battle || !source || !Number.isInteger(slot) || slot < 0 || slot > 2 ||
        this.state.armyPresets?.[slot] !== source) return false;
    return this.writeArmyPreset(slot, null, `${source.name} deleted.`);
  }
  saveEditedArmyPreset(slot: number, source: ArmyPreset | null, name: string, army: Army, spells: SpellBook) {
    if (this.battle || !Number.isInteger(slot) || slot < 0 || slot > 2 ||
        (this.state.armyPresets?.[slot] ?? null) !== source) return false;
    if (TROOP_KEYS.some(k => !Number.isInteger(army[k]) || army[k] < 0 || army[k] >= 10000) ||
        SPELL_KEYS.some(k => !Number.isInteger(spells[k]) || spells[k] < 0 || spells[k] >= 1000) ||
        (!hasSquads(army) && !TROOP_KEYS.some(k => army[k] > 0)) || this.armyPreparationIssue(army, spells)) return false;
    const title = (name.trim() || source?.name || `Army ${slot + 1}`).slice(0, 32);
    const next = source ? structuredClone(source) : this.currentArmyComposition(title);
    next.name = title;
    next.army = { ...army };
    next.spells = { ...spells };
    return this.writeArmyPreset(slot, next, `${title} saved.`);
  }
  /** A fresh composition snapshot excludes research, balances and other village state. */
  currentArmyComposition(name: string): ArmyPreset {
    const gear = this.gear,
      pets = this.petProgress;
    const heroes = this.heroLineup.map((kind) => ({
      kind,
      items: (gear.loadouts[kind] ?? []).filter((slug) => gear.levels[slug] !== undefined),
      ...(pets.assigned[kind] ? { pet: pets.assigned[kind] } : {}),
      ...(kind === 'warden' ? { wardenMode: this.wardenMode } : {}),
    }));
    return {
      name: name.slice(0, 32),
      army: { ...this.state.army },
      spells: { ...this.state.spells },
      ...(heroes.length ? { heroes } : {}),
    };
  }
  armyShareCode(slot?: number) {
    if (this.battle) return null;
    if (slot !== undefined && (!Number.isInteger(slot) || slot < 0 || slot > 2)) return null;
    const preset =
      slot === undefined
        ? this.canSaveArmyPreset
          ? this.currentArmyComposition('Shared army')
          : null
        : this.state.armyPresets?.[slot];
    return preset ? encodeArmy(preset) : null;
  }
  /** Decode first, then apply the same atomic preparation and hero rules as Quick armies. */
  useSharedArmy(code: string) {
    const decoded = decodeSharedArmy(code);
    if (!decoded || !this.prepareArmy(decoded.preset.army, decoded.preset.spells)) return false;
    const { preset } = decoded;
    const changes = [...decoded.notes, ...this.applyPresetHeroes(preset)];
    this.notify(`${preset.name} is ready.${changes.length ? ` ${changes.join(' · ')}.` : ''}`);
    return true;
  }
  /**
   * What loading a Quick army's heroes would do here: the lineup that fits this Hero Hall, and a
   * note for everything that cannot be restored as saved (a hero, item or pet not available, or
   * no slot for it). Shown before loading and applied by `loadArmyPreset`.
   */
  presetHeroPlan(preset: ArmyPreset) {
    const changes: string[] = [];
    const gear = this.gear,
      pets = this.petProgress;
    const lineup: PresetHero[] = [];
    for (const hero of preset.heroes ?? []) {
      const name = HERO_SOURCE[hero.kind];
      const progress = this.heroProgress(hero.kind);
      if (!progress) {
        changes.push(`${name} is not in this village`);
        continue;
      }
      if (lineup.length >= this.heroSlotCount) {
        changes.push(`No Hero Hall slot for ${name}`);
        continue;
      }
      if (progress.upgradeEnd) changes.push(`${name} is unavailable while upgrading`);
      const ownsItem = (slug: string) =>
        validItem(slug) && itemHero(slug) === hero.kind && gear.levels[slug] !== undefined;
      const current = (gear.loadouts[hero.kind] ?? []).filter(ownsItem);
      const reserved = new Set(hero.items.filter(ownsItem));
      // Keep the requested items first. An unavailable slot can reuse only equipment the
      // hero has equipped, and cannot take an item reserved for another requested slot.
      const items = this.blacksmith
        ? hero.items.flatMap((slug, index) => {
            if (ownsItem(slug)) return [slug];
            const fallback = [current[index], ...current].find(
              (item) => item && !reserved.has(item),
            );
            if (!fallback) {
              changes.push(`${name} skips unavailable ${itemName(slug)}`);
              return [];
            }
            reserved.add(fallback);
            changes.push(`${name} keeps ${itemName(fallback)} in place of ${itemName(slug)}`);
            return [fallback];
          })
        : current;
      if (hero.items.length && !this.blacksmith)
        changes.push(`${name} keeps current equipment until a Blacksmith is available`);
      const pet = hero.pet && pets.levels[hero.pet] !== undefined ? hero.pet : undefined;
      if (hero.pet && !pet) changes.push(`${PET_DISPLAY[hero.pet]} is not researched yet`);
      else if (pet && !this.petHouse) changes.push(`${PET_DISPLAY[pet]} needs a Pet House`);
      lineup.push({
        kind: hero.kind,
        items,
        ...(pet ? { pet } : {}),
        ...(hero.wardenMode ? { wardenMode: hero.wardenMode } : {}),
      });
    }
    return { lineup, changes };
  }
  loadArmyPreset(slot: number) {
    const preset = this.state.armyPresets?.[slot];
    if (!preset) return this.notify('Save an army in this slot first.');
    if (!this.prepareArmy(preset.army, preset.spells)) return;
    const changes = this.applyPresetHeroes(preset, true);
    if (changes.length) return this.notify(`Your army is ready · ${changes.join(' · ')}.`);
    this.notify('Your army is ready.');
  }
  /** Puts a preset's heroes, items and pets in place as `presetHeroPlan` allows; its notes. */
  private applyPresetHeroes(preset: ArmyPreset, restoreUnassignedPets = false) {
    if (!preset.heroes?.length) return [];
    const { lineup, changes } = this.presetHeroPlan(preset);
    if (lineup.length) this.state.heroLineup = lineup.map((hero) => hero.kind);
    const wardenMode = lineup.find((hero) => hero.kind === 'warden')?.wardenMode;
    if (wardenMode) this.state.wardenMode = wardenMode;
    if (this.blacksmith) {
      const gear = structuredClone(this.gear);
      for (const hero of lineup) if (hero.items.length) gear.loadouts[hero.kind] = [...hero.items];
      this.state.gear = gear;
    }
    if (this.petHouse) {
      const pets = structuredClone(this.petProgress);
      for (const hero of lineup) {
        if (!hero.pet) {
          // A saved slot can describe a hero without a pet. An unavailable requested pet
          // still follows the existing substitution warning.
          if (restoreUnassignedPets && preset.heroes.some((entry) => entry.kind === hero.kind && !entry.pet))
            delete pets.assigned[hero.kind];
          continue;
        }
        for (const [other, assigned] of Object.entries(pets.assigned))
          if (assigned === hero.pet) delete pets.assigned[other as HeroKind];
        pets.assigned[hero.kind] = hero.pet;
      }
      this.state.pets = pets;
    }
    this.changed();
    return changes;
  }
  /** The Cookbook recipes offered at this Town Hall (docs/ARMY-RECIPES.md). */
  get armyRecipes() {
    const workshop = this.maxLevel('workshop');
    return armyRecipesFor(this.townhallLevel).filter(recipe =>
      !TROOP_KEYS.some(k => recipe.army[k] && isSiege(k) && TROOP_UNLOCK[k] > workshop),
    );
  }
  /**
   * Makes a Cookbook recipe the active army, as the original's Use does: its troops, siege
   * machines and spells replace the army, and its heroes, items and pets take their places where
   * this village has them (the rest are swapped or left out, and the message says which).
   */
  useArmyRecipe(id: string) {
    const recipe = this.armyRecipes.find((r) => r.id === id);
    if (this.battle || !recipe) return false;
    const issue = this.armyPreparationIssue(recipe.army, recipe.spells);
    if (issue) {
      this.notify(`${ARMY_RECIPE_TEXTS.cannotTrain}. ${issue}`);
      return false;
    }
    this.prepareArmy(recipe.army, recipe.spells);
    const changes = this.applyPresetHeroes(recipe);
    const loaded = ARMY_RECIPE_TEXTS.loaded.replace('<army>', recipe.name);
    this.notify(changes.length ? `${loaded} ${changes.join(' · ')}.` : loaded);
    return true;
  }
  /**
   * Saves a Cookbook recipe as a Quick army, as the original's Save keeps it among the player's
   * own recipes: in the first empty slot, or over `slot` (which Undo save can restore).
   */
  saveArmyRecipe(id: string, slot?: number) {
    // Keep source recipes portable even when the current Workshop cannot train them.
    const recipe = armyRecipesFor(this.townhallLevel).find((r) => r.id === id);
    if (this.battle || !recipe) return false;
    const target = slot ?? this.freeRecipeSlot;
    if (!Number.isInteger(target) || target < 0 || target > 2) {
      this.notify('All three recipe slots are full. Choose one to save over.');
      return false;
    }
    return this.writeArmyPreset(target, {
      name: recipe.name.slice(0, 32),
      army: { ...recipe.army },
      spells: { ...recipe.spells },
      castle: structuredClone(recipe.castle),
      ...(recipe.heroes.length ? { heroes: structuredClone(recipe.heroes) } : {}),
    }, `${recipe.name} saved in recipe slot ${target + 1}.`);
  }
  get freeRecipeSlot() {
    return [0, 1, 2].findIndex(i => !this.state.armyPresets?.[i]);
  }
  /** A shared plan can be filed even before this village can train it. */
  saveSharedArmy(code: string, slot = this.freeRecipeSlot) {
    if (this.battle || !Number.isInteger(slot) || slot < 0 || slot > 2) return false;
    const preset = decodeSharedArmy(code)?.preset;
    if (!preset || SPELL_KEYS.some(k => preset.spells[k] >= 1000)) return false;
    return this.writeArmyPreset(slot, preset, `${preset.name} saved in recipe slot ${slot + 1}.`);
  }
  /** A refill preserves extras already trained. An exact restore can remove
   * those extras, so only offer it for explicit review in the Army drawer. */
  private lastLoadout(exact: boolean) {
    const army = { ...emptyArmy(), ...this.state.lastArmy };
    // The opening grant is deployable before Wizard training unlocks. Keep the actual
    // composition in the log, but refill only troops the Barracks can replace.
    if (army.wizard > this.state.army.wizard && this.state.goblinRaidSeen && !this.troopUnlocked('wizard'))
      army.wizard = this.state.army.wizard;
    const spells = { ...emptySpells(), ...this.state.lastSpells };
    if (!exact) {
      for (const k of SQUAD_KEYS) if (this.state.army[k])
        army[k] = Math.max(army[k] ?? 0, this.state.army[k]!);
      for (const k of TROOP_KEYS) army[k] = Math.max(army[k], this.state.army[k]);
      for (const k of SPELL_KEYS) spells[k] = Math.max(spells[k], this.state.spells[k]);
    }
    return { army, spells };
  }
  lastArmyReplacement() {
    if (!this.state.lastArmy || this.battle) return null;
    const refill = this.lastLoadout(false);
    const reason = this.armyPreparationIssue(refill.army, refill.spells);
    if (!reason) return null;
    const { army, spells } = this.lastLoadout(true);
    if ((!hasSquads(army) && !TROOP_KEYS.some(k => army[k])) || this.armyPreparationIssue(army, spells)) return null;
    const removed = emptyArmy(), removedSpells = emptySpells();
    for (const k of SQUAD_KEYS) if (this.state.army[k])
      removed[k] = Math.max(0, this.state.army[k]! - (army[k] ?? 0));
    for (const k of TROOP_KEYS) removed[k] = Math.max(0, this.state.army[k] - army[k]);
    for (const k of SPELL_KEYS) removedSpells[k] = Math.max(0, this.state.spells[k] - spells[k]);
    return { army, spells, removed, removedSpells, reason };
  }
  retrain(mode: 'refill' | 'replace' = 'refill') {
    if (!this.state.lastArmy) {
      this.notify('Complete a raid to save an army composition.');
      return false;
    }
    if (this.state.openingStep === 3 && !this.armyReady && !this.state.lastArmy.swordsman) {
      this.notify(this.barracksReady ? 'Train Barbarians to retry Payback.' : 'Build Barracks to train Barbarians.');
      return false;
    }
    const plan = mode === 'replace' ? this.lastArmyReplacement() : this.lastLoadout(false);
    if (!plan) return false;
    const { army, spells } = plan;
    if (!this.prepareArmy(army, spells)) return false;
    this.notify('Your last army is ready.');
    return true;
  }

  // ------------------------------------------------------------------- battle
  get blacksmith() {
    return this.state.buildings.find((b) => b.kind === 'blacksmith' && !b.constructing);
  }
  /**
   * The King's three original items in the classic record's shape, read from `gear`. A view only:
   * equipping and upgrading write `gear`, which is also what battles carry.
   */
  get kingEquipment(): { levels: Record<EquipmentKind, number>; loadout: EquipmentKind[] } {
    const gear = this.gear;
    const levels = Object.fromEntries(
      EQUIPMENT_KEYS.map((k) => [k, gear.levels[LEGACY_ITEM[k]] ?? 1]),
    ) as Record<EquipmentKind, number>;
    const loadout = (gear.loadouts.king ?? []).flatMap((slug) =>
      EQUIPMENT_KEYS.filter((k) => LEGACY_ITEM[k] === slug),
    );
    return { levels, loadout };
  }
  get ores() {
    return this.state.ores ?? emptyOres();
  }
  /** What this village's forge can hold. A village with no forge still keeps what it has. */
  get oreCapacity() {
    return oreCapacity(this.blacksmith?.level ?? 1);
  }
  get starBonus() {
    return this.state.starBonus ?? emptyStarBonus();
  }
  /** The pinned league this village's trophies fall in; its bands are contiguous. */
  get league() {
    return leagueFor(this.state.trophies);
  }
  /** Rebuilding unlocks the bonus. Later castle upgrades keep it available. */
  get starBonusUnlocked() {
    return !!this.clanCastle;
  }
  /** Surrender and settlement quote the same Ladder stars before changing the bank. */
  get battleStarBonus() {
    const battle = this.battle;
    if (!battle?.ladder || battle.practice) return null;
    const { stars: before, readyAt } = this.starBonus;
    const locked = !this.starBonusUnlocked;
    const earned = locked ? 0 : battle.stars;
    const total = before + earned;
    return {
      locked, before, earned, total, full: STAR_BONUS_STARS,
      cooldownSeconds: Math.max(0, Math.ceil((readyAt - this.clock) / 1000)),
      auto: earned > 0 && total >= STAR_BONUS_STARS && this.clock >= readyAt,
    };
  }
  /** Whether the daily bonus is both paid for and off cooldown. */
  get starBonusReady() {
    const bonus = this.starBonus;
    return this.starBonusUnlocked && bonus.stars >= STAR_BONUS_STARS && this.clock >= bonus.readyAt;
  }
  /** One more daily bonus waits after the current one has been available for a full day. */
  get starBonusStacked() {
    const { readyAt } = this.starBonus;
    return readyAt > 0 && this.clock - readyAt >= STAR_BONUS_COOLDOWN;
  }
  /** The Clan Castle that holds the Treasury, once built. */
  get clanCastle() {
    return this.state.buildings.find((b) => b.kind === 'clancastle' && !b.constructing);
  }
  setCastleDefense(action: 'guard' | 'sleep' | 'add' | 'remove', troop?: string) {
    if (this.battle || this.editing || !this.clanCastle?.hp ||
        !editPracticeDefense(this.state, action, troop)) return false;
    this.changed();
    return true;
  }
  /** What the Treasury holds; without a clan, its size follows the Town Hall alone. */
  get treasury(): Treasury {
    return this.state.treasury ?? emptyTreasury();
  }
  get treasuryCapacity(): Treasury {
    return treasuryCapacity(this.townhall?.level ?? 1);
  }
  /** Whether a Town Hall upgrade's boost multiplies the Star Bonus right now. */
  get starBonusBoosted() {
    return this.clock < (this.starBonus.boostUntil ?? 0);
  }
  /** The Town Hall payout, including any active upgrade boost. */
  get starBonusPayout(): StarBonusReward {
    const reward = { ...townHallStarBonus(this.townhallLevel) };
    if (this.starBonusBoosted) {
      for (const k of TREASURY_RESOURCES) reward[k] *= TOWN_HALL_BOOST_MULTIPLIER;
      for (const k of ORE_KEYS) reward[k] *= TOWN_HALL_BOOST_MULTIPLIER;
    }
    return reward;
  }
  /** The same whole-unit deposit calculation used for both previews and settlement. */
  get starBonusDeposit(): StarBonusDeposit {
    const reward = this.starBonusPayout;
    if (!this.starBonusUnlocked) {
      const empty = { gold: 0, elixir: 0, dark: 0, shiny: 0, glowy: 0, starry: 0 };
      return { destination: 'locked', reward, taken: empty, lost: { ...empty } };
    }
    const held = this.treasury;
    const treasuryCap = this.treasuryCapacity;
    const taken = {} as StarBonusReward;
    const lost = {} as StarBonusReward;
    for (const k of TREASURY_RESOURCES) {
      const cap = treasuryCap[k];
      taken[k] = Math.min(reward[k], Math.max(0, Math.floor(cap - held[k])));
      lost[k] = reward[k] - taken[k];
    }
    const ores = this.ores,
      capacity = this.oreCapacity;
    for (const k of ORE_KEYS) {
      taken[k] = Math.min(reward[k], Math.max(0, Math.floor(capacity[k] - ores[k])));
      lost[k] = reward[k] - taken[k];
    }
    return { destination: 'treasury', reward, taken, lost };
  }
  /** The displayed cycle and effective reward terms; not saved, and not needed by automatic settlement. */
  get starBonusReview(): StarBonusReview {
    return {
      stars: this.starBonus.stars,
      readyAt: this.starBonus.readyAt,
      deposit: this.starBonusDeposit,
    };
  }
  /**
   * The manual action must still match the displayed cycle and Treasury deposit.
   */
  collectStarBonus(reviewed?: StarBonusReview) {
    if (this.battle || !this.starBonusReady) return false;
    const current = this.starBonusReview;
    if (reviewed) {
      if (
        current.stars !== reviewed.stars ||
        current.readyAt !== reviewed.readyAt ||
        current.deposit.destination !== reviewed.deposit.destination ||
        [...TREASURY_RESOURCES, ...ORE_KEYS].some(
          (k) =>
            current.deposit.reward[k] !== reviewed.deposit.reward[k] ||
            current.deposit.taken[k] !== reviewed.deposit.taken[k],
        )
      ) {
        this.notify(
          'The Star Bonus preview has changed. Review the current reward before collecting.',
        );
        return false;
      }
    }
    this.claimedSnacks = [];
    const taken = this.bankStarBonus(current.deposit, this.claimedSnacks);
    this.changed();
    return taken;
  }
  claimedSnacks: SnackDrop[] = [];
  private awardSmallPack(cycle: StarBonus, drops: SnackDrop[]) {
    if (cycle.smallClaimed || cycle.stars < SMALL_PACK_STARS || cycle.readyAt > this.clock) return;
    const drop = this.grantPack('pack-2');
    if (drop) {
      drops.push(drop);
      cycle.smallClaimed = true;
    }
  }
  private bankStarBonus(deposit: StarBonusDeposit, drops: SnackDrop[]) {
    const { taken } = deposit;
    const bonus = (this.state.starBonus ??= emptyStarBonus());
    const treasury = { ...this.treasury };
    for (const k of TREASURY_RESOURCES) treasury[k] += taken[k];
    this.state.treasury = treasury;
    const ores = { ...this.ores };
    for (const k of ORE_KEYS) ores[k] += taken[k];
    this.state.ores = ores;
    // Also cover saves that crossed the threshold during cooldown.
    this.awardSmallPack(bonus, drops);
    bonus.stars -= STAR_BONUS_STARS;
    delete bonus.smallClaimed;
    const snack = this.grantPack('pack-5');
    if (snack) drops.push(snack);
    // The first timer starts on payout. Later timers start when a bonus becomes available.
    if (this.starBonusStacked) bonus.readyAt = this.clock;
    else if (bonus.extra) {
      delete bonus.extra;
      bonus.readyAt = this.clock;
    } else bonus.readyAt = (bonus.readyAt || this.clock) + STAR_BONUS_COOLDOWN;
    const outcome = treasuryOutcome(deposit);
    this.notify(
      outcome === 'full'
        ? 'Star Bonus collected. The Treasury was full.'
        : outcome === 'partial'
          ? 'Star Bonus collected. Only part fit in the Treasury.'
          : `Town Hall ${this.townhallLevel} Star Bonus banked in the Treasury.`,
    );
    return taken;
  }
  /**
   * Moves the Treasury into the storages. Everything is collected at once; what a full storage
   * cannot take stays in the Treasury. Gold collected from the Clan Castle counts toward Clan
   * War Wealth, whose tiers read "Collect … Gold from the Clan Castle".
   */
  collectTreasury() {
    if (this.battle || !this.clanCastle) return false;
    const { moved, remaining: treasury } = treasuryTransfer(this.treasury, this.state, this.resourceCaps());
    for (const k of TREASURY_RESOURCES) this.state[k] += moved[k];
    const total = moved.gold + moved.elixir + moved.dark;
    if (!total) {
      this.notify(
        TREASURY_RESOURCES.some((k) => treasury[k] > 0)
          ? 'Your storages are full.'
          : 'The Treasury is empty.',
      );
      return false;
    }
    this.state.treasury = treasury;
    this.state.stats.collected = (this.state.stats.collected ?? 0) + total;
    this.countAchievements('war_loot', moved.gold);
    this.notify(
      TREASURY_RESOURCES.some((k) => treasury[k] > 0)
        ? 'Treasury collected. What your storages could not hold stays in the Treasury.'
        : 'Treasury collected.',
    );
    this.changed();
    return moved;
  }
  /** The importer checks that all enabled effects share one duration at every tier. */
  private startTownHallBoosts(level: number, start: number) {
    const hours = townHallBoostHours(level);
    if (!hours) return;
    const bonus = (this.state.starBonus ??= emptyStarBonus());
    const end = start + hours * 3600_000;
    bonus.boostUntil = Math.max(bonus.boostUntil ?? 0, end);
    return { start, end };
  }
  townHallBoostEnd(kind: 'army' | 'heroes' | 'resources') {
    const end = this.state.starBonus?.boostUntil ?? 0;
    return end > this.clock && townHallBoosts(this.townhallLevel)?.[kind] ? end : 0;
  }
  /** Highest equipment level this village's forge opens; every item shares the gate. */
  get equipmentCeiling() {
    const forge = this.blacksmith?.level ?? 0;
    return forge ? EQUIPMENT_LEVELS.filter((row) => row.blacksmith <= forge).length : 0;
  }
  /** Classic King slots: the same `gear` loadout the King's native panel and battles use. */
  equipKing(kind: EquipmentKind, slot: number) {
    if (this.battle || !this.state.king || !validEquipmentKind(kind)) return false;
    return this.equipItem('king', LEGACY_ITEM[kind], slot);
  }
  /** Classic King upgrade: the same `gear` level the native item upgrade raises. */
  upgradeEquipment(kind: EquipmentKind, expectedLevel: number, maxGems = 0) {
    if (!validEquipmentKind(kind)) return false;
    return this.upgradeItem(LEGACY_ITEM[kind], expectedLevel, maxGems);
  }
  get heroHall() {
    return this.state.buildings.find((b) => b.kind === 'herohall' && !b.constructing);
  }
  // ------------------------------------------------------------ Hero's Journey
  /** Open from Town Hall 7 with a Hero Hall. */
  get journeyOpen() {
    return this.townhallLevel >= JOURNEY_TOWN_HALL && !!this.heroHall;
  }
  /** Journey progress: every hero's level added together. */
  get journeyPoints() {
    return HERO_KINDS.reduce((sum, kind) => sum + (this.heroProgress(kind)?.level ?? 0), 0);
  }
  get journey(): JourneyState {
    return this.state.journey ?? { claimed: [] };
  }
  /** Direct ore, or the Starry Ore fallback when every Epic for this hero is owned. */
  journeyOreReward(tier: number) {
    const reward = JOURNEY_TIERS[tier]?.reward;
    if (reward?.type === 'ore') return reward;
    if (reward?.type !== 'equipment') return;
    const levels = this.gear.levels;
    if (!nextJourneyEpic(reward.hero, slug => levels[slug] !== undefined))
      return { ore: 'starry' as const, amount: JOURNEY_ALL_OWNED_STARRY };
  }
  get journeyClaimable() {
    const j = this.journey, points = this.journeyPoints, smith = this.blacksmith;
    const claimed = new Set(j.claimed);
    return JOURNEY_TIERS.flatMap((tier, i) =>
      tier.level <= points && !claimed.has(i) &&
      !(tier.reward.type === 'quest' && (j.quest || !questTarget(i))) &&
      (smith || !this.journeyOreReward(i)) ? [i] : [],
    );
  }
  /** Preview and payment share the same rounding, including overfilled storage. */
  journeyOreReceipt(tier: number) {
    const pending = this.journey.pendingChests?.find(roll => roll.tier === tier);
    const offer = pending ? undefined : this.journeyOreReward(tier);
    if (!pending && !offer) return;
    const amount = pending ? journeyChestContents(pending) : emptyOres();
    if (offer) amount[offer.ore] = offer.amount;
    return { tier, pending: !!pending, ...this.journeyOreFit(amount) };
  }
  private journeyOreFit(amount: Ores) {
    const held = this.ores, cap = this.oreCapacity, smith = !!this.blacksmith;
    const kept = emptyOres(), lost = emptyOres();
    for (const k of ORE_KEYS) {
      kept[k] = smith ? Math.min(amount[k], Math.max(0, cap[k] - held[k])) : 0;
      lost[k] = amount[k] - kept[k];
    }
    return { smith, kept, lost, overflow: ORE_KEYS.some(k => lost[k]) };
  }
  private depositJourneyOre(kept: Ores) {
    const ores = { ...this.ores };
    for (const k of ORE_KEYS) ores[k] += kept[k];
    this.state.ores = ores;
  }
  collectJourneyChests(tier: number, allowOverflow = false) {
    if (this.battle || !this.journeyOpen) return false;
    const receipt = this.journeyOreReceipt(tier);
    if (!receipt?.pending || !receipt.smith || (receipt.overflow && !allowOverflow)) return false;
    const journey = this.journey;
    journey.pendingChests = journey.pendingChests!.filter(roll => roll.tier !== tier);
    if (!journey.pendingChests.length) delete journey.pendingChests;
    this.depositJourneyOre(receipt.kept);
    this.notify(ORE_KEYS.map(k => `+${receipt.kept[k]} ${ORES[k].name}`).join(' · '));
    this.changed();
    return true;
  }
  /** Take a reached tier's reward, or start its Hero Quest. */
  claimJourney(tier: number) {
    if (this.battle || !this.journeyOpen || !this.journeyClaimable.includes(tier)) return false;
    const j = (this.state.journey ??= { claimed: [] });
    const reward = JOURNEY_TIERS[tier].reward;
    let note = '';
    switch (reward.type) {
      case 'elixir':
      case 'dark': {
        const room = Math.max(
          0,
          Math.floor(this.resourceCap(reward.type) - this.state[reward.type]),
        );
        const taken = Math.min(room, reward.amount);
        this.state[reward.type] += taken;
        note = `+${taken.toLocaleString()} ${reward.type === 'dark' ? 'Dark Elixir' : 'Elixir'}${taken < reward.amount ? ` · ${(reward.amount - taken).toLocaleString()} did not fit` : ''}`;
        break;
      }
      case 'ore': {
        const receipt = this.journeyOreReceipt(tier)!;
        this.depositJourneyOre(receipt.kept);
        const taken = receipt.kept[reward.ore];
        note = `+${taken.toLocaleString()} ${ORES[reward.ore].name}${receipt.overflow ? ` · ${receipt.lost[reward.ore].toLocaleString()} did not fit` : ''}`;
        break;
      }
      case 'item': {
        const kind = journeyMagicItem(reward.item);
        if (!kind) return false;
        const sold = this.addMagicItem(kind, reward.count);
        note = `+${reward.count - sold} ${reward.item}${sold ? ` · ${sold} did not fit and sold for ${sold * MAGIC_ITEMS[kind].gemValue} gems` : ''}`;
        break;
      }
      case 'equipment': {
        const gear = structuredClone(this.gear);
        const slug = nextJourneyEpic(reward.hero, (s) => gear.levels[s] !== undefined);
        if (slug) {
          gear.levels[slug] = Math.min(reward.level, itemMaxLevel(slug));
          this.state.gear = gear;
          note = `${itemName(slug)} level ${gear.levels[slug]} unlocked`;
        } else {
          const receipt = this.journeyOreReceipt(tier)!;
          this.depositJourneyOre(receipt.kept);
          const taken = receipt.kept.starry;
          note = `Every Epic item is owned: +${taken} Starry Ore${taken < JOURNEY_ALL_OWNED_STARRY ? ` · ${JOURNEY_ALL_OWNED_STARRY - taken} did not fit` : ''}`;
        }
        break;
      }
      case 'skin':
        note = 'Skin recorded (skins are not drawn in this game)';
        break;
      case 'quest': {
        const target = questTarget(tier)!;
        j.quest = { tier, ...target, stars: 0, ends: this.clock + JOURNEY_QUEST_MS };
        note = `Hero Quest started: ${JOURNEY_QUEST_STARS} stars in ladder matches with ${target.item ? itemName(target.item) : HERO_SOURCE[target.hero]}`;
        break;
      }
    }
    j.claimed.push(tier);
    this.notify(note);
    this.changed();
    return true;
  }
  /** Stars a ladder match earns toward the running Hero Quest, then its Ore Chests. */
  private advanceJourneyQuest(b: Battle) {
    const quest = this.state.journey?.quest;
    if (!quest || !b.ladder || !b.stars || this.clock >= quest.ends) return;
    const hero = b.nativeHeroes?.find((h) => h.kind === quest.hero && h.deployed);
    // An item quest whose Epic is not owned asks for the hero's starting item instead.
    const item =
      quest.item && this.gear.levels[quest.item] === undefined
        ? heroDefaultItems(quest.hero)[0]
        : quest.item;
    if (!hero || (item && !hero.items.some((carried) => carried.slug === item))) return;
    quest.stars = Math.min(JOURNEY_QUEST_STARS, quest.stars + b.stars);
    if (quest.stars < JOURNEY_QUEST_STARS) return;
    const j = this.state.journey!;
    (j.completed ??= []).push(quest.tier);
    const roll = { tier: quest.tier, townHall: this.townhallLevel, ends: quest.ends };
    delete j.quest;
    const receipt = this.journeyOreFit(journeyChestContents(roll));
    if (!receipt.smith || receipt.overflow) {
      (j.pendingChests ??= []).push(roll);
      this.notify('Hero Quest complete! Collect your Ore Chests in Hero’s Journey.');
      return;
    }
    this.depositJourneyOre(receipt.kept);
    const accepted = receipt.kept;
    this.notify(
      `Hero Quest complete! Ore received: ${accepted.shiny} Shiny, ${accepted.glowy} Glowy, ${accepted.starry} Starry`,
    );
  }
  // ------------------------------------------------------------ magic items
  magicItemCount(kind: MagicItemKind) {
    return this.state.magicItems?.[kind] ?? 0;
  }
  /**
   * Adds items up to each item's limit; what does not fit is sold for its gem value, as the client
   * does with rewards that cannot fit. Returns how many were sold.
   */
  addMagicItem(kind: MagicItemKind, count = 1) {
    const items = (this.state.magicItems ??= {});
    const held = items[kind] ?? 0;
    const kept = Math.max(0, Math.min(count, MAGIC_ITEMS[kind].max - held));
    items[kind] = held + kept;
    if (kind === MORSEL && kept > 0) {
      const snack = (this.state.morsels ??= { battles: 0, autoAt: [] });
      const deadline = this.clock + MORSEL_RULES.activationSeconds * 1000;
      for (let i = 0; i < kept; i++) snack.autoAt.push(deadline);
    } else if (kept > 0 && isSnack(kind)) {
      const timer = this.snackTimer(kind);
      const deadline = this.clock + SNACKS[kind].activation * 1000;
      for (let i = 0; i < kept; i++) timer.autoAt.push(deadline);
    }
    const sold = count - kept;
    this.state.gems += sold * MAGIC_ITEMS[kind].gemValue;
    return sold;
  }
  private grantPack(pack: Pack): SnackDrop | undefined {
    const kind = rollSnack(pack, this.townhallLevel, id =>
      this.magicItemCount(id) < MAGIC_ITEMS[id].max && !(id === 'star-snack' && this.starBonus.extra),
      this.battle?.packRolls?.[pack] ?? Math.random());
    if (!kind) return;
    this.addMagicItem(kind);
    return {pack, kind};
  }

  /** Only the live village pays out. A replay never starts or consumes an effect. */
  get ladderReward() {
    return this.quoteLeagueReward();
  }
  quoteLeagueReward(raid?: BattleResult, limits?: Record<Resource, number>) {
    const b = this.battle;
    if (!b?.ladder || !b.stars || !this.recordBattles || b.practice || this.replay) return;
    if (b.result) return this.battleReceipt?.leagueReward;
    // Reserve storage for the raid quote first. Both payouts share the same cap.
    const caps = limits ?? this.resourceCaps();
    const loot = b.ladder.casual ? (raid ?? this.battleSettlementQuote(caps)) : null;
    const balance = loot ? {
      gold: this.state.gold + loot.gold,
      elixir: this.state.elixir + loot.elixir,
      dark: this.state.dark + (loot.dark ?? 0),
    } : this.state;
    return winBonus(this.townhallLevel, b.destruction, b.bake, balance, caps);
  }
  snackActive(kind: string) {
    if (kind === MORSEL) return !!this.morselBattles;
    if (!isSnack(kind)) return false;
    const timer = this.state.snacks?.[kind];
    return !!timer?.uses || (timer?.end ?? 0) > this.clock || (kind === 'star-snack' && !!this.starBonus.extra);
  }
  private snackTimer(kind: Snack) {
    return ((this.state.snacks ??= {})[kind] ??= {autoAt:[]});
  }
  useSnack(kind:string) {
    if (this.battle || !isSnack(kind) || kind === MORSEL || !this.magicItemCount(kind) ||
      this.snackActive(kind) || (SNACKS[kind].loot && BAKES.some(k => this.snackActive(k)))) return false;
    this.spendItem(kind);
    activateSnack(kind, this.snackTimer(kind), this.clock, this.state);
    this.changed();
    return true;
  }
  private advanceSnacks(now: number) {
    const snacks = this.state.snacks;
    if (!snacks) return false;
    let changed = false;
    for (const kind of Object.keys(snacks) as Snack[]) {
      const timer = snacks[kind]!;
      while (timer.autoAt.length && timer.autoAt[0] <= now) {
        this.spendItem(kind);
        activateSnack(kind, timer, timer.autoAt[0], this.state);
        changed = true;
      }
      if (timer.end !== undefined && now >= timer.end) {
        delete timer.start;
        delete timer.end;
        changed = true;
      }
      if (!timer.autoAt.length && !timer.uses && !timer.end) delete snacks[kind];
    }
    if (!Object.keys(snacks).length) delete this.state.snacks;
    return changed;
  }

  get morselBattles() {
    return this.state.morsels?.battles ?? 0;
  }
  private activateMorsels(count: number) {
    const snack = (this.state.morsels ??= { battles: 0, autoAt: [] });
    this.spendItem(MORSEL, count);
    snack.autoAt.splice(0, count);
    snack.battles += count * MORSEL_RULES.battles;
  }
  useMorsel() {
    if (this.battle || this.morselBattles || !this.magicItemCount(MORSEL)) return false;
    this.activateMorsels(1);
    this.changed();
    return true;
  }
  /** Cash one item in for its gems. */
  sellMagicItem(kind: MagicItemKind) {
    if (this.battle || !this.magicItemCount(kind) || !MAGIC_ITEMS[kind]?.gemValue) return false;
    this.spendItem(kind);
    const gems = MAGIC_ITEMS[kind].gemValue;
    this.state.gems += gems;
    this.notify(`${MAGIC_ITEMS[kind].name} sold for ${gems} gems.`);
    this.changed();
    return true;
  }
  private spendItem(kind: MagicItemKind, count = 1) {
    this.state.magicItems![kind] = this.magicItemCount(kind) - count;
  }
  private itemCoversCost = false;
  /**
   * A magic item covers resource costs while ordinary unlock and builder rules still apply.
   * Its caller consumes the item and publishes the completed result, so internal commands must
   * not notify observers about an intermediate upgrade or boost.
   */
  private covered<T>(action: () => T): T {
    const previousCoverage = this.itemCoversCost;
    this.itemCoversCost = true;
    try {
      return action();
    } finally {
      this.itemCoversCost = previousCoverage;
    }
  }
  runeFill(kind: MagicItemKind) {
    const effect = MAGIC_ITEMS[kind]?.effect;
    if (!effect || !('fill' in effect)) return null;
    const resource = effect.fill,
      balance = this.state[resource],
      capacity = this.resourceCap(resource);
    return { resource, balance, capacity, added: Math.max(0, capacity - balance) };
  }
  /** Runes fill their resource's storages, and only when they have room. */
  useRune(kind: MagicItemKind) {
    if (this.battle || !this.magicItemCount(kind)) return false;
    const fill = this.runeFill(kind);
    if (!fill) return false;
    const { resource, capacity: cap, added } = fill;
    if (!added) {
      this.notify(
        cap ? 'Those storages are already full.' : 'Build a storage for this resource first.',
      );
      return false;
    }
    this.spendItem(kind);
    this.state[resource] = cap;
    this.notify(`${MAGIC_ITEMS[kind].name} used: +${Math.floor(added).toLocaleString()}.`);
    this.changed();
    return true;
  }
  /** What a Book's target is: building upgrades, troop or spell research, hero or pet upgrades. */
  private bookTarget(target: BookTarget): MagicTarget | undefined {
    if ('building' in target)
      return this.state.buildings.find((b) => b.id === target.building)?.upgradeEnd !== undefined
        ? 'building'
        : undefined;
    if ('research' in target) {
      const r = this.state.research;
      return r ? (isSpellKind(r.kind) ? 'spell' : 'troop') : undefined;
    }
    if ('pet' in target) return this.state.pets?.research ? 'hero' : undefined;
    return this.heroProgress(target.hero)?.upgradeEnd ? 'hero' : undefined;
  }
  /** Books that can finish this running upgrade now, the Book of Everything last. */
  booksFor(target: BookTarget): MagicItemKind[] {
    const kind = this.bookTarget(target);
    if (!kind) return [];
    const books = Object.entries(MAGIC_ITEMS)
      .filter(
        ([item, d]) =>
          'finish' in d.effect && d.effect.finish.includes(kind) && this.magicItemCount(item),
      )
      .map(([item]) => item);
    // The Book of Everything only stands in when no other book can.
    return books.length > 1 ? books.filter((b) => b !== 'book-of-everything') : books;
  }
  /** A Book finishes one running upgrade now. */
  useBook(kind: MagicItemKind, target: BookTarget) {
    if (this.battle || !this.booksFor(target).includes(kind)) return false;
    let name: string;
    if ('building' in target) {
      const b = this.state.buildings.find((v) => v.id === target.building)!;
      finishTimerNow(b, this.clock);
      name = BUILDINGS[b.kind].name;
    } else if ('research' in target) {
      const r = this.state.research!;
      r.end = this.clock;
      name = researchName(r.kind);
    } else if ('pet' in target) {
      const r = this.state.pets!.research!;
      r.end = this.clock;
      name = PET_DISPLAY[r.kind];
    } else {
      finishTimerNow(this.heroProgress(target.hero)!, this.clock);
      name = HERO_SOURCE[target.hero];
    }
    this.spendItem(kind);
    this.notify(`${MAGIC_ITEMS[kind].name} used: ${name} upgrade finished.`);
    this.tick(this.clock);
    this.changed();
    return true;
  }
  /** Book of Heroes: finish one hero's upgrade now. */
  useBookOfHeroes(kind: HeroKind) {
    const book = this.booksFor({ hero: kind })[0];
    return !!book && this.useBook(book, { hero: kind });
  }
  /**
   * A Hammer performs the next upgrade of a building, troop, spell, hero or pet instantly and at
   * no cost. Every other requirement holds: a free builder for buildings and heroes, the Town
   * Hall, Laboratory or Pet House level, and no upgrade of that target already running. Walls
   * take Wall Rings, never Hammers.
   */
  useHammer(kind: MagicItemKind, target: HammerTarget) {
    const effect = MAGIC_ITEMS[kind]?.effect;
    if (this.battle || !effect || !('upgrade' in effect) || !this.magicItemCount(kind))
      return false;
    const done = () => {
      this.spendItem(kind);
      this.tick(this.clock);
      this.changed();
      return true;
    };
    if ('building' in target) {
      const b = this.state.buildings.find((v) => v.id === target.building);
      if (!effect.upgrade.includes('building') || !b || b.kind === 'wall' || b.constructing)
        return false;
      if (b.upgradeEnd) return (this.notify('This building is already upgrading.'), false);
      this.covered(() => this.upgrade(b.id));
      if (!b.upgradeEnd) return false;
      finishTimerNow(b, this.clock);
      this.notify(`${MAGIC_ITEMS[kind].name} used: ${BUILDINGS[b.kind].name} upgraded.`);
      return done();
    }
    if ('hero' in target) {
      const hero = this.heroProgress(target.hero);
      if (!effect.upgrade.includes('hero') || !hero || hero.upgradeEnd) return false;
      if (!this.covered(() => this.upgradeRosterHero(target.hero))) return false;
      finishTimerNow(hero, this.clock);
      this.notify(`${MAGIC_ITEMS[kind].name} used: ${HERO_SOURCE[target.hero]} upgraded.`);
      return done();
    }
    if ('pet' in target) {
      const pets = this.state.pets,
        level = pets?.levels[target.pet];
      if (!effect.upgrade.includes('hero') || !this.petHouse || level === undefined) return false;
      if (this.petHouse.upgradeEnd)
        return (this.notify(petHouseData.labels.PET_SHOP_UPGRADING), false);
      if (pets!.research?.kind === target.pet)
        return (this.notify('This pet is already upgrading.'), false);
      if (level >= petLevelCap(target.pet, this.petHouse.level))
        return (this.notify('Upgrade the Pet House to raise this pet further.'), false);
      pets!.levels[target.pet] = level + 1;
      this.notify(
        `${MAGIC_ITEMS[kind].name} used: ${PET_DISPLAY[target.pet]} reached level ${level + 1}!`,
      );
      return done();
    }
    const research = target.research,
      spell = isSpellKind(research);
    if (!effect.upgrade.includes(spell ? 'spell' : 'troop')) return false;
    if (this.state.research?.kind === research)
      return (this.notify('This research is already running.'), false);
    const issue = this.researchIssue(research);
    if (issue) return (this.notify(issue), false);
    const { name, level } = this.raiseResearch(research);
    this.notify(`${MAGIC_ITEMS[kind].name} used: ${name} upgraded to level ${level}!`);
    return done();
  }
  /** Wall Rings one wall's next level takes: one per million of its cost. */
  wallRingsFor(id: number) {
    return this.wallRingQuote([id])?.rings;
  }
  wallRingQuote(ids: readonly number[]) {
    const targets = this.wallUpgradeTargets(ids);
    if (!targets?.walls.length || targets.limitIssue) return null;
    const { walls } = targets;
    return {
      walls,
      rings: walls.reduce((total, wall) => total + wallRings(this.upgradeCost(wall)), 0),
    };
  }
  useWallRing(id: number) {
    return this.useWallRings([id]);
  }
  /** Wall Rings upgrade all eligible selected walls without reserving a builder. */
  useWallRings(ids: readonly number[]) {
    if (this.battle) return false;
    const quote = this.wallRingQuote(ids),
      held = this.magicItemCount('wall-ring');
    if (!quote || !held) return false;
    if (held < quote.rings) {
      this.notify(`This upgrade takes ${quote.rings} Wall Rings.`);
      return false;
    }
    this.spendItem('wall-ring', quote.rings);
    return this.finishWallUpgrades(quote.walls);
  }
  /** Super Potion: boosts a troop into its Super Troop with the usual rules, free. */
  useSuperPotion(kind: TroopKind) {
    if (this.battle || !this.magicItemCount('super-potion')) return false;
    const before = this.state.superBoosts?.[kind] ?? 0;
    this.covered(() => this.boostSuperTroop(kind));
    if ((this.state.superBoosts?.[kind] ?? 0) === before) return false;
    this.spendItem('super-potion');
    this.notify(`Super Potion used: ${TROOPS[kind].name} boosted.`);
    this.changed();
    return true;
  }
  /** Why a held potion with a timed effect cannot be used right now. */
  potionUseIssue(kind: MagicItemKind): string | undefined {
    const effect = MAGIC_ITEMS[kind]?.effect;
    if (!effect || !('boost' in effect)) return 'This item is not a timed potion.';
    if (this.battle) return 'Return home to use this potion.';
    if (!this.magicItemCount(kind)) return 'No potion held.';
    if (effect.boost === 'army' || effect.boost === 'resources' || effect.boost === 'heroes') {
      const until = Math.max(this.clock, this.state.boosts?.[effect.boost]?.end ?? 0);
      if (this.townHallBoostEnd(effect.boost) >= until + effect.seconds * 1000 &&
          (effect.boost !== 'heroes' || !this.potionRaisesPets()))
        return 'The Town Hall boost already covers this entire potion.';
    }
    if ((effect.boost === 'army' || effect.boost === 'heroes') && !this.potionRaises(effect.boost))
      return effect.boost === 'army'
        ? 'Your troops and spells are already at their Town Hall maximum.'
        : this.heroLineup.length
          ? 'Your heroes and pets are already at their Town Hall maximum.'
          : 'You have no hero to boost.';
    return undefined;
  }
  /** Builder, Research, Pet and Resource Potions; another of a running kind extends it. */
  usePotion(kind: MagicItemKind) {
    const effect = MAGIC_ITEMS[kind]?.effect;
    if (this.battle || !effect || !('boost' in effect) || !this.magicItemCount(kind)) return false;
    const issue = this.potionUseIssue(kind);
    if (issue) {
      this.notify(issue);
      return false;
    }
    const boosts = (this.state.boosts ??= {});
    const running = boosts[effect.boost];
    if (running && running.end > this.clock) running.end += effect.seconds * 1000;
    else
      boosts[effect.boost] = {
        start: this.clock,
        end: this.clock + effect.seconds * 1000,
        applied: this.clock,
      };
    this.spendItem(kind);
    this.notify(`${MAGIC_ITEMS[kind].name} active.`);
    this.changed();
    return true;
  }
  /**
   * The highest level a troop reaches at this Town Hall: the level its fully upgraded Laboratory
   * researches up to. A Super Troop follows its original's.
   */
  townHallTroopLevel(kind: TroopKind): number {
    const original = superOriginal(kind);
    if (original)
      return Math.max(
        1,
        Math.min(maxTroopLevel(kind), this.townHallTroopLevel(original) - superLevelOffset(kind)),
      );
    return researchLevelForLab(kind, this.maxLevel('laboratory'));
  }
  townHallSpellLevel(kind: SpellKind) {
    const lab = this.maxLevel('laboratory');
    let level = 1;
    while (
      level < maxSpellLevelFor(kind) &&
      (spellProgression(kind, level + 1)?.laboratory ?? Infinity) <= lab
    )
      level++;
    return level;
  }
  private get armyBoosted() {
    return this.snackActive('power-pancakes') || this.boostLeft('army') || this.townHallBoostEnd('army');
  }
  armyLevel(kind: TroopKind) {
    const level = this.troopLevel(kind);
    return this.armyBoosted ? Math.max(level, this.townHallTroopLevel(kind)) : level;
  }
  armySpellLevel(kind: SpellKind) {
    const level = this.spellLevel(kind);
    return this.armyBoosted ? Math.max(level, this.townHallSpellLevel(kind)) : level;
  }
  /** The highest level a hero reaches at this Town Hall, with its Hero Hall fully upgraded. */
  townHallHeroLevel(kind: HeroKind) {
    return rosterLevelCap(kind, this.townhallLevel, this.maxLevel('herohall'));
  }
  townHallPetLevel(kind: PetKind) {
    return petLevelCap(kind, this.maxLevel('pethouse'));
  }
  /** The Town Hall Hero Boost applies to heroes. Potions and Morsels also cover pets. */
  battleHeroLevel(kind: HeroKind) {
    const level = this.heroProgress(kind)?.level ?? 1;
    const boosted = this.morselBattles || this.boostLeft('heroes') || this.townHallBoostEnd('heroes');
    return boosted ? Math.max(level, this.townHallHeroLevel(kind)) : level;
  }
  battlePetLevel(kind: PetKind) {
    const level = this.petProgress.levels[kind] ?? 1;
    return this.morselBattles || this.boostLeft('heroes') ? Math.max(level, this.townHallPetLevel(kind)) : level;
  }
  /** Whether a Power or Hero Potion would raise anything the village fields. */
  private potionRaises(kind: 'army' | 'heroes') {
    if (kind === 'army')
      return (
        TROOP_KEYS.some(
          (k) =>
            !superOriginal(k) &&
            this.troopUnlocked(k) &&
            this.troopLevel(k) < this.townHallTroopLevel(k),
        ) ||
        SPELL_KEYS.some(
          (k) => this.spellUnlocked(k) && this.spellLevel(k) < this.townHallSpellLevel(k),
        )
      );
    return (
      HERO_KINDS.some((k) => {
        const hero = this.heroProgress(k);
        return hero && hero.level < this.townHallHeroLevel(k);
      }) || this.potionRaisesPets()
    );
  }
  private potionRaisesPets() {
    return (Object.keys(this.petProgress.levels) as PetKind[]).some(
      (k) => (this.petProgress.levels[k] ?? 1) < this.townHallPetLevel(k),
    );
  }
  // ---------------------------------------------------------------- Trader
  /** This week's deals, the free one first. */
  get traderDeals(): TraderOffer[] {
    return weeklyDeals(traderWeek(this.clock));
  }
  /** Purchases of a deal this week. */
  traderBought(id: string) {
    const t = this.state.trader;
    return t?.week === traderWeek(this.clock) ? (t.bought[id] ?? 0) : 0;
  }
  /** Why a deal cannot be bought now, in the client's words where it has them. */
  traderIssue(deal: TraderOffer): string | null {
    if (this.townhallLevel < TRADER_TOWN_HALL)
      return `Trader arrives at Town Hall Level ${TRADER_TOWN_HALL}`;
    if (this.townhallLevel < TRADER_GEM_TOWN_HALL)
      return `Gem Offers unlock at Town Hall Level ${TRADER_GEM_TOWN_HALL}`;
    if (this.traderBought(deal.id) >= deal.quantity) return 'Out of stock';
    const room =
      'item' in deal.good
        ? MAGIC_ITEMS[deal.good.item].max - this.magicItemCount(deal.good.item)
        : this.oreCapacity[deal.good.ore] - this.ores[deal.good.ore];
    if (room < deal.amount) return 'Storage Full';
    if (this.state.gems < deal.gems) return 'Not enough gems';
    return null;
  }
  /** Buys one of this week's deals for its gems. */
  buyDeal(id: string, expectedWeek?: number) {
    if (this.battle) return false;
    const week = traderWeek(this.clock);
    if (expectedWeek !== undefined && expectedWeek !== week) {
      this.notify('Weekly deals changed. Review the new offers.');
      return false;
    }
    const deal = this.traderDeals.find((d) => d.id === id);
    if (!deal) return false;
    const issue = this.traderIssue(deal);
    if (issue) return (this.notify(issue), false);
    if (this.state.trader?.week !== week) this.state.trader = { week, bought: {} };
    this.state.trader.bought[id] = this.traderBought(id) + 1;
    this.state.gems -= deal.gems;
    let name: string;
    if ('item' in deal.good) {
      this.addMagicItem(deal.good.item, deal.amount);
      name = MAGIC_ITEMS[deal.good.item].name;
    } else {
      const ores = { ...this.ores };
      ores[deal.good.ore] += deal.amount;
      this.state.ores = ores;
      name = ORES[deal.good.ore].name;
    }
    this.notify(`Bought ${deal.amount}× ${name}${deal.gems ? ` for ${deal.gems} gems` : ''}.`);
    this.changed();
    return true;
  }
  /** Seconds a potion has left, if it is running. */
  boostLeft(kind: BoostKind) {
    const boost = this.state.boosts?.[kind];
    return boost && boost.end > this.clock ? (boost.end - this.clock) / 1000 : 0;
  }
  /** The running timers a potion speeds up. */
  private boostTimers(
    kind: 'builders' | 'laboratory' | 'pets',
    shared?: HelperTarget,
  ): BoostTimer[] {
    const timer = (t: { upgradeStart?: number; upgradeEnd?: number }): BoostTimer => ({
      get end() {
        return t.upgradeEnd ?? 0;
      },
      // Both ends move, so the scheduled length and its completion XP are kept.
      move: (ms) => {
        t.upgradeEnd! -= ms;
        if (t.upgradeStart !== undefined) t.upgradeStart -= ms;
      },
    });
    const ending = (r: { end: number }): BoostTimer => ({
      get end() {
        return r.end;
      },
      move: (ms) => (r.end -= ms),
    });
    if (kind === 'laboratory')
      return this.state.research && !shared ? [ending(this.state.research)] : [];
    if (kind === 'pets') return this.state.pets?.research ? [ending(this.state.pets.research)] : [];
    return [
      ...this.state.buildings
        .filter(
          (b) =>
            b.upgradeEnd !== undefined &&
            !(
              shared &&
              'building' in shared &&
              shared.building === b.id &&
              shared.level === b.level
            ),
        )
        .map(timer),
      ...HERO_KINDS.filter(
        (kind) =>
          !(
            shared &&
            'hero' in shared &&
            shared.hero === kind &&
            shared.level === this.heroProgress(kind)?.level
          ),
      )
        .map((k) => this.heroProgress(k))
        .filter((h) => h?.upgradeEnd !== undefined)
        .map((h) => timer(h!)),
    ];
  }
  /** Marks a completed upgrade or research at its building in the Home Village. */
  private finishedAt(b: Building | undefined, finished?: 'hero' | 'research') {
    if (!b || this.battle) return;
    const size = BUILDINGS[b.kind].size;
    this.onEffect({
      type: 'upgrade',
      x: b.x + size / 2,
      y: b.y + size / 2,
      ...(finished ? { finished } : { building: b.kind, sourceId: b.id }),
    });
  }
  // ------------------------------------------------------------ Helper Hut
  get helperHut() {
    return this.state.buildings.find((b) => b.kind === 'helperhut' && !b.constructing);
  }
  helper(kind: HelperKind) {
    return this.state.helpers?.[kind];
  }
  /** Rested helpers with a job they could take: the Helper Hut's notification badge. */
  get helpersIdle() {
    if (!this.helperHut) return 0;
    return HELPER_KINDS.filter((kind) => {
      const h = this.helper(kind);
      return h && !h.job && helperReady(h, this.clock) && this.helperJobs(kind).length > 0;
    }).length;
  }
  /** The level a gem purchase would buy next, or undefined at the last level. */
  helperNext(kind: HelperKind) {
    return helperLevel(kind, (this.helper(kind)?.level ?? 0) + 1);
  }
  /** Why the next helper level cannot be bought now, or undefined when it can. */
  helperBlocker(kind: HelperKind): string | undefined {
    const next = this.helperNext(kind);
    if (!next) return 'Maximum level reached.';
    if (!this.helperHut) return 'Build the Helper Hut first.';
    if (this.townhallLevel < next.townHall) return `Requires Town Hall level ${next.townHall}.`;
    // TID_LAB_ASSISTANT_CANT_UPGRADE_WORKING
    if (helperWorking(kind, this.helper(kind)))
      return `You cannot upgrade the ${helperName(kind)} while he is working. Try again when he is resting!`;
    if (this.state.gems < next.cost) return 'Not enough gems.';
    return undefined;
  }
  /** Unlocks a helper or buys its next level with gems. */
  buyHelper(kind: HelperKind) {
    if (this.battle) return false;
    const blocker = this.helperBlocker(kind);
    if (blocker) {
      this.notify(blocker);
      return false;
    }
    const next = this.helperNext(kind)!;
    this.state.gems -= next.cost;
    const helpers = (this.state.helpers ??= {});
    const h = helpers[kind];
    if (h) h.level = next.level;
    else helpers[kind] = { level: next.level };
    this.notify(
      next.level === 1
        ? `${helperName(kind)} Unlocked!`
        : `${helperName(kind)} upgraded to level ${next.level}!`,
    );
    this.changed();
    return true;
  }
  /** Jobs a helper can take now: running upgrades for the apprentice, research for the lab. */
  helperJobs(kind: HelperKind): { target: HelperTarget; name: string; end: number }[] {
    const now = this.clock;
    if (kind === 'alchemist') return [];
    if (kind === 'lab') {
      const r = this.state.research;
      if (!r || r.end <= now) return [];
      const name = researchName(r.kind);
      return [
        { target: { research: r.kind, level: this.permanentResearchLevel(r.kind) }, name, end: r.end },
      ];
    }
    const jobs: { target: HelperTarget; name: string; end: number }[] = [];
    for (const b of this.state.buildings)
      if (b.upgradeEnd && b.upgradeEnd > now)
        jobs.push({
          target: { building: b.id, level: b.level },
          name: BUILDINGS[b.kind].name,
          end: b.upgradeEnd,
        });
    for (const kind of HERO_KINDS) {
      const hero = this.heroProgress(kind);
      if (hero?.upgradeEnd && hero.upgradeEnd > now)
        jobs.push({
          target: { hero: kind, level: hero.level },
          name: HERO_SOURCE[kind],
          end: hero.upgradeEnd,
        });
    }
    return jobs.sort((a, b) => a.end - b.end);
  }
  /** The running timer a helper target names, or undefined once it has completed or changed. */
  private helperTimer(target: HelperTarget): HelperTimer | undefined {
    let timer: { upgradeStart?: number; upgradeEnd?: number } | undefined;
    if ('building' in target) {
      const b = this.state.buildings.find((b) => b.id === target.building);
      if (b?.level === target.level) timer = b;
    } else if ('hero' in target) {
      const hero = this.heroProgress(target.hero);
      if (hero?.level === target.level) timer = hero;
    } else {
      const r = this.state.research;
      if (r?.kind !== target.research || this.permanentResearchLevel(r.kind) !== target.level) return;
      return {
        get end() {
          return r.end;
        },
        move: (ms) => (r.end -= ms),
      };
    }
    if (!timer?.upgradeEnd) return undefined;
    const t = timer;
    return {
      get end() {
        return t.upgradeEnd ?? 0;
      },
      // Both ends move, so the scheduled length and its completion XP are kept.
      move: (ms) => {
        t.upgradeEnd! -= ms;
        if (t.upgradeStart !== undefined) t.upgradeStart -= ms;
      },
    };
  }
  helperTargetEnd(target: HelperTarget) {
    return this.helperTimer(target)?.end;
  }
  /** Sends a rested helper to work on a running job, optionally every day until it completes. */
  assignHelper(kind: HelperKind, target: HelperTarget, repeat = false) {
    if (this.battle || !this.helperHut) return false;
    const h = this.helper(kind);
    if (!h) {
      this.notify(`Unlock the ${helperName(kind)} to assign him to an upgrade.`);
      return false;
    }
    if (!helperReady(h, this.clock)) {
      this.notify(`The ${helperName(kind)} is resting right now. Come back later!`);
      return false;
    }
    const timer = this.helperTimer(target);
    if (!timer || timer.end <= this.clock) return false;
    startHelperJob(kind, h, structuredClone(target), this.clock, repeat);
    this.notify(`${helperName(kind)} is at work.`);
    this.changed();
    return true;
  }
  /**
   * The Alchemist converts `amount` of one resource into another at once, then rests. Output
   * beyond the target's storage is lost, as the client warns.
   */
  convertResources(from: ConvertResource, to: ConvertResource, amount: number) {
    if (this.battle || !this.helperHut) return false;
    const h = this.helper('alchemist');
    const name = (r: ConvertResource) =>
      r === 'dark' ? 'Dark Elixir' : r === 'gold' ? 'Gold' : 'Elixir';
    // The client's TID_ALCHEMIST_* and TID_VILLAGER_ALCHEMIST_* messages.
    const refuse = (message: string) => (this.notify(message), false);
    if (!h) return refuse('You need to unlock the Alchemist first!');
    if (!helperReady(h, this.clock))
      return refuse('The Alchemist is resting right now. Come back later!');
    if (from === to) return refuse('Cannot convert to the same resource');
    const take = Math.floor(amount);
    if (!(take > 0)) return refuse('You need to select a resource to convert!');
    if (take > alchemistCap(h.level, from) || take > this.state[from])
      return refuse(`Not enough ${name(from)}`);
    const made = alchemistOutput(h.level, from, to, take);
    const kept = Math.min(made, Math.max(0, Math.floor(this.resourceCap(to) - this.state[to])));
    this.state[from] -= take;
    this.state[to] += kept;
    h.readyAt =
      this.clock + (helperLevel('alchemist', h.level)!.seconds + HELPER_COOLDOWN_SECONDS) * 1000;
    this.notify(
      `Converted ${Math.floor(take).toLocaleString('en-US')} ${name(from)} into ${kept.toLocaleString('en-US')} ${name(to)}.`,
    );
    this.changed();
    return true;
  }
  /** Stops a recurring assignment; today's work, if any, still finishes. */
  stopHelperRepeat(kind: HelperKind) {
    const job = this.helper(kind)?.job;
    if (this.battle || !job?.repeat) return false;
    delete job.repeat;
    this.changed();
    return true;
  }
  // ------------------------------------------------------------ complete hero roster
  get heroHallLevel() {
    return this.heroHall?.level ?? 0;
  }
  get blacksmithLevel() {
    return this.blacksmith?.level ?? 0;
  }
  get petHouse() {
    return this.state.buildings.find((b) => b.kind === 'pethouse' && !b.constructing);
  }
  heroProgress(kind: HeroKind): HeroRosterProgress | undefined {
    return kind === 'king' ? this.state.king : this.state.heroes?.[kind];
  }
  /** The hero exists in this village (unlocked by its Hero Hall and Town Hall gates). */
  heroUnlocked(kind: HeroKind) {
    return (
      !!this.heroHall &&
      this.heroHallLevel >= heroUnlockHall(kind) &&
      this.townhallLevel >= heroUnlockTownHall(kind)
    );
  }
  heroLevelMax(kind: HeroKind) {
    return rosterLevelCap(kind, this.townhallLevel, this.heroHallLevel);
  }
  get heroSlotCount() {
    return this.heroHall ? heroSlots(this.heroHallLevel) : 0;
  }
  /** Every hero's items and loadouts: the one record panels, upgrades and battles read. */
  get gear(): HeroGear {
    this.migrateLegacyEquipment();
    const gear = this.state.gear ?? gearFromLegacy();
    unlockCommonItems(gear, this.blacksmithLevel);
    return gear;
  }
  /**
   * Saves from before the hero roster kept the King's items in `equipment`; later ones could
   * hold both, and the two drifted apart. Fold the original record into `gear` once and drop it,
   * whichever way the state arrived (construction, import or a test replacing it).
   */
  private migrateLegacyEquipment() {
    const legacy = this.state.equipment;
    if (!legacy) return;
    this.state.gear = this.state.gear
      ? mergeLegacyEquipment(this.state.gear, legacy)
      : gearFromLegacy(legacy);
    delete this.state.equipment;
  }
  get petProgress(): PetProgress {
    return this.state.pets ?? { levels: {}, assigned: {} };
  }
  /** Heroes that attack, in slot order: the saved lineup, then unlocked heroes in roster order. */
  get heroLineup(): HeroKind[] {
    const ready = HERO_KINDS.filter((kind) => this.heroProgress(kind));
    const chosen = (this.state.heroLineup ?? []).filter((kind) => ready.includes(kind));
    for (const kind of ready) if (!chosen.includes(kind)) chosen.push(kind);
    return chosen.slice(0, this.heroSlotCount);
  }
  setHeroLineup(heroes: HeroKind[]) {
    if (this.battle || !heroes.every((kind) => this.heroProgress(kind))) return false;
    if (new Set(heroes).size !== heroes.length || heroes.length > this.heroSlotCount) return false;
    this.state.heroLineup = [...heroes];
    this.changed();
    return true;
  }
  private advanceHeroRoster(now: number) {
    let changed = false;
    for (const kind of HERO_KINDS) {
      if (kind === 'king' || !this.heroUnlocked(kind) || this.state.heroes?.[kind]) continue;
      (this.state.heroes ??= {})[kind] = { level: 1 };
      this.notify(`${HERO_SOURCE[kind]} has joined your village!`);
      changed = true;
    }
    for (const [kind, hero] of Object.entries(this.state.heroes ?? {}) as [
      HeroKind,
      HeroRosterProgress,
    ][]) {
      if (!hero.upgradeEnd || hero.upgradeEnd > now) continue;
      const xp = completionXp(hero.upgradeStart, hero.upgradeEnd);
      hero.level++;
      delete hero.upgradeEnd;
      delete hero.upgradeStart;
      this.notify(`${HERO_SOURCE[kind]} reached level ${hero.level}!${xp ? ` +${xp} XP` : ''}`);
      this.gainXp(xp);
      this.finishedAt(this.heroHall, 'hero');
      changed = true;
    }
    const house = this.petHouse?.level ?? 0;
    if (house > 0) {
      const pets = (this.state.pets ??= { levels: {}, assigned: {} });
      for (const pet of PET_KINDS)
        if (petUnlockHouse(pet) <= house && pets.levels[pet] === undefined) {
          pets.levels[pet] = 1;
          this.notify(`${PET_DISPLAY[pet]} is ready at the Pet House!`);
          changed = true;
        }
    }
    const research = this.state.pets?.research;
    if (research && research.end <= now) {
      const pets = this.state.pets!;
      pets.levels[research.kind] = Math.min(
        petMaxLevel(research.kind),
        (pets.levels[research.kind] ?? 0) + 1,
      );
      delete pets.research;
      this.notify(`${PET_DISPLAY[research.kind]} reached level ${pets.levels[research.kind]}!`);
      changed = true;
    }
    return changed;
  }
  /** Upgrade any hero with a builder (the King keeps its original progress record). */
  upgradeRosterHero(kind: HeroKind) {
    const hero = this.heroProgress(kind);
    if (this.battle || !hero || !this.heroHall || hero.upgradeEnd) return false;
    if (hero.level >= this.heroLevelMax(kind)) {
      this.notify('Upgrade your Town Hall and Hero Hall to unlock more hero levels.');
      return false;
    }
    if (this.busy >= this.builders) {
      this.notify('All builders are busy.');
      return false;
    }
    const quote = heroUpgradeQuote(kind, hero.level)!;
    if (!this.itemCoversCost && this.state[quote.resource] < quote.cost) {
      const reviewedLevel = hero.level;
      this.lacking(
        quote.resource,
        quote.cost,
        `You need ${quote.cost.toLocaleString()} ${quote.resource === 'dark' ? 'dark elixir' : quote.resource}.`,
        () => {
          this.upgradeRosterHero(kind);
        },
        () => {
          const current = this.heroProgress(kind);
          if (
            !current ||
            current.level !== reviewedLevel ||
            current.upgradeEnd ||
            !this.heroHall ||
            current.level >= this.heroLevelMax(kind)
          )
            return 'The reviewed hero upgrade is no longer available.';
          if (this.busy >= this.builders) return 'All builders are busy.';
          if (
            this.state[quote.resource] < quote.cost &&
            quote.cost > this.resourceCap(quote.resource)
          )
            return 'Storage cannot hold the full upgrade cost.';
          return null;
        },
        `Upgrade ${HERO_SOURCE[kind]} to level ${reviewedLevel + 1}`,
      );
      return false;
    }
    if (!this.itemCoversCost) this.state[quote.resource] -= quote.cost;
    hero.upgradeStart = this.clock;
    hero.upgradeEnd = this.clock + quote.seconds * 1000;
    this.changed();
    return true;
  }
  heroUpgradeCancellation(kind: HeroKind) {
    const hero = this.heroProgress(kind);
    if (this.battle || this.itemCoversCost || !hero?.upgradeEnd || hero.upgradeEnd <= this.clock)
      return null;
    const quote = heroUpgradeQuote(kind, hero.level);
    if (!quote) return null;
    return {
      resource: quote.resource,
      refund: Math.floor(quote.cost * (nativeGlobal('HERO_UPGRADE_CANCEL_MULTIPLIER') / 100)),
    };
  }
  cancelRosterHeroUpgrade(kind: HeroKind) {
    const cancellation = this.heroUpgradeCancellation(kind);
    if (!cancellation) return false;
    const hero = this.heroProgress(kind)!;
    const { resource, refund } = cancellation;
    this.state[resource] += refund;
    delete hero.upgradeStart;
    delete hero.upgradeEnd;
    const apprentice = this.state.helpers?.builder;
    const target = apprentice?.job?.target;
    if (apprentice && target && 'hero' in target && target.hero === kind) delete apprentice.job;
    this.notify(
      `${HERO_SOURCE[kind]}'s upgrade canceled. ${refund.toLocaleString()} ${resource === 'dark' ? 'dark elixir' : resource} refunded.`,
    );
    this.changed();
    return true;
  }
  finishRosterHero(kind: HeroKind) {
    const hero = this.heroProgress(kind);
    if (this.battle || !hero?.upgradeEnd) return false;
    const cost = this.finishCost(hero);
    if (this.state.gems < cost) {
      this.notify('Not enough gems.');
      return false;
    }
    this.state.gems -= cost;
    if (hero.upgradeEnd > this.clock) finishTimerNow(hero, this.clock);
    this.tick(this.clock);
    this.changed();
    return true;
  }
  /** Equip an owned item in one of the hero's two slots; an item in the other slot swaps. */
  equipItem(hero: HeroKind, slug: string, slot: number) {
    if (this.battle || !this.blacksmith || (slot !== 0 && slot !== 1)) return false;
    const gear = structuredClone(this.gear);
    if (!validItem(slug) || itemHero(slug) !== hero || gear.levels[slug] === undefined)
      return false;
    const loadout = [...(gear.loadouts[hero] ?? [])];
    const previous = loadout[slot];
    if (previous === slug) return false;
    const other = loadout.indexOf(slug);
    if (other >= 0) loadout[other] = previous!;
    loadout[slot] = slug;
    gear.loadouts[hero] = loadout.filter(Boolean);
    this.state.gear = gear;
    this.changed();
    return true;
  }
  /** Instant ore upgrade, gated by the Blacksmith; a confirmed gem ceiling covers missing ore. */
  upgradeItem(slug: string, expectedLevel: number, maxGems = 0) {
    if (
      this.battle ||
      !this.blacksmith ||
      !validItem(slug) ||
      !Number.isInteger(maxGems) ||
      maxGems < 0
    )
      return false;
    const gear = structuredClone(this.gear);
    const level = gear.levels[slug];
    if (level === undefined || level !== expectedLevel) return false;
    if (level >= itemLevelCap(slug, this.blacksmithLevel)) {
      this.notify('Upgrade the Blacksmith to raise this item further.');
      return false;
    }
    const cost = itemUpgradeCost(slug, level)!;
    const ores = { ...this.ores };
    const { rows, gems } = oreQuote(cost, ores);
    if (gems > maxGems || gems > this.state.gems) {
      this.notify(
        gems > this.state.gems ? 'Not enough gems.' : 'More ore is needed for this upgrade.',
      );
      return false;
    }
    for (const { kind, used } of rows) ores[kind] -= used;
    this.state.ores = ores;
    this.state.gems -= gems;
    gear.levels[slug] = level + 1;
    this.state.gear = gear;
    this.notify(`${itemName(slug)} upgraded to level ${level + 1}.`);
    this.changed();
    return true;
  }
  /** Epic items are sold by the Trader for gems (official wiki: 1,500 gems). */
  buyEpicItem(slug: string) {
    if (this.battle || !this.blacksmith || !validItem(slug) || itemRarity(slug) !== 'EPIC')
      return false;
    const gear = structuredClone(this.gear);
    if (gear.levels[slug] !== undefined) return false;
    if (this.state.gems < EPIC_ITEM_GEMS) {
      this.notify('Not enough gems.');
      return false;
    }
    this.state.gems -= EPIC_ITEM_GEMS;
    gear.levels[slug] = 1;
    this.state.gear = gear;
    this.notify(`${itemName(slug)} added to your Blacksmith.`);
    this.changed();
    return true;
  }
  /** One pet per hero and one hero per pet; `null` removes the hero's pet. */
  assignPet(hero: HeroKind, pet: PetKind | null) {
    if (this.battle || !this.petHouse || !this.heroProgress(hero)) return false;
    const pets = structuredClone(this.petProgress);
    if (pet !== null && pets.levels[pet] === undefined) return false;
    for (const [other, assigned] of Object.entries(pets.assigned))
      if (assigned === pet) delete pets.assigned[other as HeroKind];
    if (pet === null) delete pets.assigned[hero];
    else pets.assigned[hero] = pet;
    this.state.pets = pets;
    this.changed();
    return true;
  }
  /** Pet House upgrade: Dark Elixir, one pet at a time, no builder. */
  researchPet(kind: PetKind) {
    if (this.battle || !this.petHouse) return false;
    if (this.petHouse.upgradeEnd)
      return (this.notify(petHouseData.labels.PET_SHOP_UPGRADING), false);
    const pets = structuredClone(this.petProgress);
    const level = pets.levels[kind];
    if (level === undefined || pets.research) return false;
    if (level >= petLevelCap(kind, this.petHouse.level)) {
      this.notify('Upgrade the Pet House to raise this pet further.');
      return false;
    }
    const quote = petUpgradeQuote(kind, level)!;
    if (this.state[quote.resource] < quote.cost) {
      const reviewedLevel = level;
      this.lacking(
        quote.resource,
        quote.cost,
        `You need ${quote.cost.toLocaleString()} dark elixir.`,
        () => {
          this.researchPet(kind);
        },
        () => {
          const current = this.petProgress;
          if (
            !this.petHouse ||
            current.levels[kind] !== reviewedLevel ||
            reviewedLevel >= petLevelCap(kind, this.petHouse.level)
          )
            return 'The reviewed pet upgrade is no longer available.';
          if (this.petHouse.upgradeEnd) return petHouseData.labels.PET_SHOP_UPGRADING;
          if (current.research) return 'Another pet is already researching.';
          if (
            this.state[quote.resource] < quote.cost &&
            quote.cost > this.resourceCap(quote.resource)
          )
            return 'Storage cannot hold the full pet upgrade cost.';
          return null;
        },
        `Research ${PET_DISPLAY[kind]} level ${reviewedLevel + 1}`,
      );
      return false;
    }
    this.state[quote.resource] -= quote.cost;
    pets.research = { kind, start: this.clock, end: this.clock + quote.seconds * 1000 };
    this.state.pets = pets;
    this.changed();
    return true;
  }
  finishPetResearch() {
    const research = this.state.pets?.research;
    if (this.battle || !research) return false;
    const cost = this.finishCost({ upgradeEnd: research.end });
    if (this.state.gems < cost) {
      this.notify('Not enough gems.');
      return false;
    }
    this.state.gems -= cost;
    research.end = this.clock;
    this.tick(this.clock);
    this.changed();
    return true;
  }
  get heroReady() {
    return this.heroLineup.some((kind) => !this.heroProgress(kind)!.upgradeEnd);
  }
  /** The battle hero entry for a kind, in version 46 battles. */
  battleHero(kind: HeroKind = this.activeHeroKind ?? 'king') {
    return this.battle?.nativeHeroes?.find((hero) => hero.kind === kind);
  }
  /** Select one native hero for deployment (or deselect); clears troop/spell selection. */
  selectNativeHero(kind: HeroKind | null) {
    if (this.replay) return false;
    if (kind !== null && !this.battle?.nativeHeroes?.some((hero) => hero.kind === kind))
      return false;
    this.activeHeroKind = kind;
    this.activeHero = false;
    this.activeSpell = null;
    this.changed();
    return true;
  }
  get heroMaxLevel() {
    return this.heroLevelMax('king');
  }
  upgradeHero() {
    return this.upgradeRosterHero('king');
  }
  finishHero() {
    return this.finishRosterHero('king');
  }
  get wardenMode() {
    return this.state.wardenMode ?? 'ground';
  }
  toggleWardenMode() {
    if (this.battle || !this.heroProgress('warden')) return;
    this.state.wardenMode = this.wardenMode === 'ground' ? 'air' : 'ground';
    this.changed();
  }
  get canSwitchBattleWarden() {
    const b = this.battle;
    const hero = this.battleHero('warden');
    return !!b && !b.finished && !b.fixedArmy && !this.replay &&
      !!hero && hero.unitId === null && !hero.deployed && hero.recalledHp === undefined;
  }
  /** Stance first affects combat on spawn. Record it in the attack setup,
   * leaving the village preference and any saved recipe untouched. */
  setBattleWardenMode(mode: 'ground' | 'air') {
    if (!this.canSwitchBattleWarden) return false;
    const hero = this.battleHero('warden')!;
    if ((hero.wardenAir ? 'air' : 'ground') === mode) return false;
    const recorded = this.recording?.initial.heroes?.find((entry) => entry.kind === 'warden');
    for (const setup of [hero, recorded]) {
      if (!setup) continue;
      if (mode === 'air') setup.wardenAir = true;
      else delete setup.wardenAir;
    }
    // Only the live stance changes. Keep the switch mounted under the pointer.
    this.changed(true);
    return true;
  }
  /** Snapshot the ready lineup, equipment and pets for battle setup and artwork prefetch. */
  heroSetups(): HeroSetup[] {
    const gear = this.gear;
    const pets = this.petProgress;
    const smith = this.morselBattles ? this.maxLevel('blacksmith') : 0;
    return this.heroLineup
      .filter((kind) => {
        const hero = this.heroProgress(kind);
        return hero && !hero.upgradeEnd;
      })
      .map((kind) => {
        const items = (gear.loadouts[kind] ?? [])
          .filter((slug) => gear.levels[slug] !== undefined)
          .slice(0, 2)
          .map((slug) => ({
            slug,
            level: smith ? Math.max(gear.levels[slug], itemLevelCap(slug, smith)) : gear.levels[slug],
          }));
        const pet = pets.assigned[kind];
        const level = pet && pets.research?.kind !== pet ? this.battlePetLevel(pet) : undefined;
        return {
          kind,
          level: this.battleHeroLevel(kind),
          ...(kind === 'warden' && this.wardenMode === 'air' ? { wardenAir: true as const } : {}),
          items,
          ...(pet && level ? { pet: { kind: pet, level } } : {}),
        };
      });
  }
  /** Deploy one hero of the roster with its pet (version 46). */
  deployNativeHero(kind: HeroKind, x: number, y: number) {
    if (this.replay) return false;
    const b = this.battle;
    const hero = b?.nativeHeroes?.find((entry) => entry.kind === kind);
    if (!b || b.finished || !hero || hero.unitId !== null) return false;
    const spot = this.guidePlacement({ hero: kind }, x, y);
    if (!spot) return false;
    ({ x, y } = spot);
    if (this.deployBlocked(x, y)) {
      this.notify(DEPLOYMENT_BOUNDARY_WARNING);
      return false;
    }
    this.recordAction({ type: 'hero', hero: kind, x, y });
    const starting = !b.started;
    this.beginFight();
    const stats = heroTroopStats(
      hero,
      b.townhall ?? this.townhallLevel,
      !!b.nativeHeroPassiveSpeedDamage,
      b.equipmentVersion,
    );
    hero.unitId = this.nextCombatId();
    const recalled = hero.recalledHp;
    delete hero.recalledHp;
    if (recalled === undefined) {
      recordWakeSpace(b, heroWakeSpace());
      if (b.nativeMonolithHousing !== undefined) b.nativeMonolithHousing += 25;
    }
    const unitKind = heroBattleUnitKind(hero);
    b.units.push({
      id: hero.unitId,
      kind: unitKind,
      hero: kind,
      level: hero.level,
      x,
      y,
      hp: recalled ?? stats.hp,
      maxHp: stats.hp,
      cooldown: 0,
      target: null,
      path: [],
      pathAt: 0,
      attacking: false,
      spawnedAt: b.elapsed,
      native: initialNativeState(unitKind, hero.level),
    });
    const body = b.units.at(-1)!;
    const portalTier = hero.recalledPortalTier;
    if (portalTier !== undefined) {
      portalHaste(body, portalTier, b.elapsed);
      delete hero.recalledPortalTier;
    }
    if (b.nativeSnakeBraceletRecall && hero.recalledDamageTaken !== undefined) {
      body.native!.damageTaken = hero.recalledDamageTaken;
      delete hero.recalledDamageTaken;
    }
    if (b.nativeChargedHeroRecall && hero.recalledAttackExtra) {
      unitEffects(body).extraDamage = {
        ...hero.recalledAttackExtra,
      };
      delete hero.recalledAttackExtra;
    }
    applyDeploymentSpells(b, body);
    // A Raven that stayed in combat keeps its actor, including if it was defeated.
    if (hero.pet && !(b.nativeIndependentRavenRecall && hero.pet.kind === 'crow' && hero.petId !== null)) {
      const pet = petTroopStats(hero.pet);
      const recalledPet = hero.recalledPetHp;
      delete hero.recalledPetHp;
      hero.petId = this.nextCombatId();
      b.units.push({
        id: hero.petId,
        kind: petUnitKind(hero.pet.kind),
        level: hero.pet.level,
        x: this.demo?.petStart?.x ?? x + 0.6,
        y: this.demo?.petStart?.y ?? y + 0.4,
        hp: recalledPet ?? pet.hp,
        maxHp: pet.hp,
        cooldown: 0,
        target: null,
        path: [],
        pathAt: 0,
        attacking: false,
        spawnedAt: b.elapsed,
        native: initialNativeState(petUnitKind(hero.pet.kind), hero.pet.level),
      });
      if (portalTier !== undefined && recalledPet !== undefined)
        portalHaste(b.units.at(-1)!, portalTier, b.elapsed);
      applyDeploymentSpells(b, b.units.at(-1)!);
      if (b.nativePhoenixResurrection && hero.pet.kind === 'phoenix') {
        const native = this.nativeContext(b, this.sharedWalls(b));
        initializePhoenix(
          native,
          hero,
          body,
          b.units.at(-1)!,
          (k, level, px, py, at, owner) => spawnNativeUnit(native, k, level, px, py, at, owner),
        );
      }
    }
    if (b.nativeJellyBrainwash) {
      startJellyBrainwash(b, hero);
      updateJellyAttachment(b, hero, body);
    }
    if (b.nativeSpiritFox) stepSpiritFox(b, hero);
    hero.deployed = true;
    let passiveActivationId: string | undefined;
    if (b.nativeHeroPassives) {
      const native = this.nativeContext(b, this.sharedWalls(b));
      passiveActivationId = refreshHeroPassives(native, hero, body);
    }
    const feedback: FX =
      recalled !== undefined && recordRecallEvent(b, body, 'redeploy')
        ? { type: 'recall-unit', sourceId: hero.unitId, text: 'redeploy', x, y }
        : { type: 'spawn', x, y };
    if (passiveActivationId) feedback.abilityCastId = passiveActivationId;
    this.onEffect(feedback);
    this.guidePlaced({ hero: kind });
    this.deployChanged(starting);
    return true;
  }
  /** The one living, player-deployed siege whose source ability can end it. */
  get deployedSiege() {
    const b = this.battle;
    if (this.replay || !b?.nativeSiegeManualRelease || !b.siegeDeployed || !b.started || b.finished)
      return undefined;
    return b.units.find(
      (unit) =>
        unit.hp > 0 &&
        !unit.spent &&
        !unit.ejected &&
        !unit.native?.recalled &&
        siegeSelfDestructAbility(unit, unit.level ?? this.troopLevel(unit.kind as TroopKind)),
    );
  }
  /** Self-destruct bypasses damage protection; the shared casualty pass owns death effects. */
  endSiege() {
    const unit = this.deployedSiege;
    if (!unit || !this.guideAllowsAbility({ troop: unit.kind as TroopKind })) return false;
    this.recordAction({ type: 'siege-end' });
    unit.hp = 0;
    unit.defeatedAt = this.battle!.elapsed;
    this.changed();
    return true;
  }
  /** A knocked-out hero automatically triggers an available ability. */
  activateNativeHeroAbility(kind: HeroKind, automatic = false) {
    if (this.replay) return false;
    const b = this.battle;
    const hero = b?.nativeHeroes?.find((entry) => entry.kind === kind);
    const unit = b?.units.find((u) => u.id === hero?.unitId);
    if (!b || b.finished || !hero || !unit || !heroAbilityReady(hero, b.elapsed) || unit.spent) return false;
    if (!automatic && (unit.hp <= 0 || !this.guideAllowsAbility({ hero: kind }))) return false;
    if (!automatic) this.recordAction({ type: 'ability', hero: kind });
    const native = this.nativeContext(b, this.sharedWalls(b));
    activateHero(
      {
        ...native,
        spawn: (k, level, x, y, at, owner) => spawnNativeUnit(native, k, level, x, y, at, owner),
      },
      hero,
      unit,
      b.townhall ?? this.townhallLevel,
    );
    this.changed();
    return true;
  }
  /** Legacy entry point: version 46 battles deploy the King from the roster. */
  deployHero(x: number, y: number) {
    if (this.replay) return false;
    const b = this.battle,
      h = b?.hero;
    if (b?.nativeHeroes) return this.deployNativeHero(this.activeHeroKind ?? 'king', x, y);
    if (!b || b.finished || !h || h.unitId !== null) return false;
    if (this.deployBlocked(x, y)) {
      this.notify(DEPLOYMENT_BOUNDARY_WARNING);
      return false;
    }
    this.recordAction({ type: 'hero', x, y });
    const starting = !b.started;
    this.beginFight();
    const stats = heroStats(h.level, h.townhall, h.equipment);
    h.unitId = this.nextCombatId();
    const recalled = h.recalledHp;
    delete h.recalledHp;
    if (recalled === undefined) {
      recordWakeSpace(b, heroWakeSpace());
      if (b.nativeMonolithHousing !== undefined) b.nativeMonolithHousing += 25;
    }
    b.units.push({
      id: h.unitId,
      kind: 'swordsman',
      hero: 'king',
      x,
      y,
      hp: recalled ?? stats.hp,
      maxHp: stats.hp,
      cooldown: 0,
      target: null,
      path: [],
      pathAt: 0,
      attacking: false,
    });
    applyDeploymentSpells(b, b.units.at(-1)!);
    this.onEffect(
      recalled !== undefined && recordRecallEvent(b, b.units.at(-1)!, 'redeploy')
        ? { type: 'recall-unit', sourceId: h.unitId, text: 'redeploy', x, y }
        : { type: 'spawn', x, y },
    );
    this.deployChanged(starting);
    return true;
  }
  activateHeroAbility(automatic = false) {
    if (this.replay) return false;
    const b = this.battle,
      h = b?.hero;
    if (b?.nativeHeroes)
      return this.activateNativeHeroAbility(this.activeHeroKind ?? 'king', automatic);
    const u = b?.units.find((u) => u.id === h?.unitId);
    if (!b || b.finished || !h || !u || h.abilityUsed || u.spent || (!automatic && u.hp <= 0))
      return false;
    if (!automatic) this.recordAction({ type: 'ability' });
    h.abilityUsed = true;
    h.abilityAt = b.elapsed;
    h.summonsSpawned = 0;
    const gear = equipmentBonuses(h.equipment);
    h.rageUntil = b.elapsed + gear.duration;
    u.hp = Math.min(u.maxHp, u.hp + heroRecovery(h.level, h.townhall, h.equipment));
    startKingQuake(b, u);
    this.spawnHeroSummons();
    this.onEffect({
      type: 'trap',
      x: u.x,
      y: u.y,
      text: gear.duration ? 'RAGE VIAL!' : gear.quakeBuilding ? 'EARTHQUAKE!' : 'BARBARIAN PUPPET!',
      color: 0xffcc4d,
    });
    this.changed();
    return true;
  }
  private spawnHeroSummons() {
    const b = this.battle,
      h = b?.hero;
    if (!b || b.finished || h?.abilityAt === undefined) return;
    const u = b.units.find((unit) => unit.id === h.unitId);
    if (!u || u.hp <= 0) return;
    const due = Math.min(
      equipmentBonuses(h.equipment).summons,
      (1 + Math.floor((b.elapsed - h.abilityAt + 1e-9) / HERO_ABILITY.spawnInterval)) *
        HERO_ABILITY.spawnBatch,
    );
    while ((h.summonsSpawned ?? 0) < due) {
      const spawnedAt =
        h.abilityAt +
        Math.floor((h.summonsSpawned ?? 0) / HERO_ABILITY.spawnBatch) * HERO_ABILITY.spawnInterval;
      const stats = this.troopStats('swordsman');
      b.units.push({
        id: this.nextCombatId(),
        kind: 'swordsman',
        summoned: true,
        spawnedAt,
        rageUntil: spawnedAt + HERO_ABILITY.summonDuration,
        x: u.x,
        y: u.y,
        hp: stats.hp,
        maxHp: stats.hp,
        cooldown: 0,
        target: null,
        path: [],
        pathAt: 0,
        attacking: false,
      });
      h.summonsSpawned = (h.summonsSpawned ?? 0) + 1;
      this.onEffect({ type: 'spawn', x: u.x, y: u.y });
    }
  }
  visibleBuilding(building: Building) {
    if (!this.battle) {
      if (this.editing && this.editWallsOnly) return building.kind === 'wall';
      if (this.editing && this.editScoutView)
        return !isTrap(building.kind) && building.kind !== 'tesla';
      return true;
    }
    if (building.kind === 'skeletontrap') {
      const state = this.battle.traps[building.id];
      return (
        !this.battle.finished &&
        !!state &&
        this.battle.elapsed - state.activatedAt < SKELETON_COFFIN_SECONDS
      );
    }
    return (
      !concealedTesla(this.battle, building) &&
      (!isTrap(building.kind) ||
        !!this.battle.traps[building.id] ||
        alwaysVisibleTrap(this.battle, building))
    );
  }
  campaignLoot(index: number, catalog?: CampaignCatalog): CampaignResources {
    const loot =
      (catalog === 'goblin-v1'
        ? this.state.nativeCampaign?.remaining[index]
        : this.state.campaignLoot?.remaining[index]) ?? campaignStage(index, catalog);
    return campaignResources(loot, campaignAmount(campaignStage(index, catalog), 'dark') > 0);
  }
  /** Maximum whole units of this village's remaining loot that could fit at attack entry. */
  campaignLootRoom(index: number, catalog?: CampaignCatalog): CampaignResources {
    return this.raidLootRoom(this.campaignLoot(index, catalog));
  }
  private raidLootRoom(available: CampaignResources, goldSpent = 0): CampaignResources {
    const caps = this.resourceCaps();
    const fit = (kind: 'gold' | 'elixir' | 'dark') =>
      Math.min(
        campaignAmount(available, kind),
        Math.max(0, Math.floor(caps[kind] - this.state[kind] + (kind === 'gold' ? goldSpent : 0))),
      );
    return {
      gold: fit('gold'),
      elixir: fit('elixir'),
      ...(available.dark !== undefined ? { dark: fit('dark') } : {}),
    };
  }
  /**
   * A Goblin map village can be attacked: its path is open and, for a Practice level, the Town
   * Hall has reached the level's own.
   */
  campaignOpen(index: number) {
    const drill = practiceLevelAt(index);
    return (
      nativeUnlocked(index, this.state.nativeCampaign?.stars ?? []) &&
      (!drill || this.townhallLevel >= drill.townHall)
    );
  }
  /**
   * Attack a Goblin map village. A Practice level's first attempt (no star yet) is guided step
   * by step, as in the original; `guided` asks for the guide again, or goes without it.
   */
  startCampaign(index: number, guided?: boolean) {
    if (this.battle) return;
    this.startBattle(index, false, 'goblin-v1');
    const lesson = practiceLevelAt(index);
    const showGuide = guided ?? !(this.state.nativeCampaign?.stars[index] ?? 0);
    if (!showGuide || !lesson?.steps.length || !this.canPlayPracticeGuide) return;
    this.practiceGuide = { steps: lesson.steps, index: 0, placed: 0, elapsed: 0 };
    this.beginGuideStep();
    this.changed();
  }
  get canPlayPracticeGuide() {
    const b = this.battle;
    return !!(
      b?.fixedArmy && !b.trial && !b.finished && !this.replay && !this.practiceGuide &&
      practiceLevelAt(b.index)?.steps.length
    );
  }
  /** Restart discards an unfinished recording without settling a raid or touching home troops. */
  restartPractice(expected: Battle, guided: boolean) {
    if (
      this.battle !== expected || !expected.fixedArmy || expected.trial || this.replay ||
      !practiceLevelAt(expected.index) || !this.campaignOpen(expected.index) ||
      nativeCampaignIssues(expected.index).length
    ) return false;
    this.returnHome();
    this.startCampaign(expected.index, guided);
    return !!this.battle;
  }
  /** The guide's current step, if one is showing. */
  get guideStep(): PracticeStep | null {
    const g = this.practiceGuide;
    return g ? (g.steps[g.index] ?? null) : null;
  }
  /** What the guide says now: its step's words, or the last ones given while a step waits. */
  get guideText() {
    const g = this.practiceGuide;
    if (!g) return null;
    for (let i = g.index; i >= 0; i--) if (g.steps[i]?.text) return g.steps[i].text!;
    return null;
  }
  /** The building a guide step names by its tile: to wait for, or to point out. */
  guideBuilding(at: { x: number; y: number }) {
    return this.battle?.buildings.find((v) => v.x === at.x && v.y === at.y && !isTrap(v.kind));
  }
  /** The battle's pace under the guide's step: frozen (0), slowed, or running (1). */
  private guideSpeed(b: Battle) {
    const step = this.guideStep;
    if (!step?.pause || !(step.unit || step.ability) || this.guideStepDone(step, b)) return 1;
    return step.slowdown ? step.slowdown / 100 : 0;
  }
  /** Whether any of a unit is still in the tray to deploy. */
  private guideUnitLeft(b: Battle, unit: PracticeUnit) {
    if ('troop' in unit)
      return b.remaining[unit.troop] > 0 && !(isSiege(unit.troop) && b.siegeDeployed);
    if ('spell' in unit) return b.spells[unit.spell] > 0;
    const hero = b.nativeHeroes?.find((h) => h.kind === unit.hero);
    return !!hero && hero.unitId === null && !hero.deployed;
  }
  /**
   * A step is met when its units are placed (or none are left), its hero's ability is used (or
   * the hero cannot use it), its building has fallen, or its time has run.
   */
  private guideStepDone(step: PracticeStep, b: Battle) {
    const g = this.practiceGuide!;
    if (step.ability && step.unit && 'troop' in step.unit && step.unit.troop === 'battleblimp')
      return !b.siegeCargo || !b.siegeDeployed || this.deployedSiege?.kind !== 'battleblimp';
    if (step.ability && step.unit && 'hero' in step.unit) {
      const kind = step.unit.hero;
      const hero = b.nativeHeroes?.find((h) => h.kind === kind);
      const unit = hero && b.units.find((u) => u.id === hero.unitId);
      return !hero || !!hero.abilityUsed || !unit || unit.hp <= 0;
    }
    if (step.unit)
      return (
        g.placed >= step.count ||
        !this.guideUnitLeft(b, step.unit) ||
        (step.duration !== undefined && g.elapsed >= step.duration)
      );
    // A wait also ends when nothing is left fighting, or after a minute: the original's
    // scripted attack always brings the building down, a player's may not.
    // These source layouts already lack the target. Never wait on a substitute tile.
    if (step.absentWaitId !== undefined) return true;
    if (step.waitFor)
      return (
        !(this.guideBuilding(step.waitFor)?.hp ?? 0) ||
        g.elapsed >= GUIDE_WAIT_LIMIT ||
        (b.started && !b.units.some((u) => u.hp > 0))
      );
    return g.elapsed >= (step.duration ?? 0);
  }
  /** Moves the guide past every step that is met, selecting the next step's unit. */
  private advanceGuide() {
    const g = this.practiceGuide,
      b = this.battle;
    if (!g) return;
    if (!b || b.finished) {
      this.practiceGuide = null;
      return;
    }
    const from = g.index;
    while (g.index < g.steps.length && this.guideStepDone(g.steps[g.index], b)) {
      g.index++;
      g.placed = 0;
      g.elapsed = 0;
    }
    if (g.index >= g.steps.length) this.practiceGuide = null;
    else if (g.index !== from) this.beginGuideStep();
    if (g.index !== from) this.changed();
  }
  /** Finds the step's spot and puts its unit in hand, as the original's guide does. */
  private beginGuideStep() {
    const g = this.practiceGuide,
      step = this.guideStep,
      unit = step?.unit,
      b = this.battle;
    if (!g || !step || !b) return;
    delete g.spot;
    if (step.at) {
      const at = step.at;
      const clamp = (v: number) => Math.min(battleMapSize(b) - 1, Math.max(1, v));
      // A spell may fall anywhere; a troop or hero needs open grass, as near the spot as can be.
      let best = { x: clamp(at.x), y: clamp(at.y) };
      if (!(unit && 'spell' in unit) && this.deployBlocked(best.x, best.y)) {
        let distance = Infinity;
        for (let x = 1; x < battleMapSize(b); x++)
          for (let y = 1; y < battleMapSize(b); y++) {
            const d = Math.hypot(x - at.x, y - at.y);
            if (d < distance && !this.deployBlocked(x, y)) {
              distance = d;
              best = { x, y };
            }
          }
      }
      g.spot = best;
    }
    if (!unit || step.ability || !this.guideUnitLeft(b, unit)) return;
    this.activeHero = false;
    this.activeSpell = null;
    this.activeHeroKind = null;
    if ('troop' in unit) this.activeTroop = unit.troop;
    else if ('spell' in unit) this.activeSpell = unit.spell;
    else this.activeHeroKind = unit.hero;
  }
  /**
   * Where a deploy may land under the guide: the tap itself, the step's spot for an exact step,
   * or nowhere when the step refuses it (another unit, outside its circle, or a wait).
   */
  private guidePlacement(
    unit: PracticeUnit,
    x: number,
    y: number,
  ): { x: number; y: number } | null {
    const step = this.guideStep;
    if (!step) return { x, y };
    const own = !!step.unit && !step.ability && sameUnit(step.unit, unit);
    if (step.forceType && !own) {
      this.onToast(
        step.unit && !step.ability
          ? `Follow the guide: deploy ${practiceUnitName(step.unit)} now.`
          : 'Wait for the guide’s next step.',
        step,
      );
      return null;
    }
    const spot = this.practiceGuide?.spot;
    if (!own || !spot) return { x, y };
    if (step.forceLocation && Math.hypot(x - spot.x, y - spot.y) > step.radius) {
      if (!this.deploymentBatch?.tryingOffset) this.onToast('Deploy inside the marked circle.', step);
      return null;
    }
    if (step.exact && ('spell' in unit || !this.deployBlocked(spot.x, spot.y))) return { ...spot };
    return { x, y };
  }
  /** The ability control and dispatch use the same forced Practice step. */
  guideAbilityIssue(unit: PracticeUnit): string | null {
    const step = this.guideStep;
    return !step?.ability || !step.forceType || !step.unit || sameUnit(step.unit, unit)
      ? null
      : `Follow the guide: use ${practiceUnitName(step.unit)}’s ability now.`;
  }
  private guideAllowsAbility(unit: PracticeUnit) {
    const issue = this.guideAbilityIssue(unit);
    if (!issue) return true;
    this.onToast(issue, this.guideStep ?? undefined);
    return false;
  }
  /** Counts a deploy toward the guide's step and moves on when it is met. */
  private guidePlaced(unit: PracticeUnit) {
    const g = this.practiceGuide;
    if (!g) return;
    const step = g.steps[g.index];
    if (step?.unit && !step.ability && sameUnit(step.unit, unit)) g.placed++;
    this.advanceGuide();
  }
  /** The regular Battle card and Next share the home village AttackCost column. */
  get searchCost() {
    const table = attackControls.attackCost;
    return table[String(this.townhallLevel) as keyof typeof table];
  }
  checkSearchCost(reviewed: number) {
    if (!Number.isSafeInteger(reviewed) || reviewed !== this.searchCost) {
      this.notify('Search price changed. Review the current price.');
      return false;
    }
    if (this.state.gold < reviewed) {
      this.notify(attackControls.labels.NOT_ENOUGH_RESOURCE.replace('<resource>', GEM_TEXTS.gold));
      return false;
    }
    return true;
  }
  /** The next ladder opponent: a native layout near your Town Hall and trophies near yours. */
  get ladderPreview() {
    return ladderOpponent(this.state.ladderSeed ?? 0, this.townhallLevel, this.state.trophies);
  }
  /** Attack the next ladder opponent. Each match started moves on to a new opponent. */
  startLadder(reviewed?: { index: number; match: LadderMatch }) {
    this.startLocalMatch('ladder', reviewed);
  }
  startLocalMatch(mode: 'ladder' | 'casual', reviewed?: { index: number; match: LadderMatch }) {
    if (this.battle) return;
    const { index, match } = this.ladderPreview;
    if (
      reviewed &&
      (index !== reviewed.index ||
        match.opponent !== reviewed.match.opponent ||
        match.win !== reviewed.match.win ||
        match.loss !== reviewed.match.loss)
    ) {
      this.notify('The local Ladder offer changed. Review the current opponent before attacking.');
      return;
    }
    const offer: LadderMatch = mode === 'casual'
      ? { opponent: match.opponent, win: 0, loss: 0, casual: true }
      : match;
    this.startBattle(index, false, 'goblin-v1', offer);
  }
  /** Clash-style "Next" scouting skip during pre-deploy Ladder scouting. */
  nextLadderMatch() {
    const b = this.battle;
    if (!b || !b.ladder || b.started || b.finished || this.replay) return false;
    if (b.ladder.casual && !this.checkSearchCost(this.searchCost)) return false;
    // A refused search leaves the current timer, recording and army intact.
    const previous = this.recording;
    this.battle = null;
    this.recording = null;
    this.startLocalMatch(b.ladder.casual ? 'casual' : 'ladder');
    if (this.battle) return true;
    this.battle = b;
    this.recording = previous;
    return false;
  }
  startSuperTrial(kind: TroopKind) {
    if (this.battle) return false;
    const trial = superTrial(kind);
    if (!trial) return false;
    this.prepareBattle(trial.index, false, 'goblin-v1', undefined, undefined, trial);
    return !!this.battle;
  }
  startBattle(
    index: number,
    practice = false,
    catalog: CampaignCatalog = 'valley-v1',
    ladder?: LadderMatch,
    practiceCargo?: readonly SiegeCargoEntry[],
  ) {
    this.prepareBattle(index, practice, catalog, ladder, practiceCargo);
  }
  private prepareBattle(
    index: number,
    practice: boolean,
    catalog: CampaignCatalog,
    ladder?: LadderMatch,
    practiceCargo?: readonly SiegeCargoEntry[],
    trial?: ReturnType<typeof superTrial>,
  ) {
    if (this.state.editorStored || this.state.editorSlot !== undefined) return this.notify(editorSource.unfinished);
    if (this.battle) return;
    if (
      !validCampaignCatalog(catalog) ||
      !Number.isInteger(index) ||
      index < 0 ||
      index >= campaignStages(catalog).length ||
      (practice && catalog !== 'valley-v1') ||
      (ladder && (practice || catalog !== 'goblin-v1'))
    )
      return;
    const fee = ladder?.casual ? this.searchCost : 0;
    if (ladder?.casual && !this.checkSearchCost(fee)) return;
    const siegeCargo =
      practiceCargo && practice && this.clanCastle?.hp
        ? prepareSiegeCargo({ castleLevel: this.clanCastle.level, troops: practiceCargo })
        : undefined;
    if (
      practiceCargo &&
      (!siegeCargo || !TROOP_KEYS.some((kind) => isSiege(kind) && this.state.army[kind] > 0))
    )
      return;
    // A Practice level brings its own army and opens at its Town Hall.
    const lesson =
      !practice && !ladder && !trial && catalog === 'goblin-v1' ? practiceLevelAt(index) : undefined;
    if (lesson && this.townhallLevel < lesson.townHall)
      return this.notify(`${lesson.name} opens at Town Hall ${lesson.townHall}.`);
    const drill = trial ?? lesson;
    if (!practice && catalog === 'goblin-v1') {
      const issues = nativeCampaignIssues(index);
      if (issues.length) return this.notify('This village is still being prepared.');
      if (!ladder && !trial && !nativeUnlocked(index, this.state.nativeCampaign?.stars ?? []))
        return this.notify('Earn a star along the path to unlock this village.');
    }
    if (!practice && catalog === 'valley-v1' && index > 0 && !this.state.stars[index - 1])
      return this.notify(`Earn a star on ${CAMPAIGN[index - 1].name} to unlock this village.`);
    if (
      !drill &&
      this.armySize === 0 &&
      !TROOP_KEYS.some((k) => isSiege(k) && this.state.army[k] > 0) &&
      !this.heroReady
    )
      return this.notify('Prepare an army or a hero before attacking.');
    this.endDrag(true);
    this.cancel();
    this.clearEditor();
    this.practiceGuide = null;
    const heroes = drill ? structuredClone(drill.heroes) : this.heroSetups();
    const buildings = practice
      ? this.state.buildings.map((building) => {
          const copy = { ...building, hp: building.maxHp, cooldown: 0 };
          // New practices carry the APK's weapon in the existing recording
          // format. Replaying an old practice bypasses this snapshot step.
          if (copy.kind === 'townhall') {
            const weapon = townHallWeapon(copy.level);
            if (weapon) copy.weaponLevel = weapon.combatLevel;
            else delete copy.weaponLevel;
            if (copy.level === 19) {
              delete copy.guardian;
              delete copy.guardianLevel;
            }
          }
          // Only the selected defender and any unavailable Guardian enter the replay.
          delete copy.guardianRoster;
          const training = trainingGuardian(building);
          if (training) copy.guardianTraining = training;
          return copy;
        })
      : catalog === 'goblin-v1'
        ? nativeBuildings(index)
        : enemyBase(index);
    const garrisons = practice
      ? practiceGarrisons(this.state)
      : catalog === 'goblin-v1' ? campaignGarrisonSetup(index, buildings) : undefined;
    const home =
      buildings.find((b) => b.kind === 'herohall') ?? buildings.find((b) => b.kind === 'townhall')!;
    // Keep automatic defense for villages that have never placed a banner.
    const banners = practice && this.state.bannerDefense
      ? this.heroBanners.map(({ kind, x, y }) => ({ kind: PLACED_OBJECTS[kind].defender!, x, y }))
      : undefined;
    const defenders = practice
      ? this.townhallLevel >= 7
        ? heroes.map((h) => ({ kind: h.kind, level: h.level }))
        : []
      : catalog === 'goblin-v1'
        ? nativeDefendingHeroes(index)
        : [];
    // A hall against the edge would otherwise post a hero off the board.
    const inside = (value: number) => Math.min(BUILD_MAX, Math.max(BUILD_MIN, value));
    // A Practice level's file posts each defending hero on its hero flag.
    const flags = !practice && catalog === 'goblin-v1' ? practiceLevelAt(index)?.heroFlags : undefined;
    const defendingHeroes = banners ? banners.flatMap(({ kind, x, y }) => {
      const hero = this.heroProgress(kind);
      return hero && !hero.upgradeEnd
        ? [{ kind, level: hero.level, x: x + BANNER_SIZE / 2, y: y + BANNER_SIZE / 2 }]
        : [];
    }) : defenders.map((h, i) => {
      const flag = flags?.find((f) => f.kind === h.kind);
      return {
        kind: h.kind,
        level: h.level,
        x:
          flag?.x ??
          inside(home.x + BUILDINGS[home.kind].size / 2 + Math.cos((i * Math.PI) / 2) * 3),
        y:
          flag?.y ??
          inside(home.y + BUILDINGS[home.kind].size / 2 + Math.sin((i * Math.PI) / 2) * 3),
      };
    });
    // Regular scouts get a fresh copy of the packaged NPC inventory. Only campaign
    // raids read and later deplete the village's saved campaign balance.
    const stage = campaignStage(index, catalog);
    const availableLoot = ladder?.casual
      ? campaignResources(stage)
      : ladder || trial
        ? campaignResources({ gold: 0, elixir: 0 }, campaignAmount(stage, 'dark') > 0)
        : this.campaignLoot(index, catalog);
    const initial = {
      ...(defendingHeroes.length ? { defendingHeroes } : {}),
      ...(banners?.length ? { heroBanners: banners } : {}),
      ...(garrisons ? { garrisons } : {}),
      ...(catalog === 'goblin-v1' ? { catalog, scenery: nativeScenery(index) } : {}),
      ...(ladder ? { ladder: { ...ladder } } : {}),
      ...(drill ? { fixedArmy: true } : {}),
      ...(practice && this.goblinRaid ? { tutorialGoblins: true as const } : {}),
      index,
      practice,
      buildings,
      army: { ...emptyArmy(), ...(drill?.army ?? this.state.army) },
      spells: { ...emptySpells(), ...(drill?.spells ?? this.state.spells) },
      ...(!drill && this.state.squadLevels && hasSquads(this.state.army)
        ? { squadLevels: { ...this.state.squadLevels } } : {}),
      troopLevels: drill
        ? { ...drill.troopLevels }
        : (Object.fromEntries(TROOP_KEYS.map((k) => [k, this.armyLevel(k)])) as Army),
      spellLevels: drill
        ? { ...drill.spellLevels }
        : (Object.fromEntries(SPELL_KEYS.map((k) => [k, this.armySpellLevel(k)])) as SpellBook),
      nextId: this.state.nextId,
      ...(!practice ? { availableLoot, lootRoom: this.raidLootRoom(availableLoot, fee) } : {}),
      ...(siegeCargo ? { siegeCargo } : {}),
      townhall: trial?.townHall ?? this.townhallLevel,
      ...(heroes.length ? { heroes } : {}),
      ...(heroes.length && this.state.settings.manualHeroAbilities
        ? { manualHeroAbilities: true as const }
        : {}),
    };
    this.battle = replayBattle(initial);
    if (trial) this.battle.trial = { kind: trial.kind, lineup: trial.lineup, nextId: initial.nextId };
    if (!practice && !drill && this.morselBattles) this.battle.usesMorsel = true;
    if (!practice && !drill && this.snackActive('power-pancakes')) this.battle.pancakes = true;
    if (ladder) {
      // Publish the new opponent, payment and seed together, only after preparation succeeds.
      this.state.gold -= fee;
      this.state.ladderSeed = (this.state.ladderSeed ?? 0) + 1;
      this.battle.bake = BAKES.find(k => this.snackActive(k));
      this.battle.packRolls = { 'pack-2': Math.random(), 'pack-5': Math.random() };
    }
    if (siegeCargo) this.battleCargoSetups.set(this.battle, structuredClone(siegeCargo));
    resetPathCaches();
    this.recordingLimitReached = false;
    this.recording = this.recordBattles && !trial
      ? {
          version: REPLAY_VERSION,
          initial: structuredClone(initial),
          steps: [],
          actions: [],
        }
      : null;
    this.initialTroop = trial?.kind ?? TROOP_KEYS.find((k) => initial.army[k] > 0) ?? 'swordsman';
    this.troopSelection = practice || drill
      ? initial.army[this.initialTroop] ? this.initialTroop : SQUAD_KEYS.find(k => initial.army[k]) ?? this.initialTroop
      : undefined;
    this.activeSpell = null;
    this.activeHero = false;
    this.activeHeroKind = null;
    this.changed();
  }
  /** True where a troop may not be dropped: the red boundary the scene draws. */
  deployBlocked(x: number, y: number) {
    const b = this.battle;
    if (!b) return true;
    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      x < 1 ||
      y < 1 ||
      x > battleMapSize(b) - 1 ||
      y > battleMapSize(b) - 1
    )
      return true;
    if (this.demo) return false;
    if (b.heroBanners?.some(post =>
      x > post.x - DEPLOY_MARGIN && x < post.x + BANNER_SIZE + DEPLOY_MARGIN &&
      y > post.y - DEPLOY_MARGIN && y < post.y + BANNER_SIZE + DEPLOY_MARGIN)) return true;
    return b.buildings.some(
      (v) =>
        v.hp > 0 &&
        v.kind !== 'wall' &&
        !isTrap(v.kind) &&
        !concealedTesla(b, v) &&
        x > v.x - DEPLOY_MARGIN &&
        x < v.x + BUILDINGS[v.kind].size + DEPLOY_MARGIN &&
        y > v.y - DEPLOY_MARGIN &&
        y < v.y + BUILDINGS[v.kind].size + DEPLOY_MARGIN,
    );
  }
  /**
   * Deploys only move tray counts, which the HUD patches live; the first
   * deploy of a battle also starts the fight (banner, clock, buttons) and
   * still needs a full render.
   */
  private deploymentBatch: { starting: boolean; tryingOffset: boolean } | undefined;
  private deployChanged(starting: boolean, spell?: SpellKind) {
    if (this.deploymentBatch) {
      this.deploymentBatch.starting ||= starting;
      return;
    }
    this.onBattlePlacement(spell);
    this.changed(!starting);
  }
  private placeTroop(b: Battle, k: TroopKind, x: number, y: number, recalled?: number, arrivedAt?: number) {
    const d = this.troopStats(k);
    const unit: Unit = {
      id: this.nextCombatId(),
      kind: k,
      x,
      y,
      hp: recalled ?? d.hp,
      maxHp: d.hp,
      cooldown: 0,
      target: null,
      path: [],
      pathAt: 0,
      attacking: false,
      ...(nativeBehavior(b, k) ? { native: initialNativeState(k, this.troopLevel(k)) } : {}),
      ...(arrivedAt !== undefined ? { spawnedAt: arrivedAt } : (b.nativeLifecycleBirth && (k === 'furnace' || k === 'siegebarracks' || k === 'druid')) ||
      (b.nativeTroopLauncherFriendly && k === 'trooplauncher')
        ? { spawnedAt: b.elapsed }
        : {}),
    };
    b.units.push(unit);
    return unit;
  }
  private releaseSquadMembers(b: Battle) {
    const queue = b.squadArrivals!;
    let released = 0;
    while (released < queue.length && queue[released].at <= b.elapsed + 1e-9) {
      const { kind, x, y, at, command } = queue[released++];
      const unit = this.placeTroop(b, kind, x, y, undefined, at);
      if (b.nativeSquadRecall) unit.squadMember = true;
      if (command) {
        unit.squad = command;
        if (command.invisibleUntil) unitEffects(unit).invisibleUntil = command.invisibleUntil;
        if (command.shieldUntil) unitEffects(unit).shield = { until: command.shieldUntil, percent: 1 };
      }
      applyDeploymentSpells(b, unit, at);
      this.onEffect({ type: 'spawn', sourceId: unit.id, x, y });
    }
    if (released === queue.length) delete b.squadArrivals;
    else if (released) queue.splice(0, released);
  }
  private deploySquad(kind: SquadKind, x: number, y: number) {
    const b = this.battle;
    if (!b || b.finished || !b.remaining[kind]) return false;
    if (this.deployBlocked(x, y)) {
      this.notify(DEPLOYMENT_BOUNDARY_WARNING);
      return false;
    }
    const arrivals = formationAt(kind, x, y, battleMapSize(b) / 2, b.elapsed,
      (px, py) => this.deployBlocked(px, py));
    this.recordAction({ type: 'squad', kind, x, y });
    const starting = !b.started;
    this.beginFight();
    b.remaining[kind]!--;
    if (!b.practice && !b.fixedArmy) {
      const stock = this.state.army[kind] ?? 0;
      if (stock <= 1) delete this.state.army[kind];
      else this.state.army[kind] = stock - 1;
    }
    const housing = squadSpace(kind, this.squadLevel(kind));
    recordWakeSpace(b, troopWakeSpace(housing));
    if (b.nativeMonolithHousing !== undefined) b.nativeMonolithHousing += housing;
    const command = squadCommand(b, kind);
    if (command) for (const arrival of arrivals) arrival.command = command;
    (b.squadArrivals ??= []).push(...arrivals);
    b.squadArrivals.sort((a, b) => a.at - b.at);
    this.releaseSquadMembers(b);
    this.deployChanged(starting);
    return true;
  }
  deploy(x: number, y: number) {
    if (this.replay) return false;
    if (this.activeHeroKind) return this.deployNativeHero(this.activeHeroKind, x, y);
    if (this.activeHero) return this.deployHero(x, y);
    if (this.activeSquad) return this.deploySquad(this.activeSquad, x, y);
    const b = this.battle,
      k = this.activeTroop;
    if (isSplitHog(k)) return this.deployRecalledSplit(k, x, y);
    if (!b || b.finished || b.remaining[k] <= 0 || (isSiege(k) && b.siegeDeployed)) return false;
    const spot = this.guidePlacement({ troop: k }, x, y);
    if (!spot) return false;
    ({ x, y } = spot);
    if (this.deployBlocked(x, y)) {
      if (!this.deploymentBatch?.tryingOffset) this.notify(DEPLOYMENT_BOUNDARY_WARNING);
      return false;
    }
    this.recordAction({ type: 'troop', kind: k, x, y });
    const starting = !b.started;
    this.beginFight();
    b.remaining[k]--;
    if (isSiege(k)) {
      b.siegeDeployed = true;
      if (b.siegeCargo) b.siegeCargo.carrierId = this.state.nextId;
    }
    if (!b.practice && !b.fixedArmy) this.state.army[k]--;
    const recalled = b.recalledHp?.[k]?.shift();
    if (recalled === undefined) {
      recordWakeSpace(b, troopWakeSpace(TROOPS[k].space));
      if (b.nativeMonolithHousing !== undefined)
        b.nativeMonolithHousing += isSiege(k) ? 1 : TROOPS[k].space;
    }
    const unit = this.placeTroop(b, k, x, y, typeof recalled === 'object' ? recalled.hp : recalled);
    if (typeof recalled === 'object') portalHaste(unit, recalled.portalTier, b.elapsed);
    if (
      recalled === undefined &&
      ((b.nativeSneakyGoblinDeploymentClock && k === 'sneakygoblin') ||
        (b.nativeRocketBalloonDeploymentClock && k === 'rocketballoon'))
    ) {
      applyDeploymentAbilities(b, unit, statsFor(b, unit), b.elapsed);
    }
    if (b.nativeYetiRecall && (k === 'yeti' || k === 'superyeti') && recalled !== undefined) {
      const stock = b.recalledYeti?.[k]?.shift();
      if (stock) Object.assign(unit.native!, stock);
    }
    if (b.nativeWitchRecall && (k === 'witch' || k === 'superwitch') && recalled !== undefined) {
      const caster = b.recalledWitches?.[k]?.shift();
      if (caster) {
        const native = unit.native!;
        native.summonerId = caster.summonerId;
        if (caster.summoned !== undefined) native.summoned = caster.summoned;
        if (caster.summonAt !== undefined) native.summonAt = Math.max(b.elapsed, caster.summonAt);
      }
    }
    applyDeploymentSpells(b, unit);
    this.onEffect(
      recalled !== undefined && recordRecallEvent(b, unit, 'redeploy')
        ? { type: 'recall-unit', sourceId: unit.id, text: 'redeploy', x, y }
        : { type: 'spawn', sourceId: unit.id, x, y },
    );
    this.guidePlaced({ troop: k });
    this.deployChanged(starting);
    return true;
  }
  /** A returned half keeps its own level and health; it never becomes a trainable home troop. */
  private deployRecalledSplit(kind: SplitHogKind, x: number, y: number) {
    const battle = this.battle,
      stock = battle?.recalledSplits?.[kind];
    if (
      !battle?.nativeSplitRecall ||
      battle.finished ||
      !stock?.length ||
      !Number.isFinite(x) ||
      !Number.isFinite(y)
    )
      return false;
    if (this.deployBlocked(x, y)) {
      if (!this.deploymentBatch?.tryingOffset) this.notify(DEPLOYMENT_BOUNDARY_WARNING);
      return false;
    }
    this.recordAction({ type: 'recalled-troop', kind, x, y });
    const starting = !battle.started;
    this.beginFight();
    const returned = stock.shift()!,
      native = this.nativeContext(battle, this.sharedWalls(battle)),
      unit = spawnNativeUnit(
        { ...native, effect: () => {} },
        kind,
        returned.level,
        x,
        y,
        battle.elapsed,
        returned.owner,
      );
    unit.hp = Math.min(unit.maxHp, returned.hp);
    if (returned.portalTier !== undefined) portalHaste(unit, returned.portalTier, battle.elapsed);
    applyDeploymentSpells(battle, unit);
    this.onEffect(
      recordRecallEvent(battle, unit, 'redeploy')
        ? { type: 'recall-unit', sourceId: unit.id, text: 'redeploy', x: unit.x, y: unit.y }
        : { type: 'spawn', x: unit.x, y: unit.y },
    );
    this.deployChanged(starting);
    return true;
  }
  /** Drops `count` troops in a small ring, the way a drag-deploy does in Clash. */
  deployMany(x: number, y: number, count: number) {
    let placed = 0;
    const parent = this.deploymentBatch;
    const batch = { starting: false, tryingOffset: false };
    this.deploymentBatch = batch;
    const step = this.guideStep;
    try {
      // Validate the actual tap once. A rejected spread point is internal
      // positioning, so only warn if the tap itself is also rejected.
      if (!(count > 0) || !this.deploy(x, y)) return 0;
      placed++;
      while (placed < count && this.guideStep === step && this.troopRemaining(this.activeTroop)) {
        const offset = count === 4 ? RAPID_OFFSETS[placed - 1] : undefined;
        const angle = offset ? 0 : (placed / count) * Math.PI * 2;
        batch.tryingOffset = true;
        const spread = this.deploy(
          x + (offset ? offset[0] : Math.cos(angle) * 0.55),
          y + (offset ? offset[1] : Math.sin(angle) * 0.55),
        );
        batch.tryingOffset = false;
        if (!spread && !this.deploy(x, y)) break;
        placed++;
      }
      return placed;
    } finally {
      this.deploymentBatch = parent;
      if (placed) this.deployChanged(batch.starting);
    }
  }
  canReviveHero(kind: HeroKind) {
    const b = this.battle,
      unit = b ? reviveTargetUnit(b, kind) : undefined;
    return (
      !!b?.nativeReviveTargets &&
      !!b.nativeContentExpansion &&
      !b.finished &&
      !this.replay &&
      b.spells.revive > 0 &&
      !!unit &&
      revivableHero(b, unit) &&
      !pendingHeroRevive(b, unit.id)
    );
  }
  /** Quick targeting shares the normal cast validation and recorder, preserving the prior selection. */
  castReviveOnHero(kind: HeroKind) {
    if (!this.canReviveHero(kind)) return false;
    const unit = reviveTargetUnit(this.battle!, kind)!,
      previous = { spell: this.activeSpell, hero: this.activeHero, kind: this.activeHeroKind },
      guided = !!this.guideStep;
    this.activeSpell = 'revive';
    this.activeHero = false;
    this.activeHeroKind = null;
    const cast = this.castSpell(unit.x, unit.y, kind);
    if (!guided || !cast) {
      if (previous.spell !== 'revive') this.activeSpell = previous.spell;
      this.activeHero = previous.hero;
      this.activeHeroKind = previous.kind;
    }
    this.changed();
    return cast;
  }
  castSpell(x: number, y: number, targetHero?: HeroKind) {
    if (this.replay) return false;
    const b = this.battle,
      k = this.activeSpell;
    if (!b || b.finished || !k || (b.spells[k] ?? 0) <= 0) return false;
    const spot = this.guidePlacement({ spell: k }, x, y);
    if (!spot) return false;
    ({ x, y } = spot);
    const reviveTarget = targetHero === undefined ? undefined : reviveTargetUnit(b, targetHero);
    if (
      targetHero !== undefined &&
      (k !== 'revive' ||
        !this.canReviveHero(targetHero) ||
        !reviveTarget ||
        distance2D(reviveTarget.x - x, reviveTarget.y - y) > REVIVE_RADIUS + 1e-9)
    )
      return false;
    if (!spellTargetInBounds(x, y, battleMapSize(b), b.spellCastMargin)) {
      this.notify(SPELL_BOUNDARY_WARNING);
      return false;
    }
    this.recordAction({
      type: 'spell',
      kind: k,
      x,
      y,
      ...(targetHero !== undefined ? { targetHero } : {}),
    });
    const starting = !b.started;
    this.beginFight();
    recordWakeSpace(b, spellWakeSpace(SPELLS[k].space));
    b.spells[k]--;
    if (!b.practice && !b.fixedArmy) this.state.spells[k]--;
    const d = this.spellStats(k);
    this.onEffect({ type: 'spell', x, y, spell: k, radius: d.radius });
    if (b.nativeContentExpansion) {
      castNativeSpell(
        b,
        SPELL_SOURCE[k],
        this.spellLevel(k),
        'attack',
        x,
        y,
        reviveTarget ? { reviveTargetId: reviveTarget.id } : {},
      );
    } else if (k === 'lightning') {
      damageDefenders(b, { x, y }, d.damage, d.radius, 'both');
      lateLightningStrike(b, x, y, d.radius);
      for (const enemy of b.defenders ?? [])
        if (
          enemy.hp > 0 &&
          (enemy.kind === 'skeleton' || enemy.spawnedAt <= b.elapsed) &&
          distance2D(enemy.x - x, enemy.y - y) <= d.radius
        )
          enemy.stunnedUntil = b.elapsed + LIGHTNING_STUN;
      for (const v of b.buildings)
        if (
          v.hp > 0 &&
          !isTrap(v.kind) &&
          !concealedTesla(b, v) &&
          !['townhall', 'clancastle', 'goldstorage', 'elixirstorage', 'darkstorage'].includes(
            v.kind,
          ) &&
          distanceTo({ x, y }, v) <= d.radius
        ) {
          this.damage(v, d.damage, b.elapsed, true);
          if (v.hp > 0 && isDefense(v.kind)) {
            b.defenseStuns[v.id] = b.elapsed + LIGHTNING_STUN;
            v.cooldown = BUILDINGS[v.kind].rate!;
            delete b.defenseTargets[v.id];
          }
        }
    } else if (b.nativeRoster && !RELEASED_SPELL_KEYS.includes(k)) {
      // The spells the native roster added are cast from their client rows; the nine released
      // before it keep the implementation their own recordings were made with.
      castNativeSpell(b, SPELL_SOURCE[k], this.spellLevel(k), 'attack', x, y);
    } else if (k === 'freeze') {
      // Cold, not damage: defences stop mid-reload and defenders stop mid-step. The source
      // states a shorter `FreezeOuterTimeMS` for the edge of the burst, which needs an outer
      // radius the table does not give, so the whole radius takes the inner time.
      const until = b.elapsed + freezeSeconds(this.spellLevel('freeze'));
      for (const enemy of b.defenders ?? [])
        if (
          enemy.hp > 0 &&
          (enemy.kind === 'skeleton' || enemy.spawnedAt <= b.elapsed) &&
          distance2D(enemy.x - x, enemy.y - y) <= d.radius
        )
          enemy.stunnedUntil = Math.max(enemy.stunnedUntil ?? 0, until);
      for (const v of b.buildings)
        if (
          v.hp > 0 &&
          isDefense(v.kind) &&
          !concealedTesla(b, v) &&
          distanceTo({ x, y }, v) <= d.radius
        ) {
          b.defenseStuns[v.id] = Math.max(b.defenseStuns[v.id] ?? 0, until);
          v.cooldown = BUILDINGS[v.kind].rate!;
          delete b.defenseTargets[v.id];
        }
    } else if (k === 'clone') {
      // Copies are made in the order the originals were deployed, while the housing the
      // spell can carry lasts. A copy of a copy is not made: the source spends its housing
      // on what is really standing there.
      let room = cloneHousing(this.spellLevel('clone'));
      for (const original of b.units) {
        if (original.hp <= 0 || original.hero || original.summoned) continue;
        if (!(original.kind in b.remaining)) continue;
        if (distance2D(original.x - x, original.y - y) > d.radius) continue;
        const space = unitSpace(original);
        if (space > room) continue;
        room -= space;
        const stats = this.troopStats(original.kind as TroopKind);
        b.units.push({
          id: this.nextCombatId(),
          kind: original.kind,
          x: original.x,
          y: original.y,
          hp: stats.hp,
          maxHp: stats.hp,
          cooldown: 0,
          target: null,
          path: [],
          pathAt: 0,
          attacking: false,
          spawnedAt: b.elapsed,
          summoned: true,
          fadesAt: b.elapsed + CLONE_LIFETIME,
        });
        this.onEffect({ type: 'spawn', x: original.x, y: original.y });
      }
    } else if (k === 'recall') {
      // Troops come back into the hand, nearest the centre of the ring first, while the
      // housing the spell can carry lasts. A copy has nowhere to return to and is simply lost.
      let room = recallHousing(this.spellLevel('recall'));
      const inside = b.units
        .filter((u) => u.hp > 0 && !u.hero && distance2D(u.x - x, u.y - y) <= d.radius)
        .sort((a, c) => distance2D(a.x - x, a.y - y) - distance2D(c.x - x, c.y - y) || a.id - c.id);
      const taken = new Set<number>();
      for (const unit of inside) {
        const space = unitSpace(unit);
        if (space > room) continue;
        room -= space;
        taken.add(unit.id);
        if (!unit.summoned && unit.kind in b.remaining) b.remaining[unit.kind as TroopKind]++;
        this.onEffect({ type: 'spawn', x: unit.x, y: unit.y });
      }
      if (taken.size) b.units = b.units.filter((u) => !taken.has(u.id));
    } else if (k === 'revive') {
      // The hero comes back where it fell, part way healed. With no hero down there is
      // nothing to revive and the spell is not spent.
      const hero = b.units.find((u) => u.hero && u.hp <= 0);
      if (!hero || distance2D(hero.x - x, hero.y - y) > d.radius) {
        b.spells[k]++;
        if (!b.practice && !b.fixedArmy) this.state.spells[k]++;
        this.notify('Cast the Revive Spell on a fallen hero.');
        return false;
      }
      hero.hp = Math.max(1, Math.round(hero.maxHp * reviveFraction(this.spellLevel('revive'))));
      delete hero.defeatedAt;
      delete hero.spent;
      hero.target = null;
      hero.path = [];
      hero.pathAt = 0;
      hero.attacking = false;
      this.onEffect({ type: 'spawn', x: hero.x, y: hero.y });
    } else startSpellAura(b, k as AuraSpell, x, y);
    if (b.spells[k] <= 0) this.activeSpell = SPELL_KEYS.find((s) => b.spells[s] > 0) ?? null;
    this.guidePlaced({ spell: k });
    this.deployChanged(starting, k);
    return true;
  }
  /** Ordinary Healers cannot hold the battle open; Druid and native Unicorn have explicit rules. */
  private supportOnly(b: Battle, kind: UnitKind) {
    return (
      !!TROOPS[kind].healer &&
      !isSiege(kind) &&
      !(b.nativeRoster && kind === 'druid') &&
      !(b.nativeUnicornController && kind === 'unicorn')
    );
  }
  private readonly buildingIdCache = new WeakMap<
    Battle,
    {
      buildings: Building[];
      refs: Building[];
      ids: number[];
      kinds: string[];
      map: Map<number, Building>;
      wallTile: Map<number, Building>;
      duplicateWalls: boolean;
      walls: Building[];
      teslas: Building[];
      scoreBuildings: Building[];
      lootBuildings: Building[];
      armedDefenses: Building[];
      /** Cached Tesla-concealed filter keyed by concealed bitmask (avoids per-tick filter & Map rebuild). */
      teslaMask: number;
      teslaSolid: Building[];
      teslaSolidById: Map<number, Building>;
      defenseUnitMap: Map<number, Unit>;
      defenseUnitMapUnits: Unit[] | null;
      defenseUnitMapLen: number;
      defenseUnitMapDuplicate: boolean;
    }
  >();
  private readonly defAllUnitsScratch: Unit[] = [];
  private readonly defGroundUnitsScratch: Unit[] = [];
  private readonly defAirUnitsScratch: Unit[] = [];
  private readonly battleKindCache = new WeakMap<
    Battle,
    Record<
      string,
      {
        troop: (typeof TROOPS)[TroopKind];
        isNative: boolean;
        perUnitStats: boolean;
        isSiege: boolean;
        cooldownHold: 0 | 1 | 2;
        legacyAttack: boolean;
        statsByLevel: (ReturnType<GameModel['unitStats']> | undefined)[];
      }
    >
  >();
  /** Verified per-battle layout indices: rebuilt only when array identity, slots or ids change. */
  private buildingLayout(b: Battle) {
    const hit = this.buildingIdCache.get(b);
    const list = b.buildings;
    if (hit && hit.buildings === list && hit.refs.length === list.length) {
      let same = true;
      const refs = hit.refs,
        ids = hit.ids,
        kinds = hit.kinds;
      for (let i = 0; i < refs.length; i++) {
        const b = list[i];
        if (refs[i] !== b || ids[i] !== b.id || kinds[i] !== b.kind) {
          same = false;
          break;
        }
      }
      if (same) return hit;
    }
    const mapSize = battleMapSize(b);
    const map = new Map<number, Building>();
    const wallTile = new Map<number, Building>();
    let duplicateWalls = false;
    const walls: Building[] = [];
    const teslas: Building[] = [];
    const scoreBuildings: Building[] = [];
    const lootBuildings: Building[] = [];
    const armedDefenses: Building[] = [];
    const refs = new Array<Building>(list.length);
    const ids = new Array<number>(list.length);
    const kinds = new Array<string>(list.length);
    for (let i = 0; i < list.length; i++) {
      const v = list[i];
      refs[i] = v;
      ids[i] = v.id;
      kinds[i] = v.kind;
      map.set(v.id, v);
      const kind = v.kind;
      if (kind === 'wall') {
        walls.push(v);
        const key = v.y * mapSize + v.x;
        if (wallTile.has(key)) duplicateWalls = true;
        wallTile.set(key, v);
        continue;
      }
      if (isTrap(kind)) continue;
      scoreBuildings.push(v);
      if (kind === 'tesla') teslas.push(v);
      if (
        kind === 'townhall' ||
        kind === 'goldstorage' ||
        kind === 'elixirstorage' ||
        kind === 'darkstorage' ||
        kind === 'goldmine' ||
        kind === 'collector' ||
        kind === 'darkdrill'
      )
        lootBuildings.push(v);
      if (
        kind !== 'inferno' &&
        (!!BUILDINGS[kind].damage || isNativeDefenseKind(kind) || kind === 'craftingstation')
      )
        armedDefenses.push(v);
    }
    const entry = {
      buildings: list,
      refs,
      ids,
      kinds,
      map,
      wallTile,
      duplicateWalls,
      walls,
      teslas,
      scoreBuildings,
      lootBuildings,
      armedDefenses,
      teslaMask: -1,
      teslaSolid: list,
      teslaSolidById: map,
      defenseUnitMap: new Map(),
      defenseUnitMapUnits: null,
      defenseUnitMapLen: 0,
      defenseUnitMapDuplicate: false,
    };
    this.buildingIdCache.set(b, entry);
    return entry;
  }
  /** Known buildings excluding concealed Hidden Teslas, cached by concealed-tesla bitmask. */
  private nonConcealedBuildings(b: Battle, layout: ReturnType<GameModel['buildingLayout']>) {
    const teslas = layout.teslas;
    if (!teslas.length) return { buildings: b.buildings, byId: layout.map };
    // Fast bitmask when there are at most 30 teslas (every real village has <= 6).
    if (teslas.length <= 30) {
      let mask = 0;
      for (let i = 0; i < teslas.length; i++) if (concealedTesla(b, teslas[i])) mask |= 1 << i;
      if (mask === 0) return { buildings: b.buildings, byId: layout.map };
      if (layout.teslaMask === mask)
        return { buildings: layout.teslaSolid, byId: layout.teslaSolidById };
      const filtered = b.buildings.filter((v) => !concealedTesla(b, v));
      const byId = new Map<number, Building>();
      for (let i = 0; i < filtered.length; i++) byId.set(filtered[i].id, filtered[i]);
      layout.teslaMask = mask;
      layout.teslaSolid = filtered;
      layout.teslaSolidById = byId;
      return { buildings: filtered, byId };
    }
    if (!this.hasConcealedTesla(b, teslas)) return { buildings: b.buildings, byId: layout.map };
    const filtered = b.buildings.filter((v) => !concealedTesla(b, v));
    const byId = new Map<number, Building>();
    for (let i = 0; i < filtered.length; i++) byId.set(filtered[i].id, filtered[i]);
    return { buildings: filtered, byId };
  }
  /** Walls by tile for per-waypoint lookups; callers verify hp live at each hit. */
  private sharedWalls(b: Battle, layout = this.buildingLayout(b)) {
    if (!layout.duplicateWalls) return { wallTile: layout.wallTile };
    const mapSize = battleMapSize(b);
    const wallTile = new Map<number, Building>();
    for (let i = 0; i < layout.walls.length; i++) {
      const v = layout.walls[i];
      if (v.hp > 0) wallTile.set(v.y * mapSize + v.x, v);
    }
    return { wallTile };
  }
  private hasConcealedTesla(b: Battle, teslas: readonly Building[]) {
    for (let i = 0; i < teslas.length; i++) if (concealedTesla(b, teslas[i])) return true;
    return false;
  }
  private hasLateInvisibility(b: Battle) {
    const casts = b.late?.spellTower?.casts;
    if (!casts?.length) return false;
    for (let i = 0; i < casts.length; i++) if (casts[i].weapon === 'invisibility') return true;
    return false;
  }
  /** Per-tick targetability predicate: avoids allocating a Set or scanning all buildings when nothing is hidden. */
  private makeIsTargetable(
    b: Battle,
    layout: ReturnType<GameModel['buildingLayout']>,
  ): (v: Building) => boolean {
    let hidden: Set<number> | undefined;
    const teslas = layout.teslas;
    for (let i = 0; i < teslas.length; i++) {
      const t = teslas[i];
      if (concealedTesla(b, t)) (hidden ??= new Set()).add(t.id);
    }
    if (this.hasLateInvisibility(b)) {
      const score = layout.scoreBuildings;
      for (let i = 0; i < score.length; i++) {
        const v = score[i];
        if (lateBuildingHidden(b, v)) (hidden ??= new Set()).add(v.id);
      }
    }
    const effects = b.buildingEffects;
    if (effects) {
      const at = b.elapsed + 1e-9;
      for (const idStr in effects) {
        const e = effects[Number(idStr)];
        if (e && ((e.overgrownUntil ?? 0) > at || (e.invisibleUntil ?? 0) > at))
          (hidden ??= new Set()).add(Number(idStr));
      }
    }
    if (!hidden) return TARGETABLE_NO_HIDDEN;
    const hiddenSet = hidden;
    return (v: Building) => v.hp > 0 && !isTrap(v.kind) && !hiddenSet.has(v.id);
  }
  /** Version 45 roster rules share model damage, identifiers and effects with legacy combat. */
  private nativeContext(
    b: Battle,
    shared: { wallTile: Map<number, Building> },
    layout = this.buildingLayout(b),
  ): NativeTroopContext {
    const { buildings, byId: buildingsById } = this.nonConcealedBuildings(b, layout);
    return {
      battle: b,
      buildings,
      buildingsById,
      targetBuildings: layout.scoreBuildings,
      wallTile: shared.wallTile,
      damageBuilding: (target, amount, at, spell, sourceId) => this.damage(target, amount, at, spell, sourceId),
      effect: (fx) => this.onEffect(fx),
      nextId: () => this.nextCombatId(),
      troopLevel: (kind) => this.troopLevel(kind),
      passableWalls: new Set(),
      recall: (u, at, tier) => this.recallUnit(b, u, at, tier),
    };
  }
  /** Troops that would divert onto a newly revealed Hidden Tesla. */
  private teslaDiverts(b: Battle, u: Unit) {
    if (TROOPS[u.kind].prefersDefenses) return true;
    if (!nativeBehavior(b, u.kind)) return false;
    const s = statsFor(b, u);
    return s.preferredClass === 'Defense' || !!s.preferredBuilding;
  }
  /** Return one original body to its card, preserving the source of any redeployment bonus. */
  private recallUnit(b: Battle, u: Unit, at = b.elapsed, portalTier?: number) {
    const hp = recallHealth(u, portalTier);
    const roster = b.nativeHeroes?.find((hero) => hero.unitId === u.id);
    const original = recordRecallEvent(b, u, 'disappear', at,
      portalTier && roster?.kind === 'prince' ? roster.abilityAt : undefined);
    if (b.nativeRevengeDeck && u.native) delete u.native.revengeHits;
    for (const cast of b.nativeSpellCastHistory ?? [])
      if (cast.owner === u.id && cast.activationOrigin) {
        cast.activationOrigin.x = u.x;
        cast.activationOrigin.y = u.y;
      }
    (u.native ??= {}).recalled = true;
    u.attacking = false;
    if (roster) {
      recallPhoenix(b, roster, u);
      roster.unitId = null;
      roster.recalledHp = hp;
      if (portalTier !== undefined) roster.recalledPortalTier = portalTier;
      if (
        b.nativeSnakeBraceletRecall &&
        roster.kind === 'king' &&
        roster.items.some((item) => item.slug === 'snake-bracelet')
      )
        roster.recalledDamageTaken = u.native?.damageTaken ?? 0;
      const extra = u.native?.effects?.extraDamage;
      if (
        b.nativeChargedHeroRecall &&
        extra?.hits !== undefined &&
        extra.hits > 0 &&
        extra.until > b.elapsed + 1e-9
      )
        roster.recalledAttackExtra = { ...extra };
      const pet = b.units.find((other) => other.id === roster.petId);
      if (pet && !(b.nativeIndependentRavenRecall && pet.kind === 'greedyraven')) {
        (pet.native ??= {}).recalled = true;
        roster.recalledPetHp = recallHealth(pet, portalTier);
        roster.petId = null;
      }
    } else if (u.hero && b.hero) {
      b.hero.unitId = null;
      b.hero.recalledHp = u.hp;
    } else if (b.nativeSplitRecall && isSplitHog(u.kind)) {
      ((b.recalledSplits ??= {})[u.kind] ??= []).push({
        level: u.level ?? this.troopLevel('superhogrider'),
        hp,
        ...(portalTier !== undefined ? { portalTier } : {}),
        ...(u.native?.owner !== undefined ? { owner: u.native.owner } : {}),
      });
    } else if (TROOP_KEYS.includes(u.kind as TroopKind)) {
      const kind = u.kind as TroopKind;
      b.remaining[kind]++;
      if (!b.practice && !b.fixedArmy) this.state.army[kind]++;
      ((b.recalledHp ??= {})[kind] ??= []).push(portalTier === undefined ? hp : { hp, portalTier });
      if (b.nativeYetiRecall && (kind === 'yeti' || kind === 'superyeti'))
        ((b.recalledYeti ??= {})[kind] ??= []).push({
          damageTaken: u.native?.damageTaken ?? 0,
          damageSpawns: u.native?.damageSpawns ?? 0,
        });
      if (b.nativeWitchRecall && (kind === 'witch' || kind === 'superwitch'))
        ((b.recalledWitches ??= {})[kind] ??= []).push({
          summonerId: u.native?.summonerId ?? u.id,
          summonAt: u.native?.summonAt,
          summoned: u.native?.summoned,
        });
    }
    this.onEffect(
      original
        ? { type: 'recall-unit', sourceId: u.id, text: 'disappear', x: u.x, y: u.y }
        : { type: 'spawn', x: u.x, y: u.y },
    );
  }
  private nextCombatId() {
    const trial = this.battle?.trial;
    return trial ? trial.nextId++ : this.state.nextId++;
  }
  private beginFight() {
    const b = this.battle!;
    if (b.started) return;
    b.started = true;
    b.prep = 0;
  }
  step(dt: number) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    if (this.replay) {
      this.stepReplay(dt);
      return;
    }
    const b = this.battle;
    if (!b || b.finished) return;
    // A guide's opening words run their time while the player scouts.
    if (this.practiceGuide && !b.started) {
      this.practiceGuide.elapsed += dt;
      this.advanceGuide();
    }
    // Untimed campaign scouting changes no combat state and needs no replay frames.
    if (!timedBattle(b) && !b.started) return;
    // A Practice guide's step can hold the battle (frozen, or slowed) until the player acts.
    if (this.practiceGuide && b.started) {
      // A step just met (an ability used, a building down, time spent) releases the battle.
      this.advanceGuide();
      if (this.practiceGuide) {
        dt *= this.guideSpeed(b);
        if (dt <= 0) return;
        this.practiceGuide.elapsed += dt;
        this.advanceGuide();
      }
    }
    if (this.recording) {
      if (this.recording.steps.length >= MAX_REPLAY_STEPS || dt > 10 || dt < 0.000001) {
        this.recording = null;
        this.recordingLimitReached = true;
      } else this.recording.steps.push(dt);
    }
    if (!b.started) {
      // Scouting. The battle clock has not begun, but the countdown to it has.
      b.prep = Math.max(0, b.prep - dt);
      if (b.prep <= 0) {
        b.started = true;
        this.changed();
      }
      return;
    }
    // Practice and ladder matches have a deadline; campaign combat continues until resolved or ended.
    if (timedBattle(b)) dt = Math.min(dt, Math.max(0, BATTLE_SECONDS - b.elapsed));
    beginSubtileStep();
    try {
      this.stepActiveBattle(b, dt);
    } finally {
      endSubtileStep();
    }
  }
  private stepActiveBattle(b: Battle, dt: number) {
    b.elapsed += dt;
    if (b.squadArrivals) this.releaseSquadMembers(b);
    retireInfernoDragonTransitions(b);
    this.spawnHeroSummons();
    if (revealTeslas(b, this.onEffect, (u) => this.teslaDiverts(b, u))) this.changed();
    // One verified layout index per tick, shared across native, legacy, defense and scoring phases.
    const layout = this.buildingLayout(b);
    const shared = this.sharedWalls(b, layout);
    const native = b.nativeRoster ? this.nativeContext(b, shared, layout) : null;
    if (native) stepPhoenix(native, dt);
    stepJellyAttachments(b);
    // Shared per-tick A* budget, spent by native units first and the legacy
    // loop after. Only enforced for large battles so small-battle determinism
    // (historical hashes) is unchanged.
    const pathBudget = b.units.length > 100 ? { count: 0, limit: 48 } : undefined;
    if (native && pathBudget) native.pathBudget = pathBudget;
    // Per-tick targetability for the native phase (same predicate the legacy
    // loop uses below). Built separately because statuses can change mid-tick
    // (Tesla reveals, fresh auras), and hp stays live at each use.
    if (native) native.isTargetable = this.makeIsTargetable(b, layout);
    if (native && b.nativeHeroPassives) {
      const heroes = b.nativeHeroes;
      if (heroes)
        for (let i = 0; i < heroes.length; i++) {
          const hero = heroes[i];
          const unit = findUnitById(b, hero.unitId);
          if (unit) refreshHeroPassives(native, hero, unit);
        }
    }
    if (b.nativeSpiritFox) {
      const heroes = b.nativeHeroes;
      if (heroes) for (let i = 0; i < heroes.length; i++) stepSpiritFox(b, heroes[i]);
    }
    const defenses: NativeDefenseContext | null = native
      ? {
          ...native,
          defenseScale:
            b.practice || b.catalog === 'goblin-v1' ? 1 : CAMPAIGN_LAYOUTS[b.index].defense,
        }
      : null;
    if (native) stepSeekingShieldLaunches(native);
    stepProjectiles(
      b,
      (target, power, at, spell, sourceId) => this.damage(target, power, at, spell, sourceId),
      this.onEffect,
      native
        ? (p) => (p.defense ? resolveDefenseImpact(native, p) : resolveNativeImpact(native, p))
        : undefined,
    );
    if (native) stepNativeBattle(native);
    this.stepLate('projectiles', dt);
    stepDeathBombs(b, this.onEffect);
    stepSpellAuras(b);
    this.stepLate('auras', dt);
    stepKingQuakes(b, (target, power, at) => this.damage(target, power, at), this.onEffect);
    prepareHealerTargets(b);
    stepSweepers(b, dt, this.onEffect);
    stepGarrisonReleases(b);
    stepDefenders(b, dt, this.onEffect);
    if (b.nativeContentExpansion) stepDefendingHeroes(b, dt, this.onEffect);
    if (native) stepGuardians(native, dt);
    // Concealed defenses cannot influence target selection or navigation.
    const gear = equipmentBonuses(b.hero?.equipment);
    const { buildings: solidBuildings, byId: solidById } = this.nonConcealedBuildings(b, layout);
    const lateHidden = this.hasLateInvisibility(b);
    const knownBuildings = lateHidden
      ? solidBuildings.filter((v) => !lateBuildingHidden(b, v))
      : solidBuildings;
    // A Clone Spell copy lives out its stated life and then goes, fought or not.
    for (let i = 0; i < b.units.length; i++) {
      const u = b.units[i];
      if (u.fadesAt !== undefined && u.hp > 0 && u.fadesAt <= b.elapsed) {
        u.hp = 0;
        u.defeatedAt = b.elapsed;
      }
    }
    // Empty unless a Jump Spell is holding a ring open, so ordinary routing is unchanged.
    const breaches = openBreaches(b);
    if (native) {
      native.buildings = knownBuildings;
      if (knownBuildings === solidBuildings) {
        native.buildingsById = solidById;
      } else {
        const buildingsById = new Map<number, Building>();
        for (let i = 0; i < knownBuildings.length; i++)
          buildingsById.set(knownBuildings[i].id, knownBuildings[i]);
        native.buildingsById = buildingsById;
      }
      native.wallTile = shared.wallTile;
      native.breaches = breaches;
    }
    if (defenses) defenses.buildings = knownBuildings;
    // Jump Spells change every ground route while active; the set changes only at cast/expiry.
    const passableWalls = native ? jumpWalls(b) : undefined;
    if (native) {
      native.passableWalls = passableWalls!;
      // Breach-free routing list for defender chases (mirrors the wall filter
      // the native building chase applies per search).
      native.routableBuildings = passableWalls!.size
        ? knownBuildings.filter((v) => v.kind !== 'wall' || !passableWalls!.has(v.id))
        : undefined;
      // Numeric version instead of joining every wall id into a string per tick; the change
      // itself is decided by comparing the sets, so two open-wall sets that hash alike can
      // never leave units on routes computed for the other.
      let jumpVersion = passableWalls!.size;
      for (const id of passableWalls!) jumpVersion = (jumpVersion * 31 + id) | 0;
      const seen = this.jumpWallsSeen.get(b);
      let sameWalls = seen
        ? seen.size === passableWalls!.size
        : (b.jumpVersion ?? 0) === 0 && !passableWalls!.size;
      if (sameWalls && seen)
        for (const id of passableWalls!)
          if (!seen.has(id)) {
            sameWalls = false;
            break;
          }
      if (!sameWalls) {
        this.jumpWallsSeen.set(b, new Set(passableWalls));
        b.jumpVersion = jumpVersion;
        b.jumpSignature = String(jumpVersion);
        for (const u of b.units) {
          if (TROOPS[u.kind].flying || (b.nativeJumpSiegeImmunity && isSiege(u.kind))) continue;
          u.pathAt = 0;
        }
      }
    }
    let siegeRoutes: NativeTroopContext | undefined;
    let wallFreeRoutes: Building[] | undefined;
    // The legacy loop spends from the shared budget the native phase used first.
    const repathState = pathBudget ?? { count: 0, limit: Number.POSITIVE_INFINITY };
    // All-buildings scope (concealed included): distinct from the native maps above.
    const buildingById = layout.map;
    // Per-tick targetability for the non-hp reasons (trap, concealment, hiding).
    // hp is checked live at each use so mid-tick kills keep exact semantics.
    const isTargetableLive = this.makeIsTargetable(b, layout);
    // Wall-by-tile index shared with the native context above; hp verified live at each hit.
    const wallTile = shared.wallTile;
    // Reuse per-battle kind & level stats cache across ticks (battle feature flags never change mid-battle).
    let kindCache = this.battleKindCache.get(b);
    if (!kindCache) this.battleKindCache.set(b, (kindCache = Object.create(null)));
    const routeBuildings = passableWalls?.size
      ? solidBuildings.filter((v) => !passableWalls.has(v.id))
      : solidBuildings;
    // Hero base stats are constant within a tick: compute once, not per unit.
    const heroBaseStats = b.hero
      ? heroStats(b.hero.level, b.hero.townhall, b.hero.equipment)
      : null;
    const rageSpellStats = this.spellStats('rage');
    const elapsed = b.elapsed;
    const mapSize = battleMapSize(b);
    const scoreBuildings = layout.scoreBuildings;
    const bTroopLevels = b.troopLevels;
    const stateTroopLevels = this.state.troopLevels;
    const heroRageActive = !!(b.hero && b.hero.rageUntil > elapsed);
    const jumpSiegeImmunity = !!(b.nativeJumpSiegeImmunity && native && native.passableWalls.size);
    const nativeRageRules = !!b.nativeRageRules;
    const boostedStats: { damage: number; speed: number; heal?: number } = {
      damage: 0,
      speed: 0,
      heal: undefined,
    };
    const legacyStats: { range: number; rate: number; heal: number | undefined; damage: number; speed: number } = {
      range: 0,
      rate: 0,
      heal: undefined,
      damage: 0,
      speed: 0,
    };
    const legacyRoute: DefenderRoute = {
      buildings: routeBuildings,
      wallTile,
      passableWalls,
      budget: repathState,
      breaches,
    };
    for (let ui = 0; ui < b.units.length; ui++) {
      const u = b.units[ui];
      if (u.hp <= 0 || u.native?.recalled) continue;
      const spawnedAt = u.spawnedAt;
      const unitDt =
        spawnedAt === undefined ? dt : Math.min(dt, Math.max(0, elapsed - spawnedAt));
      if (!unitDt) continue;
      const shrunkDt = u.shrink ? shrinkStepTime(u, elapsed, unitDt) : unitDt;
      if (u.shrink) u.shrink.timeLost += unitDt - shrunkDt;
      if (u.airPush && stepAirPush(u, unitDt, mapSize)) {
        if (!u.airPush) finishPushTargeting(b, u);
        continue;
      }
      if ((u.springUntil ?? 0) > elapsed) {
        u.attacking = false;
        continue;
      }
      const kind = u.kind;
      let info = kindCache![kind];
      if (!info) {
        info = kindCache![kind] = {
          troop: TROOPS[kind],
          isNative: !!(native && nativeBehavior(b, kind)),
          perUnitStats: isHeroUnitKind(kind) || isPetUnitKind(kind),
          isSiege: isSiege(kind),
          cooldownHold:
            b.nativeInfernoDragonCadence && kind === 'infernodragon'
              ? 1
              : b.nativeMovingSiegeFreezeClock &&
                  (kind === 'battleblimp' || kind === 'loglauncher')
                ? 2
                : 0,
          legacyAttack: !!(
            native &&
            ((b.nativePekkaWindup && kind === 'pekka') ||
              (b.nativeGiantWindup && kind === 'giant') ||
              (b.nativeDragonWindup && kind === 'dragon') ||
              (b.nativeBarbarianWindup && kind === 'swordsman') ||
              (b.nativeGoblinWindup && kind === 'goblin') ||
              (b.nativeWizardWindup && kind === 'wizard'))
          ),
          statsByLevel: [],
        };
      }
      const uEffects = u.native?.effects;
      // Frozen, stunned and ice-blocked legacy troops pause; native units resolve their own timers.
      if (native && uEffects && !info.isNative && unitFrozen(u, elapsed)) {
        u.attacking = false;
        continue;
      }
      const uLate = u.late;
      if (uLate && lateUnitHeld(b, u)) {
        u.attacking = false;
        continue;
      }
      // Late status effects scale attack timers and movement separately (Poison: 25% / 35%).
      const lateScale = uLate ? lateUnitTimeScale(b, u) : 1;
      const actionDt = lateScale === 1 ? shrunkDt : shrunkDt * lateScale;
      const lateMove = uLate ? lateUnitMoveScale(b, u) : 1;
      const moveDt = lateMove === 1 ? shrunkDt : shrunkDt * lateMove;
      // Garrison Headhunter poison slows movement and attack timers by separate source percentages.
      const poison = uLate?.garrison ? garrisonUnitScales(b, u) : null;
      const poisonAttack = poison ? poison.attack : 1;
      const poisonMove = poison ? poison.move : 1;
      const troop = info.troop;
      const abilityRage =
        (u.rageUntil ?? 0) > elapsed || (heroRageActive && !!u.hero);
      const spellRage = (u.spellRageUntil ?? 0) > elapsed ? rageSpellStats : null;
      // Retained overshoot must never turn frozen native time into attack debt.
      let cooldownDt = actionDt;
      if (info.cooldownHold !== 0) {
        const heldUntil = uEffects ? Math.max(uEffects.frozenUntil ?? 0, uEffects.stunUntil ?? 0) : 0;
        if (info.cooldownHold === 1) {
          cooldownDt *= Math.min(1, Math.max(0, elapsed - heldUntil) / unitDt);
        } else {
          cooldownDt *=
            elapsed <= heldUntil + 1e-9
              ? 0
              : Math.min(1, Math.max(0, elapsed - heldUntil) / unitDt);
        }
      }
      u.cooldown -= poisonAttack === 1 ? cooldownDt : cooldownDt * poisonAttack;
      u.pathAt -= unitDt;
      u.attacking = false;
      // Memoize stats by kind+level for the battle instead of recomputing per unit.
      let unitBase: ReturnType<GameModel['unitStats']> | undefined;
      if (info.perUnitStats || u.hero) unitBase = this.unitStats(u);
      else {
        const level =
          u.level ??
          bTroopLevels?.[kind as TroopKind] ??
          stateTroopLevels?.[kind as TroopKind] ??
          1;
        unitBase = info.statsByLevel[level];
        if (!unitBase) {
          unitBase = this.unitStats(u);
          info.statsByLevel[level] = unitBase;
        }
      }
      const base =
        u.hero && b.hero && heroBaseStats
          ? {
              ...unitBase,
              ...heroBaseStats,
            }
          : unitBase;
      let heal: number | undefined = base.heal;
      let damage = base.damage;
      let speed = base.speed;
      if (!abilityRage && !spellRage && !uEffects) {
        if (uLate && lateUnitRooted(b, u)) speed = 0;
        else if (moveDt !== unitDt || poisonMove !== 1)
          speed = base.speed * ((poisonMove === 1 ? moveDt : moveDt * poisonMove) / unitDt);
      } else {
        const nativeDamageScale = uEffects ? unitDamageScale(u, elapsed) : 1;
        if (heal !== undefined) {
          const spellBoost = spellRage ? 1 + (spellRage.damageBoost ?? 0) / 100 : 1;
          heal =
            base.heal! * (nativeRageRules ? Math.max(spellBoost, nativeDamageScale) : spellBoost);
        }
        const heroScale = u.hero ? RAGE_HERO_MULTIPLIER : 1;
        damage =
          base.damage *
          Math.max(
            abilityRage ? (u.hero ? gear.damage : gear.summonDamage) : 1,
            spellRage ? 1 + ((spellRage.damageBoost ?? 0) / 100) * heroScale : 1,
            nativeDamageScale,
          );
        // A late campaign vortex carries this attacker: it may attack in range but never moves itself.
        if (uLate && lateUnitRooted(b, u)) {
          speed = 0;
        } else {
          const timeRatio =
            moveDt === unitDt && poisonMove === 1
              ? 1
              : (poisonMove === 1 ? moveDt : moveDt * poisonMove) / unitDt;
          speed =
            (base.speed +
              Math.max(
                abilityRage ? (u.hero ? gear.speedBoost : gear.summonSpeedBoost) : 0,
                spellRage ? ((spellRage.speedBoost ?? 0) / SPELL_SPEED_SCALE) * heroScale : 0,
                uEffects ? unitSpeedBonus(u, elapsed) : 0,
              )) *
            timeRatio *
            (uEffects ? unitSpeedScale(u, elapsed) : 1);
        }
      }
      if (info.isNative) {
        // Native rules read only the boosted damage, speed and heal: no copy of the stats row.
        const routes =
          jumpSiegeImmunity && info.isSiege
            ? (siegeRoutes ??= {
                ...native!,
                passableWalls: new Set(),
                routableBuildings: undefined,
                routeCache: undefined,
              })
            : native!;
        boostedStats.damage = damage;
        boostedStats.speed = speed;
        boostedStats.heal = heal;
        stepNativeUnit(routes, u, boostedStats, unitDt, poisonAttack === 1 ? actionDt : actionDt * poisonAttack);
        continue;
      }
      const wallPass = !!native && temporaryWallPass(native, u);
      const legacyAttack = info.legacyAttack && !u.hero;
      if (
        legacyAttack &&
        stepLegacyAttackWindup(native!, u, unitDt, poisonAttack === 1 ? actionDt : actionDt * poisonAttack, damage)
      )
        continue;
      // The legacy phase reads only these combat values, not the full display/stat row.
      legacyStats.range = base.range;
      legacyStats.rate = base.rate;
      legacyStats.heal = heal;
      legacyStats.damage = damage;
      legacyStats.speed = speed;
      const d = legacyStats;
      if (troop.healer) {
        stepHealer(b, u, d, unitDt, this.onEffect, actionDt * poisonAttack);
        continue;
      }
      // Keep stale-target cleanup, but avoid preparing defender callbacks when no fight
      // is possible. Defenders can spawn or die during this loop, so eligibility stays live.
      if (u.defenderTarget !== undefined || hasDefenderCandidates(b)) {
        let traits: DefenderFightTraits | undefined;
        let route: DefenderRoute = wallPass ? {
          ...legacyRoute,
          jumpWalls: true,
          buildings: (wallFreeRoutes ??= routeBuildings.filter((building) => building.kind !== 'wall')),
        } : legacyRoute;
        if (legacyAttack) {
          traits = {
            prefersDefenses: troop.prefersDefenses,
            prefersResources: troop.prefersResources,
            healer: troop.healer,
            wallBreaker: troop.wallBreaker,
            flying: troop.flying,
            splash: troop.splash,
            airTargets: !!(
              (b.nativeDragonWindup && u.kind === 'dragon') ||
              (b.nativeWizardWindup && u.kind === 'wizard')
            ),
            nativeBuildingAttack: (target) =>
              beginLegacyAttackWindup(native!, u, { building: target }),
          };
          route = {
            buildings: routeBuildings,
            wallTile,
            passableWalls,
            budget: repathState,
            breaches,
            enterRange: () => {
              const target = b.defenders?.find((defender) => defender.id === u.defenderTarget);
              if (target) beginLegacyAttackWindup(native!, u, { defender: target });
            },
            attackReady: () => false,
          };
        }
        if (
          stepAttackerVsDefenders(
            b,
            u,
            d,
            unitDt,
            solidBuildings,
            (target, power) => this.damage(target, power, b.elapsed, false, u.id),
            this.onEffect,
            traits,
            isTargetableLive,
            route,
          )
        )
          continue;
      }
      let target = typeof u.target === 'number' ? buildingById.get(u.target) : undefined;
      if (!target || !isTargetableLive(target)) target = undefined;
      if (!target) {
        const shared = u.squad?.focus ? buildingById.get(squadTarget(b, u) ?? -1) : undefined;
        // Min-scan instead of filter-sort over the whole building list.
        let best: (typeof b.buildings)[number] | undefined;
        let bestPreferred: (typeof b.buildings)[number] | undefined;
        let bestPreferredDist = Infinity;
        let bestDist = Infinity;
        const angry = (u.native?.angryUntil ?? 0) > elapsed && !troop.healer;
        const ux = u.x,
          uy = u.y;
        const wantsRes = troop.prefersResources && !angry;
        const wantsDef = !wantsRes && (troop.prefersDefenses || angry);
        for (let i = 0; i < scoreBuildings.length; i++) {
          const v = scoreBuildings[i];
          if (!isTargetableLive(v)) continue;
          const size = BUILDINGS[v.kind].size;
          const cap = bestDist > bestPreferredDist ? bestDist : bestPreferredDist;
          const dx = ux < v.x ? v.x - ux : ux > v.x + size ? ux - v.x - size : 0;
          if (dx >= cap) continue;
          const dy = uy < v.y ? v.y - uy : uy > v.y + size ? uy - v.y - size : 0;
          if (dy >= cap) continue;
          const dTo = Math.sqrt(dx * dx + dy * dy);
          if (dTo < bestDist) {
            bestDist = dTo;
            best = v;
          }
          const preferredMatch = wantsRes
            ? isResourceBuilding(v.kind) && v.npc !== 'goblin-castle'
            : wantsDef
              ? (activeAsDefense(b, v) && v.npc !== 'tutorial-cannon') ||
                lateActivatedDefense(b, v)
              : true;
          if (preferredMatch && dTo < bestPreferredDist) {
            bestPreferredDist = dTo;
            bestPreferred = v;
          }
        }
        target =
          (shared && isTargetableLive(shared) ? shared : undefined) ??
          (troop.wallBreaker
            ? breachTarget(u, knownBuildings, !!b.nativeSubtiles, mapSize)
            : undefined) ??
          bestPreferred ??
          best;
        if (!target) continue;
        u.target = target.id;
        u.path = [];
        u.pathAt = 0;
      }
      const distance = distanceTo(u, target);
      if (distance <= d.range) {
        u.attacking = true;
        if (legacyAttack) {
          beginLegacyAttackWindup(native!, u, { building: target });
          continue;
        }
        if (u.cooldown <= 0) {
          u.cooldown = d.rate;
          if (troop.wallBreaker) {
            this.detonate(u, d.damage + (base.deathDamage ?? 0));
            continue;
          }
          const damage =
            d.damage * (troop.prefersResources && preferredResource(b, target) ? 2 : 1);
          if (u.kind === 'dragon') {
            const size = BUILDINGS[target.kind].size;
            const aim = {
              x: Math.max(target.x, Math.min(u.x, target.x + size)),
              y: Math.max(target.y, Math.min(u.y, target.y + size)),
            };
            this.damage(target, damage, b.elapsed, false, u.id);
            damageDefenders(b, aim, damage, troop.splash ?? 0, 'ground');
            for (const other of b.buildings)
              if (
                other.id !== target.id &&
                other.hp > 0 &&
                !isTrap(other.kind) &&
                distanceTo(aim, other) <= (troop.splash ?? 0)
              )
                this.damage(other, damage, b.elapsed, false, u.id);
            this.onEffect({
              type: 'breath',
              x: u.x,
              y: u.y,
              toX: aim.x,
              toY: aim.y,
              fromAir: true,
              sourceId: u.id,
              targetId: target.id,
              targetBuilding: true,
            });
          } else if (d.range > 2 || troop.flying) {
            launchProjectile(
              b,
              {
                weapon: troop.flying ? 'bomb' : u.kind === 'wizard' ? 'fireball' : 'arrow',
                sourceId: u.id,
                targetId: target.id,
                targetBuilding: true,
                fromX: u.x,
                fromY: u.y,
                x: target.x + BUILDINGS[target.kind].size / 2,
                y: target.y + BUILDINGS[target.kind].size / 2,
                fromAir: troop.flying,
                damage,
                splash: troop.splash,
              },
              this.onEffect,
            );
          } else {
            this.damage(target, damage, b.elapsed, false, u.id);
            this.onEffect({
              type: 'hit',
              x: u.x,
              y: u.y,
              toX: target.x + BUILDINGS[target.kind].size / 2,
              toY: target.y + BUILDINGS[target.kind].size / 2,
              sourceId: u.id,
              targetId: target.id,
              targetBuilding: true,
            });
          }
        }
        continue;
      }
      if (troop.flying || troop.wallJumper || wallPass) {
        // Flying and wall-jumping units move directly while retaining their target layer.
        const cx = Math.max(target.x, Math.min(u.x, target.x + BUILDINGS[target.kind].size)),
          cy = Math.max(target.y, Math.min(u.y, target.y + BUILDINGS[target.kind].size));
        const dx = cx - u.x,
          dy = cy - u.y,
          len = distance2D(dx, dy) || 1,
          move = Math.min(d.speed * unitDt, len);
        u.x += (dx / len) * move;
        u.y += (dy / len) * move;
        continue;
      }
      if (!u.path.length || u.pathAt <= 0) {
        // Per-tick A* budget: defer overflow to the next tick instead of spiking.
        if (repathState.count >= repathState.limit) {
          u.pathAt = Math.min(Math.max(u.pathAt, 0.05), 0.15);
        } else {
          repathState.count++;
          u.path = findPath(
            u,
            target,
            routeBuildings,
            d.range,
            !!b.nativeSubtiles,
            breaches,
            false,
            battleMapSize(b),
          );
          u.pathAt = 1.5;
        }
      }
      const next = u.path[0];
      if (next) {
        const hit = wallTile.get(Math.floor(next.y) * battleMapSize(b) + Math.floor(next.x));
        const wall = hit && hit.hp > 0 && !passableWalls?.has(hit.id) ? hit : undefined;
        if (wall && distanceTo(u, wall) <= d.range) {
          u.attacking = true;
          if (legacyAttack) {
            beginLegacyAttackWindup(native!, u, { building: wall });
            continue;
          }
          if (u.cooldown <= 0) {
            u.cooldown = d.rate;
            if (troop.wallBreaker) {
              this.detonate(u, d.damage + (base.deathDamage ?? 0));
              continue;
            }
            if (d.range > 2)
              launchProjectile(
                b,
                {
                  weapon: u.kind === 'wizard' ? 'fireball' : 'arrow',
                  sourceId: u.id,
                  targetId: wall.id,
                  targetBuilding: true,
                  fromX: u.x,
                  fromY: u.y,
                  x: wall.x + 0.5,
                  y: wall.y + 0.5,
                  damage: d.damage,
                },
                this.onEffect,
              );
            else {
              this.damage(wall, d.damage);
              this.onEffect({ type: 'hit', x: wall.x + 0.5, y: wall.y + 0.5 });
            }
          }
          continue;
        }
        if (b.nativeSubtiles) {
          // Half-tile waypoints: carry unused travel past each one, stopping before a wall.
          let travel = d.speed * unitDt;
          while (travel > 0 && u.path.length) {
            const point = u.path[0];
            const walledTile = wallTile.get(
              Math.floor(point.y) * battleMapSize(b) + Math.floor(point.x),
            );
            const walled = !!walledTile && walledTile.hp > 0;
            if (point !== next && walled) break;
            // Crowd separation can push a unit past a half-tile waypoint. Walking back to it
            // stalls whole crowds, so a non-wall waypoint the unit already passed along the
            // following leg is dropped while the unit stays within half a sub-tile of that leg.
            const after = u.path[1];
            if (after && !walled) {
              const lx = after.x - point.x,
                ly = after.y - point.y,
                leg = distance2D(lx, ly) || 1,
                ahead = ((u.x - point.x) * lx + (u.y - point.y) * ly) / leg,
                aside = Math.abs((u.x - point.x) * ly - (u.y - point.y) * lx) / leg;
              if (ahead > 0 && aside <= 0.25) {
                u.path.shift();
                continue;
              }
            }
            const dx = point.x - u.x,
              dy = point.y - u.y,
              len = distance2D(dx, dy);
            if (len <= travel) {
              u.x = point.x;
              u.y = point.y;
              u.path.shift();
              travel -= len;
            } else {
              u.x += (dx / len) * travel;
              u.y += (dy / len) * travel;
              travel = 0;
            }
          }
          continue;
        }
        const dx = next.x - u.x,
          dy = next.y - u.y,
          len = distance2D(dx, dy),
          move = d.speed * unitDt;
        if (len <= move) {
          u.x = next.x;
          u.y = next.y;
          u.path.shift();
        } else {
          u.x += (dx / len) * move;
          u.y += (dy / len) * move;
        }
      }
    }
    separateUnits(
      b.units,
      solidBuildings,
      !!b.nativeSubtiles,
      b.separationCap ? SEPARATION_TILES_PER_SECOND * dt : undefined,
      battleMapSize(b),
    );
    stepJellyAttachments(b);
    if (revealTeslas(b, this.onEffect, (u) => this.teslaDiverts(b, u))) this.changed();
    // A sprung trap only restyles itself and the HUD's live counters: a passive change, so
    // the scene skips the full building restyle (and the HUD its rebuild) a busy battle
    // would otherwise pay several times a second.
    if (stepTraps(b, dt, this.onEffect)) this.changed(true);
    this.stepLate('traps', dt);
    stepMortarShells(b, this.onEffect);
    stepInfernos(b, dt);
    // Unit visibility is fixed for the defense phase (only hp changes below).
    let hiddenUnits: Set<number> | undefined;
    let defPoolsBuilt = false;
    const defAllUnits = this.defAllUnitsScratch;
    const defGroundUnits = this.defGroundUnitsScratch;
    const defAirUnits = this.defAirUnitsScratch;
    defAllUnits.length = 0;
    defGroundUnits.length = 0;
    defAirUnits.length = 0;
    for (let i = 0; i < b.units.length; i++) {
      const u = b.units[i];
      if (u.hp > 0 && untargetable(b, u)) (hiddenUnits ??= new Set()).add(u.id);
    }
    let defenseUnitSynced = false;
    const defenseUnitLookup = (id: number) => {
      if (!defenseUnitSynced) {
        defenseUnitSynced = true;
        const units = b.units;
        if (layout.defenseUnitMapUnits !== units || layout.defenseUnitMapLen > units.length) {
          layout.defenseUnitMap.clear();
          layout.defenseUnitMapUnits = units;
          layout.defenseUnitMapLen = 0;
          layout.defenseUnitMapDuplicate = false;
        }
        if (!layout.defenseUnitMapDuplicate && layout.defenseUnitMapLen < units.length) {
          const map = layout.defenseUnitMap;
          for (let i = layout.defenseUnitMapLen; i < units.length; i++) {
            const u = units[i];
            if (map.has(u.id)) {
              layout.defenseUnitMapDuplicate = true;
              break;
            }
            map.set(u.id, u);
          }
          layout.defenseUnitMapLen = units.length;
        }
      }
      return layout.defenseUnitMapDuplicate ? undefined : layout.defenseUnitMap.get(id);
    };
    const armedDefenses = layout.armedDefenses;
    for (let ti = 0; ti < armedDefenses.length; ti++) {
      const tower = armedDefenses[ti];
      if (defenses && nativeDefense(b, tower)) {
        stepNativeDefense(defenses, tower, dt);
        continue;
      }
      const d = BUILDINGS[tower.kind];
      // Walls, storage and other unarmed buildings need no attack/status calculations.
      // Native weapons (including armed Huts and Town Halls) were handled above.
      if (!d.damage) continue;
      const canAct = b.nativeRoster
        ? tower.hp > 0 && !concealedTesla(b, tower) && !buildingImmune(b, tower)
        : targetableBuilding(b, tower);
      // Version 51: a Rage Spell Tower boosts damage; frost and chill slow the attack clock.
      // One engine boosts a tower, never both: the native rules own a version 51 home defense,
      // and the late campaign families keep their own defensive Rage.
      const nativeBoost = b.nativeRoster && !b.late ? buildingDamageScale(b, tower, b.elapsed) : 1;
      // Supercharged DPS (client mini levels) exists only in version 51 battles.
      const charged = b.nativeRoster ? superchargeBonus(tower.kind, tower.supercharge).dps : 0;
      const tempo = b.nativeRoster ? 1 / buildingAttackIntervalScale(b, tower, b.elapsed) : 1;
      if (tower.kind === 'archertower' && b.archerTowerWindups) {
        stepArcherTower(
          b,
          tower,
          dt,
          canAct && presentBuilding(b, tower),
          defenseDamage(tower.kind, tower.level) *
            (b.practice || b.catalog === 'goblin-v1' ? 1 : CAMPAIGN_LAYOUTS[b.index].defense) *
            // Defensive Rage (version 44 late campaign only; exactly one otherwise).
            (b.late ? lateDefenseBoost(b, tower).damage : 1) *
            nativeBoost,
          this.onEffect,
        );
        continue;
      }
      if (!canAct || !presentBuilding(b, tower) || tower.constructing || tower.upgradeEnd) continue;
      const activeDt =
        Math.min(dt, Math.max(0, b.elapsed - (b.defenseStuns[tower.id] ?? 0))) * tempo;
      if (activeDt <= 0) continue;
      if (tower.kind === 'xbow') {
        stepXbow(
          b,
          tower,
          activeDt,
          (defenseDamage(tower.kind, tower.level) + charged * 0.128) *
            (b.practice || b.catalog === 'goblin-v1' ? 1 : CAMPAIGN_LAYOUTS[b.index].defense) *
            (b.late ? lateDefenseBoost(b, tower).damage : 1) *
            nativeBoost,
          this.onEffect,
        );
        continue;
      }
      const cooling = tower.cooldown > 0;
      // Defensive Rage from late campaign Spell Towers; exactly one without an active cast.
      const boost = b.late ? lateDefenseBoost(b, tower) : NO_LATE_BOOST;
      tower.cooldown -= boost.rate === 1 ? activeDt : activeDt * boost.rate;
      if (tower.cooldown > 0) continue;
      const cx = tower.x + d.size / 2,
        cy = tower.y + d.size / 2;
      const range = d.range!;
      const minRange = d.minRange ?? 0;
      const stickyId = b.defenseTargets[tower.id];
      let target: Unit | undefined;
      // O(1) sticky target check: skips scanning all units whenever the held target stays valid.
      if (stickyId !== undefined) {
        const held = defenseUnitLookup(stickyId);
        if (
          held &&
          held.hp > 0 &&
          !hiddenUnits?.has(held.id) &&
          canTarget(d.targets, held.kind)
        ) {
          const dx = held.x - cx,
            dy = held.y - cy;
          if (dx <= range && dx >= -range && dy <= range && dy >= -range) {
            const dist = distance2D(dx, dy);
            if (dist <= range && dist >= minRange) target = held;
          }
        }
      }
      if (!target) {
        if (!defPoolsBuilt) {
          defPoolsBuilt = true;
          const allUnits = b.units;
          for (let i = 0; i < allUnits.length; i++) {
            const u = allUnits[i];
            if (u.hp <= 0 || hiddenUnits?.has(u.id)) continue;
            defAllUnits.push(u);
            if (u.kind === 'totem') {
              defGroundUnits.push(u);
              defAirUnits.push(u);
            } else if (TROOPS[u.kind].flying) {
              defAirUnits.push(u);
            } else {
              defGroundUnits.push(u);
            }
          }
        }
        // Min-scan over pre-filtered living targetable units of the matching layer.
        let sticky: Unit | undefined;
        let best: Unit | undefined;
        let bestDist = Infinity;
        const units =
          d.targets === 'ground'
            ? defGroundUnits
            : d.targets === 'air'
              ? defAirUnits
              : defAllUnits;
        for (let i = 0; i < units.length; i++) {
          const u = units[i];
          if (u.hp <= 0) continue;
          const dx = u.x - cx;
          if (dx > range || dx < -range) continue;
          const dy = u.y - cy;
          if (dy > range || dy < -range) continue;
          const dist = distance2D(dx, dy);
          if (dist > range || dist < minRange) continue;
          if (u.id === stickyId) sticky = u;
          if (best === undefined || dist < bestDist || (dist === bestDist && u.id < best.id)) {
            best = u;
            bestDist = dist;
          }
        }
        target = sticky ?? best;
      }
      if (target) {
        b.defenseTargets[tower.id] = target.id;
        // Carry the fraction of a frame past the deadline, so sustained fire
        // does not lose time every shot. Idle towers never accumulate a burst.
        tower.cooldown = Math.max(0, d.rate! + (cooling ? tower.cooldown : 0));
        const basePower =
          tower.npc === 'tutorial-cannon'
            ? TUTORIAL_CANNON_DAMAGE
            : (defenseDamage(tower.kind, tower.level) + charged * d.rate!) *
              (b.practice || b.catalog === 'goblin-v1' ? 1 : CAMPAIGN_LAYOUTS[b.index].defense) *
              nativeBoost;
        const power = boost.damage === 1 ? basePower : basePower * boost.damage;
        if (tower.kind === 'tesla') {
          hurtUnit(b, target, power, b.elapsed, b.nativeRevengeDeck ? tower.id : undefined);
          recordTeslaShot(b, tower, target);
          this.onEffect({
            type: 'tesla-zap',
            sourceId: tower.id,
            targetId: target.id,
            x: cx,
            y: cy,
            toX: target.x,
            toY: target.y,
            toAir: TROOPS[target.kind].flying,
          });
          continue;
        }
        if (tower.kind === 'mortar') {
          launchMortarShell(b, tower, target, power, this.onEffect);
          continue;
        }
        const projectile = launchProjectile(
          b,
          {
            fromX: cx,
            fromY: cy,
            x: target.x,
            y: target.y,
            damage: power,
            splash: d.splash,
            toAir: TROOPS[target.kind].flying,
            weapon:
              tower.kind === 'bombtower'
                ? 'towerbomb'
                : tower.kind === 'airdefense'
                  ? 'rocket'
                  : tower.kind === 'archertower'
                    ? 'arrow'
                    : tower.kind === 'wizardtower'
                      ? 'arcane'
                      : 'cannonball',
            ...(tower.kind === 'cannon' && !tower.npc && !b.legacyCannonFlight
              ? { variant: tower.level }
              : {}),
            ...(tower.kind === 'archertower' && b.nativeArcherTowers
              ? { variant: tower.level }
              : {}),
            ...(tower.kind === 'wizardtower'
              ? { variant: wizardTowerProjectileTier(tower.level) }
              : {}),
            sourceId: tower.id,
            targetId: target.id,
            targetBuilding: false,
          },
          this.onEffect,
        );
        if (tower.kind === 'archertower' && b.nativeArcherTowers)
          recordArcherTowerShot(b, tower, projectile);
        if (tower.kind === 'cannon' && !tower.npc) recordCannonShot(b, tower, projectile);
        if (tower.kind === 'bombtower') recordBombTowerShot(b, tower, projectile);
        if (tower.kind === 'wizardtower') recordWizardTowerShot(b, tower, projectile);
      }
    }
    defAllUnits.length = 0;
    defGroundUnits.length = 0;
    defAirUnits.length = 0;
    this.stepLate('defenses', dt);
    if (native) stepPiercingShots(native);
    if (native && b.nativeHeroes) {
      const heroes = b.nativeHeroes;
      const heroTownhall = b.townhall ?? this.townhallLevel;
      let heroAbilityCtx:
        | (NativeTroopContext & {
            spawn: (
              k: string,
              level: number,
              x: number,
              y: number,
              at: number,
              owner?: number,
            ) => Unit;
          })
        | undefined;
      for (let i = 0; i < heroes.length; i++) {
        const hero = heroes[i];
        const unit = findUnitById(b, hero.unitId);
        if (!unit) continue;
        // A knocked-out hero fires its ability automatically (SimulatePlayerInputOnDeath).
        if (!b.manualHeroAbilities && unit.hp <= 0 && !unit.spent && heroAbilityReady(hero, b.elapsed))
          this.activateNativeHeroAbility(hero.kind, true);
        if (unit.hp <= 0 && hero.jellyBrainwashUntil !== undefined) {
          hero.jellyBrainwashUntil = 0;
          updateJellyAttachment(b, hero, unit);
        }
        hatchPhoenix(native, hero, unit);
        ragePetAfterHeroDeath(b, hero, unit);
        // Waves stop when the hero falls; the automatic activation above still fires once.
        if (unit.hp > 0) {
          heroAbilityCtx ??= {
            ...native,
            spawn: (k, level, x, y, at, owner) =>
              spawnNativeUnit(native, k as UnitKind, level, x, y, at, owner),
          };
          stepHeroAbilities(heroAbilityCtx, hero, unit, heroTownhall);
        }
      }
    }
    if (!b.manualHeroAbilities && b.hero && !b.hero.abilityUsed) {
      const king = b.units.find((u) => u.hero);
      if (king && !king.spent && king.hp <= 0) this.activateHeroAbility(true);
    }
    let anyRecalled = false;
    for (let i = 0; i < b.units.length; i++) {
      const u = b.units[i];
      if (native && u.native?.recalled) anyRecalled = true;
      if (u.hp > 0) continue;
      u.defeatedAt ??= elapsed;
      // Nothing routes a fallen unit (a revived hero gets a fresh path), so its waypoints only
      // weighed down every keyframe clone and save of the battle.
      if (b.dropFallenPaths && u.path.length) u.path = [];
      if (u.spent) continue;
      u.spent = true;
      if (native && b.siegeCargo?.carrierId === u.id && !b.siegeCargo.released) {
        const { troops } = b.siegeCargo;
        b.siegeCargo.released = true;
        for (const { kind, level, count } of troops)
          for (let j = 0; j < count; j++) spawnNativeUnit(native, kind, level, u.x, u.y, elapsed);
      }
      if (native && (kindCache![u.kind]?.isNative ?? nativeBehavior(b, u.kind))) {
        resolveNativeDeath(native, u);
        continue;
      }
      const troop = this.unitStats(u);
      if (!troop.deathDamage) continue;
      if (troop.wallBreaker) {
        this.detonate(u, troop.deathDamage);
        continue;
      }
      this.onEffect({
        type: 'blast',
        x: u.x,
        y: u.y,
        radius: troop.deathRadius,
      });
      for (const v of b.buildings)
        if (v.hp > 0 && distanceTo(u, v) <= (troop.deathRadius ?? 1.5))
          this.damage(v, troop.deathDamage);
      damageDefenders(b, u, troop.deathDamage, troop.deathRadius ?? 1.5);
    }
    if (anyRecalled) b.units = b.units.filter((u) => !u.native?.recalled);
    this.refreshBattleScore(layout);
    const stalled = b.stalledSupportEnds ? this.trackBattleProgress(b, layout) : false;
    if (this.pendingWave || (this.demo && b.nativeSpells?.some(cast => !cast.ended))) return;
    let battleOver = b.destruction === 100 || (timedBattle(b) && b.elapsed >= BATTLE_SECONDS);
    if (!battleOver) {
      // Short-circuit on the common case (at least one living fighting unit) with zero allocations
      // before inspecting projectiles, deathBombs, spells, or remaining reserves.
      let hasFighter = false;
      const units = b.units;
      for (let i = 0; i < units.length; i++) {
        const u = units[i];
        if (u.hp > 0 && !this.supportOnly(b, u.kind) && !(stalled && summonedUnit(u))) {
          hasFighter = true;
          break;
        }
      }
      if (
        !hasFighter &&
        !b.shells.length &&
        !b.projectiles?.some(
          (p) => p.native?.troopLauncher || (p.weapon !== 'healing' && !p.native?.healing),
        ) &&
        !Object.values(b.deathBombs ?? {}).some((bomb) => !bomb.resolved && !bomb.cancelled) &&
        !lateCampaignPending(b) &&
        !b.nativeDeaths?.some((blast) => !blast.resolved) &&
        !b.nativeChains?.length &&
        !b.nativeElectromiteArcs?.length &&
        !b.nativeElectroDragonArcs?.length &&
        !b.nativeSuperWizardBranches?.length &&
        !b.nativeArcherShots?.some((s) => s.travelled < s.length - 1e-9) &&
        !b.nativeRollingLogs?.some((s) => s.travelled < s.length - 1e-9) &&
        !b.nativeGiantArrows?.some((s) => s.travelled < s.length - 1e-9) &&
        !b.nativeDarkOrbs?.some((s) => s.travelled < s.length - 1e-9) &&
        !b.nativeSeekingShieldCasts?.some((cast) => !cast.released) &&
        !b.nativePendingSpawns?.length &&
        !b.squadArrivals?.length && !hasSquads(b.remaining) &&
        !Object.values(b.recalledSplits ?? {}).some((stock) => stock.length > 0) &&
        !b.nativeSpells?.some((cast) => nativeSpellCanStillFight(cast, b)) &&
        !TROOP_KEYS.some(
          (k) => b.remaining[k] > 0 && !(isSiege(k) && b.siegeDeployed) && !this.supportOnly(b, k),
        ) &&
        !b.spells.lightning &&
        !(b.nativeRoster && FIGHTING_SPELLS.some((k) => (b.spells[k] ?? 0) > 0)) &&
        !(b.hero && b.hero.unitId === null) &&
        !b.nativeHeroes?.some((hero) => hero.unitId === null)
      )
        battleOver = true;
    }
    if (battleOver) this.finishBattle();
  }
  /**
   * Version 54 stall clock: remembers when any building (walls and traps aside) or defender
   * last lost hit points. True once that is STALLED_BATTLE_SECONDS ago.
   */
  private trackBattleProgress(b: Battle, layout = this.buildingLayout(b)) {
    let hp = 0;
    const score = layout.scoreBuildings;
    for (let i = 0; i < score.length; i++) hp += Math.max(0, score[i].hp);
    const defenders = b.defenders;
    if (defenders) for (let i = 0; i < defenders.length; i++) hp += Math.max(0, defenders[i].hp);
    if (b.progressHp === undefined || hp < b.progressHp) b.progressAt = b.elapsed;
    b.progressHp = hp;
    return b.elapsed - (b.progressAt ?? 0) >= STALLED_BATTLE_SECONDS;
  }
  /** Late campaign families run at fixed points in each simulation step. */
  private stepLate(phase: LatePhase, dt: number) {
    const battle = this.battle;
    if (!battle?.late) return;
    stepLateCampaign({
      battle,
      dt,
      phase,
      effect: this.onEffect,
      damageBuilding: (target, power, at) => this.damage(target, power, at),
    });
  }
  /** Recompute destruction, stars and loot from the buildings' current health. */
  refreshBattleScore(layout?: ReturnType<GameModel['buildingLayout']>) {
    const b = this.battle!;
    const resolvedLayout = layout ?? this.buildingLayout(b);
    const score = resolvedLayout.scoreBuildings;
    const total = score.length;
    let dead = 0;
    let townHallDead = false;
    for (let i = 0; i < total; i++) {
      const v = score[i];
      if (v.hp <= 0) {
        dead++;
        if (v.kind === 'townhall') townHallDead = true;
      }
    }
    // Scale the integer count first so an exact percentage cannot round below itself.
    b.destruction = total
      ? Math.floor(b.exactCampaignDestruction ? (dead * 100) / total : (dead / total) * 100)
      : 100;
    b.stars = Number(b.destruction >= 50) + Number(townHallDead) + Number(b.destruction === 100);
    if (
      this.recordBattles &&
      b.ladder &&
      b.started &&
      b.elapsed < STARTER_TIMED_STARS_SECONDS &&
      b.stars > (b.timedStarterStars ?? 0)
    )
      b.timedStarterStars = b.stars;
    if (revealTeslas(b, this.onEffect, (u) => this.teslaDiverts(b, u))) this.changed();
    if (b.practice) {
      b.loot = { gold: 0, elixir: 0 };
      return;
    }
    // Each resource building pays out as it is damaged. Storages hold four
    // shares, collectors one, and the Town Hall two of each resource.
    const available = b.availableLoot ?? campaignResources(campaignStage(b.index, b.catalog));
    const lootBuildings = resolvedLayout.lootBuildings;
    const goblin = b.catalog === 'goblin-v1';
    for (const resource of campaignResourceKeys(available)) {
      const storage =
        resource === 'gold'
          ? 'goldstorage'
          : resource === 'elixir'
            ? 'elixirstorage'
            : 'darkstorage';
      const producer =
        resource === 'gold' ? 'goldmine' : resource === 'elixir' ? 'collector' : 'darkdrill';
      let weightTotal = 0;
      let weightTaken = 0;
      for (let i = 0; i < lootBuildings.length; i++) {
        const v = lootBuildings[i];
        const w = goblin
          ? v.kind === 'townhall' || v.kind === storage
            ? 1
            : 0
          : v.kind === 'townhall'
            ? 2
            : v.kind === storage
              ? 4
              : v.kind === producer
                ? 1
                : 0;
        if (!w) continue;
        weightTotal += w;
        weightTaken += w * (1 - Math.max(0, lateLootHitpoints(b, v)) / v.maxHp);
      }
      const taken = weightTotal ? weightTaken / weightTotal : dead / Math.max(1, total);
      const removed = Math.floor(
        campaignAmount(available, resource) * Math.min(1, Math.max(0, taken)),
      );
      b.lootTaken ??= { gold: 0, elixir: 0 };
      b.lootTaken[resource] = removed;
      b.loot[resource] = Math.min(removed, b.lootRoom?.[resource] ?? Infinity);
    }
  }
  private detonate(u: Unit, power: number) {
    u.hp = 0;
    u.spent = true;
    const radius = TROOPS[u.kind].deathRadius ?? 1.6;
    this.onEffect({ type: 'blast', x: u.x, y: u.y, radius });
    if (this.battle) damageDefenders(this.battle, u, power, radius);
    for (const building of this.battle?.buildings ?? [])
      if (building.hp > 0 && distanceTo(u, building) <= radius)
        this.damage(building, power * (building.kind === 'wall' ? 40 : 1));
  }
  damage(b: Building, n: number, at = this.battle?.elapsed ?? 0, spell = false, sourceId?: number) {
    if (b.hp <= 0 || isTrap(b.kind)) return;
    const battle = this.battle;
    if (battle) {
      if (b.kind === 'tesla' && concealedTesla(battle, b)) return;
      if (battle.buildingEffects && buildingImmune(battle, b, at)) return;
      if (battle.nativeRoster && n > 0) noteBuildingDamage(battle, b, at, spell);
    }
    b.hp -= n;
    if (b.kind === 'spikytower' && n > 0 && !spell && sourceId !== undefined && this.battle)
      counterSpike(this.battle, b, sourceId, at, this.onEffect);
    if (b.hp > 0) return;
    b.hp = 0;
    notifySubtileBuildingsChanged();
    const kind = b.kind;
    if (battle) {
      if (kind === 'archertower' && battle.nativeArcherTowers)
        (battle.archerTowerDestructions ??= {})[b.id] ??= {
          at,
          x: b.x + 1.5,
          y: b.y + 1.5,
          level: b.level,
        };
      if (kind === 'darkdrill' && battle.drillDestructions)
        battle.drillDestructions[b.id] ??= { at, x: b.x + 1.5, y: b.y + 1.5, level: b.level };
      if (kind === 'darkstorage' && !b.npc) (battle.darkStorageDestroyedAt ??= {})[b.id] = at;
      const tesla = kind === 'tesla' ? battle.teslas?.[b.id] : undefined;
      if (tesla) tesla.destroyedAt = at;
      if (battle.late)
        lateBuildingDestroyed(
          {
            battle,
            dt: 0,
            phase: 'defenses',
            effect: this.onEffect,
            damageBuilding: (target, power, time) => this.damage(target, power, time),
          },
          b,
          at,
        );
      if (kind === 'wizardtower') recordWizardTowerDestroyed(battle, b, at);
      if (kind === 'airsweeper') recordSweeperDestroyed(battle, b, at);
      if (kind === 'mortar') recordMortarDestroyed(battle, b, at);
      if (kind === 'cannon' && !b.npc) recordCannonDestroyed(battle, b, at);
      if (kind === 'bombtower') {
        recordBombTowerDestroyed(battle, b, at);
        primeDeathBomb(
          battle,
          b,
          bombTowerDeathDamage(b.level) *
            (battle.practice || battle.catalog === 'goblin-v1'
              ? 1
              : CAMPAIGN_LAYOUTS[battle.index].defense),
          at,
        );
      }
    }
    const size = BUILDINGS[kind].size;
    this.onEffect({
      type: 'destroy',
      ...(kind === 'archertower' && battle?.nativeArcherTowers ? { sourceId: b.id } : {}),
      ...(kind === 'darkdrill' && battle?.drillDestructions ? { sourceId: b.id } : {}),
      ...(kind === 'darkstorage' && !b.npc ? { sourceId: b.id } : {}),
      ...(kind === 'bombtower' ? { sourceId: b.id, weapon: 'towerbomb' as const } : {}),
      ...(kind === 'wizardtower' ? { sourceId: b.id, weapon: 'arcane' as const } : {}),
      ...(kind === 'airsweeper' || kind === 'mortar' || (kind === 'cannon' && !b.npc)
        ? { sourceId: b.id }
        : {}),
      x: b.x + size / 2,
      y: b.y + size / 2,
      major: kind === 'townhall',
    });
    // Selective re-path for large battles only; small battles keep the
    // original mass invalidation so historical hashes are unchanged. Large
    // battles skip unaffected units (their recomputed route would usually
    // match) and rely on the per-tick A* budget to spread genuine spikes.
    if (battle) {
      const units = battle.units;
      if (units.length > 100) {
        const x0 = b.x - 1;
        const y0 = b.y - 1;
        const x1 = b.x + size + 1;
        const y1 = b.y + size + 1;
        for (let i = 0; i < units.length; i++) {
          const u = units[i];
          if (TROOPS[u.kind].flying) continue;
          if (u.target !== b.id && u.defenderTarget === undefined) {
            const path = u.path;
            let crosses = false;
            if (path) {
              for (let pi = 0; pi < path.length; pi++) {
                const p = path[pi];
                if (p.x >= x0 && p.x < x1 && p.y >= y0 && p.y < y1) {
                  crosses = true;
                  break;
                }
              }
            }
            if (!crosses) continue;
          }
          u.pathAt = 0;
        }
      } else {
        for (let i = 0; i < units.length; i++) {
          units[i].pathAt = 0;
        }
      }
    }
  }
  /** Share capacities within one live read or settlement. Storage can change between reads. */
  battleLootCaps() {
    const b = this.battle;
    if (!b || b.result || !this.recordBattles || b.practice || this.replay) return;
    if (b.loot.gold || b.loot.elixir || b.loot.dark) return this.resourceCaps();
  }
  /** If combat ended at this score, the exact raid payout. Reading does not settle or mutate it. */
  battleSettlementQuote(caps = this.battleLootCaps()): BattleResult | null {
    const b = this.battle;
    if (!b) return null;
    if (b.finished && b.result)
      return { ...b.result, ...(b.result.lostLoot ? { lostLoot: { ...b.result.lostLoot } } : {}) };
    // Playback runners reproduce the recording without applying another village's storages.
    const kept = (kind: 'gold' | 'elixir' | 'dark') =>
      !this.recordBattles || this.replay
        ? campaignAmount(b.loot, kind)
        : b.practice
          ? 0
          : caps ? Math.max(0, Math.min(campaignAmount(b.loot, kind), caps[kind] - this.state[kind])) : 0;
    const gold = kept('gold'),
      elixir = kept('elixir'),
      dark = kept('dark');
    const lost = {
      gold: Math.max(0, (b.lootTaken?.gold ?? 0) - gold),
      elixir: Math.max(0, (b.lootTaken?.elixir ?? 0) - elixir),
      ...(b.loot.dark !== undefined ? { dark: Math.max(0, (b.lootTaken?.dark ?? 0) - dark) } : {}),
    };
    const stake = b.ladder ? ladderTrophies(b.ladder, b.stars) : 0;
    const trophies = this.recordBattles
      ? Math.max(0, this.state.trophies + stake) - this.state.trophies
      : stake;
    return {
      gold,
      elixir,
      ...(b.loot.dark !== undefined ? { dark } : {}),
      ...(lost.gold || lost.elixir || lost.dark ? { lostLoot: lost } : {}),
      trophies,
      stars: b.stars,
      destruction: b.destruction,
    };
  }
  finishBattle() {
    if (this.replay) return;
    const b = this.battle;
    if (!b || b.finished) return;
    this.recordAction({ type: 'end' });
    this.refreshBattleScore();
    const caps = this.battleLootCaps();
    const quote = this.battleSettlementQuote(caps)!;
    b.finished = true;
    this.practiceGuide = null;
    b.projectiles = [];
    b.shells = [];
    for (const bomb of Object.values(b.deathBombs ?? {})) if (!bomb.resolved) bomb.cancelled = true;
    if (!this.recordBattles || b.trial) {
      b.result = quote;
      this.changed();
      return;
    }
    if (b.started && b.usesMorsel && this.state.morsels) {
      const snack = this.state.morsels;
      if (--snack.battles === 0 && !snack.autoAt.length) delete this.state.morsels;
    }
    const leagueReward = this.quoteLeagueReward(quote, caps);
    const drops: SnackDrop[] = [];
    if (b.started || b.stars) {
      for (const id of [b.bake, b.pancakes ? 'power-pancakes' as const : undefined]) {
        const timer = id && this.state.snacks?.[id];
        if (timer?.uses && !--timer.uses) delete timer.uses;
      }
    }
    if (leagueReward) for (const {kind, received} of leagueReward.rows) this.state[kind] += received;
    const trophiesBefore = this.state.trophies,
      bonus = this.battleStarBonus;
    let campaign: BattleReceipt['campaign'],
      deposit: StarBonusDeposit | undefined,
      xp = 0;
    if (!b.practice && !b.fixedArmy) {
      // A battle using an older roster may omit newly introduced troop keys.
      this.state.lastArmy = { ...emptyArmy(), ...b.carriedArmy };
      this.state.lastSpells = { ...emptySpells(), ...b.carried };
    }
    this.state.gold += quote.gold;
    this.state.elixir += quote.elixir;
    this.state.dark += quote.dark ?? 0;
    if (b.ladder) this.state.trophies += quote.trophies;
    if (!b.practice && !b.ladder) {
      if (b.catalog === 'goblin-v1') this.state.nativeCampaign ??= freshNativeCampaign();
      else this.state.campaignLoot ??= freshCampaignLoot();
      const remaining =
        b.catalog === 'goblin-v1'
          ? this.state.nativeCampaign!.remaining[b.index]
          : this.state.campaignLoot!.remaining[b.index];
      for (const k of campaignResourceKeys(b.loot))
        remaining[k] = Math.max(0, (remaining[k] ?? 0) - (b.lootTaken?.[k] ?? 0));
      const stars = b.catalog === 'goblin-v1' ? this.state.nativeCampaign!.stars : this.state.stars;
      const bestBefore = stars[b.index] ?? 0;
      stars[b.index] = Math.max(bestBefore, b.stars);
      campaign = {
        bestBefore,
        bestAfter: stars[b.index],
        remaining: campaignResources(remaining, campaignResourceKeys(b.loot).includes('dark')),
      };
    }
    if (!b.practice) {
      this.state.stats.raids++;
      if (b.stars > 0) this.state.stats.wins = (this.state.stats.wins ?? 0) + 1;
      this.state.stats.destroyed += b.buildings.filter(
        (v) => v.hp <= 0 && v.kind !== 'wall' && !isTrap(v.kind),
      ).length;
      // The original pays experience for the Town Hall alone: one point per level destroyed.
      const hall = b.buildings.find((v) => v.kind === 'townhall' && v.hp <= 0);
      if (hall) {
        xp = hall.level;
        this.gainXp(xp);
      }
      this.countAchievements('loot', (a) => b.lootTaken?.[LOOT_RESOURCES[a.data!]] ?? 0);
      // Ladder matches stand in for the original's multiplayer battles.
      if (b.ladder) {
        if (b.stars > 0) this.countAchievements('win_pvp_attack');
        const ruins = b.buildings.filter((v) => v.hp <= 0 && !isTrap(v.kind));
        this.countAchievements('destroy', (a) => ruins.filter((v) => destroyCounts(a, v)).length);
        const best = achievementById('victory_points');
        if (best) {
          const counts = (this.state.achievements ??= emptyAchievements()).counts;
          // An older save may have a current trophy total but no recorded peak.
          counts[best.id] = Math.max(counts[best.id] ?? 0, trophiesBefore, this.state.trophies);
        }
      }
      if (b.catalog === 'goblin-v1')
        this.countAchievements('slay', (a) =>
          (b.defenders ?? []).some((d) => d.kind === SLAIN_KINDS[a.data!] && d.hp <= 0) &&
          !(this.state.achievements?.counts[a.id] ?? 0)
            ? 1
            : 0,
        );
      // Only Ladder attacks contribute. Overflow remains available for the next cycle.
      if (bonus?.earned) {
        const cycle = (this.state.starBonus ??= emptyStarBonus());
        cycle.stars = bonus.total;
        if (bonus.auto) {
          deposit = this.starBonusDeposit;
          this.bankStarBonus(deposit, drops);
        } else this.awardSmallPack(cycle, drops);
      }
    }
    b.result = quote;
    const deployed = emptyArmy(),
      spells = emptySpells();
    for (const k of TROOP_KEYS) deployed[k] = deployedCount(b, k);
    for (const k of SQUAD_KEYS) if (b.carriedArmy[k]) deployed[k] = b.carriedArmy[k]! - (b.remaining[k] ?? 0);
    for (const k of SPELL_KEYS) spells[k] = castCount(b, k);
    const levels = deployedLevels({deployed,spells}, b);
    if (!b.practice) this.starterBattle(b, deployed, spells);
    const recordId = this.state.nextId++;
    this.battleReceipts.set(b, {
      recordId,
      at: this.clock,
      trophiesBefore,
      trophiesAfter: this.state.trophies,
      ...(leagueReward ? {leagueReward} : {}),
      ...(drops.length ? {drops} : {}),
      xp,
      ...(campaign ? { campaign } : {}),
      ...(bonus
        ? {
            bonus: {
              locked: bonus.locked,
              before: bonus.before,
              earned: bonus.earned,
              after: this.starBonus.stars,
              readyAt: this.starBonus.readyAt,
              ...(deposit ? { deposit } : {}),
            },
          }
        : {}),
    });
    const practiceCargo = this.battleCargoSetups.get(b);
    this.state.raidLog = [
      {
        id: recordId,
        at: this.clock,
        ...(b.catalog ? { catalog: b.catalog } : {}),
        index: b.index,
        practice: b.practice,
        ...(practiceCargo ? { practiceCargo: structuredClone(practiceCargo) } : {}),
        ...(b.ladder ? { ladder: { ...b.ladder } } : {}),
        duration: b.elapsed,
        ...(this.recordingLimitReached ? { replayUnavailable: 'limit' as const } : {}),
        result: { ...b.result },
        ...(leagueReward ? { leagueReward: structuredClone(leagueReward) } : {}),
        ...(this.recording && validateReplay(this.recording) ? { replay: this.recording } : {}),
        deployed,
        spells,
        ...(Object.keys(levels).length ? {levels} : {}),
        ...(b.hero?.unitId != null
          ? { hero: { level: b.hero.level, abilityUsed: b.hero.abilityUsed } }
          : nativeHeroRecord(b)),
      },
      ...(this.state.raidLog ?? []),
    ].slice(0, 20);
    for (const old of this.state.raidLog.slice(REPLAY_LIMIT)) discardRaidReplay(old);
    this.advanceJourneyQuest(b);
    this.recording = null;
    this.changed();
  }
  /**
   * The village is about to be put away while a raid is open. Troops leave the camps the
   * moment they are deployed, so abandoning the battle unresolved would spend an army for
   * nothing: settle it at its current score instead, exactly as surrendering does.
   */
  suspendBattle() {
    const b = this.battle;
    if (!b) return;
    if (this.replay) return this.returnHome();
    const spent =
      SQUAD_KEYS.some(k => (b.remaining[k] ?? 0) < (b.carriedArmy[k] ?? 0)) ||
      TROOP_KEYS.some((k) => b.remaining[k] < b.carriedArmy[k]) ||
      SPELL_KEYS.some((k) => castCount(b, k) > 0) ||
      b.hero?.unitId != null ||
      b.nativeHeroes?.some((hero) => hero.unitId != null || hero.deployed);
    // Scouting costs nothing. A Ladder fight can also start when its countdown
    // ends, at which point leaving must settle the same result as surrender.
    if (!b.finished && (spent || (b.ladder && b.started))) this.finishBattle();
    this.battle = null;
    this.recording = null;
    this.selected = null;
    this.activeSpell = null;
    this.activeHero = false;
    this.activeHeroKind = null;
  }
  /**
   * The village as it would stand if the open raid were settled now, for a checkpoint written
   * while the page may be discarded (a hidden tab). This model and its battle are untouched:
   * if the player returns, the raid carries on and its real result replaces the checkpoint.
   * A raid that has committed nothing yet checkpoints as the village itself.
   */
  settledState(): Save {
    if (!this.battle || this.replay || this.battle.finished) return this.state;
    const copy = new GameModel(structuredClone(this.state), this.clock);
    copy.battle = structuredClone(this.battle);
    const cargo = this.battleCargoSetups.get(this.battle);
    if (cargo) copy.battleCargoSetups.set(copy.battle, structuredClone(cargo));
    copy.recording = structuredClone(this.recording);
    copy.recordingLimitReached = this.recordingLimitReached;
    copy.suspendBattle();
    return copy.state;
  }
  /** Toolbox mutations are not player inputs and cannot produce faithful recordings. */
  discardRecording() {
    this.recording = null;
  }
  private recordAction(
    action:
      | Omit<Extract<ReplayAction, { type: 'squad' }>, 'step'>
      | Omit<Extract<ReplayAction, { type: 'troop' }>, 'step'>
      | Omit<Extract<ReplayAction, { type: 'recalled-troop' }>, 'step'>
      | Omit<Extract<ReplayAction, { type: 'spell' }>, 'step'>
      | { type: 'hero'; x: number; y: number; hero?: HeroKind }
      | { type: 'ability'; hero?: HeroKind }
      | { type: 'siege-end' }
      | { type: 'end' },
  ) {
    if (!this.recording) return;
    if (this.recording.actions.length >= MAX_REPLAY_ACTIONS) {
      this.recording = null;
      this.recordingLimitReached = true;
      return;
    }
    this.recording.actions.push({
      ...action,
      step: this.recording.steps.length,
    } as ReplayAction);
  }
  startReplay(recordId: number) {
    if (this.battle && !this.battle.finished && !this.replay) return false;
    const record = this.state.raidLog?.find((r) => r.id === recordId);
    if (
      !record?.replay ||
      !compatibleReplayVersion(record.replay.version) ||
      !validateReplay(record.replay)
    ) {
      this.notify('This attack has no compatible replay. New attacks record automatically.');
      return false;
    }
    return this.openReplay(record.replay, recordId);
  }
  /**
   * The opening Goblin raid: goblins attack this village and its own defenses answer. It is
   * a practice attack recorded on a copy of the village, played back with the replay viewer,
   * so nothing here is spent, damaged or logged. The APK supplies the defenders' opponent,
   * count and stats. The three landing angles and wave timing are local choices.
   */
  goblinRaidRecording(): ReplayData | null {
    const runner = new GameModel(structuredClone(this.state), this.clock);
    runner.state.army = { ...emptyArmy(), goblin: GOBLIN_RAID_SIZE };
    runner.state.spells = emptySpells();
    runner.state.troopLevels = { ...runner.state.troopLevels!, goblin: 1 };
    runner.goblinRaid = true;
    runner.startBattle(0, true);
    const b = runner.battle;
    if (!b) return null;
    const home = this.townhall;
    const cx = home ? home.x + BUILDINGS[home.kind].size / 2 : MAP_SIZE / 2,
      cy = home ? home.y + BUILDINGS[home.kind].size / 2 : MAP_SIZE / 2;
    // Walk out from the Town Hall until the grass allows a deployment.
    const landing = (angle: number) => {
      for (let r = 2; r < MAP_SIZE; r += 0.5) {
        const x = cx + Math.cos(angle) * r,
          y = cy + Math.sin(angle) * r;
        if (x < 1 || y < 1 || x > MAP_SIZE - 1 || y > MAP_SIZE - 1) return null;
        if (!runner.deployBlocked(x, y)) return { x, y };
      }
      return null;
    };
    const waves = [
      { at: 0, angle: 0.4, count: GOBLIN_RAID_SIZE / 3 },
      { at: 60, angle: 2.5, count: GOBLIN_RAID_SIZE / 3 },
      { at: 120, angle: 4.4, count: GOBLIN_RAID_SIZE / 3 },
    ];
    runner.activeTroop = 'goblin';
    let step = 0;
    for (const wave of waves) {
      while (step < wave.at && !b.finished) {
        runner.step(GOBLIN_RAID_TICK);
        step++;
      }
      const spot = landing(wave.angle) ?? landing(wave.angle + Math.PI);
      if (!spot) continue;
      for (let i = 0; i < wave.count; i++) {
        const x = spot.x + (i % 2) * 0.6,
          y = spot.y + i * 0.4;
        runner.deploy(
          ...(runner.deployBlocked(x, y) ? ([spot.x, spot.y] as const) : ([x, y] as const)),
        );
      }
    }
    for (let t = 0; t < BATTLE_SECONDS / GOBLIN_RAID_TICK && !b.finished; t++)
      runner.step(GOBLIN_RAID_TICK);
    if (!b.finished) runner.finishBattle();
    return runner.state.raidLog?.[0]?.replay ?? null;
  }
  get showBuilderHint() {
    return !!this.state.builderHint && this.townhallLevel < openingRaid.builderHint.belowTownHall;
  }
  acknowledgeBuilderHint() {
    if (!this.state.builderHint || this.battle || this.editing) return;
    delete this.state.builderHint;
    this.changed();
  }
  get openingCannonReady() {
    return this.state.buildings.some(b => b.kind === 'cannon' && !b.constructing);
  }
  get openingWizardSpace() {
    return Math.max(0, this.armySize + this.queuedSize +
      openingRaid.rewardCount * TROOPS.wizard.space - this.capacity);
  }
  /** Skipping immediately opts into the established unguided starter layout.
   * Never overwrite a player's placements, training or battle progress. */
  skipTutorial() {
    const s = this.state;
    if (this.battle || s.tutorial) return;
    if (s.openingStep === 1 && s.buildings.length === 4 && s.nextId === 5 &&
        !s.stats.raids && !s.stats.collected && !s.stats.trained && !this.editing &&
        !s.layouts?.length && !s.decorations?.length && !s.buildings.some(b => b.upgradeEnd)) {
      // Only a pristine layout can switch to the established starter. Keep moved
      // buildings and obstacle removals even if the player never placed a Cannon.
      const { buildings, nextId, army, xp, trophies, obstacles } = initialSave(this.clock);
      const untouched = guidedBuildings().every((b, i) => {
        const current = s.buildings[i];
        return b.id === current.id && b.kind === current.kind && b.level === current.level &&
          b.x === current.x && b.y === current.y;
      });
      const clear = obstacles?.length === s.obstacles?.length && obstacles?.every((o, i) => {
        const current = s.obstacles![i];
        return o.id === current.id && o.kind === current.kind && o.x === current.x &&
          o.y === current.y && !current.removeEnd && !current.movable;
      });
      if (untouched && clear) {
        this.cancel();
        Object.assign(s, { buildings, nextId, army, xp, trophies });
      }
    } else if (!s.openingStep && s.openingMissions && !s.goblinRaidSeen && !s.stats.built && !s.stats.raids &&
        !s.stats.trained && !this.countOf('cannon') && !this.editing && !s.layouts?.length) {
      const cannons = starterBuildings().buildings.filter(b => b.kind === 'cannon');
      if (cannons.every(b => b.id < s.nextId && !s.buildings.some(v => v.id === b.id) &&
          this.canPlace('cannon', b.x, b.y))) {
        if (this.placement === 'cannon') this.cancel();
        s.buildings.push(...cannons);
        if (s.army.archer === GUIDED_ARCHERS && this.armySize + this.queuedSize +
            (STARTER_ARCHERS - GUIDED_ARCHERS) * TROOPS.archer.space <= this.capacity)
          s.army.archer = STARTER_ARCHERS;
      }
    }
    delete s.openingStep;
    delete s.openingMissions;
    s.tutorial = true;
    this.changed();
  }
  /** Watch the opening Goblin raid; leaving it marks it seen. */
  watchGoblinRaid() {
    if (this.battle) return false;
    if (this.state.openingMissions && (!this.openingCannonReady || this.state.goblinRaidSeen ||
        this.openingWizardSpace > 0)) return false;
    const data = this.goblinRaidRecording();
    if (!data || !this.openReplay(data)) {
      if (this.state.openingMissions) return false;
      this.state.goblinRaidSeen = true;
      this.changed();
      return false;
    }
    this.goblinRaid = true;
    this.changed();
    return true;
  }
  /** Imported recordings are transient and never enter the home result log. */
  openReplay(
    data: ReplayData,
    recordId: number | null = null,
    preview?: ReplayPlayback['preview'],
  ) {
    if (this.state.editorStored || this.state.editorSlot !== undefined) return false;
    if (
      (this.battle && !this.battle.finished && !this.replay) ||
      !validateReplay(data) ||
      !compatibleReplayVersion(data.version)
    )
      return false;
    this.cancel();
    this.clearEditor();
    this.recording = null;
    this.replayData = structuredClone(data);
    const firstDeployment = data.actions.find(a =>
      a.type === 'squad' || a.type === 'troop' || a.type === 'recalled-troop' || a.type === 'hero' || a.type === 'spell',
    );
    this.replayFirstActionTime = firstDeployment
      ? data.steps.slice(0, firstDeployment.step).reduce((n, dt) => n + dt, 0)
      : null;
    this.replay = {
      ...(preview ? { preview } : {}),
      recordId,
      paused: false,
      speed: 1,
      time: 0,
      duration: data.steps.reduce((n, dt) => n + dt, 0),
      complete: false,
      seeking: false,
      seekTarget: 0,
    };
    this.resetReplayRunner();
    this.battle = this.replayRunner!.battle;
    this.activeHero = false;
    this.activeHeroKind = null;
    this.activeSpell = null;
    this.selected = null;
    this.applyReplayActions();
    this.changed();
    return true;
  }
  private resetReplayRunner(keepKeyframes = false) {
    const data = this.replayData!;
    const runner = new GameModel();
    runner.recordBattles = false;
    runner.state.army = { ...data.initial.army };
    runner.state.spells = { ...data.initial.spells };
    runner.state.troopLevels = { ...data.initial.troopLevels };
    runner.state.nextId = data.initial.nextId;
    const demo = this.replay?.preview;
    runner.demo = demo;
    runner.battle = replayBattle(
      demo?.cargo ? { ...data.initial, siegeCargo: demo.cargo } : data.initial,
      data.version,
    );
    // The preview table schedules each release instead of proximity searches.
    if (demo?.balloons) runner.battle.garrisons![0].nextSearch = Infinity;
    // These actors start on the field without a Castle. Register them before
    // the scene collects its art, with the source spawn time as their gate.
    for (const guard of demo?.guards ?? [])
      spawnGarrisonDefender(runner.battle, guard.kind, guard.level, 0, guard.x, guard.y, guard.ms / 1000);
    resetPathCaches();
    runner.onEffect = (fx) => {
      if (!this.replay?.seeking) this.onEffect(fx);
    };
    // Deploys report passive changes (live HUD refresh); forward that instead of forcing a
    // full render for every replayed troop.
    runner.onChange = (passive) => {
      if (!this.replay?.seeking) this.changed(passive);
    };
    this.replayRunner = runner;
    this.replayStep = this.replayAction = this.replayBudget = 0;
    if (!keepKeyframes) this.replayKeyframes = [];
  }
  replayRecording(recordId?: number) {
    return recordId === undefined
      ? this.replayData
      : (this.state.raidLog?.find((r) => r.id === recordId)?.replay ?? null);
  }
  restartReplay() {
    if (!this.replayData || !this.replay) return false;
    const { recordId, speed, preview } = this.replay;
    if (!this.openReplay(this.replayData, recordId, preview)) return false;
    if (speed !== 1) this.setReplaySpeed(speed);
    return true;
  }
  /** Jump-opened wall ids as of the last tick, per battle (see the jump version below). */
  private jumpWallsSeen = new WeakMap<Battle, ReadonlySet<number>>();
  /** Reconstruct silently in bounded chunks; dragging never blocks the browser for a whole raid. */
  seekReplay(seconds: number) {
    const r = this.replay;
    if (!r || !Number.isFinite(seconds)) return false;
    if (!r.seeking) this.replaySeekPaused = r.paused;
    // The selected defense may be hidden or destroyed in the target frame.
    this.selected = null;
    r.seekRevision = (r.seekRevision ?? 0) + 1;
    r.seekTarget = Math.max(0, Math.min(r.duration, seconds));
    r.seeking = true;
    this.replayBudget = 0;
    r.complete = false;
    delete r.finishedBySeek;
    r.paused = true;
    const backward = r.seekTarget < r.time - 1e-9;
    let frame: (typeof this.replayKeyframes)[number] | undefined;
    for (const key of this.replayKeyframes) {
      if (key.time > r.seekTarget + 1e-9) break;
      frame = key;
    }
    // Keyframes belong to the recording, so rewinding does not invalidate later frames.
    // Continue from the current runner when it is already nearer the target.
    if (frame && this.replayRunner && (backward || frame.time > r.time + 1e-9)) {
      r.time = frame.time;
      this.replayStep = frame.step;
      this.replayAction = frame.action;
      this.replayRunner.battle = structuredClone(frame.battle) as Battle;
      this.replayRunner.state.nextId = frame.nextId;
      // A cloned battle has a new identity. Forgetting its last Jump walls forces a new
      // route even when the spell is unchanged, moving troops off their recorded path.
      if (frame.jumpWalls)
        this.replayRunner.jumpWallsSeen.set(this.replayRunner.battle, frame.jumpWalls);
      this.battle = this.replayRunner.battle;
    } else if (backward) {
      r.time = 0;
      // If the ring evicted the entire early interval, rebuild it as we replay from zero.
      this.resetReplayRunner((this.replayKeyframes[0]?.time ?? 0) < 10);
      this.battle = this.replayRunner!.battle;
    }
    this.applyReplayActions();
    this.advanceReplaySeek();
    this.changed();
    return true;
  }
  /** Keyframe ring every 10s so backward seeks start near the target, not at tick zero. */
  private maybeKeyframe() {
    const r = this.replay!;
    const last = this.replayKeyframes.at(-1);
    if (last && r.time - last.time < 10) return;
    try {
      const runner = this.replayRunner!;
      const battle = runner.battle!;
      this.replayKeyframes.push({
        time: r.time,
        step: this.replayStep,
        action: this.replayAction,
        battle: structuredClone(battle),
        nextId: runner.state.nextId,
        jumpWalls: runner.jumpWallsSeen.get(battle),
      });
      if (this.replayKeyframes.length > 36) this.replayKeyframes.shift();
    } catch {
      // Cloning can fail on very large battles; seeking still works from zero.
    }
  }
  private advanceReplaySeek() {
    const r = this.replay!,
      data = this.replayData!;
    let work = 0;
    const deadline = performance.now() + MAX_REPLAY_UPDATE_MS;
    // Stop on the last recorded simulation boundary at or before the requested time.
    while (
      !r.complete && this.replayStep < data.steps.length &&
      r.time + data.steps[this.replayStep] <= r.seekTarget + 1e-9 &&
      work < MAX_REPLAY_STEPS_PER_UPDATE &&
      (work === 0 || performance.now() < deadline)
    ) {
      work++;
      const dt = data.steps[this.replayStep++];
      r.time += dt;
      this.replayRunner!.step(dt);
      this.applyReplayActions();
      this.maybeKeyframe();
    }
    if (
      r.complete || this.replayStep === data.steps.length ||
      r.time + data.steps[this.replayStep] > r.seekTarget + 1e-9
    ) {
      r.seeking = false;
      r.paused = r.complete || this.replaySeekPaused;
      this.battle = this.replayRunner!.battle;
      if (this.battle?.finished) r.finishedBySeek = true;
      this.changed();
    }
  }
  skipReplayScouting() {
    const time = this.replayFirstDeploymentTime;
    if (!this.replay || time === null) return false;
    return this.seekReplay(time);
  }
  pauseReplayForScrub() {
    if (!this.replay) return;
    this.replay.paused = true;
    // A pending seek must not resume playback while the player holds the timeline.
    this.replaySeekPaused = true;
  }
  /** During reconstruction, the control shows the playback state requested for arrival. */
  get replayPlaybackPaused() {
    return this.replay?.seeking ? this.replaySeekPaused : (this.replay?.paused ?? true);
  }
  /** Drop queued steps when playback changes, keeping time earned toward a partial step. */
  private clearReplayBacklog() {
    const nextStep = this.replayData?.steps[this.replayStep];
    if (!nextStep || this.replayBudget >= nextStep) this.replayBudget = 0;
  }
  toggleReplay() {
    const replay = this.replay;
    if (!replay || replay.complete) return;
    if (replay.seeking) this.replaySeekPaused = !this.replaySeekPaused;
    else replay.paused = !replay.paused;
    this.clearReplayBacklog();
    this.changed();
  }
  /** How fast a live attack runs: more fixed steps per frame, never longer steps. */
  get battleSpeed(): BattleSpeed {
    return this.replay || !this.battleFastForward ? 1 : (this.state.settings.battleSpeed ?? 1);
  }
  /** Steps through 1×, 2× and 4×. The choice is kept for the next attack. */
  cycleBattleSpeed() {
    if (this.replay || !this.battleFastForward) return;
    this.state.settings.battleSpeed = nextBattleSpeed(this.state.settings.battleSpeed ?? 1);
    this.changed();
  }
  setReplaySpeed(speed: number) {
    if (!this.replay || (speed !== 1 && speed !== 2 && speed !== 4)) return;
    this.replay.speed = speed;
    this.clearReplayBacklog();
    this.changed();
  }
  private applyReplayActions() {
    const data = this.replayData!,
      runner = this.replayRunner!;
    while (
      this.replayAction < data.actions.length &&
      data.actions[this.replayAction].step === this.replayStep
    ) {
      const a = data.actions[this.replayAction++];
      if (a.type === 'squad') {
        if (runner.selectSquad(a.kind)) runner.deploy(a.x, a.y);
      } else if (a.type === 'troop' || a.type === 'recalled-troop') {
        runner.activeTroop = a.kind;
        runner.deploy(a.x, a.y);
      } else if (a.type === 'spell') {
        runner.activeSpell = a.kind;
        runner.castSpell(a.x, a.y, a.targetHero);
      } else if (a.type === 'hero')
        a.hero ? runner.deployNativeHero(a.hero, a.x, a.y) : runner.deployHero(a.x, a.y);
      else if (a.type === 'ability')
        a.hero ? runner.activateNativeHeroAbility(a.hero) : runner.activateHeroAbility();
      else if (a.type === 'siege-end') runner.endSiege();
      else runner.finishBattle();
    }
    if (runner.demo) {
      const battle = runner.battle!;
      const reserve = battle.garrisons?.[0];
      if (reserve && runner.demo.balloons) {
        const next = runner.demo.balloons[reserve.released];
        if (next?.step === this.replayStep) {
          spawnGarrisonDefender(battle, 'balloon', reserve.troops[0].level, reserve.castleId,
            next.x, next.y, battle.elapsed);
          reserve.released++;
        }
      }
      runner.pendingWave = this.replayAction < data.actions.length - 1;
      // The table specifies spawn times but no stop time. Trim only the
      // local copy when the battle ends before the allotted final sequence.
      if (runner.battle?.finished && this.replayStep < data.steps.length) {
        // Replay markers are cached by recording identity. Publish a new
        // recording when the actual duration becomes known.
        this.replayData = {
          ...data,
          steps: data.steps.slice(0, this.replayStep),
          actions: [...data.actions.slice(0, this.replayAction), { type: 'end', step: this.replayStep }],
        };
        this.replay!.duration = this.replay!.time;
      }
    }
    if (this.replayStep === this.replayData!.steps.length) {
      this.replay!.complete = true;
      this.replay!.paused = true;
      if (!this.replay!.seeking) this.changed();
    }
  }
  private stepReplay(dt: number) {
    const replay = this.replay!;
    if (replay.seeking) {
      this.advanceReplaySeek();
      return;
    }
    if (replay.paused || replay.complete) return;
    this.replayBudget += dt * replay.speed;
    const data = this.replayData!;
    let work = 0;
    const deadline = performance.now() + MAX_REPLAY_UPDATE_MS;
    while (
      !replay.complete && this.replayStep < data.steps.length &&
      this.replayBudget + 1e-9 >= data.steps[this.replayStep] &&
      work < MAX_REPLAY_STEPS_PER_UPDATE &&
      (work === 0 || performance.now() < deadline)
    ) {
      work++;
      const delta = data.steps[this.replayStep++];
      this.replayBudget -= delta;
      replay.time += delta;
      this.replayRunner!.step(delta);
      this.applyReplayActions();
      this.maybeKeyframe();
    }
    // A battle heavier than real time falls behind instead of banking the shortfall: an
    // unbounded backlog later fast-forwarded up to 100 steps (5 s) in a single frame.
    // Even a long recorded step must be able to accumulate enough time to run once.
    const nextStep = data.steps[this.replayStep] ?? 0;
    this.replayBudget = Math.min(this.replayBudget, Math.max(MAX_REPLAY_BACKLOG_SECONDS, nextStep));
  }
  returnHome() {
    if (isSplitHog(this.activeTroop)) this.activeTroop = 'superhogrider';
    if (this.goblinRaid) {
      this.goblinRaid = false;
      if (this.state.openingMissions && !this.state.goblinRaidSeen && !this.state.tutorial) {
        this.state.army.wizard += openingRaid.rewardCount;
      }
      this.state.goblinRaidSeen = true;
    }
    this.replay = null;
    this.replayRunner = null;
    this.replayData = null;
    this.replayKeyframes = [];
    this.recording = null;
    this.battle = null;
    this.practiceGuide = null;
    this.selected = null;
    this.activeSpell = null;
    this.activeHero = false;
    this.activeHeroKind = null;
    this.changed();
  }
}
/** Playback carries this much elapsed time or one full recorded step, whichever is longer. */
export const MAX_REPLAY_BACKLOG_SECONDS = 0.25;
export function canTarget(targets: 'ground' | 'air' | 'both' | undefined, kind: UnitKind) {
  // Totems are valid targets for ground-only and air-only defenses.
  if (kind === 'totem') return true;
  const flying = !!TROOPS[kind].flying;
  if (!targets || targets === 'both') return true;
  return targets === 'air' ? flying : !flying;
}
export function formatTime(seconds: number) {
  const s = Math.max(0, Math.round(seconds));
  if (s >= 3600) {
    const minutes = Math.round(s / 60),
      h = Math.floor(minutes / 60),
      m = minutes % 60;
    return m ? `${h}h ${m}m` : `${h}h`;
  }
  if (s >= 60) {
    const m = Math.floor(s / 60);
    return s % 60 ? `${m}m ${s % 60}s` : `${m}m`;
  }
  return `${s}s`;
}
/** Version 46 raid summary of the hero roster: every deployed hero, named, in lineup order. */
function nativeHeroRecord(b: Battle): { heroes?: RaidHero[] } {
  const heroes = (b.nativeHeroes ?? [])
    .filter((hero) => hero.deployed)
    .map((hero) => ({ kind: hero.kind, level: hero.level, abilityUsed: !!hero.abilityUsed }));
  return heroes.length ? { heroes } : {};
}
/** The heroes a log entry names; an entry from before the roster names the Barbarian King. */
export function raidHeroes(record: Pick<RaidRecord, 'hero' | 'heroes'>): RaidHero[] {
  return record.heroes ?? (record.hero ? [{ kind: 'king', ...record.hero }] : []);
}
export function makeBuilding(
  id: number,
  kind: BuildingKind,
  x: number,
  y: number,
  level = 1,
): Building {
  const hp = buildingHp(kind, level);
  return {
    id,
    kind,
    x,
    y,
    level,
    hp,
    maxHp: hp,
    stored: 0,
    cooldown: 0,
  };
}
/** Reserve camp space for the defense reward and leave Cannon placement to the player. */
export function guidedVillage(now = Date.now()): Save {
  const state = initialSave(now);
  state.openingMissions = true;
  state.openingStep = 1;
  state.xp = state.trophies = 0;
  state.buildings = guidedBuildings();
  state.nextId = state.buildings.length + 1;
  state.army = emptyArmy();
  // Keep the starter obstacle clearances so a player can place the remaining facilities.
  return state;
}
function guidedBuildings() {
  return [
    makeBuilding(1, 'townhall', 11, 10),
    makeBuilding(2, 'camp', 10, 21),
    makeBuilding(3, 'goldmine', 3, 8),
    makeBuilding(4, 'builder', 16, 23),
  ];
}
const STARTER_ARCHERS = 10;
const GUIDED_ARCHERS = 6;
function starterBuildings() {
  let id = 1;
  const b: Building[] = [];
  const add = (k: BuildingKind, x: number, y: number, l = 1) =>
    b.push(makeBuilding(id++, k, x, y, l));
  add('townhall', 11, 10, 2);
  add('goldstorage', 9, 14, 2);
  add('elixirstorage', 15, 10, 2);
  add('cannon', 12, 14, 2);
  add('archertower', 15, 15, 2);
  add('barracks', 4, 15, 2);
  add('camp', 10, 21, 2);
  // Start with one producer per resource so the first Build task has a free TH2 slot.
  add('goldmine', 3, 8, 2);
  add('collector', 17, 4, 2);
  add('builder', 16, 23);
  add('builder', 21, 19);
  add('cannon', 5, 11);
  for (let n = 8; n <= 19; n++) {
    if (n <= 12) add('wall', n, 8, 2);
    if (n !== 13 && n !== 14) add('wall', n, 19, 2);
  }
  for (let n = 9; n < 19; n++) {
    add('wall', 8, n, 2);
  }
  // The opening village has been running a while; its mines start with something to collect.
  for (const v of b) if (v.kind === 'goldmine' || v.kind === 'collector') v.stored = 1800;
  // Walls may border footprints; remove any segment occupying another building's footprint.
  const buildings = b.filter(
    (v) =>
      v.kind !== 'wall' ||
      !b.some(
        (o) =>
          o.kind !== 'wall' &&
          v.x >= o.x &&
          v.x < o.x + BUILDINGS[o.kind].size &&
          v.y >= o.y &&
          v.y < o.y + BUILDINGS[o.kind].size,
      ),
  );
  return { buildings, nextId: id };
}
export function initialSave(now = Date.now()): Save {
  const { buildings, nextId } = starterBuildings();
  return {
    version: 4,
    dark: 0,
    // The original's own opening grant. Storage now holds the original allowance, which a
    // prototype-sized purse would overflow several times over before the first battle.
    gold: STARTING_GRANT.gold,
    elixir: STARTING_GRANT.elixir,
    gems: STARTING_GRANT.gems,
    sparkyStones: 0,
    trophies: 1248,
    xp: 1850,
    buildings,
    obstacles: initialObstacles(buildings),
    army: { ...emptyArmy(), swordsman: 12, archer: STARTER_ARCHERS },
    queue: [],
    spells: emptySpells(),
    spellQueue: [],
    stars: Array(12).fill(0),
    lastTick: now,
    nextId,
    tutorial: false,
    settings: { sound: true, music: false, reducedMotion: false },
    stats: { raids: 0, wins: 0, destroyed: 0, collected: 0 },
  };
}
export function makeNpcBuilding(
  id: number,
  npc: NpcBuildingKind,
  x: number,
  y: number,
  level = 1,
): Building {
  const d = NPC_BUILDINGS[npc];
  if (!d || !validNpcBuilding(npc, d.kind, level)) throw Error('Unsupported NPC building level');
  const b = makeBuilding(id, d.kind, x, y, level);
  return { ...b, npc, hp: d.hp[level - 1], maxHp: d.hp[level - 1] };
}
export function enemyBase(index: number) {
  return campaignBlueprint(index).map(([kind, x, y, direction, skeletonMode], i) => {
    const b = makeBuilding(
      1000 + i,
      kind,
      x,
      y,
      Math.min(BUILDINGS[kind].maxLevel, 3, 1 + Math.floor(index / 4)),
    );
    if (kind === 'airsweeper') b.direction = direction ?? 0;
    if (kind === 'skeletontrap') b.skeletonMode = skeletonMode ?? 'ground';
    b.hp *= CAMPAIGN_LAYOUTS[index].health;
    b.maxHp = b.hp;
    return b;
  });
}
const TARGETABLE_NO_HIDDEN = (v: Building) => v.hp > 0 && !isTrap(v.kind);
const NO_LATE_BOOST = { damage: 1, rate: 1 } as const;

export function distanceTo(u: { x: number; y: number }, b: Building | { x: number; y: number }) {
  const bld = b as Building;
  const s =
    bld.kind !== undefined && bld.level !== undefined
      ? (BUILDINGS[bld.kind as BuildingKind]?.size ?? 0)
      : 0;
  const x1 = b.x - u.x;
  const x2 = u.x - b.x - s;
  const dx = x1 > 0 ? x1 : x2 > 0 ? x2 : 0;
  const y1 = b.y - u.y;
  const y2 = u.y - b.y - s;
  const dy = y1 > 0 ? y1 : y2 > 0 ? y2 : 0;
  if (dx === 0) return dy;
  if (dy === 0) return dx;
  return Math.sqrt(dx * dx + dy * dy);
}
/** Walls by tile and non-wall structures of one building list (hp is read at each use). */
interface BreachIndex {
  size: BattleMapSize;
  length: number;
  first: Building | undefined;
  last: Building | undefined;
  walls: Building[];
  wallTiles: Map<number, Building[]>;
  structures: Building[];
}
const breachIndexes = new WeakMap<readonly Building[], BreachIndex>();
function breachIndex(buildings: Building[], mapSize: BattleMapSize): BreachIndex {
  const known = breachIndexes.get(buildings);
  if (
    known &&
    known.size === mapSize &&
    known.length === buildings.length &&
    known.first === buildings[0] &&
    known.last === buildings[buildings.length - 1]
  )
    return known;
  const walls: Building[] = [],
    structures: Building[] = [];
  const wallTiles = new Map<number, Building[]>();
  for (const b of buildings) {
    if (b.kind === 'wall') {
      walls.push(b);
      const tile = b.y * mapSize + b.x;
      const list = wallTiles.get(tile);
      if (list) list.push(b);
      else wallTiles.set(tile, [b]);
    } else if (!isTrap(b.kind)) structures.push(b);
  }
  const index = {
    size: mapSize,
    length: buildings.length,
    first: buildings[0],
    last: buildings[buildings.length - 1],
    walls,
    wallTiles,
    structures,
  };
  breachIndexes.set(buildings, index);
  return index;
}
/** The standing wall a tile map built from the list's living walls would hold (the last one). */
function standingWallAt(index: BreachIndex, tile: number) {
  const list = index.wallTiles.get(tile);
  if (!list) return undefined;
  for (let i = list.length - 1; i >= 0; i--) if (list[i].hp > 0) return list[i];
  return undefined;
}
/**
 * Find an actual obstruction on an approach to a building, ignoring stray walls.
 * The five nearest living structures (distance, then id) are selected without sorting the
 * whole list, and their routes come from the pathfinder's memo when already searched.
 */
export function breachTarget(
  u: { x: number; y: number },
  buildings: Building[],
  subtiles = false,
  mapSize: BattleMapSize = MAP_SIZE,
) {
  const index = breachIndex(buildings, mapSize);
  if (!index.walls.some((b) => b.hp > 0)) return undefined;
  const nearest: Building[] = [];
  const distances: number[] = [];
  for (const b of index.structures) {
    if (b.hp <= 0) continue;
    const d = distanceTo(u, b);
    // Insert into the sorted top five: same order as sort((a, b) => da - db || a.id - b.id).
    let at = nearest.length;
    while (
      at > 0 &&
      (distances[at - 1] > d || (distances[at - 1] === d && nearest[at - 1].id > b.id))
    )
      at--;
    if (at >= 5) continue;
    nearest.splice(at, 0, b);
    distances.splice(at, 0, d);
    if (nearest.length > 5) {
      nearest.pop();
      distances.pop();
    }
  }
  const candidates: Building[] = [];
  for (const structure of nearest) {
    const path = findPath(
      u,
      structure,
      buildings,
      TROOPS.wallbreaker.range,
      subtiles,
      [],
      false,
      mapSize,
    );
    let obstruction: Building | undefined;
    for (const p of path) {
      obstruction = standingWallAt(index, Math.floor(p.y) * mapSize + Math.floor(p.x));
      if (obstruction) break;
    }
    if (obstruction) candidates.push(obstruction);
  }
  return candidates.sort((a, b) => distanceTo(u, a) - distanceTo(u, b) || a.id - b.id)[0];
}
// A* on the occupancy grid. Walls carry a break-through cost, buildings are solid.
// Version-44 native campaign battles pass `subtiles` for the client's building-edge lanes.
// Pooled buffers: findPath runs many times per tick, so reuse fixed grid buffers
// instead of allocating ~8 MAP_SIZE² arrays per call (no reentrancy: single-threaded).
// Search state uses a generation stamp: bumping one counter replaces five full-array
// fills per search, with identical observable behavior.
const PATH_CELLS = FULL_MAP_SIZE * FULL_MAP_SIZE;
const pathCost = new Float64Array(PATH_CELLS);
const pathPrev = new Int16Array(PATH_CELLS);
const pathClosed = new Uint8Array(PATH_CELLS);
const pathPriority = new Float64Array(PATH_CELLS);
const pathHeuristic = new Float64Array(PATH_CELLS);
const pathOrder = new Uint32Array(PATH_CELLS);
const pathPosition = new Int16Array(PATH_CELLS);
const pathStamp = new Uint32Array(PATH_CELLS);
let pathEpoch = 0;
const pathOpen = new Int32Array(PATH_CELLS);
/** A whole-tile collision grid for one exact building list and set of Jump Spell rings. */
interface TileGrid {
  size: BattleMapSize;
  key: BuildingListSnapshot;
  breaches: number[];
  blocked: Uint8Array;
  wall: Uint8Array;
  /** Exact search results: A* is a pure function of the grid, start cell, goal and range. */
  paths: Map<string, readonly { x: number; y: number }[]>;
  regions?: Int32Array;
}
const TILE_GRID_SLOTS = 6;
const tileGrids: TileGrid[] = [];
/** Drop every cached route grid (a new battle or replay runner). Never needed for results. */
function resetPathCaches() {
  tileGrids.length = 0;
  resetSubtileGrids();
}
function sameBreaches(known: number[], breaches: readonly { x: number; y: number }[]) {
  if (known.length !== breaches.length * 2) return false;
  for (let i = 0; i < breaches.length; i++)
    if (known[i * 2] !== breaches[i].x || known[i * 2 + 1] !== breaches[i].y) return false;
  return true;
}
function tileGridFor(
  buildings: Building[],
  breaches: readonly { x: number; y: number }[],
  mapSize: BattleMapSize,
) {
  for (let i = 0; i < tileGrids.length; i++) {
    const grid = tileGrids[i];
    if (
      grid.size !== mapSize ||
      !sameBreaches(grid.breaches, breaches) ||
      !grid.key.matches(buildings)
    )
      continue;
    if (i) {
      tileGrids.splice(i, 1);
      tileGrids.unshift(grid);
    }
    return grid;
  }
  const size = mapSize;
  const blocked = new Uint8Array(size * size),
    wall = new Uint8Array(size * size);
  const radius = SPELLS.jump.radius;
  const breached = (x: number, y: number) =>
    breaches.some((ring) => distance2D(x + 0.5 - ring.x, y + 0.5 - ring.y) <= radius);
  for (const b of buildings) {
    if (b.hp <= 0 || isTrap(b.kind)) continue;
    for (let x = b.x; x < b.x + BUILDINGS[b.kind].size; x++)
      for (let y = b.y; y < b.y + BUILDINGS[b.kind].size; y++) {
        if (b.kind === 'wall') {
          // A breached wall is not removed, only walked over: it still stands and still
          // blocks everything outside the ring.
          if (!breaches.length || !breached(x, y)) wall[y * size + x] = 1;
        } else blocked[y * size + x] = 1;
      }
  }
  const grid: TileGrid = {
    size: mapSize,
    key: new BuildingListSnapshot(buildings),
    breaches: breaches.flatMap((ring) => [ring.x, ring.y]),
    blocked,
    wall,
    paths: new Map(),
  };
  tileGrids.unshift(grid);
  if (tileGrids.length > TILE_GRID_SLOTS) tileGrids.pop();
  return grid;
}
/** Reachability uses the same collision resolution as the battle's ordinary routes. */
export function pathReachability(
  start: { x: number; y: number },
  buildings: Building[],
  subtiles = false,
  mapSize: BattleMapSize = MAP_SIZE,
) {
  return subtiles
    ? subtileReachability(start, buildings, mapSize)
    : gridReachability(tileGridFor(buildings, [], mapSize), start, 1);
}

export function findPath(
  start: { x: number; y: number },
  target: Building | { x: number; y: number },
  buildings: Building[],
  range: number,
  subtiles = false,
  /** Jump Spell rings. A wall inside one costs nothing to cross while the ring holds. */
  breaches: readonly { x: number; y: number }[] = [],
  /** Rubble seekers need an open route rather than a wall-breaking cost. */
  blockWalls = false,
  mapSize: BattleMapSize = MAP_SIZE,
): { x: number; y: number }[] {
  if (subtiles) return findSubtilePath(start, target, buildings, range, blockWalls, mapSize);
  const grid = tileGridFor(buildings, breaches, mapSize);
  const sx = Math.max(0, Math.min(mapSize - 1, Math.floor(start.x))),
    sy = Math.max(0, Math.min(mapSize - 1, Math.floor(start.y))),
    first = sy * mapSize + sx;
  const goalSize =
    'level' in target && target.kind in BUILDINGS ? BUILDINGS[target.kind as BuildingKind].size : 0;
  // The start point matters only through its cell and whether it is already in range.
  const far = distanceTo(start, target) > range;
  const key = `${first},${target.x},${target.y},${goalSize},${range},${far ? 1 : 0}${blockWalls ? ',solid' : ''}`;
  const known = grid.paths.get(key);
  if (known) return known.map((p) => ({ x: p.x, y: p.y }));
  const path = searchTilePath(grid, first, target, goalSize, range, far, blockWalls);
  if (grid.paths.size >= PATH_MEMO_LIMIT) grid.paths.clear();
  grid.paths.set(
    key,
    path.map((p) => ({ x: p.x, y: p.y })),
  );
  return path;
}
/**
 * The original closure-based search with its helpers inlined: the same arithmetic in the
 * same order and the same stable heap (priority, then first-in), without allocating a
 * point per scored node or a direction array per expansion.
 */
function searchTilePath(
  grid: TileGrid,
  first: number,
  target: Building | { x: number; y: number },
  goalSize: number,
  range: number,
  far: boolean,
  blockWalls: boolean,
): { x: number; y: number }[] {
  const size = grid.size;
  const blocked = grid.blocked,
    wall = grid.wall;
  const cost = pathCost;
  const prev = pathPrev;
  const closed = pathClosed;
  const priority = pathPriority;
  const heuristic = pathHeuristic;
  const order = pathOrder;
  const position = pathPosition;
  const stamp = pathStamp;
  // Generation stamp replaces cost/prev/closed/heuristic/position fills.
  if (pathEpoch === 0xffffffff) {
    stamp.fill(0);
    pathEpoch = 0;
  }
  const epoch = ++pathEpoch;
  const heap = pathOpen;
  let length = 0;
  let sequence = 0;
  const targetX = target.x,
    targetY = target.y;
  // distanceTo({ x: cx + 0.5, y: cy + 0.5 }, target), expression for expression.
  const score = (cx: number, cy: number) => {
    const ux = cx + 0.5,
      uy = cy + 0.5;
    return distance2D(
      Math.max(targetX - ux, 0, ux - targetX - goalSize),
      Math.max(targetY - uy, 0, uy - targetY - goalSize),
    );
  };
  stamp[first] = epoch;
  prev[first] = -1;
  closed[first] = 0;
  cost[first] = 0;
  heuristic[first] = score(first % size, Math.floor(first / size));
  priority[first] = cost[first] + heuristic[first];
  order[first] = sequence++;
  heap[length++] = first;
  position[first] = 0;
  let goal = -1;
  let approach: { x: number; y: number } | undefined;
  while (length) {
    const current = heap[0];
    const last = heap[--length];
    position[current] = -1;
    if (length) {
      const lastPriority = priority[last],
        lastOrder = order[last];
      let at = 0;
      while (at * 2 + 1 < length) {
        let child = at * 2 + 1;
        if (child + 1 < length) {
          const right = heap[child + 1],
            left = heap[child];
          if (
            priority[right] < priority[left] ||
            (priority[right] === priority[left] && order[right] < order[left])
          )
            child++;
        }
        const node = heap[child];
        if (!(
          priority[node] < lastPriority ||
          (priority[node] === lastPriority && order[node] < lastOrder)
        ))
          break;
        heap[at] = node;
        position[node] = at;
        at = child;
      }
      heap[at] = last;
      position[last] = at;
    }
    closed[current] = 1;
    const x = current % size,
      y = Math.floor(current / size);
    // heuristic[current] is distanceTo(cell center, target), scored when it was queued.
    if (heuristic[current] <= range) {
      // A grid-center goal can be in range while the unit's actual position is not.
      // Keep that final segment for buildings as well as defending troops.
      if (current === first && far) approach = { x: x + 0.5, y: y + 0.5 };
      goal = current;
      break;
    }
    // A melee reach below half a tile cannot reach a building from grid centers.
    // Finish with a short segment inside the final cell, never through a corner
    // or an extra occupied cell. Other ranges retain their original grid route.
    if (range < 0.5 && !blocked[current]) {
      const centerX = x + 0.5,
        centerY = y + 0.5,
        s = goalSize;
      const tx = Math.max(targetX, Math.min(centerX, targetX + s));
      const ty = Math.max(targetY, Math.min(centerY, targetY + s));
      const dx = centerX - tx,
        dy = centerY - ty,
        distance = distance2D(dx, dy);
      if (distance <= 1e-9) {
        goal = current;
        break;
      }
      const reach = Math.max(0, range - 1e-6); // Stay inside range despite float rounding.
      const point = { x: tx + (dx * reach) / distance, y: ty + (dy * reach) / distance };
      if (Math.floor(point.x) === x && Math.floor(point.y) === y) {
        approach = point;
        goal = current;
        break;
      }
    }
    const base = cost[current];
    // Neighbours in the original order: +x, -x, +y, -y.
    for (let d = 0; d < 4; d++) {
      let nx = x,
        ny = y;
      if (d === 0) nx++;
      else if (d === 1) nx--;
      else if (d === 2) ny++;
      else ny--;
      if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
      const n = ny * size + nx;
      if (blocked[n] || (blockWalls && wall[n])) continue;
      const next = base + (wall[n] ? 7 : 1);
      if (stamp[n] !== epoch) {
        stamp[n] = epoch;
        cost[n] = next;
        prev[n] = current;
        closed[n] = 0;
        const h = score(nx, ny);
        heuristic[n] = h;
        const value = next + h;
        priority[n] = value;
        const nodeOrder = sequence++;
        order[n] = nodeOrder;
        let at = length++;
        while (at > 0) {
          const parent = (at - 1) >> 1;
          const above = heap[parent];
          const aboveP = priority[above];
          if (value > aboveP || (value === aboveP && nodeOrder >= order[above])) break;
          heap[at] = above;
          position[above] = at;
          at = parent;
        }
        heap[at] = n;
        position[n] = at;
      } else if (!closed[n] && next < cost[n]) {
        cost[n] = next;
        prev[n] = current;
        const value = next + heuristic[n];
        priority[n] = value;
        const nodeOrder = order[n];
        let at = position[n];
        while (at > 0) {
          const parent = (at - 1) >> 1;
          const above = heap[parent];
          const aboveP = priority[above];
          if (value > aboveP || (value === aboveP && nodeOrder >= order[above])) break;
          heap[at] = above;
          position[above] = at;
          at = parent;
        }
        heap[at] = n;
        position[n] = at;
      }
    }
  }
  if (goal < 0) return [];
  const path = [];
  while (goal !== first && goal >= 0) {
    path.push({ x: (goal % size) + 0.5, y: Math.floor(goal / size) + 0.5 });
    goal = prev[goal];
  }
  path.reverse();
  if (approach) path.push(approach);
  return path;
}

/**
 * Version 54: a battle whose only fighters are summons (Witch skeletons, hero and spell
 * summons, spawned units) ends after this long without damaging a building or defender,
 * once the player has nothing left to deploy. See docs/CAMPAIGN-RULES.md.
 */
export const STALLED_BATTLE_SECONDS = 30;
/** Units the player did not deploy: spawned by another unit, a hero ability or a spell. */
const summonedUnit = (u: Unit) => !!u.summoned || u.native?.owner !== undefined;
/** Version 54: the most crowd separation may move one unit in a second (tiles). */
const SEPARATION_TILES_PER_SECOND = 2;
// Reused separation buckets: per (tile, layer) linked lists in insertion order.
const SEPARATION_CELLS = FULL_MAP_SIZE * FULL_MAP_SIZE * 2;
const separationHead = new Int32Array(SEPARATION_CELLS).fill(-1);
const separationTail = new Int32Array(SEPARATION_CELLS).fill(-1);
const separationUnspent = new Int32Array(SEPARATION_CELLS);
const separationMaxId = new Int32Array(SEPARATION_CELLS);
let separationBucket = new Int32Array(256);
let separationNext = new Int32Array(256);
let separationId = new Int32Array(256);
let separationX = new Float64Array(256);
let separationY = new Float64Array(256);
let separationSpent = new Float64Array(256);
let separationFlying = new Uint8Array(256);
let separationRadius = new Float64Array(256);
const separationAlive: (Unit | undefined)[] = [];
const separationTouched: number[] = [];
/**
 * Local, deterministic crowd separation. A sparse grid bounds neighbor work.
 * `maxPush` (version 54) bounds how far separation moves any one unit in the call; without
 * it each overlapping pair pushes up to 0.07 tiles, and a dense blob could throw a unit well
 * over a tile in one 50 ms tick.
 */
export function separateUnits(
  units: Unit[],
  buildings: Building[],
  subtiles = false,
  maxPush?: number,
  mapSize: BattleMapSize = MAP_SIZE,
) {
  const cells = mapSize * mapSize * 2;
  // Collect living separable units in one pass; fewer than two skip the collision grid.
  let count = 0;
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (u.hp <= 0) continue;
    const n = u.native;
    if (n && (n.phoenixWaiting || n.phoenixEgg || n.jellyAttachedRange !== undefined)) continue;
    separationAlive[count++] = u;
  }
  if (count < 2) {
    if (count === 1) separationAlive[0] = undefined;
    return;
  }
  // Version-44 native campaign crowds use the same sub-tile building collision as routes.
  // Whole-tile battles read the route grid for the list: blocked or walled is solid.
  const subGrid = subtiles ? subtileCellGrid(buildings, mapSize) : undefined;
  const subCell = subGrid?.cell;
  const subSize = subGrid?.size ?? 0;
  const tiles = subGrid ? undefined : tileGridFor(buildings, [], mapSize);
  const tileBlocked = tiles?.blocked;
  const tileWall = tiles?.wall;
  if (separationNext.length < count) {
    const capacity = count * 2;
    separationNext = new Int32Array(capacity);
    separationBucket = new Int32Array(capacity);
    separationId = new Int32Array(capacity);
    separationX = new Float64Array(capacity);
    separationY = new Float64Array(capacity);
    separationSpent = new Float64Array(capacity);
    separationFlying = new Uint8Array(capacity);
    separationRadius = new Float64Array(capacity);
  }
  const next = separationNext,
    ids = separationId,
    xs = separationX,
    ys = separationY,
    spent = separationSpent,
    bucket = separationBucket,
    flying = separationFlying,
    radius = separationRadius;
  // Air and ground share no space, so they never push each other around: each (tile, layer)
  // keeps its own list, in the same order the shared tile list used to hold them.
  for (let i = 0; i < count; i++) {
    const u = separationAlive[i]!;
    const uid = u.id;
    const ux0 = u.x;
    const uy0 = u.y;
    const air = TROOPS[u.kind].flying ? 1 : 0;
    ids[i] = uid;
    xs[i] = ux0;
    ys[i] = uy0;
    flying[i] = air;
    radius[i] = u.kind === 'giant' ? 0.85 : 0.5;
    spent[i] = 0;
    next[i] = -1;
    const key = (Math.floor(uy0) * mapSize + Math.floor(ux0)) * 2 + air;
    // Units can stand off the grid; the old sparse map still bucketed them by that key.
    if (key < 0 || key >= cells || !Number.isInteger(key)) {
      bucket[i] = -1;
      next[i] = -2;
      continue;
    }
    bucket[i] = key;
    separationUnspent[key]++;
    if (separationHead[key] < 0) {
      separationHead[key] = i;
      separationMaxId[key] = uid;
      separationTouched.push(key);
    } else {
      next[separationTail[key]] = i;
      if (uid > separationMaxId[key]) separationMaxId[key] = uid;
    }
    separationTail[key] = i;
  }
  const maxBound = mapSize - 0.1;
  const hasCap = maxPush !== undefined;
  const cap = maxPush ?? 0;
  for (let i = 0; i < count; i++) {
    const air = flying[i];
    const rI = radius[i];
    const uid = ids[i];
    const bI = bucket[i];
    let ux = xs[i],
      uy = ys[i];
    let spentI = spent[i];
    const cx = Math.floor(ux),
      cy = Math.floor(uy);
    if (!(cx >= -1 && cx <= mapSize && cy >= -1 && cy <= mapSize)) continue;
    const minY = cy > 0 ? cy - 1 : 0;
    const maxY = cy + 1 < mapSize ? cy + 1 : mapSize - 1;
    const minX = cx > 0 ? cx - 1 : 0;
    const maxX = cx + 1 < mapSize ? cx + 1 : mapSize - 1;
    for (let ny = minY; ny <= maxY; ny++) {
      const rowBase = ny * mapSize * 2 + air;
      for (let nx = minX; nx <= maxX; nx++) {
        const key = rowBase + nx * 2;
        const head = separationHead[key];
        if (head < 0 || separationMaxId[key] <= uid) continue;
        // Buckets retain their initial membership even after pushes move a unit.
        // An exhausted unit still visits buckets that contain a movable neighbor.
        if (hasCap && spentI >= cap && separationUnspent[key] === 0) continue;
        for (let j = head; j >= 0; j = next[j]) {
          const vid = ids[j];
          if (vid <= uid) continue;
          // Neither body can move again this tick. Skip geometry work only when both
          // allowances are spent; an exhausted body can still push an unspent neighbor.
          if (hasCap && spentI >= cap && spent[j] >= cap) continue;
          const desired = (rI + radius[j]) * 0.5;
          let dx = xs[j] - ux;
          if (dx >= desired || dx <= -desired) continue;
          let dy = ys[j] - uy;
          if (dy >= desired || dy <= -desired) continue;
          const d2 = dx * dx + dy * dy;
          if (d2 > desired * desired + 1e-12) continue;
          const overlapDistance = d2 === 0 ? 0 : Math.sqrt(d2);
          if (overlapDistance >= desired) continue;
          let distance = overlapDistance;
          if (distance < 0.0001) {
            const angle = ((uid * 127 + vid * 31) % 628) / 100;
            dx = Math.cos(angle);
            dy = Math.sin(angle);
            distance = 1;
          }
          const push = Math.min(0.07, (desired - overlapDistance) * 0.25);
          if (!hasCap) {
            const px = (dx / distance) * push,
              py = (dy / distance) * push;
            const nux = ux - px,
              nuy = uy - py;
            if (
              nux >= 0.1 &&
              nuy >= 0.1 &&
              nux < maxBound &&
              nuy < maxBound &&
              (air === 1 ||
                (subCell
                  ? !(subCell[Math.floor(nuy * 2) * subSize + Math.floor(nux * 2)] >= 1)
                  : tileBlocked![Math.floor(nuy) * mapSize + Math.floor(nux)] !== 1 &&
                    tileWall![Math.floor(nuy) * mapSize + Math.floor(nux)] !== 1))
            ) {
              ux = nux;
              uy = nuy;
              xs[i] = nux;
              ys[i] = nuy;
            }
            const nvx = xs[j] + px,
              nvy = ys[j] + py;
            if (
              nvx >= 0.1 &&
              nvy >= 0.1 &&
              nvx < maxBound &&
              nvy < maxBound &&
              (air === 1 ||
                (subCell
                  ? !(subCell[Math.floor(nvy * 2) * subSize + Math.floor(nvx * 2)] >= 1)
                  : tileBlocked![Math.floor(nvy) * mapSize + Math.floor(nvx)] !== 1 &&
                    tileWall![Math.floor(nvy) * mapSize + Math.floor(nvx)] !== 1))
            ) {
              xs[j] = nvx;
              ys[j] = nvy;
            }
            continue;
          }
          const pushU = Math.min(push, cap - spentI);
          if (pushU > 0) {
            const px = (dx / distance) * pushU,
              py = (dy / distance) * pushU;
            const nux = ux - px,
              nuy = uy - py;
            if (
              nux >= 0.1 &&
              nuy >= 0.1 &&
              nux < maxBound &&
              nuy < maxBound &&
              (air === 1 ||
                (subCell
                  ? !(subCell[Math.floor(nuy * 2) * subSize + Math.floor(nux * 2)] >= 1)
                  : tileBlocked![Math.floor(nuy) * mapSize + Math.floor(nux)] !== 1 &&
                    tileWall![Math.floor(nuy) * mapSize + Math.floor(nux)] !== 1))
            ) {
              ux = nux;
              uy = nuy;
              xs[i] = nux;
              ys[i] = nuy;
              spentI += pushU;
              spent[i] = spentI;
              if (spentI >= cap && bI >= 0) separationUnspent[bI]--;
            }
          }
          const pushV = Math.min(push, cap - spent[j]);
          if (pushV > 0) {
            const px = (dx / distance) * pushV,
              py = (dy / distance) * pushV;
            const nvx = xs[j] + px,
              nvy = ys[j] + py;
            if (
              nvx >= 0.1 &&
              nvy >= 0.1 &&
              nvx < maxBound &&
              nvy < maxBound &&
              (air === 1 ||
                (subCell
                  ? !(subCell[Math.floor(nvy * 2) * subSize + Math.floor(nvx * 2)] >= 1)
                  : tileBlocked![Math.floor(nvy) * mapSize + Math.floor(nvx)] !== 1 &&
                    tileWall![Math.floor(nvy) * mapSize + Math.floor(nvx)] !== 1))
            ) {
              xs[j] = nvx;
              ys[j] = nvy;
              const nextSpentV = spent[j] + pushV;
              spent[j] = nextSpentV;
              if (nextSpentV >= cap) separationUnspent[key]--;
            }
          }
        }
      }
    }
  }
  // Write final separated coordinates back to Unit objects once per unit (no heap writes inside pair loop).
  for (let i = 0; i < count; i++) {
    const u = separationAlive[i]!;
    u.x = xs[i];
    u.y = ys[i];
    separationAlive[i] = undefined;
  }
  for (let i = 0; i < separationTouched.length; i++) {
    const key = separationTouched[i];
    separationHead[key] = -1;
    separationTail[key] = -1;
    separationUnspent[key] = 0;
  }
  separationTouched.length = 0;
}
